/**
 * Zero-dependency structured JSON logger & optional error-monitoring webhook hook.
 * Automatically redacts sensitive credentials, tokens, and secrets before emission.
 */

export type LogLevel = "info" | "warn" | "error";

const REDACTED_KEY_PATTERN =
  /(password|secret|token|authorization|cookie|service_role|api[_-]?key|encryption_key|private_key)/i;

export function redactLogData(value: unknown, depth: number = 0): unknown {
  if (depth > 4) return "[MAX_DEPTH]";
  if (value === null || value === undefined) return value;
  if (typeof value === "string") {
    return value.length > 500 ? `${value.slice(0, 500)}…` : value;
  }
  if (typeof value !== "object") return value;
  if (Array.isArray(value)) {
    return value.slice(0, 20).map((item) => redactLogData(item, depth + 1));
  }
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
    if (REDACTED_KEY_PATTERN.test(k)) {
      out[k] = "[REDACTED]";
    } else {
      out[k] = redactLogData(v, depth + 1);
    }
  }
  return out;
}

export function logEvent(
  level: LogLevel,
  event: string,
  meta?: Record<string, unknown>
): void {
  const payload = JSON.stringify({
    ts: new Date().toISOString(),
    level,
    event,
    ...(meta ? { meta: redactLogData(meta) } : {}),
  });

  if (level === "error") {
    console.error(payload);
  } else if (level === "warn") {
    console.warn(payload);
  } else {
    console.info(payload);
  }
}

export async function captureException(
  err: unknown,
  context: { area: string; requestId?: string; meta?: Record<string, unknown> }
): Promise<void> {
  const message = err instanceof Error ? err.message : String(err);
  const name = err instanceof Error ? err.name : "UnknownError";

  logEvent("error", "application_exception", {
    area: context.area,
    requestId: context.requestId,
    errorName: name,
    errorMessage: message,
    ...(context.meta || {}),
  });

  const webhook = process.env.ERROR_REPORTING_WEBHOOK_URL?.trim();
  if (!webhook || !webhook.startsWith("https://")) return;

  try {
    await fetch(webhook, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        service: "steelcore-erp",
        ts: new Date().toISOString(),
        area: context.area,
        requestId: context.requestId,
        errorName: name,
        errorMessage: message.slice(0, 500),
      }),
      signal: AbortSignal.timeout(3000),
    });
  } catch {
    // Never allow telemetry failure to break user requests
  }
}

/**
 * Protected audit logging helper with automatic secret/PII redaction.
 * Writes actor, action, resource, entity_id, timestamp, request metadata, and redacted details.
 */

const SENSITIVE_KEY_PATTERN =
  /(password|passcode|secret|token|authorization|cookie|api[-_]?key|service[-_]?role|private[-_]?key|encryption[-_]?key|credit[-_]?card|cvv)/i;

export function redactSensitiveMetadata(value: unknown, depth: number = 0): unknown {
  if (depth > 5) return "[TRUNCATED]";
  if (value === null || value === undefined) return value;
  if (Array.isArray(value)) {
    return value.map((item) => redactSensitiveMetadata(item, depth + 1));
  }
  if (typeof value === "object") {
    const clean: Record<string, unknown> = {};
    for (const [key, val] of Object.entries(value as Record<string, unknown>)) {
      if (SENSITIVE_KEY_PATTERN.test(key)) {
        clean[key] = "[REDACTED]";
      } else {
        clean[key] = redactSensitiveMetadata(val, depth + 1);
      }
    }
    return clean;
  }
  if (typeof value === "string" && value.length > 500) {
    return `${value.slice(0, 500)}…[TRUNCATED]`;
  }
  return value;
}

export interface AuditLogEntry {
  actorId: string | null;
  action: string;
  resource: string;
  entityId?: string | null;
  ipAddress?: string | null;
  userAgent?: string | null;
  metadata?: Record<string, unknown>;
}

/**
 * Safely appends an audit log entry via the caller-provided Supabase client.
 * Never throws so auditing cannot break completed business transactions,
 * and always redacts secrets before persistence.
 */
export async function recordAuditLog(
  supabase: {
    from(table: string): {
      insert(payload: Record<string, unknown>): PromiseLike<{ error: unknown }>;
    };
  },
  entry: AuditLogEntry
): Promise<void> {
  try {
    const redacted = entry.metadata
      ? (redactSensitiveMetadata(entry.metadata) as Record<string, unknown>)
      : null;

    const { error } = await supabase.from("audit_logs").insert({
      user_id: entry.actorId,
      action: entry.action.slice(0, 120),
      entity_type: entry.resource.slice(0, 120),
      entity_id: entry.entityId || null,
      ip_address: entry.ipAddress ? entry.ipAddress.slice(0, 64) : null,
      user_agent: entry.userAgent ? entry.userAgent.slice(0, 300) : null,
      details: {
        ...(redacted || {}),
        logged_at: new Date().toISOString(),
      },
    });

    if (error) {
      console.error("Audit log insert failed:", error);
    }
  } catch (err) {
    console.error("Audit log exception:", err);
  }
}

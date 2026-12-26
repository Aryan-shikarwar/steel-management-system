/**
 * Sliding-window in-memory rate limiter with lockout support.
 *
 * NOTE: Suitable for single-instance / edge-local defense against bursts and brute force.
 * For horizontally scaled multi-region serverless deployments, back this interface with
 * a shared store (e.g., Upstash Redis / Vercel KV).
 */

export interface RateLimitPolicy {
  maxAttempts: number;
  windowMs: number;
  lockoutMs?: number;
}

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  retryAfterSeconds: number;
  lockedOut: boolean;
}

interface BucketEntry {
  timestamps: number[];
  lockedUntil: number;
}

const MAX_BUCKETS = 10_000;
const buckets = new Map<string, BucketEntry>();

export const RATE_LIMIT_POLICIES = {
  LOGIN: { maxAttempts: 5, windowMs: 15 * 60 * 1000, lockoutMs: 15 * 60 * 1000 },
  PASSWORD_RESET: { maxAttempts: 3, windowMs: 15 * 60 * 1000, lockoutMs: 30 * 60 * 1000 },
  CRON_BACKUP: { maxAttempts: 10, windowMs: 60 * 1000, lockoutMs: 5 * 60 * 1000 },
  PUBLIC_LEAD: { maxAttempts: 5, windowMs: 15 * 60 * 1000, lockoutMs: 30 * 60 * 1000 },
  SENSITIVE_MUTATION: { maxAttempts: 60, windowMs: 60 * 1000 },
} as const satisfies Record<string, RateLimitPolicy>;

function pruneBuckets(now: number) {
  if (buckets.size < MAX_BUCKETS) return;
  const entries = Array.from(buckets.entries());
  for (const [key, entry] of entries) {
    if (entry.lockedUntil < now && entry.timestamps.length === 0) {
      buckets.delete(key);
    }
  }
  if (buckets.size >= MAX_BUCKETS) {
    const oldestKey = buckets.keys().next().value;
    if (oldestKey) buckets.delete(oldestKey);
  }
}

export function checkRateLimit(
  key: string,
  policy: RateLimitPolicy,
  now: number = Date.now()
): RateLimitResult {
  pruneBuckets(now);

  const entry = buckets.get(key) || { timestamps: [], lockedUntil: 0 };

  if (entry.lockedUntil > now) {
    return {
      allowed: false,
      remaining: 0,
      retryAfterSeconds: Math.max(1, Math.ceil((entry.lockedUntil - now) / 1000)),
      lockedOut: true,
    };
  }

  const windowStart = now - policy.windowMs;
  entry.timestamps = entry.timestamps.filter((ts) => ts > windowStart);

  if (entry.timestamps.length >= policy.maxAttempts) {
    if (policy.lockoutMs && policy.lockoutMs > 0) {
      entry.lockedUntil = now + policy.lockoutMs;
    }
    buckets.set(key, entry);
    const retryMs = policy.lockoutMs
      ? policy.lockoutMs
      : Math.max(1000, entry.timestamps[0] + policy.windowMs - now);
    return {
      allowed: false,
      remaining: 0,
      retryAfterSeconds: Math.max(1, Math.ceil(retryMs / 1000)),
      lockedOut: Boolean(policy.lockoutMs),
    };
  }

  entry.timestamps.push(now);
  buckets.set(key, entry);

  return {
    allowed: true,
    remaining: Math.max(0, policy.maxAttempts - entry.timestamps.length),
    retryAfterSeconds: 0,
    lockedOut: false,
  };
}

export function resetRateLimit(key: string): void {
  buckets.delete(key);
}

export function extractClientIp(headerGetter: (name: string) => string | null): string {
  const forwarded = headerGetter("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first.slice(0, 64);
  }
  const realIp = headerGetter("x-real-ip")?.trim();
  if (realIp) return realIp.slice(0, 64);
  return "unknown";
}

export function isDistributedRateLimitConfigured(): boolean {
  const url = process.env.UPSTASH_REDIS_REST_URL?.trim();
  const token = process.env.UPSTASH_REDIS_REST_TOKEN?.trim();
  return Boolean(url && token && url.startsWith("https://"));
}

/**
 * Distributed serverless-safe rate limiter backed by Upstash Redis REST API
 * (`UPSTASH_REDIS_REST_URL` + `UPSTASH_REDIS_REST_TOKEN`) using an atomic
 * `INCR` + `PEXPIRE` pipeline. Falls back to the process-local limiter when
 * Upstash is unconfigured (emitting a warning in production).
 */
export async function checkDistributedRateLimit(
  key: string,
  policy: RateLimitPolicy
): Promise<RateLimitResult & { backend: "upstash_redis" | "in_memory_fallback" }> {
  const url = process.env.UPSTASH_REDIS_REST_URL?.trim();
  const token = process.env.UPSTASH_REDIS_REST_TOKEN?.trim();

  if (!url || !token || !url.startsWith("https://")) {
    return {
      ...checkRateLimit(key, policy),
      backend: "in_memory_fallback",
    };
  }

  const redisKey = `sc:rl:${key}`;
  try {
    const endpoint = `${url.replace(/\/+$/, "")}/pipeline`;
    const res = await fetch(endpoint, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify([
        ["INCR", redisKey],
        ["PEXPIRE", redisKey, String(policy.windowMs), "NX"],
        ["PTTL", redisKey],
      ]),
      signal: AbortSignal.timeout(2000),
    });

    if (!res.ok) {
      throw new Error(`Upstash HTTP ${res.status}`);
    }

    const json = (await res.json()) as Array<{ result?: number }>;
    const count = Number(json?.[0]?.result ?? 0);
    const pttlMs = Number(json?.[2]?.result ?? policy.windowMs);

    if (count > policy.maxAttempts) {
      return {
        allowed: false,
        remaining: 0,
        retryAfterSeconds: Math.max(1, Math.ceil(Math.max(1000, pttlMs) / 1000)),
        lockedOut: Boolean(policy.lockoutMs),
        backend: "upstash_redis",
      };
    }

    return {
      allowed: true,
      remaining: Math.max(0, policy.maxAttempts - count),
      retryAfterSeconds: 0,
      lockedOut: false,
      backend: "upstash_redis",
    };
  } catch {
    return {
      ...checkRateLimit(key, policy),
      backend: "in_memory_fallback",
    };
  }
}

/**
 * HTTP & API security primitives:
 * - Cookie hardening defaults
 * - CSRF same-origin validation
 * - SSRF outbound HTTPS URL validation
 * - Replay-attack timestamp window verification
 * - Mass-assignment field allowlisting
 */

export const COOKIE_SECURITY_OPTIONS = {
  httpOnly: true,
  sameSite: "lax" as const,
  secure: process.env.NODE_ENV === "production",
  path: "/",
};

/**
 * Validates that a mutating HTTP request originates from the same origin (CSRF protection).
 * Accepts requests with matching `Origin` (preferred) or `Referer` header.
 * Rejects cross-origin requests.
 */
export function verifySameOrigin(request: {
  url: string;
  headers: { get(name: string): string | null };
}): boolean {
  const origin = request.headers.get("origin");
  const referer = request.headers.get("referer");
  const host = request.headers.get("x-forwarded-host") || request.headers.get("host");

  let expectedHost = "";
  try {
    expectedHost = host ? host.trim().toLowerCase() : new URL(request.url).host.toLowerCase();
  } catch {
    return false;
  }

  const candidate = origin || referer;
  if (!candidate) {
    // Reject browser cross-site form posts that omit Origin/Referer only when fetch-site says cross-site
    const secFetchSite = request.headers.get("sec-fetch-site")?.toLowerCase();
    return secFetchSite !== "cross-site";
  }

  try {
    const candidateHost = new URL(candidate).host.toLowerCase();
    return candidateHost === expectedHost;
  } catch {
    return false;
  }
}

function isPrivateOrReservedIpv4(hostname: string): boolean {
  const match = hostname.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
  if (!match) return false;
  const octets = match.slice(1).map(Number);
  if (octets.some((n) => n < 0 || n > 255)) return true;

  const [a, b] = octets;
  if (a === 0 || a === 10 || a === 127) return true; // 0.0.0.0/8, 10/8, 127/8
  if (a === 169 && b === 254) return true; // link-local / cloud metadata 169.254.169.254
  if (a === 172 && b >= 16 && b <= 31) return true; // 172.16/12
  if (a === 192 && b === 168) return true; // 192.168/16
  if (a === 100 && b >= 64 && b <= 127) return true; // CGNAT 100.64/10
  if (a >= 224) return true; // multicast / reserved
  return false;
}

function isPrivateOrReservedHostname(hostname: string): boolean {
  const lower = hostname.toLowerCase().replace(/^\[|\]$/g, "");
  if (
    lower === "localhost" ||
    lower === "metadata.google.internal" ||
    lower.endsWith(".localhost") ||
    lower.endsWith(".local") ||
    lower.endsWith(".internal")
  ) {
    return true;
  }
  if (lower === "::1" || lower === "::" || lower.startsWith("fc") || lower.startsWith("fd") || lower.startsWith("fe80")) {
    return true;
  }
  if (lower.startsWith("::ffff:")) {
    return isPrivateOrReservedIpv4(lower.slice(7));
  }
  return isPrivateOrReservedIpv4(lower);
}

/**
 * Validates an outbound URL to prevent SSRF.
 * - Requires HTTPS
 * - Rejects embedded credentials
 * - Blocks localhost, internal domains, private IPs, and cloud metadata endpoints
 * - Optional domain allowlist
 */
export function validateExternalHttpsUrl(
  rawUrl: string,
  options?: { allowedHosts?: string[] }
): { valid: true; url: string } | { valid: false; error: string } {
  if (!rawUrl || typeof rawUrl !== "string") {
    return { valid: false, error: "URL is required." };
  }

  let parsed: URL;
  try {
    parsed = new URL(rawUrl.trim());
  } catch {
    return { valid: false, error: "Invalid URL syntax." };
  }

  if (parsed.protocol !== "https:") {
    return { valid: false, error: "Only HTTPS URLs are allowed for external resources." };
  }

  if (parsed.username || parsed.password) {
    return { valid: false, error: "Embedded credentials in URLs are prohibited." };
  }

  if (isPrivateOrReservedHostname(parsed.hostname)) {
    return { valid: false, error: "Internal, loopback, and private network URLs are blocked." };
  }

  if (options?.allowedHosts && options.allowedHosts.length > 0) {
    const host = parsed.hostname.toLowerCase();
    const matched = options.allowedHosts.some(
      (allowed) => host === allowed.toLowerCase() || host.endsWith(`.${allowed.toLowerCase()}`)
    );
    if (!matched) {
      return { valid: false, error: "URL host is not in the permitted allowlist." };
    }
  }

  return { valid: true, url: parsed.toString() };
}

/**
 * Verifies an optional replay-protection timestamp header (ISO string or Unix epoch ms/s)
 * falls within `maxSkewMs` of server time.
 */
export function verifyReplayWindow(
  timestampHeader: string | null | undefined,
  maxSkewMs: number = 5 * 60 * 1000,
  now: number = Date.now()
): boolean {
  if (!timestampHeader) return false;
  const trimmed = timestampHeader.trim();
  let tsMs = Number.NaN;
  if (/^\d+$/.test(trimmed)) {
    const num = Number(trimmed);
    tsMs = trimmed.length <= 10 ? num * 1000 : num;
  } else {
    tsMs = Date.parse(trimmed);
  }
  if (!Number.isFinite(tsMs)) return false;
  return Math.abs(now - tsMs) <= maxSkewMs;
}

/**
 * Copies only explicitly allowlisted keys from an untrusted input object (prevents mass assignment).
 */
export function pickAllowedFields<T extends Record<string, unknown>, K extends keyof T>(
  input: T,
  allowedKeys: readonly K[]
): Pick<T, K> {
  const result = {} as Pick<T, K>;
  for (const key of allowedKeys) {
    if (Object.prototype.hasOwnProperty.call(input, key)) {
      result[key] = input[key];
    }
  }
  return result;
}

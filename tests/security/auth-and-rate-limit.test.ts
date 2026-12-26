import { describe, it } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import {
  checkRateLimit,
  resetRateLimit,
} from "../../lib/security/rate-limit.ts";
import {
  verifySameOrigin,
  verifyReplayWindow,
} from "../../lib/security/http.ts";

describe("rate limiting & brute-force lockout", () => {
  it("enforces sliding window limit and lockout duration", () => {
    const key = "test:login:user1";
    resetRateLimit(key);
    const policy = { maxAttempts: 3, windowMs: 60_000, lockoutMs: 120_000 };
    const t0 = 1_000_000;

    assert.equal(checkRateLimit(key, policy, t0).allowed, true);
    assert.equal(checkRateLimit(key, policy, t0 + 1000).allowed, true);
    assert.equal(checkRateLimit(key, policy, t0 + 2000).allowed, true);

    const blocked = checkRateLimit(key, policy, t0 + 3000);
    assert.equal(blocked.allowed, false);
    assert.equal(blocked.lockedOut, true);
    assert.ok(blocked.retryAfterSeconds >= 119);

    // Still locked during lockout window
    assert.equal(checkRateLimit(key, policy, t0 + 60_000).allowed, false);

    // Reset clears lockout
    resetRateLimit(key);
    assert.equal(checkRateLimit(key, policy, t0 + 61_000).allowed, true);
  });
});

describe("CSRF same-origin and replay protection", () => {
  it("accepts same-origin requests and blocks cross-origin requests", () => {
    const makeReq = (origin: string | null, host: string, secFetchSite?: string) => ({
      url: `https://${host}/auth/signout`,
      headers: {
        get(name: string) {
          const n = name.toLowerCase();
          if (n === "origin") return origin;
          if (n === "host") return host;
          if (n === "sec-fetch-site") return secFetchSite || null;
          return null;
        },
      },
    });

    assert.equal(verifySameOrigin(makeReq("https://erp.example.com", "erp.example.com")), true);
    assert.equal(verifySameOrigin(makeReq("https://evil.example.com", "erp.example.com")), false);
    assert.equal(verifySameOrigin(makeReq(null, "erp.example.com", "cross-site")), false);
    assert.equal(verifySameOrigin(makeReq(null, "erp.example.com", "same-origin")), true);
  });

  it("rejects stale or malformed replay timestamps", () => {
    const now = Date.parse("2026-12-25T10:00:00.000Z");
    assert.equal(verifyReplayWindow("2026-12-25T09:58:00.000Z", 300_000, now), true);
    assert.equal(verifyReplayWindow("2026-12-25T09:40:00.000Z", 300_000, now), false);
    assert.equal(verifyReplayWindow("2026-12-25T10:20:00.000Z", 300_000, now), false);
    assert.equal(verifyReplayWindow("not-a-timestamp", 300_000, now), false);
  });

  it("verifies cookie hardening, anti-enumeration auth actions, and CSP headers", () => {
    const root = process.cwd();
    const authSrc = fs.readFileSync(path.join(root, "lib", "actions", "auth.ts"), "utf-8");
    assert.equal(authSrc.includes("GENERIC_LOGIN_ERROR"), true);
    assert.equal(authSrc.includes("GENERIC_RESET_MESSAGE"), true);
    assert.equal(authSrc.includes('scope: "global"'), true);
    assert.equal(authSrc.includes("checkDistributedRateLimit"), true);

    const serverSrc = fs.readFileSync(path.join(root, "lib", "supabase", "server.ts"), "utf-8");
    assert.equal(serverSrc.includes("COOKIE_SECURITY_OPTIONS"), true);

    const signoutSrc = fs.readFileSync(path.join(root, "app", "auth", "signout", "route.ts"), "utf-8");
    assert.equal(signoutSrc.includes("verifySameOrigin"), true);
    assert.equal(signoutSrc.includes('scope: "global"'), true);

    const nextConfigSrc = fs.readFileSync(path.join(root, "next.config.mjs"), "utf-8");
    assert.equal(nextConfigSrc.includes("Content-Security-Policy"), true);
    assert.equal(nextConfigSrc.includes("frame-ancestors 'self'"), true);
  });
});

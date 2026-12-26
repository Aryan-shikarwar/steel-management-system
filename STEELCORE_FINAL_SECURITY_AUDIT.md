# SteelCore ERP — Final Security Audit

**Date:** 2026-12-26  
**Notice:** This audit does **not** claim absolute security. Automated tests and static scans were executed locally; no destructive penetration tests were run against production.

---

## 1. Verified Security Controls (Working Tree)

| Control | Evidence | Status |
| :--- | :--- | :--- |
| **Fail-closed `/admin` middleware** | Live Playwright + `fetch("/admin")` against `next start` returned **`HTTP 503`** with **`Cache-Control: private, no-store, max-age=0, must-revalidate`** when Supabase credentials are unconfigured | **PASS** |
| **Health endpoint secret hygiene** | `GET /api/health` returned `503` `{"status":"degraded","checks":{"app":"up","database":"unconfigured"}}` — zero secrets or stack traces | **PASS** |
| **DOM XSS sink scan** | `grep -rn dangerouslySetInnerHTML app/ components/ lib/` returned **`0`** hits | **PASS** |
| **Service-role client isolation** | `createAdminClient` appears strictly in 4 server-only files (`lib/supabase/server.ts`, `lib/actions/storage.ts`, `lib/actions/leads.ts`, `lib/backup/engine.ts`); removed from `lib/inventory/allocation.ts` | **PASS** |
| **Multi-role auth precedence** | `resolveHighestStaffRole()` in `lib/auth/roles.ts` mirrors PostgreSQL precedence (`accountant: 55 > inventory_manager: 50`) and respects `is_active` | **PASS** |
| **Demo security isolation** | `/demo` is strictly read-only in-memory fictional data; zero anonymous super-admin accounts; zero disabled auth checks | **PASS** |
| **Quality / RFQ / Fulfilment server guards** | Magic-byte MTC validation (`%PDF-`, PNG, JPEG), MTC verification & grade-match gate before `approved`, atomic `.eq("status","open")` + SoD in `awardSupplierQuote()`, atomic `.eq("fulfilment_state",currentState)` + unreserved-stock block before `DISPATCHED` | **PASS** |
| **CSP & Font hardening** | `next/font/google` self-hosts fonts; external font origins removed from CSP in `next.config.mjs` | **PASS** |

---

## 2. Severity-Classified Open Security Findings

| ID | Severity | Finding | Required Action |
| :--- | :--- | :--- | :--- |
| **SEC-01** | **P0 BLOCKER (LIVE PROD)** | Live production (`https://steelcore-erp-two.vercel.app/`) still runs historical commit **`d0162b9`** (publicly cached `/admin` shell and legacy Server Actions). Isolated hotfix branch **`hotfix/emergency-admin-auth` @ `8083968`** exists locally but is **not yet pushed or deployed** | Push hotfix worktree, deploy Vercel Preview, verify anonymous `/admin` + API denial, then promote with owner approval |
| **SEC-02** | **P0 BLOCKER** | RLS policies, `SECURITY DEFINER` `search_path` locks, `REVOKE ALL` grants, and append-only triggers in migrations **`013–018`** have **not** been executed on live PostgreSQL | Run migrations `013–018` + `supabase/tests/01_rbac_and_rls.pgtap.sql` on an isolated staging DB |
| **SEC-03** | **P1 HIGH** | Distributed Redis/Upstash rate limiting (`UPSTASH_REDIS_REST_URL` / `TOKEN`) is implemented in `lib/security/rate-limit.ts` but unconfigured in env; serverless fallback is per-instance in-memory | Provision Upstash Redis credentials in Vercel Preview/Production |
| **SEC-04** | **P2 MEDIUM** | Signed download URL issuance and end-to-end authenticated upload tests for Mill Test Certificates (`mill_test_certificates`) not yet exercised against live Supabase Storage | Verify on staging with two roles + unauthorized customer account |

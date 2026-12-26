# SteelCore ERP — Independent Penetration Test Report

**Date:** 2026-12-25  
**Scope:** Static & architectural security testing of the local SteelCore codebase (migrations `001`–`016`, Server Actions, API routes, middleware, headers, storage, crypto, RBAC, multi-tenant customer portal, public lead pipeline).  
**Safety Policy:** **Zero destructive tests executed against production.** All findings reflect verified code/configuration evidence; no claim of absolute security is made.

---

## 1. Executive Summary & Release Blockers

| Severity | Count | Status | Blocking Production? |
|---|---:|---|---|
| **Critical** | 1 | **Open (Operational / Deployment Drift)** | **YES — BLOCKER** |
| **High** | 3 | 1 Fixed locally, 2 Open (Operational / Pre-Deploy) | **YES — BLOCKER** |
| **Medium** | 3 | 2 Fixed locally, 1 Open (Operational) | Recommended before GA |
| **Low / Info** | 2 | Open (Hardening backlog) | Non-blocking |

> **Deployment Verdict:** **DO NOT DEPLOY / HOLD PRODUCTION RELEASE** until the Critical live-deployment drift, unapplied SQL migrations `013`–`016`, and distributed rate-limiter/secret prerequisites are completed and verified on staging.

---

## 2. Detailed Findings

### [CRITICAL-01] Live Production Deployment Drift — Unauthenticated `/admin/*` on Older Vercel Build
- **Status:** **OPEN (Operational Blocker)**
- **Evidence:** Earlier read-only probe of `https://steelcore-erp-two.vercel.app/` showed an older pre-hardening build where 14 probed `/admin/*` routes returned `HTTP 200` unauthenticated (`x-vercel-cache: HIT`).
- **Root Cause:** Local security fixes (re-enabled middleware auth redirect, `private, no-store`, 8-role RBAC, migrations `013`–`016`) are NOT yet pushed/deployed to Vercel.
- **Remediation:** Commit verified local changes, configure production env vars (`NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `CRON_SECRET`, `BACKUP_ENCRYPTION_KEY`), apply migrations `013`–`016`, redeploy Vercel, and re-verify every `/admin/*` & `/portal/*` route returns `307/302` to login unauthenticated.

### [HIGH-01] Raw HTML Sink (`dangerouslySetInnerHTML`) in Barcode Preview
- **Status:** **FIXED**
- **Affected File:** [app/admin/traceability/page.tsx](file:///Users/aryan/steel-management-system/app/admin/traceability/page.tsx)
- **Evidence:** Rendered generated Code-39 SVG via `dangerouslySetInnerHTML={{ __html: barcodeSvg }}`. Although `barcode.ts` escaped XML entities, raw HTML injection sinks widen XSS blast radius if refactored later.
- **Fix Applied:** Replaced with an `<img src="data:image/svg+xml;charset=utf-8,..." alt="..." />` tag. Re-scan confirms **`ZERO XSS SINKS FOUND`** (`dangerouslySetInnerHTML`, `innerHTML`, `eval`, `new Function`) across `app/`, `components/`, and `lib/`.

### [HIGH-02] Unapplied SQL Security Migrations (`013`–`016`) — Legacy `USING (true)` Policy Remains Until Applied
- **Status:** **OPEN (Database Deployment Blocker)**
- **Evidence:** `supabase/migrations/20261102000011_multi_warehouse_allocation.sql:43` created `FOR SELECT TO authenticated USING (true)` on `invoice_item_allocations`. Migration `013` drops and replaces it with strict role-gated policies (`DROP POLICY IF EXISTS "Staff can view invoice item allocations"`), and migrations `014`–`016` add atomic RPCs, immutability triggers, SoD checks, and tenant-isolated customer portal RLS.
- **Remediation:** Back up Supabase, apply migrations `013`, `014`, `015`, and `016` sequentially, and execute `pgTAP`/RLS cross-tenant verification on staging.

### [HIGH-03] `createAdminClient()` Service-Role Usage Outside Backup Engine
- **Status:** **OPEN (Hardening Review)**
- **Evidence:** `createAdminClient()` is used in:
  - `lib/inventory/allocation.ts` (5 calls — called by RBAC-guarded actions, but exported from a non-`"use server"` helper module)
  - `lib/actions/storage.ts` (8 calls — guarded by staff RBAC; requires Storage bucket admin access)
  - `lib/actions/leads.ts` (1 call — intentional anonymous validated lead insert + staff notification queue; zero read bypass)
  - `lib/backup/engine.ts` (6 calls — backup/restore service)
- **Risk:** If any future route imports `lib/inventory/allocation.ts` directly without checking `requireStaffAccess()`, it would bypass RLS.
- **Remediation:** Add `import "server-only"` and require caller-verified `session` or migrate non-admin queries to `createServerSupabaseClient()`.

### [MEDIUM-01] Missing HSTS & CSP Blocking Google Fonts
- **Status:** **FIXED**
- **Affected File:** [next.config.mjs](file:///Users/aryan/steel-management-system/next.config.mjs)
- **Fix Applied:** Added `Strict-Transport-Security: max-age=63072000; includeSubDomains; preload` and permitted `https://fonts.googleapis.com` (`style-src`) and `https://fonts.gstatic.com` (`font-src`).

### [MEDIUM-02] Missing Rate Limiting / Audit Logs on Customer Portal Order & Quote Mutations
- **Status:** **FIXED**
- **Affected File:** [lib/actions/customer-portal.ts](file:///Users/aryan/steel-management-system/lib/actions/customer-portal.ts)
- **Fix Applied:** Added `RATE_LIMIT_POLICIES.SENSITIVE_MUTATION` rate limiting on `submitPortalQuotationRequest()` and `placeCustomerPortalOrder()`, plus `recordAuditLog()` on quotation requests (order placement already logged).

### [MEDIUM-03] In-Memory Rate Limiter on Serverless Edge / Multi-Instance
- **Status:** **OPEN (Operational)**
- **Evidence:** `lib/security/rate-limit.ts` stores sliding windows in process `Map`. On horizontally scaled Vercel serverless instances, brute-force attempts can spread across cold containers.
- **Remediation:** Replace backing store with Upstash Redis / Vercel KV prior to high-traffic GA.

### [LOW-01] CSP `script-src` Permits `'unsafe-inline' 'unsafe-eval'`
- **Status:** **OPEN (Hardening Backlog)**
- **Evidence:** [next.config.mjs](file:///Users/aryan/steel-management-system/next.config.mjs) permits `'unsafe-inline' 'unsafe-eval'` for Next.js runtime compatibility.
- **Remediation:** Adopt nonce-based CSP middleware in a future hardening cycle.

### [LOW-02] Local Preview Mode Auth Bypass When Supabase Env Vars Missing
- **Status:** **OPEN (Deployment Guard)**
- **Evidence:** `lib/supabase/middleware.ts` allows access when `isConfigured === false` (intended solely for offline preview).
- **Remediation:** Fail closed in production (`NODE_ENV === "production"`) once Supabase env vars are provisioned in Vercel.

---

## 3. Security Controls Verified Passing (Automated Tests)
- **8-role RBAC matrix & privilege escalation block:** PASS (`tests/security/rbac.test.ts`)
- **Fail-closed `CRON_SECRET` & AES-256-GCM tamper-evident backups:** PASS (`tests/unit/errors-and-crypto.test.ts`)
- **Auth cookie flags, CSRF origin checks, SSRF HTTPS checks, replay window, mass assignment allow-list:** PASS (`tests/security/auth-and-rate-limit.test.ts`, `tests/security/owasp-and-business.test.ts`)
- **Separation of Duties (`requester_id !== approver_id`) & mandatory BOQ human verification:** PASS (`tests/advanced/distribution-features.test.ts`)
- **Customer multi-tenant RLS isolation, IDOR invoice guard, honeypot/rate-limit/idempotent lead pipeline, webhook-gated payment check:** PASS (`tests/portal/customer-portal-and-leads.test.ts`)
- **Zero hardcoded secrets (`sk_live`, `rzp_live`, JWTs, AWS keys) detected in `app/`, `components/`, `lib/`.**
- **Zero XSS sinks (`dangerouslySetInnerHTML`, `innerHTML`, `eval`, `new Function`) detected post-fix.**

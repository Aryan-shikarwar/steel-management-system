# SteelCore ERP — Application Security Hardening Report

**Date:** 2026-12-25  
**Base Commit:** `main` @ `5003da1` (Stabilization baseline)  
**Assessment Posture:** Independent Application Security Engineering  
**Important Disclaimer:** **No software system is 100% secure, and this report does NOT claim absolute security.** Security is defense-in-depth and requires ongoing deployment verification, secret rotation, monitoring, patching, and live database RLS testing after migrations are applied.

---

## 1. Security Controls Implemented & Verified

### A. Authentication Hardening
- **Server-Validated Sessions:** All staff auth checks use `supabase.auth.getUser()` (never trusting client `getSession()` cookies alone) in [lib/auth/session.ts](file:///Users/aryan/steel-management-system/lib/auth/session.ts) and [lib/supabase/middleware.ts](file:///Users/aryan/steel-management-system/lib/supabase/middleware.ts).
- **Hardened Cookie Configuration:** Centralized `COOKIE_SECURITY_OPTIONS` (`httpOnly: true`, `sameSite: "lax"`, `secure: true` in production, `path: "/"`) enforced in both [lib/supabase/server.ts](file:///Users/aryan/steel-management-system/lib/supabase/server.ts) and [lib/supabase/middleware.ts](file:///Users/aryan/steel-management-system/lib/supabase/middleware.ts).
- **Login Throttling & Brute-Force Lockout:** Created [lib/security/rate-limit.ts](file:///Users/aryan/steel-management-system/lib/security/rate-limit.ts) implementing a bounded sliding-window rate limiter with lockout (`LOGIN`: 5 attempts / 15m per account+IP, 15 attempts / 15m per IP; `PASSWORD_RESET`: 3 / 15m; `CRON_BACKUP`: 10 / 1m). Wired into [lib/actions/auth.ts](file:///Users/aryan/steel-management-system/lib/actions/auth.ts) and [app/api/cron/backup/route.ts](file:///Users/aryan/steel-management-system/app/api/cron/backup/route.ts).
- **Account Enumeration Protection:** `loginWithPasswordAction` and `requestPasswordResetAction` always return identical generic messages regardless of whether an email exists, is unconfirmed, or is inactive.
- **Password Reset Protection:** Wired the previously dead `"Self-service reset"` control in [app/admin/login/page.tsx](file:///Users/aryan/steel-management-system/app/admin/login/page.tsx) to `requestPasswordResetAction` with rate limiting, validated email syntax, and safe callback redirect (`/auth/callback?next=/admin/settings`).
- **Secure Logout & Global Session Revocation:** [app/auth/signout/route.ts](file:///Users/aryan/steel-management-system/app/auth/signout/route.ts) is `POST`-only, validates same-origin CSRF, logs the event, and invokes `supabase.auth.signOut({ scope: "global" })`. [app/admin/layout.tsx](file:///Users/aryan/steel-management-system/app/admin/layout.tsx) invokes `logoutSessionAction()` for global revocation.

### B. Granular 8-Role RBAC & Authorization
Implemented in [types/database.types.ts](file:///Users/aryan/steel-management-system/types/database.types.ts), [lib/auth/roles.ts](file:///Users/aryan/steel-management-system/lib/auth/roles.ts), and [lib/auth/permissions.ts](file:///Users/aryan/steel-management-system/lib/auth/permissions.ts):

| Role | Rank | Max Discount | Key Permissions |
|---|---:|---:|---|
| `super_admin` | 100 | 100% | Full platform security, user/role governance, backups, storage, settings, approvals |
| `owner` | 90 | 100% | Full business authority, settings, backups, storage cleanup, negative-stock override |
| `manager` | 70 | 15% | Operations, invoice create/finalize/cancel, discount & large stock approvals, view logs |
| `accountant` | 50 | 0% | Payments, invoice finalize, billing/audit/storage read (no inventory/customer mutation) |
| `inventory_manager` | 50 | 0% | Catalog, suppliers, purchases, stock movements, large stock adjustment approvals |
| `sales_executive` | 40 | 5% | Customers, quotations, invoice draft/create, WhatsApp dispatch (no payment/cancel) |
| `warehouse_staff` | 20 | 0% | Standard stock movements (≤1,000 units) & purchase receipts only |
| `auditor` | 10 | 0% | Strictly read-only across billing, payments, inventory, storage status, and audit logs |

- **Backwards Compatibility:** Legacy DB roles map cleanly via `normalizeRole()`: `admin → manager` (least privilege), `sales_staff → sales_executive`, `inventory_staff → inventory_manager`.
- **Privilege Escalation Prevention:** `canGrantRole(actor, target)` blocks non-`super_admin` from granting `super_admin` and requires strict rank superiority (`ROLE_RANK[actor] > ROLE_RANK[target]`) for lower roles.
- **Server-Side Enforcement:** Every sensitive server action in `lib/actions/{billing,payments,inventory,products,customers,settings,storage,backup,whatsapp}.ts` enforces its granular predicate server-side via [lib/auth/guards.ts](file:///Users/aryan/steel-management-system/lib/auth/guards.ts).

### C. Database, RLS & Storage Hardening (Additive Migration 013)
Created [supabase/migrations/20261225000013_security_hardening_rbac_rls.sql](file:///Users/aryan/steel-management-system/supabase/migrations/20261225000013_security_hardening_rbac_rls.sql) (preserves historical migrations `001`–`012` intact):
- Expands `user_role_type` with all 7 missing canonical enum values via `ADD VALUE IF NOT EXISTS`.
- Fixes `current_user_role()`, `is_owner()`, `is_owner_or_admin()`, and adds `has_any_role()` — all enforcing `profiles.is_active = true` and deterministic role precedence `ORDER BY`.
- Fixes `handle_new_user()` first-owner bootstrap TOCTOU race using `pg_advisory_xact_lock(9021042026)`.
- Locks down `get_database_size()` and `get_table_sizes()` with `SET search_path = pg_catalog, public`, `is_owner_or_admin()` checks, and `REVOKE ALL FROM PUBLIC, anon`.
- Adds database-level **append-only immutability triggers** (`prevent_ledger_mutation()`) blocking `UPDATE`/`DELETE` on both `stock_movements` and `audit_logs`.
- Fixes `uq_stock_movements_idempotency` to include `location_id` (multi-warehouse split deductions).
- Converts `v_inventory_stock_balances` and `v_warehouse_stock_summary` to `security_invoker = true`, revokes `PUBLIC`/`anon`, and counts both `'reserved'` and `'allocated'` statuses.
- Replaces `USING (true)` on `invoice_item_allocations` with `is_active_staff()` / `has_any_role(...)`.
- Restricts `audit_logs` `SELECT` to authorized roles, `business_settings` `UPDATE` to `owner`/`super_admin`, and `user_roles` writes to `is_owner()` with anti-self-modification and `super_admin`-only guard.
- Hardens `product-images` bucket (`allowed_mime_types = ['image/jpeg', 'image/png', 'image/webp']`, blocking SVG XSS) and restricts uploads to `products/%` and inventory/admin roles.
- Adds `NOT VALID` integrity `CHECK` constraints (`payments.amount > 0`, `products.tax_rate BETWEEN 0 AND 100`) and revokes overly broad `ALTER DEFAULT PRIVILEGES` from `authenticated`.
- Service-role credentials remain strictly server-only (`lib/supabase/env.ts` browser guard; zero `NEXT_PUBLIC_` exposure; zero admin-client fallback escalations in billing/inventory/payments/whatsapp).

### D. OWASP API & Web Protections
- **SQL Injection:** Parameterized Supabase queries + `sanitizePostgrestSearch()` escaping PostgREST `.or()` metacharacters.
- **XSS:** Added `Content-Security-Policy` in [next.config.mjs](file:///Users/aryan/steel-management-system/next.config.mjs) (`object-src 'none'`, `base-uri 'self'`, `form-action 'self'`, `frame-ancestors 'self'`), blocked `image/svg+xml` uploads and `javascript:`/`data:` image URLs.
- **CSRF:** Added `verifySameOrigin()` in [lib/security/http.ts](file:///Users/aryan/steel-management-system/lib/security/http.ts) and enforced on `POST /auth/signout`; `sameSite: "lax"` cookies; `GET` signout removed.
- **IDOR:** UUID validation + role/permission checks on every invoice, payment, customer, product, storage, and WhatsApp action.
- **SSRF:** Added `validateExternalHttpsUrl()` blocking HTTP, embedded credentials, `localhost`, internal TLDs, private IPv4/IPv6 ranges, and cloud metadata (`169.254.169.254`, `metadata.google.internal`). Applied to `documentUrl` in [lib/whatsapp/client.ts](file:///Users/aryan/steel-management-system/lib/whatsapp/client.ts).
- **Open Redirects:** `normalizeSafeRedirectPath()` enforced on `/auth/callback` and `app/admin/login/page.tsx`.
- **Mass Assignment:** Explicit allowlisted field mapping in server actions plus `pickAllowedFields()` utility.
- **Privilege Escalation:** `canGrantRole()` hierarchy + `is_active` enforcement in both app and SQL migration 013.
- **Replay Attacks:** `verifyReplayWindow()` enforced on optional `x-backup-timestamp` header in `/api/cron/backup`; optimistic concurrency guards on invoice finalization and payment updates.
- **Brute Force:** Sliding-window rate limiting with temporary lockout across login, password reset, and backup cron.

### E. Business Logic Security & Protected Audit Logs
- [lib/security/business-controls.ts](file:///Users/aryan/steel-management-system/lib/security/business-controls.ts) enforces role-based discount ceilings (`sales_executive` 5%, `manager` 15%, `owner`/`super_admin` 100%) and stock adjustment limits (negative-stock override restricted to `owner`/`super_admin`; adjustments > 1,000 units restricted to `inventory_manager`/`manager`/`owner`/`super_admin`).
- [lib/security/audit.ts](file:///Users/aryan/steel-management-system/lib/security/audit.ts) provides `recordAuditLog()` with automatic recursive redaction of passwords, tokens, secrets, cookies, and API keys; records actor, action, resource, entity ID, IP address, user agent, and timestamp. Wired into auth events, invoice creation, payment recording, and stock movements.

---

## 2. Verification Results (No Destructive Production Testing Executed)

| Check | Result |
|---|---|
| **ESLint (`npm run lint`)** | **PASS** — 0 warnings, 0 errors |
| **TypeScript (`npm run typecheck`)** | **PASS** — 0 errors |
| **Unit, Integration & Security Tests (`npm test`)** | **PASS** — **34/34 passed** across 11 suites (`tests/unit/*`, `tests/integration/*`, `tests/security/*`) |
| **Production Build (`npm run build`)** | **PASS** — Clean compile & static generation |

*No destructive or active penetration tests were run against production (`https://steelcore-erp-two.vercel.app/`).*

---

## 3. Residual Risks & Required Operational Follow-Ups (Why Absolute Security Is Not Claimed)
1. **Apply Migration 013 & Redeploy Production:** Live Vercel (`steelcore-erp-two.vercel.app`) still serves the pre-remediation `SteelCore` build with open `/admin/*` routes until `main` is deployed and migration `20261225000013_security_hardening_rbac_rls.sql` is applied to Supabase.
2. **Verify Required Production Secrets:** Ensure `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `CRON_SECRET`, `BACKUP_ENCRYPTION_KEY` (≥32 chars), and Cloudflare R2 credentials are configured in Vercel and rotated if ever shared.
3. **Distributed Rate Limiting:** [lib/security/rate-limit.ts](file:///Users/aryan/steel-management-system/lib/security/rate-limit.ts) is in-memory per serverless instance. Back it with Redis / Upstash KV before relying on strict global lockout across multi-region lambdas.
4. **CSP Tightening:** Current CSP retains `'unsafe-inline'`/`'unsafe-eval'` for Next.js 14 compatibility; migrate to nonce-based strict CSP when upgrading to Next.js 15/16.
5. **Runtime RLS & Multi-Tenant Testing:** Execute pgTAP / Supabase local integration tests against migration `013` using JWTs for all 8 roles and a deactivated `owner` account, and validate the `NOT VALID` CHECK constraints once legacy rows are verified.
6. **Public Form Persistence & Remaining Mock Admin Pages:** Hardening preserves existing UI behavior; `contact-form`, `quote-form`, `quotations`, `purchases`, `low-stock`, `movements`, and `reports` still operate on mock/simulated data until implemented in a feature phase.
7. **Framework Lifecycle & Asset Hygiene:** Next.js 14 is EOL (plan upgrade to 15/16), and `public/images/general/services-wholesale.jpg` still contains camera GPS EXIF metadata (strip during media optimization).

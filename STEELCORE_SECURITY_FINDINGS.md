# SteelCore ERP — Security Audit Findings

**Audit Date:** 2026-12-25 (Strictly Read-Only)  
**Source HEAD at time of audit:** `main` @ `6d9f5fa` (historical snapshot; not a current-state assertion)  
**Live Target:** `https://steelcore-erp-two.vercel.app`

> Findings strictly separate **Verified Bugs/Vulnerabilities** (code- or live-proven) from **Potential Risks** (conditional / require runtime verification).

---

## 1. Summary Table

| ID | Severity | Type | Category | Title |
|---|---|---|---|---|
| SEC-01 | **CRITICAL** | Verified | Auth Bypass | Admin route protection commented out in middleware; live `/admin/*` returns HTTP 200 |
| SEC-02 | **CRITICAL** | Verified | Broken Access Control | Zero RBAC enforcement (`permissions.ts` unused) + unauthenticated `createAdminClient()` RLS bypasses |
| SEC-03 | **CRITICAL** | Verified | Auth Bypass / DoS | `/api/cron/backup` skips auth when `CRON_SECRET` is unset + non-timing-safe comparison |
| SEC-04 | **CRITICAL** | Verified | Cryptographic Weakness | Hardcoded backup encryption key fallback & static salt (`lib/backup/crypto.ts`) |
| SEC-05 | **CRITICAL** | Verified | Privilege Escalation | `is_owner()` & `is_owner_or_admin()` ignore `profiles.is_active = false` (self-reactivation!) |
| SEC-06 | **CRITICAL** | Verified | Broken RLS | `invoice_item_allocations` uses `USING (true)` + fatal `'inventory_manager'` enum |
| SEC-07 | **HIGH** | Verified | Unmerged Security Fixes | 23 security/auth/CI commits sit unmerged on `origin/fix/backup-auth-and-encryption` |
| SEC-08 | **HIGH** | Verified | Open Redirect | Unvalidated `next` query param in `/auth/callback` |
| SEC-09 | **HIGH** | Verified | Injection | PostgREST `.or()` filter injection in `customers.ts`, `inventory.ts`, `products.ts` |
| SEC-10 | **HIGH** | Verified | CSRF | `GET` handler on `/auth/signout` allows cross-origin forced logout |
| SEC-11 | **HIGH** | Verified | Privilege Escalation / Race | `handle_new_user()` first-owner bootstrap TOCTOU race condition |
| SEC-12 | **HIGH** | Verified | Definer / Info Leak | `get_database_size` & `get_table_sizes` missing `search_path`, role check, and `REVOKE` |
| SEC-13 | **HIGH** | Verified | Stored XSS / Upload | `product-images` bucket permits `image/svg+xml`; `uploadProductImage` has zero validation |
| SEC-14 | **HIGH** | Verified | View RLS Bypass | `v_inventory_stock_balances` & `v_warehouse_stock_summary` lack `security_invoker = true` |
| SEC-15 | **MEDIUM** | Verified | Missing Headers / CORS | Missing CSP, `X-Frame-Options`, `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`; `ACAO: *` |
| SEC-16 | **MEDIUM** | Verified | Privacy / Info Leak | `services-wholesale.jpg` embeds GPS + device EXIF metadata |
| SEC-17 | **MEDIUM** | Verified | Path Validation | `cleanUnreferencedFiles` lacks `products/` prefix & traversal checks |
| SEC-18 | **MEDIUM** | Verified | R2 Local Fallback | `.backup-vault` key/underscore collision, no `path.resolve` containment, S3 XML/pagination bugs |
| SEC-19 | **MEDIUM** | Verified | Reverse Tabnabbing | `quote-form.tsx:86` `window.open(..., "_blank")` omits `noopener,noreferrer` |
| SEC-20 | **MEDIUM** | Verified | Over-broad DB Grants | `ALTER DEFAULT PRIVILEGES` grants `SELECT, INSERT` to `authenticated` on future tables |
| SEC-21 | **LOW** | Verified | Timing Attack | Non-timing-safe `!==` SHA-256 check in `decryptBackupData` |
| SEC-22 | **LOW** | Verified | End-of-Life Framework | Next.js `14.2.35` is final 14.x security floor; 14.x branch is EOL |
| RISK-01 | **MEDIUM** | Potential Risk | Error Disclosure | Raw `err.message` returned to callers across API route and server actions |
| RISK-02 | **MEDIUM** | Potential Risk | SSRF (Latent) | `lib/whatsapp/client.ts:117` forwards `documentUrl` without allowlist (not currently passed) |
| RISK-03 | **MEDIUM** | Potential Risk | Missing Integrity Checks | `payments.amount > 0`, `tax_rate BETWEEN 0 AND 100`, `created_by = auth.uid()` missing in DB |
| RISK-04 | **LOW** | Potential Risk | Clickjacking / Iframe | Google Maps iframes lack `sandbox`; `app/contact/page.tsx` omits `referrerPolicy` |

---

## 2. Verified Vulnerabilities (Detailed)

### SEC-01 — Admin Route Auth Middleware Disabled (**CRITICAL**)
- **Evidence:** `lib/supabase/middleware.ts:17-20, 71-78` comments out `if (isProtectedAdminRoute && !user) return NextResponse.redirect(...)` and returns early when `!isConfigured`. All 22 `app/admin/**` files are `"use client"` with zero server-side checks. Live probe confirmed **HTTP 200** on all 14 tested `/admin/*` routes including `/admin`, `/admin/billing`, `/admin/storage`, `/admin/settings`, and `/admin/quotations` (`x-vercel-cache: HIT`).
- **Business Impact:** Any unauthenticated internet user accesses the full ERP admin interface and triggers Server Actions directly.
- **Recommended Fix:** Uncomment and enforce the redirect on `isProtectedAdminRoute && !user` (fail closed even if unconfigured in `NODE_ENV === "production"`), and add server-side session checks in a Server Component wrapper `app/admin/layout.tsx` (never rely on middleware alone).
- **Verification Test:** `curl -i https://<host>/admin` returns `307`/`302` to `/admin/login?redirect=/admin` with `cache-control: private, no-store`.

### SEC-02 — Missing Server Action Authorization & `createAdminClient()` RLS Bypasses (**CRITICAL**)
- **Evidence:**
  - `lib/auth/permissions.ts` and `lib/auth/roles.ts` have **0 imports** across all 10 `lib/actions/*`, `app/api/*`, and `app/auth/*`.
  - Unauthenticated **`createAdminClient()` (bypasses all RLS)**: `lib/actions/billing.ts:693-702` (`finalizeDraftInvoiceAction`), `802-816` (`cancelInvoiceAction`); `lib/actions/storage.ts:117,242,331,422` (**leaks customer names, phones, invoice totals**); `lib/actions/whatsapp.ts:318`; `lib/actions/backup.ts:118`; `lib/inventory/allocation.ts:118,473,582,649`.
  - **Auto-escalation to `createAdminClient()` on `42501`/errors** (renders RLS useless): `lib/actions/billing.ts:466-482`, `lib/actions/inventory.ts:660-675`, `lib/actions/payments.ts:161-173,192-198,248-256,356-375`.
  - **Caller-controlled negative-stock bypass**: `lib/actions/inventory.ts:624` (`input.allowNegativeStockOverride`).
  - **Missing RBAC on authenticated actions**: `payments.ts:70-73` (`recordPayment`), `whatsapp.ts:37,153` allow `inventory_staff` to record payments/send invoices.
  - **Zero auth checks** on `customers.ts`, `products.ts` (exposes `purchaseCost`), `settings.ts`, `inventory.ts`, `billing.ts` reads/writes.
- **Business Impact:** Unauthenticated data exfiltration (PII, invoices, purchase costs), unauthorized invoice finalization/cancellation, stock tampering, and financial manipulation.
- **Recommended Fix:** Create a central `requireStaffRole(allowedRoles)` helper in `lib/auth/permissions.ts` calling `getCurrentStaffSession()` and throwing `Unauthorized`/`Forbidden`; enforce at top of every Server Action; remove all `createAdminClient()` fallbacks on RLS errors.
- **Verification Test:** Invoke each Server Action with (a) no session, (b) `inventory_staff`, (c) `sales_staff`, and (d) inactive `owner`; confirm `401`/`403` for unauthorized callers.

### SEC-03 — Cron Backup Endpoint Auth Bypass (**CRITICAL**)
- **Evidence:** `app/api/cron/backup/route.ts:20-25` checks `if (cronSecret && authHeader !== \`Bearer ${cronSecret}\`)`. If `CRON_SECRET` is unset/empty, the check is completely skipped. Uses non-timing-safe `!==`. Live probe timed out >15s (did not return `401`).
- **Business Impact:** Public unauthenticated callers can trigger full DB/Storage exports and R2 uploads (`maxDuration = 300`), causing DoS, cost spikes, and resource exhaustion.
- **Recommended Fix:** Fail closed (`if (!cronSecret) return 500/401`), compare buffers with `crypto.timingSafeEqual`, and restrict to `POST` (or Vercel Cron `GET` with verified secret).
- **Verification Test:** Request `/api/cron/backup` with unset `CRON_SECRET` → non-2xx rejection; wrong token → `401`; valid token → `200`.

### SEC-04 — Hardcoded Backup Encryption Key & Static Salt (**CRITICAL**)
- **Evidence:** `lib/backup/crypto.ts:7,12-18` falls back to `"steelcore-erp-internal-encryption-key-do-not-share-32b"` with static salt `"steelcore-erp-backup-salt-v1"`.
- **Business Impact:** Anyone with repository access can decrypt every backup archive produced when `BACKUP_ENCRYPTION_KEY` is unset.
- **Recommended Fix:** Throw immediately if `BACKUP_ENCRYPTION_KEY` is missing or `< 32` chars; generate a random per-archive salt stored in the envelope header; compare checksums with `crypto.timingSafeEqual` (also fixes SEC-21).
- **Verification Test:** Calling `getDerivedEncryptionKey()` with unset env throws an error; two encryptions of identical plaintext produce distinct salts/IVs/ciphertexts.

### SEC-05 — Deactivated Owner/Admin Retains Full Privilege (**CRITICAL**)
- **Evidence:** `supabase/migrations/20261102000002_row_level_security.sql:61-88` — `is_owner()` and `is_owner_or_admin()` check `user_roles` without joining `profiles WHERE is_active = true`. Policy `"Owner/Admin can manage all profiles"` (`M02:195-200`) lets a deactivated admin UPDATE their own `is_active = true`.
- **Business Impact:** Offboarded/suspended owners and admins cannot be locked out at the database layer.
- **Recommended Fix:** Require `public.is_active_staff()` inside `is_owner()`, `is_owner_or_admin()`, and `current_user_role()`, and add deterministic `ORDER BY` role precedence to `current_user_role()`.
- **Verification Test:** Set `profiles.is_active = false` for an `owner` JWT → confirm `SELECT`/`UPDATE` on `profiles`, `business_settings`, and `audit_logs` are denied by RLS.

### SEC-06 — Overly Permissive `invoice_item_allocations` Policy (**CRITICAL**)
- **Evidence:** `supabase/migrations/20261102000011_multi_warehouse_allocation.sql:39-43` uses `USING (true)` for `authenticated` (`SELECT`); lines 45-61 skip `is_active` and use invalid enum `'inventory_manager'` (fatal `22P02`).
- **Business Impact:** Any authenticated user (including inactive/role-less signups) reads all warehouse allocations; migration fails to deploy.
- **Recommended Fix:** Replace `USING (true)` with `is_active_staff()` and fix `'inventory_manager'` → `'inventory_staff'` with `DROP POLICY IF EXISTS`.
- **Verification Test:** Apply migrations on clean Postgres; verify role-less/inactive `authenticated` user receives `0` rows from `invoice_item_allocations`.

### SEC-07 — Unmerged Security Branch (**HIGH**)
- **Evidence:** `origin/fix/backup-auth-and-encryption` has **23 commits not merged into `main`**, covering cron fail-closed (`fd9f7c4`), backup key removal (`ca502c8`), staff RBAC on mutations/reads (`5a42d0c`..`71491f0`), CI (`4d6e4f2`), Dependabot (`4fd9c73`), and `.gitignore` for `.backup-vault` (`5d85a64`).
- **Business Impact:** Previously developed security fixes are completely inactive on `main` and live production.
- **Recommended Fix:** Review, rebase/reconcile with `main`, verify tests, merge, and redeploy Vercel production.
- **Verification Test:** `git log main..origin/fix/backup-auth-and-encryption` is empty after remediation.

### SEC-08 — Open Redirect in `/auth/callback` (**HIGH**)
- **Evidence:** `app/auth/callback/route.ts:7,13` executes `NextResponse.redirect(new URL(next, requestUrl.origin))`. `next=https://evil.com` or `next=//evil.com` redirects externally.
- **Business Impact:** Post-authentication phishing.
- **Recommended Fix:** Allow only relative paths matching `/^\/[^\/\\]/` (and verify `resolved.origin === requestUrl.origin`), defaulting to `"/admin"`.
- **Verification Test:** `/auth/callback?next=https://evil.com` and `//evil.com` redirect to `/admin`.

### SEC-09 — PostgREST Filter Injection (**HIGH**)
- **Evidence:** Unescaped interpolation in `.or(...)`: `lib/actions/customers.ts:46-48`, `lib/actions/inventory.ts:700-702`, `lib/actions/products.ts:433-434`.
- **Business Impact:** Crafted search strings containing `,`, `(`, `)`, or PostgREST operators manipulate filter logic.
- **Recommended Fix:** Strip/escape special PostgREST characters (or move search to parameterized Postgres RPC / full-text search).
- **Verification Test:** Search input `%,id.not.is.null` returns zero unintended rows / treated as literal text.

### SEC-10 — CSRF Logout via GET (`/auth/signout`) (**HIGH**)
- **Evidence:** `app/auth/signout/route.ts:18-20` delegates `GET` to `POST`.
- **Business Impact:** Any third-party webpage `<img src="https://<host>/auth/signout">` logs staff out.
- **Recommended Fix:** Remove `GET` export; allow `POST` only (same-origin).
- **Verification Test:** `GET /auth/signout` returns `405 Method Not Allowed`.

### SEC-11 — First-Owner Bootstrap TOCTOU Race (`handle_new_user()`) (**HIGH**)
- **Evidence:** `supabase/migrations/20261102000003_seed_and_functions.sql:63-66` checks `NOT EXISTS` without an advisory/table lock; public signup before owner registration also gains `'owner'`.
- **Business Impact:** Concurrent signups during deployment can both be granted `'owner'`.
- **Recommended Fix:** Acquire `pg_advisory_xact_lock(...)` before checking existing owners, and restrict bootstrap to an explicit pre-configured owner email / disable open signup.
- **Verification Test:** Two concurrent `auth.users` inserts produce at most 1 `'owner'`.

### SEC-12 — Privileged `SECURITY DEFINER` Metadata RPCs (**HIGH**)
- **Evidence:** `supabase/migrations/20261102000009_storage_management.sql:7-27,78-79` — `get_database_size()` and `get_table_sizes()` omit `SET search_path`, omit role checks, and omit `REVOKE ALL FROM PUBLIC, anon`.
- **Business Impact:** Exposes schema/table names and database sizes to non-admin or anonymous callers; search-path hijacking risk.
- **Recommended Fix:** Add `SET search_path = pg_catalog, public`, require `public.is_owner_or_admin()`, and `REVOKE ALL FROM PUBLIC, anon`.
- **Verification Test:** Calling RPCs as `anon` or `sales_staff` raises permission error.

### SEC-13 — SVG Stored XSS & Unvalidated Uploads (**HIGH**)
- **Evidence:** `supabase/migrations/20261102000005_product_management.sql:68-76` allows `image/svg+xml` in public bucket `product-images`; `lib/supabase/storage.ts:26-30` performs zero MIME/extension/size validation and creates double extensions (`.jpg` → `-jpg.jpg`); `M05:86-90` lets any `is_active_staff()` (incl. `sales_staff`) upload anywhere.
- **Business Impact:** Uploading crafted SVG/HTML leads to stored XSS on storage domain; DoS via large uploads.
- **Recommended Fix:** Remove `image/svg+xml` from bucket `allowed_mime_types`; validate allowlisted MIME/extension + magic bytes + 5 MB cap; restrict uploads to `products/` prefix and `owner`/`admin`/`inventory_staff`.
- **Verification Test:** Upload `.svg` or `.html` renamed `.jpg` → rejected by both app and Supabase Storage.

### SEC-14 — Security-Definer Views Bypass RLS (**HIGH**)
- **Evidence:** `v_inventory_stock_balances` (`M03:157-210`) and `v_warehouse_stock_summary` (`M11:70-117`) omit `WITH (security_invoker = true)`. `v_warehouse_stock_summary` also lacks `REVOKE ALL FROM anon`.
- **Business Impact:** Inactive or role-less `authenticated` users read full inventory balances across all yards.
- **Recommended Fix:** Recreate both views with `WITH (security_invoker = true)` and `REVOKE ALL FROM PUBLIC, anon`.
- **Verification Test:** Deactivated user query against both views returns `0` rows.

### SEC-15 — Missing HTTP Security Headers & Wildcard CORS (**MEDIUM**)
- **Evidence:** Live headers on `/`, `/about`, `/admin`, `/admin/login` include only `strict-transport-security` and return `access-control-allow-origin: *` with **no** `Content-Security-Policy`, `X-Frame-Options`, `X-Content-Type-Options`, `Referrer-Policy`, or `Permissions-Policy`.
- **Business Impact:** Clickjacking, MIME-sniffing, and expanded XSS blast radius.
- **Recommended Fix:** Add strict security headers in `next.config.mjs` `headers()`.
- **Verification Test:** `curl -sI https://<host>/` returns all 5 security headers.

### SEC-16 — Embedded GPS & Device EXIF Metadata (**MEDIUM**)
- **Evidence:** `file public/images/general/services-wholesale.jpg` shows `GPS-Data`, `HUAWEI FRL-AN00a`, `2024:08:21`. Multiple other JPGs expose camera model/timestamps.
- **Business Impact:** Leaks physical coordinates and device info of photographer/facility.
- **Recommended Fix:** Strip all EXIF metadata when re-encoding images to WebP/AVIF.
- **Verification Test:** `exiftool` / `file` reports zero GPS/camera tags on all `public/images/*`.

### SEC-17 — Unvalidated Storage Cleanup Paths (**MEDIUM**)
- **Evidence:** `lib/actions/storage.ts:624-652` passes caller-supplied `filePaths` to `.remove()` without verifying `products/` prefix or rejecting `..`; matches active references only by basename (`p.split("/").pop()`).
- **Business Impact:** Risk of deleting wrong bucket files via basename collision or arbitrary path injection.
- **Recommended Fix:** Normalize paths, reject `..`, enforce `/^products\/[a-zA-Z0-9._-]+$/`, and match full relative paths.
- **Verification Test:** Passing `../secret` or non-`products/` path fails validation.

### SEC-18 — R2 Client & Local Vault Flaws (**MEDIUM**)
- **Evidence:** `lib/backup/r2-client.ts:133,173,206,259` uses `key.replace(/_/g, "/")` on local listing (corrupts underscore keys), omits `path.resolve` root containment, parses S3 XML with regex (no entity decoding, no pagination), and misses RFC 3986 encoding for `! ' ( ) *` in SigV4 (`line 67`).
- **Business Impact:** Broken backup listing/restore in local fallback, silent truncation >1000 R2 objects, signature failures on special characters.
- **Recommended Fix:** Use `@aws-sdk/client-s3` (or strict SigV4 + XML parser + pagination) and disable local `.backup-vault` fallback in production.
- **Verification Test:** List/download >1000 mocked keys and keys containing underscores/spaces cleanly.

### SEC-19 — Reverse Tabnabbing (`window.open`) (**MEDIUM**)
- **Evidence:** `components/forms/quote-form.tsx:86` opens `https://wa.me/...` with `"_blank"` and no `"noopener,noreferrer"`.
- **Recommended Fix:** Pass `"noopener,noreferrer"` as the 3rd argument.
- **Verification Test:** Static grep confirms all `window.open` / `target="_blank"` include `noopener`.

### SEC-20 — Overly Broad `ALTER DEFAULT PRIVILEGES` (**MEDIUM**)
- **Evidence:** `supabase/migrations/20261102000006_stock_movements_permissions.sql:40` grants `SELECT, INSERT` on all future tables in `public` to `authenticated`.
- **Recommended Fix:** Revoke overly broad default privileges and grant table-by-table explicitly in each migration.
- **Verification Test:** Inspect `information_schema.role_table_grants` for least privilege.

### SEC-21 & SEC-22 — Timing Check & EOL Framework (**LOW**)
- `lib/backup/crypto.ts:86`: replace `actualChecksum !== expectedChecksum` with `crypto.timingSafeEqual`.
- `package-lock.json`: `next@14.2.35` includes fixes for CVE-2025-55184 / CVE-2025-67779, but Next.js 14 is EOL — plan upgrade to Next.js 15/16.

---

## 3. Potential Risks (Require Runtime / DB Verification)
- **RISK-01:** Raw `err.message` returned to clients in `app/api/cron/backup/route.ts:62`, `lib/actions/storage.ts:227`, and server actions may leak schema/infra details.
- **RISK-02:** `lib/whatsapp/client.ts:117` passes `options.documentUrl` directly to Meta API without allowlisting (latent SSRF if ever exposed to user input).
- **RISK-03:** Missing DB `CHECK` constraints (`payments.amount > 0`, `tax_rate BETWEEN 0 AND 100`, non-negative invoice totals) and missing `created_by = auth.uid()` / `recorded_by = auth.uid()` / `sent_by = auth.uid()` RLS `WITH CHECK` guards allow forged actor attribution if API is called directly.
- **RISK-04:** Google Maps `<iframe>` embeds lack `sandbox`; `app/contact/page.tsx:144-151` omits `referrerPolicy="no-referrer-when-downgrade"`.
- **Note on Clean Checks:** Zero hardcoded Supabase keys/tokens found in git history (`git grep`), `lib/supabase/env.ts` blocks `SUPABASE_SERVICE_ROLE_KEY` in browsers, `getUser()` is used instead of `getSession()`, and zero `dangerouslySetInnerHTML`/`eval()`/`javascript:` patterns exist in app/component code.

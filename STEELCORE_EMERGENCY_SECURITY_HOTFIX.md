# SteelCore ERP — Emergency Production Security Incident & Hotfix Report

**Date:** 2026-12-25  
**Production URL:** `https://steelcore-erp-two.vercel.app/`  
**Verified Production Commit:** `d0162b9fc49fc4ed0a8492d0db6dd1d95699a1a2` (`Deploy SteelCore ERP to production`, `2026-12-17 16:06:34 +0530` / `10:36:34 UTC`)  
**Isolated Hotfix Branch:** `hotfix/emergency-admin-auth` @ commit `8083968`  
**Isolated Worktree Path:** `/Users/aryan/steel-management-system-hotfix`  
**Main Workspace Status:** Untouched (`main` @ `5003da1` + existing uncommitted working tree completely preserved)  
**Preview Deployment Status:** **NOT EXECUTED** (`vercel` / `vc` / `gh` CLIs are not installed in this environment)  
**Production Promotion:** **NOT EXECUTED** (requires explicit approval after preview verification)

---

## 1. Executive Incident Verdict — Was Private Data Accessible Without Authentication?

> **YES — Unauthenticated Admin UI Access & High-Risk Unauthenticated Service-Role Server Action Exposure Confirmed.**

| Layer | Live / Code Finding at `d0162b9` | Private Data Exposed? |
|---|---|---|
| **SSR HTML / RSC Payloads (`/admin/*`)** | Every probed `/admin/*` route returned **`HTTP/2 200`** to anonymous requests, cached publicly on Vercel Edge CDN (`cache-control: public, max-age=0, must-revalidate`, `x-vercel-cache: HIT`). | **No real database rows found in SSR HTML/RSC payloads.** `/admin/quotations`, `/admin/inventory/purchases`, and `/admin/inventory/reports` served **hardcoded sample arrays** (`Metro Infra Constructions`, `Apex Steel & Power Ltd`, `BASELINE_PRODUCTS` totaling `₹ 8,98,100.00`). `/admin/customers`, `/admin/billing`, `/admin/billing/payments`, `/admin/suppliers`, and `/admin/settings` served **client-side loading shells** (`0` records / `Loading ...`). |
| **Server Actions (RLS-Bypassing Backend)** | **CRITICAL:** Multiple admin Server Actions at `d0162b9` **skip `getCurrentStaffSession()` entirely or ignore its return value**, and several directly invoke **`createAdminClient()` (service-role key, bypassing Supabase RLS)**! | **Code-verified exposure if Supabase env vars & service-role key are configured in Production.** Any anonymous caller invoking those Next.js Server Action endpoints directly could read/modify database records, storage metadata, invoices, payments, and WhatsApp logs without authentication (subject only to whether live Production has data and `SUPABASE_SERVICE_ROLE_KEY` set). **No destructive or mutating Server Action requests were executed against Production.** |
| **Backup Cron Route (`/api/cron/backup`)** | `if (cronSecret && authHeader !== ...)` **fails open** when `CRON_SECRET` is unset, on both `GET` and `POST`. | **Potential unauthenticated full DB/storage backup trigger** if `CRON_SECRET` is unset in Production. Not probed with `GET`/`POST` to avoid triggering production side effects. |
| **Edge / CDN Caching** | `/admin` (`age: 676559s` ≈ **7.83 days**) and `/admin/*` (`age: 3505s–676558s`) returned **`cache-control: public, max-age=0, must-revalidate`** and **`x-vercel-cache: HIT`**. | **Confirmed public CDN caching of admin pages.** |

---

## 2. Exact Production Commit Identification

1. **`origin/main` is `6d9f5fa` (`Rebrand project as ForgeFlow ERP`, `2026-12-18 18:10:14 +0530`)**, which changed `<title>` in `app/layout.tsx` and `lib/config/site.ts` to **`ForgeFlow ERP | Steel Distribution & Inventory ERP`**.
2. **Live Production (`https://steelcore-erp-two.vercel.app/`)** returns:
   - `<title>SteelCore Industrial Systems | Steel Management &amp; Inventory ERP</title>` (matches **`d0162b9`**, NOT `6d9f5fa`).
   - `age: 676559` seconds measured at `2026-12-25 06:36:59 UTC` → cached at **`2026-12-17 10:41 UTC` (`16:11 IST`)**, ~4.5 minutes after commit **`d0162b9`** (`2026-12-17 16:06:34 +0530`).
3. **Conclusion:** Vercel Production is deployed from **`d0162b9fc49fc4ed0a8492d0db6dd1d95699a1a2`** (NOT `origin/main` `6d9f5fa`, NOT local `main` `5003da1`).

---

## 3. Live Unauthenticated Route & Caching Probe Results

All probes were read-only `GET` requests without cookies or tokens:

| Route | HTTP | `cache-control` | `x-vercel-cache` | `age` (s) | Bytes | Live Content Observed |
|---|---:|---|---|---:|---:|---|
| `/admin` | 200 | `public, max-age=0, must-revalidate` | `HIT` | 676535 | 33,432 | Admin shell + sidebar |
| `/admin/login` | 200 | `public, max-age=0, must-revalidate` | `HIT` | 5083 | 9,889 | Login form (intended public) |
| `/admin/quotations` | 200 | `public, max-age=0, must-revalidate` | `HIT` | 5107 | 32,518 | Hardcoded sample array (`Metro Infra Constructions`, `QTN-2026-001`..`003`) |
| `/admin/customers` | 200 | `public, max-age=0, must-revalidate` | `HIT` | 5107 | 23,452 | Loading shell (`Total Accounts: 0`, `Loading customer accounts...`) |
| `/admin/billing` | 200 | `public, max-age=0, must-revalidate` | `HIT` | 5108 | 25,757 | Loading shell (`₹ 0`, `Loading invoice records...`) |
| `/admin/billing/payments` | 200 | `public, max-age=0, must-revalidate` | `HIT` | 5108 | 26,180 | Loading shell (`₹ 0.00`, `Loading outstanding ledger...`) |
| `/admin/inventory` | 200 | `public, max-age=0, must-revalidate` | `HIT` | 676558 | 35,423 | Inventory shell |
| `/admin/inventory/products` | 200 | `public, max-age=0, must-revalidate` | `HIT` | 5109 | 27,249 | Products shell |
| `/admin/inventory/purchases` | 200 | `public, max-age=0, must-revalidate` | `HIT` | 3505 | 27,859 | Hardcoded sample array (`Apex Steel & Power Ltd`, `₹ 4,85,000` / `₹ 3,20,000` / `₹ 6,15,000`) |
| `/admin/inventory/movements` | 200 | `public, max-age=0, must-revalidate` | `HIT` | 5110 | 34,912 | Movements shell |
| `/admin/inventory/low-stock` | 200 | `public, max-age=0, must-revalidate` | `HIT` | 5110 | 25,864 | `0 steel profile(s)` empty state (regex hit `7698772355` is a non-PII numeric build/token string, not a phone number) |
| `/admin/inventory/adjust` | 200 | `public, max-age=0, must-revalidate` | `HIT` | 5110 | 21,734 | Adjustment form shell |
| `/admin/inventory/reports` | 200 | `public, max-age=0, must-revalidate` | `HIT` | 3506 | 31,489 | Hardcoded `BASELINE_PRODUCTS` valuation (`₹ 8,98,100.00`, `9,165` units) |
| `/admin/suppliers` | 200 | `public, max-age=0, must-revalidate` | `HIT` | 5111 | 24,503 | Loading shell (`Active Mills: 0`, `Loading suppliers directory...`) |
| `/admin/storage` | 200 | `public, max-age=0, must-revalidate` | `HIT` | 5111 | 32,843 | Storage UI shell (`0 Bytes / 0 Bytes`, `Requires database connection`) |
| `/admin/settings` | 200 | `public, max-age=0, must-revalidate` | `HIT` | 5112 | 20,945 | Loading shell (`Loading system settings...`) |

---

## 4. Root Causes Found at `d0162b9`

1. **Middleware Auth Redirect Commented Out** (`lib/supabase/middleware.ts:67-76`):
   - `if (isProtectedAdminRoute && !user)` redirect block was commented out for "preview / demo mode".
2. **Middleware Fail-Open on Missing Config** (`lib/supabase/middleware.ts:18-20`):
   - `if (!isConfigured) return response;` allowed full unauthenticated access if env vars were missing.
3. **No Active Staff or Role Check in Middleware** (`lib/supabase/middleware.ts`):
   - Even if uncommented, middleware never checked `profiles.is_active` or `user_roles.role`.
4. **No `Cache-Control: private, no-store` on Protected Responses**:
   - Vercel Edge CDN cached `/admin` HTML publicly (`x-vercel-cache: HIT`).
5. **Unauthenticated & RLS-Bypassing Server Actions** (`lib/actions/*.ts`):
   - **No session check + direct `createAdminClient()`:** `payments.ts` (`getInvoicePayments`, `getOutstandingInvoices` literally fell back to `createAdminClient()` when RLS denied the query!), `storage.ts` (`getStorageOverview`, `getFullySettledInvoices`, `getRemainingInvoices`, `scanStorageFiles`), `whatsapp.ts` (`getInvoiceWhatsAppLogs`).
   - **No session check (mutations/reads):** `backup.ts:getBackupDashboardSummary`, `billing.ts` (`getInvoices`, `getInvoiceById`, `getVariantWarehouseStockAction`, `calculateAllocationAction`, `getInvoiceInternalDispatch`), `customers.ts:getCustomers`, `inventory.ts` (`getInventoryDashboardStats`, `getInventoryProducts`, `archiveProduct`, `getSuppliers`), `products.ts` (`getProductCategories`, `deleteCategory`, `getProductsMaster`, `getProductDetails`), `settings.ts:getBusinessSettings`.
   - **Calls `getCurrentStaffSession()` but NEVER rejects `!session`:** `billing.ts` (`createInvoice`, `finalizeDraftInvoiceAction`, `cancelInvoiceAction`), `customers.ts:createCustomer`, `inventory.ts` (`createProduct`, `recordStockMovement`, `createSupplier`, `createPurchaseReceipt`), `products.ts` (`createCategory`, `createProductMaster`, `updateProductMaster`, `archiveProduct`, `createProductVariant`, `updateProductVariant`, `recordOpeningStockForVariant`), `settings.ts:updateBusinessSettings`.
   - **Calls `createAdminClient()` before checking auth:** `whatsapp.ts` (`dispatchWhatsAppInvoice`, `dispatchWhatsAppPaymentReminder`).
   - **Fail-open when `!isSupabaseConfigured()`:** `backup.ts` (`triggerManualBackup`, `triggerRestoreTest`), `storage.ts:cleanUnreferencedFiles`, `payments.ts:recordPayment`.
6. **Fail-Open Cron Endpoint** (`app/api/cron/backup/route.ts`):
   - `if (cronSecret && authHeader !== ...)` bypassed auth whenever `CRON_SECRET` was missing.
7. **Open Redirects**:
   - `app/auth/callback/route.ts` trusted unvalidated `?next=`.
   - `app/admin/login/page.tsx` trusted unvalidated `?redirect=`.
8. **Multi-Role `.maybeSingle()` Hazard** (`lib/auth/session.ts`):
   - Multi-role staff accounts would error/fail authorization under `.maybeSingle()`.
9. **Public Catalog Verified Safe**:
   - `lib/actions/public-catalog.ts` is the only action imported by public pages (`/products`, `/products/[slug]`) and reads only `is_active = true` public catalog records using `createPublicClient()`. It was left untouched.

---

## 5. Minimal Isolated Hotfix Applied (`8083968` on `hotfix/emergency-admin-auth`)

Zero dependencies on migrations `013`–`017`. Zero new npm dependencies. Zero UI redesign. Zero changes to RLS or existing business data.

- **New [lib/auth/hotfix-guard.ts](file:///Users/aryan/steel-management-system-hotfix/lib/auth/hotfix-guard.ts):** Pure, testable policy module defining:
  - `ALLOWED_STAFF_ROLES = ["owner", "admin", "sales_staff", "inventory_staff"]` (exact `d0162b9` enum).
  - `selectHighestAuthorizedRole()` (multi-role safe precedence ordering).
  - `isProtectedAdminPath()`, `isAdminLoginPath()`, `isProtectedApiPath()`, `isCronApiPath()`.
  - `sanitizeRedirectPath()` (blocks `//`, external schemes, backslashes, CRLF).
  - `PROTECTED_CACHE_HEADERS` (`Cache-Control: private, no-store, max-age=0, must-revalidate`, `CDN-Cache-Control: no-store`, `Vercel-CDN-Cache-Control: no-store`, `Pragma: no-cache`, `X-Content-Type-Options: nosniff`).
  - `evaluateAdminAccess()` fail-closed decision engine (`allow` / `redirect_login` / `redirect_admin` / `json_error` with `401`/`403`/`503`).
  - `verifyCronBearerAuth()` (constant-time compare; fails closed with `503` if `CRON_SECRET` is unset, `401` if invalid/missing bearer token).
- **Updated `lib/supabase/middleware.ts`:** Server-validates every request with `supabase.auth.getUser()`, queries `profiles.is_active` and `user_roles.role` using the session client, enforces `evaluateAdminAccess()`, keeps `/admin/login` accessible, returns `401`/`403`/`503` JSON for API/Server Action requests and safe redirects for page requests, fails closed (`503`) if Supabase env vars are missing, and attaches `no-store` headers on every protected/login/API/auth response (including redirects and errors).
- **Updated `lib/auth/session.ts`:** Hardened `getCurrentStaffSession()` (multi-role safe, `is_active === true`, `auth.getUser()`) and added fail-closed `requireStaffSession(allowedRoles)`.
- **Updated ALL 9 admin Server Action files (46/46 exported functions guarded BEFORE any DB call, mock fallback, or `createAdminClient()`):**
  - `backup.ts` (3 functions: `owner`/`admin`)
  - `storage.ts` (5 functions: `owner`/`admin`)
  - `settings.ts` (`getBusinessSettings`: all active staff; `updateBusinessSettings`: `owner`/`admin`)
  - `customers.ts` (2 functions: `owner`/`admin`/`sales_staff`)
  - `billing.ts` (7 functions: `owner`/`admin`/`sales_staff`; `cancelInvoiceAction`: `owner`/`admin`; stock/dispatch reads: all active staff)
  - `payments.ts` (3 functions: `owner`/`admin`/`sales_staff` + **removed RLS-bypassing `createAdminClient()` fallback reads**!)
  - `whatsapp.ts` (4 functions: `owner`/`admin`/`sales_staff`)
  - `inventory.ts` (reads: all active staff; mutations/suppliers/purchases: `owner`/`admin`/`inventory_staff`)
  - `products.ts` (reads: all active staff; mutations/opening stock: `owner`/`admin`/`inventory_staff`)
- **Updated `lib/supabase/server.ts`:** Added browser runtime guard inside `createAdminClient()`.
- **Updated `app/api/cron/backup/route.ts`:** Enforced fail-closed `verifyCronBearerAuth()` + `PROTECTED_CACHE_HEADERS`.
- **Updated `app/auth/callback/route.ts` & `app/auth/signout/route.ts`:** Sanitized `?next=` redirect + `PROTECTED_CACHE_HEADERS`.
- **Updated `app/admin/login/page.tsx`:** Sanitized `?redirect=` + safe messages for `account_inactive` and `unauthorized_role`.
- **Updated `next.config.mjs`:** Added defense-in-depth `no-store` `headers()` for `/admin`, `/admin/:path*`, `/api/:path*`, and `/auth/:path*`.
- **Added `tests/security/emergency-admin-auth.test.ts`:** Automated test suite covering all 8 required scenarios plus source invariants. (`tsconfig.json` excludes `"tests"` for Next build compatibility; zero compiler strictness weakened.)

**Diff stat (`d0162b9..8083968`):** `20 files changed, 1139 insertions(+), 95 deletions(-)`.

---

## 6. Verification Results (Isolated Hotfix Worktree)

| Check | Result | Evidence |
|---|---|---|
| `node --test tests/security/emergency-admin-auth.test.ts` | **PASS** | **9/9 passed** (`67.7ms`) — anonymous admin redirect, anonymous API/action `401` + cron `503`/`401`/`200`, invalid session, inactive user, unauthorized role, authorized roles + multi-role precedence, `/admin/login` + unconfigured fail-closed `503`, open-redirect sanitization + cache headers, source invariants across all 9 action files |
| `tsc --noEmit` | **PASS** | **0 errors** |
| `npm run lint` | **PASS** | `✔ No ESLint warnings or errors` |
| `npm run build` | **PASS** | **Compiled successfully**, **`39/39` static pages generated**, Middleware **`88.6 kB`** |

---

## 7. Preview Deployment & Production Promotion Steps (Pending Operator Action)

Because `vercel`, `vc`, and `gh` CLIs are **not installed** in this environment, the preview hotfix has **not** been pushed or deployed. Run from a machine with GitHub push + Vercel access:

```bash
# 1. Inspect commit before pushing
cd /Users/aryan/steel-management-system-hotfix
git show --stat 8083968

# 2. Push ONLY the isolated emergency branch (creates a Vercel Preview deployment; does NOT touch main or Production)
git push -u origin hotfix/emergency-admin-auth
```

### Mandatory Preview Smoke Tests (Before Approving Production Promotion)
1. `curl -i https://<preview-url>/admin` → expect **`307`** to `/admin/login?redirect=%2Fadmin` and `cache-control: private, no-store, max-age=0, must-revalidate` + `vercel-cdn-cache-control: no-store`.
2. `curl -i https://<preview-url>/admin/customers` → expect **`307`** redirect + `no-store`.
3. `curl -i https://<preview-url>/admin/login` → expect **`200`** + `no-store`.
4. `curl -i -H "Next-Action: fake" -X POST https://<preview-url>/admin/billing` → expect **`401`** JSON + `no-store`.
5. `curl -i https://<preview-url>/api/cron/backup` → expect **`401`** (if `CRON_SECRET` set) or **`503`** (if unset) + `no-store`.
6. Sign in with an **active staff account** → verify `/admin` loads normally, `/admin/login` redirects to `/admin`, and responses carry `private, no-store`.
7. Test an **inactive** or **roleless** account → verify blocked with `account_inactive` / `unauthorized_role`.
8. Check Vercel **Production Environment Variables** (verify `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, and `CRON_SECRET` are set before promoting — otherwise the fail-closed hotfix will safely return `503` on `/admin` and `/api/cron/backup`).
9. **Only after all preview checks pass AND explicit approval is given**, promote the preview deployment to Production in Vercel (and later merge `8083968` forward to `main` so future deploys retain the fix).

---

## 8. Residual Incident Follow-Ups (Post-Containment)
- Confirm in Supabase Auth & Audit Logs whether any unexpected admin logins, `payments`/`invoices`/`products` mutations, or `product-images` bucket deletions occurred between `2026-12-17` and containment.
- Rotate `SUPABASE_SERVICE_ROLE_KEY` and `CRON_SECRET` if production had live business data and public access was active.
- Ensure Production `CRON_SECRET` is configured as a strong secret (≥ 32 random bytes).
- Note: Do **not** deploy the main uncommitted working tree to Production until the P0 items in [STEELCORE_INDEPENDENT_RELEASE_REVIEW.md](file:///Users/aryan/steel-management-system/STEELCORE_INDEPENDENT_RELEASE_REVIEW.md) are resolved.

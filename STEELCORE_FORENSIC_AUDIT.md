# SteelCore ERP — Master Forensic Audit Report

**Audit Date:** 2026-12-25  
**Mode:** STRICTLY READ-ONLY (no source files, migrations, database records, environment variables, or production configuration modified)  
**Repository:** `/Users/aryan/steel-management-system` (`main` @ `6d9f5fa`, clean working tree)  
**Live URL:** `https://steelcore-erp-two.vercel.app/`  
**Live Admin:** `https://steelcore-erp-two.vercel.app/admin`  
**Companion Reports:**
- [STEELCORE_ROUTE_INVENTORY.md](file:///Users/aryan/steel-management-system/STEELCORE_ROUTE_INVENTORY.md)
- [STEELCORE_FEATURE_MATRIX.md](file:///Users/aryan/steel-management-system/STEELCORE_FEATURE_MATRIX.md)
- [STEELCORE_SECURITY_FINDINGS.md](file:///Users/aryan/steel-management-system/STEELCORE_SECURITY_FINDINGS.md)
- [STEELCORE_DATABASE_MAP.md](file:///Users/aryan/steel-management-system/STEELCORE_DATABASE_MAP.md)
- [STEELCORE_UI_UX_AUDIT.md](file:///Users/aryan/steel-management-system/STEELCORE_UI_UX_AUDIT.md)
- [STEELCORE_TEST_BASELINE.md](file:///Users/aryan/steel-management-system/STEELCORE_TEST_BASELINE.md)

---

## 1. Executive Summary

SteelCore ERP (rebranded to **ForgeFlow ERP** on `main` @ `6d9f5fa`, while production still serves an older **SteelCore Industrial Systems** build) is a Next.js 14.2.35 App Router + Supabase ERP for steel trading and distribution. The codebase demonstrates strong architectural intent (PostgreSQL ledger design, multi-warehouse allocation, AES-256-GCM backup engine, WhatsApp templates, RLS policies), **but is NOT production-ready or secure in its current state**.

### Critical Headline Verdict

| Dimension | Status | Top Blocker |
|---|---|---|
| **Authentication & Access Control** | **CRITICAL FAIL** | Admin route redirect commented out in `lib/supabase/middleware.ts:71-78`; **all 14 probed live `/admin/*` routes return HTTP 200 unauthenticated** with `x-vercel-cache: HIT`; `lib/auth/permissions.ts` has **0 imports** across the backend; multiple server actions call `createAdminClient()` with no auth check. |
| **Backup & Cron Security** | **CRITICAL FAIL** | `/api/cron/backup` bypasses auth if `CRON_SECRET` is unset (`app/api/cron/backup/route.ts:20-25`) and **times out (>15s)** on live production. `lib/backup/crypto.ts:12-18` falls back to a hardcoded encryption key. `lib/backup/engine.ts:15,18` queries **non-existent tables** (`inventory_locations`, `purchase_orders`) and silently swallows errors as `[]`. |
| **Database Integrity & Migrations** | **CRITICAL FAIL** | Migration 011 fails (`ERROR: 22P02` — invalid enum `'inventory_manager'`). `uq_stock_movements_idempotency` omits `location_id` (breaks multi-warehouse splits). `is_owner()`/`is_owner_or_admin()` ignore `profiles.is_active`. Anonymous quotation item inserts fail RLS. Migration 012 matches 0 rows on clean deploy. |
| **Data Authenticity & Mock Drift** | **HIGH FAIL** | Quotations, Purchase History, Low Stock, Stock Movements, and Inventory Reports are **100% hardcoded/static** in `app/admin/`. Both public forms simulate submission with `setTimeout(800)`. `lib/actions/billing.ts:266` returns fake `BASELINE_INVOICES` **even when Supabase is connected and returns 0 rows**. |
| **Deployment & Branch Drift** | **HIGH FAIL** | Live production serves older `SteelCore` build (`og:url` = `https://steelcore-erp.example.com`). Remote branch `origin/fix/backup-auth-and-encryption` contains **23 unmerged security/CI commits** not present on `main` or live production. |
| **Performance & Assets** | **HIGH FAIL** | `public/images/` contains **42 MB** of raw, unoptimized photos (incl. 11 MB `angles.jpg`, 6.1 MB `pipes.jpg`, and **GPS EXIF leak** in `services-wholesale.jpg`), served via raw `<img>` tags. `/products` renders dynamically in ~8–20s across regions (`bom1::iad1`). |
| **Type Safety & Build Baseline** | **BLOCKED / FAIL** | `node_modules/` is absent locally (cannot execute `next lint`/`tsc`/`build`). Static inspection found a TypeScript `strict: true` excess-property error in `lib/actions/public-catalog.ts:69-78` and an **infinite recursion bug** in `lib/actions/products.ts:521`. |

---

## 2. Repository & Deployment Drift Audit

### 2.1 Repository Structure Summary
- **Framework:** Next.js `14.2.35` (locked in `package-lock.json`; `package.json` specifies `^14.2.18`), React `18.3.1`, TypeScript `5.9.3` (locked; `^5.6.3`), Tailwind CSS `3.4.19` (locked; `^3.4.15`).
- **Backend / Data:** `@supabase/ssr` `0.12.7`, `@supabase/supabase-js` `2.118.0`.
- **Routes:** 6 public pages, 20 admin pages (+ 1 login + 1 layout = 22 files under `app/admin/`), 1 API route (`/api/cron/backup`), 2 auth routes (`/auth/callback`, `/auth/signout`).
- **Modules:** 10 Server Action files (`lib/actions/*`), 3 auth helpers (`lib/auth/*`), 3 backup engine modules (`lib/backup/*`), 5 Supabase helpers (`lib/supabase/*`), 1 allocation module (`lib/inventory/allocation.ts`), 1 WhatsApp client (`lib/whatsapp/client.ts`), 25 shared UI components (`components/*`).
- **Database:** 12 SQL migrations (`supabase/migrations/20261102000001..20261217000012`), 23 base tables, 7 enums, 2 views, 8 functions, 58 RLS policies, 1 storage bucket (`product-images`).
- **Assets:** 30 files in `public/images/` (15 raster images = ~42 MB; 15 SVGs = 14 unused).
- **Missing Standard Files:** No `vercel.json` (cron job not declared in repo), no `.github/workflows/` on `main`, no `app/loading.tsx`, `app/error.tsx`, `app/global-error.tsx`, `app/not-found.tsx`, `app/sitemap.ts`, `app/robots.ts`, `app/favicon.ico`, or unit/E2E test framework (`jest`/`vitest`/`playwright`).

### 2.2 Critical Git Branch & Live Production Drift (Verified)
- **Local `main` (`6d9f5fa`):** Rebranded to **ForgeFlow ERP** in `package.json`, `README.md`, `lib/config/site.ts`, and `app/layout.tsx`.
- **Live Vercel Production (`steelcore-erp-two.vercel.app`):** Still serves **SteelCore Industrial Systems** (verified via live HTML `<title>`, `og:url: https://steelcore-erp.example.com`, and duplicate title `<title>Products Catalog | SteelCore Industrial Systems | SteelCore Industrial Systems</title>`).
- **Unmerged Remote Branch (`origin/fix/backup-auth-and-encryption`, 23 commits ahead of `main`):** Contains critical fixes **not merged into `main` or deployed**:
  - `fd9f7c4` — fail closed when backup cron secret is missing
  - `ca502c8` — remove hardcoded backup encryption key fallback
  - `5a42d0c`, `97437e5`, `b4a7ddb` — enforce staff role authorization on ERP mutations
  - `1ce4d69`..`71491f0` — require staff authorization for ERP data reads
  - `4d6e4f2`, `74d8d0a`, `bb1dd89`, `4fd9c73` — CI workflows, Dependabot, Node 22 validation
  - `5d85a64` — ignore local backup vault and env files

### 2.3 Three-Way Branding Inconsistency (Verified)
1. **ForgeFlow ERP** — `package.json:2`, `README.md:1,3`, `lib/config/site.ts:2,7-9,13,63`, `app/layout.tsx:24`.
2. **SteelCore Industrial Systems** — `lib/config/site.ts:41-42`, `app/about/page.tsx:22,51`, `app/products/page.tsx:7`, `components/home/about-section.tsx:55`, `components/home/why-choose-us.tsx:61`, `components/ui/demo-notice.tsx:13`, `components/ui/industrial-image.tsx:16`, `app/admin/**`, `lib/actions/settings.ts`, `lib/backup/*`, `lib/whatsapp/client.ts`, `scratch/test_phase5_*.mjs`, and live Vercel deployment.
3. **Sri Jenukal Steel & Hardware (Laggere, Bengaluru)** — All 4 root migration markdown docs (`final-sql-deployment-checklist.md`, `migration-003-error-fix-report.md`, `supabase-pre-migration-review.md`, `supabase-production-migration-review.md`), SQL comments in M06–M10, M12 `WHERE` clauses, and hardcoded location codes `LAG-YARD-A` / `PEE-WH-C` in `lib/inventory/allocation.ts`, `lib/actions/inventory.ts`, and `lib/data/inventory-baseline.ts`.

---

## 3. Reconciliation of the Five Live Inconsistencies

### 3.1 Quotation Records vs. Zero Customers
- **Finding Type:** VERIFIED BUG
- **Evidence:**
  - `app/admin/quotations/page.tsx:41-95` never queries Supabase — it renders a hardcoded React `useState` array of 3 quotations (`QTN-2026-001`, `QTN-2026-002`, `QTN-2026-003`).
  - Live probe confirmed `https://steelcore-erp-two.vercel.app/admin/quotations` returns `QTN-2026-001`, `QTN-2026-002`, `QTN-2026-003` directly in the cached HTTP 200 HTML response.
  - Meanwhile, `app/admin/customers/page.tsx` calls `getCustomers()` (`lib/actions/customers.ts:55`), which queries the live `customers` table (0 rows seeded in migrations).
  - Additionally, at the DB schema level, `quotations.customer_id` is nullable (`M01:279`), so even real runtime quotations could exist with 0 customers.
  - There is no `lib/actions/quotations.ts` file anywhere in the repo.
- **Severity:** High
- **Business Impact:** Sales teams see fictional enquiries with no persistence; negotiations vanish on page refresh; clicking `Bill` passes `?quoteRef=&rate=` which `billing/new/page.tsx` completely ignores.
- **Recommended Fix:** Create `lib/actions/quotations.ts` with staff-authorized CRUD/negotiation/approval/conversion actions backed by `quotations` & `quotation_items`; remove mock `useState` array; wire `billing/new` to read `quoteRef`/`rate` or load from DB `quotation_id`.
- **Verification Test:** Empty `quotations` and `customers` tables → `/admin/quotations` renders an empty state (`0` rows). Submit a real enquiry → appears in `/admin/quotations`, persists across reload, and converts into a draft invoice linked by `quotation_id`.

### 3.2 Product Records vs. Zero Inventory
- **Finding Type:** VERIFIED DESIGN/DATA DISCREPANCY (masked by static admin pages)
- **Evidence:**
  - `supabase/migrations/20261102000003_seed_and_functions.sql:296-335` seeds **5 products and 7 variants** but intentionally seeds **0 `stock_movements`** (fictional opening stock was removed).
  - `lib/actions/products.ts:747-748` and `app/admin/inventory/products/new/page.tsx:545-558` enforce a zero-stock default unless opening stock is explicitly checked.
  - `lib/actions/inventory.ts:429-431` derives `current_stock` from `v_inventory_stock_balances` (`stockMap[v.id] ?? 0`), swallowing view errors silently (`line 413-415`).
  - Conversely, `app/admin/inventory/low-stock/page.tsx:17,22`, `movements/page.tsx:21,24`, and `reports/page.tsx:17` read **static `BASELINE_*` files** — so those pages can display non-zero fake stock while `/admin/inventory` shows `0`.
- **Severity:** High
- **Business Impact:** Conflicting stock numbers across ERP screens destroy operator trust; owners cannot distinguish true zero stock from a failed `v_inventory_stock_balances` query.
- **Recommended Fix:** Surface DB query errors instead of swallowing them; wire `low-stock`, `movements`, and `reports` to live Supabase views/tables; add a guided Opening Stock onboarding step if `stock_movements` is empty.
- **Verification Test:** Verify `SELECT COUNT(*) FROM stock_movements` matches movement rows displayed on `/admin/inventory/movements` and balances across `/admin/inventory`, `/admin/inventory/low-stock`, and `/admin/inventory/reports`.

### 3.3 Zero Invoices and Payment Balances
- **Finding Type:** VERIFIED BUG / SCHEMA CONSTRAINT
- **Evidence:**
  - `invoices`, `invoice_items`, and `payments` have **0 seeded rows** in migrations.
  - `invoices.created_by`, `payments.recorded_by`, and `purchases.created_by` are `UUID NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT` (`M01:257,327,352`). Without an authenticated staff `profiles` row, writes fail (`billing.ts:443`, `inventory.ts:940`, `payments.ts:70-73`).
  - `payments.ts:144` falls back to dummy UUID `"00000000-0000-0000-0000-000000000001"` (fails FK if unauth), and `billing.ts:806` passes literal string `"Admin"` to UUID FK columns on cancel.
  - **Masking bug:** When Supabase is configured and `invoices` returns `0` rows, `lib/actions/billing.ts:266` returns **`BASELINE_INVOICES` (3 fake invoices) with `isConfigured: true`** (`return { invoices: list.length > 0 ? list : BASELINE_INVOICES, isConfigured: true }`)!
  - `app/admin/billing/payments/page.tsx` queries `getOutstandingInvoices()` without that fake fallback, so Payments shows `0` while Billing Invoices shows 3 fake invoices (or both show 0 depending on env/fallback state).
- **Severity:** High
- **Business Impact:** Empty-table fallback fabricates financial records in live mode and causes Billing vs. Payments dashboards to contradict each other.
- **Recommended Fix:** Never fall back to `BASELINE_INVOICES` when Supabase is configured; require authenticated staff `session.userId` (no dummy UUID or `"Admin"` string); show clear empty states on 0 rows.
- **Verification Test:** With 0 rows in `invoices` and `payments`, `/admin/billing` and `/admin/billing/payments` both show 0 records and ₹0.00 balances.

### 3.4 Storage Connection and Backup Configuration
- **Finding Type:** VERIFIED BUG
- **Evidence:**
  - Live probe: `GET https://steelcore-erp-two.vercel.app/api/cron/backup` **timed out after 15 seconds** with 0 bytes received.
  - `app/api/cron/backup/route.ts:20-25` has **no auth enforcement** when `CRON_SECRET` is unset.
  - No `vercel.json` exists in the repo, so the documented "Daily 2:00 AM automated backup" cron schedule is not configured in source control.
  - `lib/backup/engine.ts:15,18` queries **non-existent tables** `"inventory_locations"` (real: `stock_locations`) and `"purchase_orders"` (real: `purchases`), omits `invoice_item_allocations`/`backup_logs`/`backup_alerts`/`backup_execution_locks`, swallows errors into `[]` (`lines 182-191`), and falsely reports `19/19 tables validated`.
  - `lib/backup/r2-client.ts:133,173,206,259` falls back to local `.backup-vault/` on ephemeral serverless disk when R2 env vars (`R2_ACCOUNT_ID`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`) are absent.
  - `app/admin/storage/page.tsx:552,562,1249` displays hardcoded `"Daily Encrypted Archive"`, `"Daily Vault Sync"`, and `"Last test result: Verified Restorable"` even without verified backup history!
  - `lib/actions/storage.ts:171,488` and `lib/backup/engine.ts:318-321` only scan `product-images` bucket under prefix `"products"` (`limit: 1000`, no pagination).
- **Severity:** Critical
- **Business Impact:** False sense of disaster-recovery safety; actual backups silently omit core tables or fail to persist on Vercel serverless disk; unauthenticated cron endpoint enables DoS.
- **Recommended Fix:** Fix table names and error propagation in `lib/backup/engine.ts`; fail closed on missing `CRON_SECRET` and `BACKUP_ENCRYPTION_KEY`; configure `vercel.json` cron; remove misleading hardcoded UI strings in `storage/page.tsx`; enforce R2 config in production.
- **Verification Test:** Calling `/api/cron/backup` without Bearer token returns `401`. Running backup with valid token exports all 23 tables (including `stock_locations`, `purchases`, `invoice_item_allocations`), fails loudly on any table error, uploads encrypted `.enc` archive to R2, and passes decrypt+checksum restore verification.

### 3.5 Public Demo Specifications and Enquiry Simulation
- **Finding Type:** VERIFIED DESIGN / INCOMPLETE IMPLEMENTATION
- **Evidence:**
  - Live homepage probe (`/`): rendered `13` occurrences of `Demo` and `1` occurrence of `simulated` (`components/home/featured-products.tsx:9` always reads static `PRODUCTS_CATALOG.slice(0, 6)` instead of Supabase).
  - Live `/products` probe: rendered `0` occurrences of `Demo Specification` (fetches live seeded Supabase products via `getPublicCatalogProducts()`), but `lib/actions/public-catalog.ts:11-12,49-51,95-96` falls back silently to static demo `PRODUCTS_CATALOG` on error or 0 active rows, and sets broken fallback image `/images/products/placeholder-steel.jpg` (file does not exist).
  - `app/products/[slug]/page.tsx:104` **always** renders `"Demo Specification"` badge regardless of `product.isDemonstration`.
  - Both public forms are 100% simulated: `components/forms/contact-form.tsx:46` and `components/forms/quote-form.tsx:73` execute `await new Promise((resolve) => setTimeout(resolve, 800))` and never hit any backend.
  - `lib/config/site.ts:22-56` marks address, phone (`+91 90000 00000`), WhatsApp (`919000000000`), email (`info@steelcore-erp.com`), timings, and Google Maps pin as `isVerified: false`.
- **Severity:** High
- **Business Impact:** Real customer enquiries submitted on the website are silently discarded; homepage and `/products` catalog diverge; placeholder contact links direct customers to dead/unowned endpoints.
- **Recommended Fix:** Create a rate-limited server action / API endpoint persisting public enquiries to `quotations` + `quotation_items` (fixing M02 RLS first); unify homepage featured products with `getPublicCatalogProducts()`; fix missing placeholder image; gate demo badges properly; replace placeholder contact details before launch.
- **Verification Test:** Submit contact/quote form → verify row inserted in `quotations` and visible in `/admin/quotations` (and remove simulated `setTimeout`).

---

## 4. Business Logic Workflow Audit Summary

| Workflow | End-to-End Status | Critical Defects |
|---|---|---|
| **Purchase → Goods Receipt → Stock Ledger** | Partial / Broken Visibility | `purchases/new` writes `purchases` + `purchase_items` + `stock_movements`, but no separate PO/GRN lifecycle. `purchases/page.tsx` shows 3 hardcoded rows; `movements/page.tsx` shows static `BASELINE_MOVEMENTS`; ignores `?sku=` & `?supplierId=`. |
| **Quotation → Negotiation → Approval → Invoice** | **Disconnected / Mocked** | `quotations/page.tsx` is 100% local `useState` mock data; no backend actions; no approval flow; `?quoteRef=&rate=` ignored by `billing/new/page.tsx`. |
| **Invoice → Payment → Outstanding Balance** | Mostly Wired (Serious Bugs) | Hardcoded 18% GST (`billing.ts:310-316`); ignores `sellingPrice` in favor of `cost * 1.15` (`billing/new:158`); invoice number collisions (`Date.now().slice(-4)`); half-paisa CGST/SGST & unrecorded round-off; unrestricted discounts; non-transactional writes; TOCTOU race conditions on `finalizeDraftInvoiceAction` and `recordPayment`; duplicate `variantId` breaks allocation; `print/page.tsx` always prints CGST/SGST (never IGST) + sidebar + hardcoded bank info. |
| **Warehouse Transfer → Source Deduction → Destination Receipt** | **Not Implemented** | Dashboard labels `/admin/inventory/adjust` as `"Stock Adjustment / Transfer"`, but page locks `locationId` to `BASELINE_LOCATIONS[0].id` with no source/destination selector or `warehouse_transfer` movement type. |
| **Sales Return → Stock Reconciliation** | **Not Implemented** | Only enum `customer_return` exists in DB/filter dropdown; no credit note table, return UI, or invoice-linked reconciliation workflow (only full invoice cancel). |

---

## 5. Performance Audit Summary

1. **42 MB Unoptimized Public Images (VERIFIED):** `public/images/` totals 42 MB (`angles.jpg` 11 MB at 5523×3744, `pipes.jpg` 6.1 MB, `stockyard.jpg` 5.5 MB, `flats.jpg` 4.3 MB, `services-retail.jpg` 3.7 MB, `services-wholesale.jpg` 2.9 MB, `round-bars.jpg` 2.8 MB, `services-bulk.jpg` 2.4 MB, `window-sections.png` 1.4 MB). Raw `<img>` tags in `components/ui/industrial-image.tsx:41` bypass Next.js image optimization, lack `loading="lazy"` / `decoding="async"` / `fetchPriority="high"`, and `.eslintrc.json:4` disables `@next/next/no-img-element`.
2. **Severe Live SSR Latency & Cross-Region Routing (VERIFIED):** Live curl probes showed `/products` took ~7–20s (`x-vercel-cache: MISS`, `x-vercel-id: bom1::iad1::...` — Mumbai edge routing to US-East function, likely far from Supabase region). `/products/angles` returned 404 after ~7s; `/api/cron/backup` timed out >15s.
3. **N+1 / Redundant Queries:** `/products/[slug]` runs **3 full table scans** of `products` + `product_variants` (no React `cache()`, no `.eq("slug", slug)`). `v_warehouse_stock_summary` executes 4 correlated subqueries per row.
4. **Oversized Client Bundles:** All 22 `/admin/**` files are `"use client"`. `components/layout/public-shell.tsx` is `"use client"`, pulling `TopBar`, `Navbar`, `Footer`, `WhatsAppFloat`, `QuoteForm`, and all 419 lines of `lib/data/products.ts` into the client bundle on every public page.
5. **No Caching / Revalidation / Streaming:** Zero `export const revalidate`, zero `loading.tsx`, zero Suspense boundaries on public pages. Middleware executes `await supabase.auth.getUser()` on every public route request.
6. **Web Font Not Loaded:** `Inter` is configured in `tailwind.config.ts:30-39` but never loaded via `next/font/google`.

---

## 6. Prioritized Remediation Roadmap (Post-Audit — Do Not Start Yet)

### P0 — Immediate Security & Production Blockers (Fix Before Any Traffic)
1. Re-enable `/admin/*` auth redirect in `lib/supabase/middleware.ts:71-78` and review/merge security fixes from `origin/fix/backup-auth-and-encryption`.
2. Enforce `getCurrentStaffSession()` + `lib/auth/permissions.ts` RBAC checks in **every** Server Action; remove all `createAdminClient()` fallbacks on RLS `42501`/errors.
3. Fail closed in `app/api/cron/backup/route.ts` (`CRON_SECRET` + `crypto.timingSafeEqual`) and `lib/backup/crypto.ts` (mandatory `BACKUP_ENCRYPTION_KEY`, random salt, `timingSafeEqual`).
4. Fix `supabase/migrations/20261102000011_multi_warehouse_allocation.sql` (`'inventory_manager'` → `'inventory_staff'`, fix `USING (true)` policy, add `DROP POLICY IF EXISTS`) and add `is_active` checks to `is_owner()` / `is_owner_or_admin()`.
5. Lock down `get_database_size()` / `get_table_sizes()` (`SET search_path`, role check, `REVOKE FROM PUBLIC, anon`) and switch views to `security_invoker = true`.
6. Fix open redirect in `app/auth/callback/route.ts`, make `/auth/signout` POST-only, escape PostgREST `.or()` filters, and restrict `product-images` uploads (reject `image/svg+xml`, validate MIME/size/path).
7. Add HTTP security headers (`CSP`, `X-Frame-Options`, `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`) in `next.config.mjs`.

### P1 — Critical Data Integrity, Backup & Core ERP Correctness
8. Fix `lib/backup/engine.ts` table names (`stock_locations`, `purchases`, add `invoice_item_allocations`/backup tables), stop swallowing query errors, and configure `vercel.json` cron.
9. Fix `uq_stock_movements_idempotency` (add `location_id`), `v_warehouse_stock_summary` (include `'allocated'`), `handle_new_user()` race condition (advisory lock), and anonymous `quotation_items` RLS.
10. Fix `lib/actions/products.ts:521` infinite recursion, `lib/actions/public-catalog.ts` TS type mismatch & broken placeholder path, `lib/actions/billing.ts` fake empty-table fallback & `"Admin"` UUID bug.
11. Convert invoice creation, finalization, cancellation, and payment recording into atomic PostgreSQL RPC transactions with row locks, DB-sequence invoice numbers, per-item GST, round-off tracking, and server-side discount limits.
12. Replace mocked Admin modules (`quotations`, `purchases`, `low-stock`, `movements`, `reports`) and simulated public forms (`contact-form`, `quote-form`) with real Supabase queries/actions.

### P2 — Operational Completeness, Performance, UI/UX & Brand Unification
13. Implement Warehouse Transfer and Sales Return / Credit Note workflows.
14. Fix print invoice layout (`print:hidden`, IGST rendering, DB-driven bank details, proper Back link).
15. Compress/optimize the 42 MB `public/images/` set (target <3 MB total, strip EXIF/GPS data, replace low-res hero), switch to `next/image`, co-locate Vercel function region with Supabase, and load `Inter` via `next/font/google`.
16. Unify branding to one chosen identity across repo, migrations, metadata, and live Vercel deployment.
17. Fix duplicate `<title>` suffix, add `robots.ts`/`sitemap.ts`/`not-found.tsx`/`error.tsx`/`loading.tsx`, fix WCAG contrast & modal/form accessibility, and replace `scratch/*.mjs` simulations with automated Vitest + Playwright tests + CI.

---

*End of Master Forensic Audit Report. Stopping after delivering all 7 requested reports. No implementation changes have been made.*

# SteelCore ERP — Stabilization Report

**Date:** 2026-12-25  
**Base Commit:** `main` @ `6d9f5fa`  
**Constraint Adherence:** No UI redesign, no new modules added, existing database migrations and data preserved intact, working code preserved where sound.

---

## 1. Summary of Stabilization Repairs

### A. Centralized Service, Validation, Error & Auth Boundaries (New Shared Core Files)
- [lib/errors.ts](file:///Users/aryan/steel-management-system/lib/errors.ts) — Typed `AppError`, `ActionResult<T>`, `isPostgresError()`, and `toUserMessage()` mapping PostgreSQL error codes (`23505`, `23503`, `42501`, `22P02`) cleanly.
- [lib/validations/schemas.ts](file:///Users/aryan/steel-management-system/lib/validations/schemas.ts) — Pure TypeScript centralized validation & sanitization: `isValidUuid`, `isValidGstin`, `isValidPan`, `isValidEmail`, `isValidPhone` (rejects punctuation-only strings like `"--------"`), `sanitizePostgrestSearch`, `normalizeSafeRedirectPath` (blocks open redirects), `validateStorageFilePath`, `sanitizeImageUrl`, `validateImageUploadMeta` (blocks SVG/HTML & >5 MB uploads), `parseTaxRate` (preserves `0%`), `parseFinitePositiveNumber`, `parseFiniteNonNegativeNumber`.
- [lib/auth/guards.ts](file:///Users/aryan/steel-management-system/lib/auth/guards.ts) — Centralized `authorizeStaffAction()` and `requireStaffAccess()` reusing `getCurrentStaffSession()` and `lib/auth/permissions.ts`. Fails closed when Supabase is configured and session/role is invalid; preserves offline preview behavior when unconfigured.
- [lib/repositories/billing-math.ts](file:///Users/aryan/steel-management-system/lib/repositories/billing-math.ts) — Single isomorphic source of truth for invoice subtotal, discount, proportional per-item GST (preserving `0%`), exact paise CGST/SGST split (`cgst + sgst === totalTaxAmount`), IGST, round-off, and collision-resistant `generateInvoiceNumber()`.

### B. Security & Server-Side Boundary Repairs
- **Middleware (`lib/supabase/middleware.ts`):** Re-enabled `/admin/*` authentication redirect (`isProtectedAdminRoute && !user`), added `Cache-Control: private, no-store` on admin responses, and skipped unnecessary `getUser()` round-trips on public routes lacking a Supabase auth cookie.
- **Auth Routes (`app/auth/callback/route.ts`, `app/auth/signout/route.ts`):** Blocked open redirects via `normalizeSafeRedirectPath()`; removed `GET` signout handler (`POST`-only to prevent CSRF logout).
- **Backup Cron (`app/api/cron/backup/route.ts`):** Fails closed (`401`) when `CRON_SECRET` is unset or mismatched, compares tokens with `crypto.timingSafeEqual()`, and returns sanitized error messages.
- **Backup Crypto (`lib/backup/crypto.ts`):** Removed hardcoded fallback encryption key (enforces `BACKUP_ENCRYPTION_KEY` length ≥ 32) and switched SHA-256 verification to `crypto.timingSafeEqual()`.
- **Backup Engine & R2 Client (`lib/backup/engine.ts`, `lib/backup/r2-client.ts`):**
  - Fixed `CORE_BUSINESS_TABLES` to match all **23** real SQL tables (`stock_locations` instead of `inventory_locations`, `purchases` instead of `purchase_orders`, plus `invoice_item_allocations`, `backup_logs`, `backup_alerts`, `backup_execution_locks`).
  - Moved `createAdminClient()` after `isSupabaseConfigured()` check.
  - Stopped silently swallowing per-table query errors into empty `[]` — backup aborts loudly and records an alert.
  - Checked `deleteFromR2()` return value before deleting `backup_logs` rows.
  - Fixed local `.backup-vault` path encoding (`base64url` with strict `path.resolve` containment — fixes `_`→`/` corruption and traversal), added XML entity decoding, and added `.backup-vault/` to `.gitignore`.
- **Storage Upload & Cleanup (`lib/supabase/storage.ts`, `lib/actions/storage.ts`):** Fixed double extension bug; enforced JPG/PNG/WebP allowlist and 5 MB limit (blocks SVG XSS); required `isOwnerOrAdmin` across all 5 storage actions; validated `products/` prefix & full-path reference check in `cleanUnreferencedFiles()`.
- **HTTP Headers & Config (`next.config.mjs`):** Replaced deprecated `images.domains` with `images.remotePatterns` and added `X-Frame-Options`, `X-Content-Type-Options`, `Referrer-Policy`, and `Permissions-Policy`.

### C. Server Actions, API Contracts, Data Fetching & Transaction Safety
- **`lib/actions/billing.ts`:** Enforced `canManageBilling` / `canCreateStockMovement` guards; removed `createAdminClient()` RLS bypass escalation; removed fake `BASELINE_INVOICES` fallback when Supabase returns 0 rows; used shared `calculateInvoiceTotals()` and `generateInvoiceNumber()`; matched allocations by index (fixes duplicate `variantId`); added compensating invoice-header rollback on item/allocation failure; added atomic `.eq("status", "draft")` transition guard in `finalizeDraftInvoiceAction()` with rollback on allocation failure; fixed `"Admin"` UUID bug and prevented cancelling already-`cancelled` or `paid` invoices.
- **`lib/actions/payments.ts`:** Enforced `canManageBilling` on all 3 actions; removed blind `createAdminClient()` fallback and dummy actor UUID in configured mode; added optimistic concurrency guard (`.eq("paid_amount", currentPaid).eq("status", invoice.status)`) with compensating rollback on payment insert failure to close TOCTOU overpayment races.
- **`lib/actions/inventory.ts`:** Enforced RBAC (`canCreateStockMovement`; `isOwnerOrAdmin` for `allowNegativeStockOverride`); removed `createAdminClient()` escalation; sanitized `.or()` search in `getSuppliers`; stopped swallowing `v_inventory_stock_balances` errors; validated UUIDs, phones, GSTINs, positive quantities/costs.
- **`lib/actions/products.ts`:** Fixed **infinite recursion** in `getProductsMaster()` catch block (`return { products: [], isConfigured: true }`); enforced RBAC across all reads/writes; sanitized `.or()` search; fixed `taxRate || 18.0` to preserve `0%` tax-exempt; persisted `grade` on variants; surfaced `opening_stock` insert errors.
- **`lib/actions/customers.ts`, `settings.ts`, `backup.ts`, `whatsapp.ts`:** Enforced centralized RBAC guards; sanitized `.or()` search in `getCustomers`; validated GSTIN/PAN/email/phone/tax rate; removed `createAdminClient()` calls from `whatsapp.ts` and stopped fabricating fake `"Vikram Sharma"`/`"Kiran Verma"` invoices in configured mode; secured `getBackupDashboardSummary()`.
- **`lib/actions/public-catalog.ts`:** Fixed `ProductItem` contract (`weightEst`, `standardLength`, removed stray excess props); replaced broken `/images/products/placeholder-steel.jpg` with existing `/images/products/pipes.svg`; sanitized `image_url` protocol; wrapped catalog & slug reads in React `cache()` and used direct `.eq("slug", slug)` lookup (eliminates 3× full table scan on `/products/[slug]`).

### D. Broken Routes, Imports, Types & Loading States (Zero UI Redesign)
- `lib/config/site.ts:79` — Fixed dead `/admin/orders` → `/admin/billing`.
- `components/home/services-section.tsx:110` — Fixed `<Link href={svc.href}>` so `#retail`, `#wholesale`, `#bulk` anchors work.
- `components/layout/navbar.tsx` — Fixed weird import `@/lib/../components/ui/button` → `@/components/ui/button` and nested `/products/[slug]` active highlight.
- `components/products/product-catalog-view.tsx` — Synced `selectedCategory` with `initialCategory` prop and computed pill counts from live `catalogList`.
- `components/forms/quote-form.tsx` & `contact-form.tsx` — Reused centralized `isValidEmail`/`isValidPhone`, added `noValidate`, added `noopener,noreferrer` to `window.open`.
- `components/ui/industrial-image.tsx` — Reset `imgSrc`/`failed` state on `src` prop change.
- `components/ui/input.tsx`, `select.tsx`, `textarea.tsx` — Switched to `React.useId()` to prevent duplicate DOM IDs when modals coexist with page forms.
- `components/ui/modal.tsx` — Added `type="button"` on close button and restored prior `document.body.style.overflow`.
- `app/products/[slug]/page.tsx` — Gated `"Demo Specification"` badge on `product.isDemonstration`.
- `app/admin/layout.tsx` — Added `print:hidden` / `print:overflow-visible` so invoices print cleanly; fixed nested breadcrumb matching.
- `app/admin/page.tsx` — Rendered loading indicator and error/retry banner instead of ignoring `loading` state.
- `app/admin/inventory/products/[id]/page.tsx` — Fixed infinite loading state when `product` is `null`.
- `app/admin/billing/page.tsx` — Cleared `whatsAppNotice` when opening a different invoice; included `partially_paid` in `issuedCount`.
- `app/admin/billing/new/page.tsx` — Replaced duplicated inline GST/discount math with shared `calculateInvoiceTotals()`.
- `app/admin/billing/[id]/print/page.tsx` — Rendered IGST cleanly when `igst_amount > 0` instead of always CGST/SGST.

### E. Deferred Database-Side Follow-Up (Preserves Existing Migrations & Data)
Per instructions, applied migrations `001`–`012` were **not** rewritten to avoid altering migration history or risking existing data. Schedule one new additive forward migration to apply:
1. Replace `'inventory_manager'` with `'inventory_staff'` and `USING (true)` with `is_active_staff()` on `invoice_item_allocations` (`M11:39-61`).
2. Add `is_active_staff()` check inside `is_owner()`, `is_owner_or_admin()`, and `current_user_role()` (`M02:48-88`), plus deterministic `ORDER BY` role priority.
3. Add `location_id` to `uq_stock_movements_idempotency` (`M01:383-385`) to support multi-warehouse split deductions.
4. Update `v_warehouse_stock_summary` to include `status = 'allocated'` and set `security_invoker = true` on both views.
5. Lock down `get_database_size()` and `get_table_sizes()` (`SET search_path = pg_catalog, public`, `is_owner_or_admin()`, `REVOKE ALL FROM PUBLIC, anon`).
6. Remove `image/svg+xml` from `storage.buckets` `allowed_mime_types` (`product-images`).
7. Fix anonymous `quotation_items` RLS insert policy and add advisory lock in `handle_new_user()`.

---

## 2. Verification Results

| Check | Command | Status | Result |
|---|---|---|---|
| **ESLint** | `npm run lint` | **PASS** | `✔ No ESLint warnings or errors` |
| **TypeScript** | `npm run typecheck` (`tsc --noEmit`) | **PASS** | `0 errors` across app, lib, and tests |
| **Unit Tests** | `tests/unit/*.test.ts` | **PASS** | **18/18 passed** (validations, billing math, errors/RBAC, backup AES-256-GCM crypto) |
| **Integration Tests** | `tests/integration/contracts.test.ts` | **PASS** | **3/3 passed** (23 SQL tables ↔ `CORE_BUSINESS_TABLES`, route/auth/security contracts, no RLS bypasses) |
| **Production Build** | `npm run build` | **PASS** | Compiled cleanly; `39/39` static pages generated |

*Note:* New tests use Node's built-in `node:test` runner with zero added npm dependencies. `lib/auth/permissions.ts` uses `import type` and `./roles.ts` with `allowImportingTsExtensions: true` + `target: "es2020"` in `tsconfig.json` (with `noEmit: true`) so both `node --test` and `next build` pass cleanly.

---

## 3. Remaining Known Scope Items (Intentionally Not Changed)
Per the strict constraint *"Do not redesign the UI or add new modules"*:
- Mocked/static admin views (`quotations`, `purchases`, `low-stock`, `movements`, `reports`) and simulated public forms (`contact-form`, `quote-form`) were not converted into new ERP modules/APIs.
- Warehouse Transfer and Sales Return / Credit Note modules were not added.
- Brand unification (`ForgeFlow` vs `SteelCore` vs `Sri Jenukal`) and 42 MB image re-compression / `next/image` migration were left out of this stabilization pass.
- Existing unmerged remote branch `origin/fix/backup-auth-and-encryption` remains separate (the critical backup/auth/RBAC fixes are now applied directly on `main`).

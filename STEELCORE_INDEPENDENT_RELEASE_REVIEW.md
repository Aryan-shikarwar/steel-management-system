# SteelCore ERP — Independent Release Review

**Date:** 2026-12-25  
**Base Commit:** `5003da1` (`main`)  
**Scope:** Independent read-only release review of all uncommitted changes since `5003da1` across source control, security, PostgreSQL migrations `013`–`016`, inventory/financial correctness, test quality, performance, and design.  
**Strict Rule Compliance:** Zero code changes, zero migrations applied, zero deployments, zero resets, zero destructive tests executed.

---

## Executive Verdict

# **`NOT SAFE TO DEPLOY`**

Although `npm run lint`, `npm run typecheck`, `npm test` (74/74), and `npm run build` (50/50 routes) pass locally, **independent source-to-SQL verification uncovered multiple P0 runtime-breaking schema/enum mismatches masked by `as any` casts**, a **P0 PostgreSQL single-transaction DDL failure in migration `013`**, **zero wiring of migration `014`'s atomic RPCs in application code**, and **lack of live PostgreSQL/browser verification tooling**.

Do **not** deploy to production — and **fix P0 items before staging promotion** so staging tests are not immediately blocked by SQL errors.

---

## Phase 1 — Source Control Safety

- **Branch / HEAD:** `main` @ `5003da1` (base `6d9f5fa`).
- **Modified tracked files:** **57** files (`+4,147 / -3,106` lines vs `5003da1`). **Deleted tracked files:** **0**.
- **Untracked additions:** New app routes (`/admin/{analytics,approvals,boq,logistics,pricing,traceability}`, `/api/health`, `/boq`, `/calculator`, `/portal`, `/track`), components (`components/admin/`, `components/forms/boq-enquiry-form.tsx`, `components/tools/`), libs (`actions/*`, `analytics/`, `auth/customer-session.ts`, `boq/`, `finance/`, `inventory/{barcode,steel-calculator,units}.ts`, `notifications/`, `pricing/`, `security/`), migrations `013`–`016` + `rollback/`, test suites (`advanced/`, `e2e/`, `integrity/`, `portal/`, `security/`), and **20** `STEELCORE_*.md` reports.
- **Forensic Audit Reports Preserved:** **YES (7/7):** `STEELCORE_FORENSIC_AUDIT.md`, `STEELCORE_ROUTE_INVENTORY.md`, `STEELCORE_FEATURE_MATRIX.md`, `STEELCORE_SECURITY_FINDINGS.md`, `STEELCORE_DATABASE_MAP.md`, `STEELCORE_UI_UX_AUDIT.md`, `STEELCORE_TEST_BASELINE.md`.
- **Accidental / Env Files:** None. No `.env`, `.env.local`, `.backup-vault/`, `.log`, `.tmp`, or `.bak` files exist in the working tree. Git history contains only `.env.example`.
- **Secrets Scan:** Clean. Only hit across the working tree is test fixture `api_key: "sk_live_123"` in [tests/security/owasp-and-business.test.ts](file:///Users/aryan/steel-management-system/tests/security/owasp-and-business.test.ts#L45) for audit-log redaction verification.
- **Local Verification Tooling Missing:** `psql`, `pg_dump`, `docker`, `podman`, `playwright`, `chromium`, `google-chrome`, `vercel`, and `gh` are **not installed** locally.

---

## Complete Findings Register

### P0 — BLOCKERS

#### P0-01: Runtime SQL Column & Enum Mismatches Masked by `as any`
- **Affected Files:**
  - [lib/actions/customer-portal.ts](file:///Users/aryan/steel-management-system/lib/actions/customer-portal.ts#L112), [L159](file:///Users/aryan/steel-management-system/lib/actions/customer-portal.ts#L159), [L197](file:///Users/aryan/steel-management-system/lib/actions/customer-portal.ts#L197), [L271](file:///Users/aryan/steel-management-system/lib/actions/customer-portal.ts#L271), [L346](file:///Users/aryan/steel-management-system/lib/actions/customer-portal.ts#L346)
  - [app/portal/page.tsx](file:///Users/aryan/steel-management-system/app/portal/page.tsx#L349) & [app/portal/invoices/[id]/page.tsx](file:///Users/aryan/steel-management-system/app/portal/invoices/%5Bid%5D/page.tsx#L96)
  - [lib/actions/boq-intelligence.ts](file:///Users/aryan/steel-management-system/lib/actions/boq-intelligence.ts#L122), [L374](file:///Users/aryan/steel-management-system/lib/actions/boq-intelligence.ts#L374), [L380](file:///Users/aryan/steel-management-system/lib/actions/boq-intelligence.ts#L380), [L471](file:///Users/aryan/steel-management-system/lib/actions/boq-intelligence.ts#L471)
  - [lib/actions/traceability.ts](file:///Users/aryan/steel-management-system/lib/actions/traceability.ts#L250), [L417](file:///Users/aryan/steel-management-system/lib/actions/traceability.ts#L417)
  - [lib/actions/search.ts](file:///Users/aryan/steel-management-system/lib/actions/search.ts#L101)
- **Verified Evidence vs Actual SQL (`20261102000001_core_schema.sql` + `005`):**
  1. `invoices` has `issue_date` & `balance_amount` — NOT `invoice_date` or `balance_due`.
  2. `invoice_items` has `total_price` — NOT `taxable_amount`.
  3. `purchase_items` has `ordered_qty` / `received_qty` — NOT `quantity`.
  4. `product_variants` has `selling_price`, `purchase_cost`, `min_reorder_level`, `conversion_factor` — NOT `unit_price`, `cost_price`, `reorder_level`, `current_stock`, `tax_rate`, or `theoretical_weight_per_unit` (`tax_rate` is on `products`; stock balance is in `v_inventory_stock_balances`).
  5. `customers` has `gstin` — NOT `gst_number`.
  6. `stock_movements` has `reference_doc_id` — NOT `reference_id`.
  7. `quotations.status` enum (`quotation_status`) has `draft | submitted | priced | sent_to_customer | accepted | converted_to_invoice | rejected | expired` — `customer-portal.ts:271` inserts **`"new"`** (invalid enum!).
  8. `stock_movements.movement_type` enum (`stock_movement_type`) has `opening_stock | purchase_receipt | sales_deduction | customer_return | supplier_return | damaged_scrap | inventory_adjustment` — `boq-intelligence.ts:380` filters **`["sale", "outward", "dispatch"]`** (invalid enums!).
- **Exact Risk:** Customer portal dashboard, catalog, order placement, quote requests, invoice print view, BOQ upload, reorder AI, analytics, barcode scan lookup, heat trace movements, and global customer search will **fail with PostgreSQL `42703` / `22P02` errors** against the real schema.
- **Required Action:** Align every query and UI field with the real SQL schema/views; regenerate `types/database.types.ts` after staging migration apply and remove `as any` casts.
- **Verification Method:** Run typed Supabase integration tests against a real PostgreSQL staging instance exercising every listed Server Action.

#### P0-02: Migration `013` Single-Transaction Enum Hazard (`ERROR 55P04`)
- **Affected File:** [supabase/migrations/20261225000013_security_hardening_rbac_rls.sql](file:///Users/aryan/steel-management-system/supabase/migrations/20261225000013_security_hardening_rbac_rls.sql#L7-L13), [L261](file:///Users/aryan/steel-management-system/supabase/migrations/20261225000013_security_hardening_rbac_rls.sql#L261)
- **Evidence:** Lines 7–13 execute `ALTER TYPE public.user_role_type ADD VALUE IF NOT EXISTS ...`, and lines 261, 274, 289, 310, 320 immediately cast `ARRAY['super_admin', ...]::public.user_role_type[]` inside `CREATE POLICY` DDL in the same migration file.
- **Exact Risk:** PostgreSQL rejects newly added enum literals used inside the same transaction (`unsafe use of new value "super_admin" of enum type user_role_type`). Migration `013` will abort during single-transaction execution.
- **Required Action:** Split `ALTER TYPE ... ADD VALUE` into its own committed prerequisite migration (`013a_roles_enum.sql`) before creating functions/policies referencing those values (`013b_rbac_rls.sql`).
- **Verification Method:** Execute migrations `001`→`016` on a clean PostgreSQL/Supabase instance with `psql --single-transaction` per file.

#### P0-03: Migration `014` Atomic RPCs Exist in SQL but Are Never Called by App Code
- **Affected Files:** [lib/actions/payments.ts](file:///Users/aryan/steel-management-system/lib/actions/payments.ts), [lib/actions/inventory.ts](file:///Users/aryan/steel-management-system/lib/actions/inventory.ts), [lib/actions/credit-notes.ts](file:///Users/aryan/steel-management-system/lib/actions/credit-notes.ts)
- **Evidence:** `grep -rn "rpc_record_stock_movement\|rpc_transfer_stock\|rpc_record_payment_atomic" lib/ app/` returned **zero matches**.
- **Exact Risk:** Concurrent payments, stock deductions, and warehouse transfers still run non-atomic multi-query JavaScript operations rather than PostgreSQL advisory locks / `SELECT ... FOR UPDATE`. In `credit-notes.ts`, inserting an immutable `issued` credit note before updating invoice/stock leaves unrecoverable partial state if step 2 fails (blocked by `trg_credit_notes_issued_immutable`).
- **Required Action:** Wire `recordPayment()`, `recordStockMovement()`, `transferStock()`, and a new atomic `rpc_issue_credit_note_atomic()` to PostgreSQL RPCs.
- **Verification Method:** Run concurrent multi-connection PostgreSQL integration tests (oversell race, overpayment race, forced mid-transaction failure rollback).

#### P0-04: Live Production Deployment Drift
- **Affected Environment:** `https://steelcore-erp-two.vercel.app/`
- **Evidence:** Prior read-only probe showed an older unpatched build where `/admin/*` returned `HTTP 200` unauthenticated (`x-vercel-cache: HIT`). Local fixes are uncommitted and undeployed.
- **Exact Risk:** Publicly accessible admin routes on the current live URL until redeployed with Supabase env vars and middleware fixes.
- **Required Action:** Fix P0-01..P0-03, commit cleanly, apply migrations `013`–`016` on staging then prod (post-backup), deploy Preview → verify → promote Production.
- **Verification Method:** `curl -I https://<url>/admin` and `/portal` must return `307/302` to login unauthenticated.

---

### P1 — HIGH

#### P1-01: Uncompressed `42 MB` Public Image Assets + GPS EXIF Metadata
- **Affected Files:** `public/images/` (`angles.jpg` **11 MB**, `pipes.jpg` **6.1 MB**, `stockyard.jpg` **5.5 MB**, `flats.jpg` **4.3 MB**, `services-retail.jpg` **3.7 MB**, `services-wholesale.jpg` **2.9 MB** w/ GPS EXIF, `round-bars.jpg` **2.8 MB**, `services-bulk.jpg` **2.4 MB**, `window-sections.png` **1.4 MB**).
- **Exact Risk:** Severe mobile LCP degradation / bandwidth waste and unintended geolocation exposure in `services-wholesale.jpg`.
- **Required Action:** Convert/resize to WebP/AVIF (< 2 MB total) and strip all EXIF metadata.
- **Verification Method:** `du -sh public/images/` < 2 MB + `exiftool` confirms zero GPS tags + Lighthouse CI on staging.

#### P1-02: `lib/auth/session.ts` `.maybeSingle()` Breaks Multi-Role Users
- **Affected File:** [lib/auth/session.ts](file:///Users/aryan/steel-management-system/lib/auth/session.ts#L37-L41)
- **Evidence:** Queries `user_roles` with `.maybeSingle()` and no `ORDER BY` precedence, unlike SQL `public.current_user_role()` which deterministically ranks roles.
- **Exact Risk:** Users holding > 1 role fail with PostgREST `PGRST116` and get denied access (or divergent role precedence between app and RLS).
- **Required Action:** Select all roles (`.select("role")`) and pick the highest-ranked canonical role matching `ROLE_RANK` / SQL precedence.
- **Verification Method:** Multi-role staff session integration test.

#### P1-03: `createAdminClient()` Exported in Non-`"use server"` Helper (`lib/inventory/allocation.ts`)
- **Affected File:** [lib/inventory/allocation.ts](file:///Users/aryan/steel-management-system/lib/inventory/allocation.ts#L119) (5 calls)
- **Exact Risk:** Any future caller importing `allocation.ts` without an auth guard bypasses RLS silently.
- **Required Action:** Add `import "server-only"`, enforce caller authorization, or refactor read queries to `createServerSupabaseClient()`.
- **Verification Method:** Static grep + negative authorization test.

#### P1-04: Live PostgreSQL Execution & RLS Verification Not Possible Locally
- **Evidence:** `psql`, `pg_dump`, `docker`, and `podman` are absent locally.
- **Exact Risk:** Migration syntax, foreign keys, `SECURITY DEFINER` ownership, lock contention, `user_roles` RLS, and `customer_accounts` multi-tenant isolation have **zero runtime Postgres verification** yet.
- **Required Action:** Run migrations `001`–`016` and `pgTAP` multi-user RLS tests on an isolated staging Supabase project before production review.

---

### P2 — MEDIUM

#### P2-01: Missing Rollback Script for Migration `013`
- **Affected Directory:** `supabase/migrations/rollback/` (contains `014`, `015`, `016` only; no `013` rollback).
- **Required Action:** Document forward-only enum behavior and provide policy/function restore script for `013` (pre-migration snapshot remains mandatory).

#### P2-02: Missing `SET search_path = public` on Trigger Function in Migration `015`
- **Affected File:** [supabase/migrations/20261225000015_advanced_distribution_features.sql](file:///Users/aryan/steel-management-system/supabase/migrations/20261225000015_advanced_distribution_features.sql) (`prevent_dispatch_event_mutation()`).
- **Note:** Function is `SECURITY INVOKER` (low hijack risk), but adding `SET search_path = public` matches repository hardening standards.

#### P2-03: Render-Blocking CSS `@import` Google Fonts
- **Affected File:** [app/globals.css](file:///Users/aryan/steel-management-system/app/globals.css#L1)
- **Exact Risk:** `@import url("https://fonts.googleapis.com/...")` adds an external stylesheet chain that can delay FCP/LCP and cause font swap CLS.
- **Required Action:** Migrate `Manrope`, `Inter`, and `Geist Mono` to `next/font/google` (self-hosted build-time fonts with zero external CSP font dependency).

#### P2-04: Test Suite Heavily Relies on Static Text Matching (`readFileSync`)
- **Evidence:** **7 of 13** test files (`28` `readFileSync` calls across `tests/`) verify regex/substring presence rather than live runtime behavior.
- **Missing Tests:** Real PostgreSQL/Supabase integration tests, multi-user RLS cross-tenant tests, real DB rollback & concurrency stress tests, Playwright browser E2E tests, and responsive visual screenshot tests.

#### P2-05: In-Memory Rate Limiter Not Distributed Across Serverless Instances
- **Affected File:** [lib/security/rate-limit.ts](file:///Users/aryan/steel-management-system/lib/security/rate-limit.ts)
- **Required Action:** Back with Upstash Redis / Vercel KV before GA.

#### P2-06: Missing `app/robots.ts`, `app/sitemap.ts`, `vercel.json`, Error Monitoring SDK, & CI Workflow
- **Required Action:** Add SEO routes (disallowing `/admin`, `/portal`, `/api`, `/auth`), Sentry/OTel monitoring, structured JSON log drain, and `.github/workflows/` CI gate.

---

### P3 — LOW

- **P3-01:** `CSP script-src` still allows `'unsafe-inline' 'unsafe-eval'` in [next.config.mjs](file:///Users/aryan/steel-management-system/next.config.mjs) — adopt nonce-based CSP in a future hardening cycle.
- **P3-02:** `MODULE_TYPELESS_PACKAGE_JSON` warning on every `node --test` invocation — add test config / module flag cleanly when ready.
- **P3-03:** `lib/supabase/middleware.ts` bypasses auth redirect when `isConfigured === false` (offline preview mode) — consider failing closed when `NODE_ENV === "production"`.

---

## Phase 4 — Inventory & Financial Math Audit Summary

- **Steel Weight Formulas (`lib/inventory/steel-calculator.ts`):** Pure SI math across 13 profiles (incl. IS 1786 `d²/162.2` TMT rebar, geometry guards, explicit densities, actual-vs-theoretical variance). **Edge cases untested:** non-standard tapered ISMC/ISMB root fillets, galvanized coating thickness ranges, extreme small/large float inputs near IEEE precision limits.
- **Decimal Financial Engine (`lib/finance/decimal.ts`):** Exact BigInt integer-paise arithmetic — zero float math for authoritative INR totals, GST splits (`cgst + sgst + igst === totalTax`), discounts, round-off, credit notes, gross profit.
- **Gap:** Math engine is sound, **but** live server actions (`customer-portal.ts`, `credit-notes.ts`, `payments.ts`, `boq-intelligence.ts`) either pass mismatched SQL column names or bypass atomic PostgreSQL RPCs (see **P0-01**, **P0-03**).

---

## Phase 6 — Performance, Design & Visual Verification Honesty

- **JS Bundle:** Shared First Load JS **87.3 kB**; middleware **87.5 kB**; largest route `/admin/inventory/products/new` **183 kB**.
- **Image Assets:** **42 MB** total in `public/images/` (P1-01).
- **Accessibility (static only):** Skip link present (`app/layout.tsx:51`), `prefers-reduced-motion` present (`app/globals.css:94`), all `<img>` tags include `alt`.
- **Visual Screenshots / CWV:** **NOT VERIFIED.** No browser automation binary (`playwright` / `chromium`) exists locally, so **zero screenshots or Lighthouse/CrUX metrics are claimed**.

---

## Required Sequence to Reach `SAFE FOR STAGING`

1. Fix **P0-01** (align every server action/UI query to real SQL columns & enum literals; eliminate `as any` after type regen).
2. Fix **P0-02** (split `migration 013` `ALTER TYPE ... ADD VALUE` into its own committed prerequisite migration).
3. Fix **P0-03** (wire `payments.ts`, `inventory.ts`, and `credit-notes.ts` to atomic PostgreSQL RPCs).
4. Fix **P1-02** (`lib/auth/session.ts` multi-role deterministic ordering).
5. Compress `public/images/` (< 2 MB, strip GPS EXIF) and deploy **Preview + Staging Supabase** to run `pgTAP` RLS tests, concurrent transaction tests, backup restoration drill, Playwright E2E, and visual/CWV verification.

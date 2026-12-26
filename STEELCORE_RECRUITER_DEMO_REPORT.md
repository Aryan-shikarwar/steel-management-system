# SteelCore ERP — Guided Recruiter Demo & Architecture Showcase Report

**Date:** 2026-12-26  
**Routes:** `/demo` (interactive sandbox) + new **`/architecture`** (verified engineering documentation)  
**Files Added / Updated:**
- Dataset: [lib/demo/dataset.ts](file:///Users/aryan/steel-management-system/lib/demo/dataset.ts)
- Guided Demo: [app/demo/page.tsx](file:///Users/aryan/steel-management-system/app/demo/page.tsx)
- Engineering Showcase: [app/architecture/page.tsx](file:///Users/aryan/steel-management-system/app/architecture/page.tsx)
- Navigation & SEO: [components/layout/footer.tsx](file:///Users/aryan/steel-management-system/components/layout/footer.tsx), [app/sitemap.ts](file:///Users/aryan/steel-management-system/app/sitemap.ts)

---

## 1. Real Bugs & Gaps Fixed

| Issue Found | Fix Applied |
| :--- | :--- |
| Duplicate tab labels on `/demo` (`04 CREATING` / `06 CREATING`, `03 RECORDING` / `07 RECORDING`) | Added explicit `shortLabel` values (`Products`, `Inward`, `Ledger`, `Quote`, `Approval`, `Invoice`, `Payment`, `Transfer`, `Dispatch`, `Audit`) |
| Stale migration claims in `RECRUITER_ARCHITECTURE` (`001–017`, *"wiring into app actions noted as pre-production item"*) | Updated accurately to **`001–018`** (rollback scripts for `013–018`) and documented that P0-03 wired `rpc_record_stock_movement`, `rpc_transfer_stock`, `rpc_record_payment_atomic`, and `rpc_issue_credit_note_atomic` (staging PostgreSQL execution pending) |
| No dedicated Architecture documentation route | Added static Server Component **`/architecture`** (`181 B` JS / `96.2 kB` First Load JS), linked from `/demo`, `Footer`, and `sitemap.xml` |

---

## 2. Isolated Fictional Demo Data (`lib/demo/dataset.ts`)

Strictly in-memory, read-only fictional records prefixed `DM-*` / `(Demo)` / `(Fictional)` — **never imported by production server actions and never written to Supabase**:
- `DEMO_PRODUCTS` (5 SKUs), `DEMO_WAREHOUSES` (3 yards), `DEMO_PURCHASES` (2 POs), `DEMO_SUPPLIERS` (2 mills), `DEMO_CUSTOMERS` (2 accounts with fictional GSTINs), `DEMO_MOVEMENTS` (3 entries), `DEMO_QUOTATIONS` (2 quotes), `DEMO_INVOICES` (2 GST invoices), `DEMO_PAYMENTS` (1 RTGS receipt), `DEMO_BATCHES` (2 heat lots), `DEMO_DISPATCHES` (2 manifests), and `DEMO_AUDIT_LOGS` (4 redacted events).

---

## 3. Demo Security Guarantees

- **Zero anonymous super-admin account.**
- **Authorization is NOT disabled** anywhere in `/admin/**` or `/portal/**`.
- **Zero database writes** from `/demo` — completely isolated read-only sandbox with interactive `CANONICAL_ROLE_PERMISSIONS` RBAC explorer backed directly by `lib/auth/roles.ts`.

---

## 4. Verification Results (`2026-12-26`)

| Gate | Result |
| :--- | :--- |
| **`npm run lint`** | **PASS** — 0 warnings, 0 errors |
| **`npm run typecheck`** | **PASS** — `tsc --noEmit` exit `0` |
| **`npm test`** | **PASS** — **`124 pass / 0 fail / 2 skipped`** (`383ms`, 126 total) |
| **`npm run build`** | **PASS** — **`55/55`** static/SSG routes compiled (`/architecture` **`181 B`** / `96.2 kB` First Load JS; `/demo` `7.31 kB` / `113 kB`; shared `87.3 kB`) |
| **`npm run test:e2e`** | **PASS** — **`12/12 passed`** (`5.5s`, desktop + mobile, zero console errors/overflow) |

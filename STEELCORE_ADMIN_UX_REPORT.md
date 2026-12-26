# SteelCore ERP — Admin Portal UX Report

**Date:** 2026-12-26  
**Design Identity:** Industrial Modernism (`#F2F0E9` Warm Mineral · `#FCFBF7` Paper · `#252923` Ink · `#354B40` Forest · `#B85C3C` / `#8E4126` Oxide · `#DCD9D0` Concrete)  
**Scope:** Admin shell, shared navigation/command/notification/table primitives, operational dashboard, and all 21 admin module routes. Zero backend, RBAC, or database behavior changed.

---

## 1. Admin Shell & Shared Primitives Upgraded

| Component | File | Upgrades Applied |
| :--- | :--- | :--- |
| **Admin Shell & Sidebar** | [app/admin/layout.tsx](file:///Users/aryan/steel-management-system/app/admin/layout.tsx) | Canonical `ink`/`paper`/`forest`/`oxide`/`concrete` styling; collapsible sidebar persisted in `localStorage`; mobile drawer (`Escape` + backdrop); **all 21 module routes exposed** across 3 clear groups (`Inventory & Yards`, `Commercial & Billing`, `Reports & System`); `<Breadcrumbs />` primitive; **`Create` contextual action menu** (`New Product`, `New Purchase Order`, `Record Stock Movement`, `New Tax Invoice`); **Staff Account dropdown menu** (`Settings`, `Storage & Backups`, `Public Website`, `Sign Out`); `max-w-[1440px]` workspace container; zero backdrop blur or heavy drop shadows. |
| **Command Palette (`⌘K`)** | [components/admin/command-palette.tsx](file:///Users/aryan/steel-management-system/components/admin/command-palette.tsx) | Added quick jumps to `Purchases & GRNs`, `Stock Movements Ledger`, `Low Stock Alerts`, `Inventory Reports`, and `Operations Suite`; renamed `Analytics, Profit & Reorder AI` → `Valuation, Margins & Reorder`; preserved RBAC-filtered live entity search. |
| **Notification Center** | [components/admin/notification-center.tsx](file:///Users/aryan/steel-management-system/components/admin/notification-center.tsx) | Updated stale `"migrations 013 & 014"` notice → **`Pending Migrations (013–018)`**; migrated to semantic `status-success` / `status-warning` / `status-info` tokens and flat Paper/Ink/Concrete chrome. |
| **DataTable Primitive** | [components/admin/data-table.tsx](file:///Users/aryan/steel-management-system/components/admin/data-table.tsx) | Verified full enterprise capability set: search filter, sortable columns, column visibility toggle, RBAC-gated CSV export (`canExport`) with spreadsheet formula-injection neutralization, bulk-selection bar with explicit inline confirmation, pagination, `IBM Plex Mono` `tabular-nums` alignment, loading & empty states. |
| **Billing Print View** | [app/admin/billing/[id]/print/page.tsx](file:///Users/aryan/steel-management-system/app/admin/billing/[id]/print/page.tsx) | Removed `shadow-md` drop shadows in favor of flat `bg-paper border-concrete` print-clean sheets. |

---

## 2. Operational Dashboard (`/admin`)

Updated [app/admin/page.tsx](file:///Users/aryan/steel-management-system/app/admin/page.tsx) — **real database values only, zero mock KPIs**:

- **11 Operational Metrics:** Inventory Valuation, Physical Stock, Available Stock, Reserved Stock, Low-Stock Items, Pending Purchases, Quotations Awaiting Approval, Orders Awaiting Fulfilment, Outstanding Invoices, Payments Received, and Recent Stock Movements (`DataTable` with `7d`/`30d`/`90d`/`all` period filter and CSV export).
- **Warehouse Distribution Bars:** Physical vs. Available balances grouped by warehouse location code with honest empty state when zero balances exist.
- **New Real-Data Inward vs. Outward Flow Summary:** Renders proportional Forest (`Inward Volume`) vs. Oxide (`Outward Volume`) bars strictly when `movementRows.length > 0` for the selected period — hidden automatically when no movements exist so zero placeholder charts appear.

---

## 3. Complete 21-Module Route Inventory

Every module inherits the unified Industrial Modernism shell, typography (`Archivo` / `IBM Plex Sans` / `IBM Plex Mono`), and Tailwind token aliases (`tailwind.config.ts`). Zero mock arrays or fake success messages were introduced.

| # | Module | Route | Nav Group | Copy / Visual Status |
| :-: | :--- | :--- | :--- | :--- |
| 1 | Dashboard | `/admin` | Inventory & Yards | **Upgraded** — 11 real KPIs + warehouse bars + period-scoped flow summary + `DataTable` |
| 2 | Products & SKUs | `/admin/inventory/products` (+ `/new`, `/[id]`) | Inventory & Yards | **Exposed in sidebar** + alias-tokenized |
| 3 | Inventory Balances | `/admin/inventory` (+ `/adjust`) | Inventory & Yards | **Exposed in sidebar** + alias-tokenized |
| 4 | Purchases (GRN) | `/admin/inventory/purchases` (+ `/new`) | Inventory & Yards | **Added to sidebar & `⌘K`** |
| 5 | Stock Movements | `/admin/inventory/movements` | Inventory & Yards | **Added to sidebar & `⌘K`** |
| 6 | Low Stock Alerts | `/admin/inventory/low-stock` | Inventory & Yards | **Added to sidebar & `⌘K`** |
| 7 | Inventory Reports | `/admin/inventory/reports` | Inventory & Yards | **Added to sidebar & `⌘K`** |
| 8 | Quotations | `/admin/quotations` | Commercial & Billing | **Verified** + alias-tokenized |
| 9 | Customers | `/admin/customers` | Commercial & Billing | **Verified** + alias-tokenized |
| 10 | Invoices & Billing | `/admin/billing` (+ `/new`, `/[id]/print`) | Commercial & Billing | **Print shadows flattened** + alias-tokenized |
| 11 | Payments & AR | `/admin/billing/payments` | Commercial & Billing | **Verified** + alias-tokenized |
| 12 | Suppliers & Mills | `/admin/suppliers` | Inventory & Yards | **Verified** + alias-tokenized |
| 13 | Warehouses / Ops | `/admin/operations` | Inventory & Yards | **Added to `⌘K`** + in sidebar |
| 14 | Storage & Backups | `/admin/storage` | Reports & System | **Copy tightened** + alias-tokenized |
| 15 | Traceability & MTC | `/admin/traceability` | Inventory & Yards | **Copy tightened** (`Heat Numbers`, `Mill Test Certificates`) |
| 16 | Dynamic Pricing | `/admin/pricing` | Commercial & Billing | **Verified** + alias-tokenized |
| 17 | Approvals Queue | `/admin/approvals` | Commercial & Billing | **Verified** + alias-tokenized |
| 18 | BOQ Verification | `/admin/boq` | Commercial & Billing | **Copy tightened** + alias-tokenized |
| 19 | Fleet & Dispatch | `/admin/logistics` | Inventory & Yards | **Copy tightened** (`Dispatch & Fleet`) |
| 20 | Valuation & Reorder | `/admin/analytics` | Reports & System | **Renamed** (`AI` removed) + advisory-only copy |
| 21 | Organization Settings | `/admin/settings` | Reports & System | **Copy tightened** + alias-tokenized |

---

## 4. Verification Results & Testing Limitations

| Check | Result |
| :--- | :--- |
| **`npm run lint`** | **PASS** — 0 warnings, 0 errors |
| **`npm run typecheck`** | **PASS** — `tsc --noEmit` exit `0` |
| **`npm test`** | **PASS** — `95 pass / 0 fail / 2 skipped` (`334ms`) |
| **`npm run build`** | **PASS** — `54/54` static/SSG routes compiled (`/admin` `9.49 kB` / `113 kB` First Load JS; shared `87.3 kB`) |

### Honest Testing & Visual Audit Limitations
1. **Unauthenticated local runtime:** Because staging Supabase credentials are not configured locally, middleware correctly fails closed on `/admin/**` (returns `503` + `Cache-Control: private, no-store`). **Authenticated browser screenshots of the 21 live admin screens could NOT be captured locally** — they must be visually inspected against a seeded staging Supabase deployment with staff test accounts.
2. **Per-file raw `slate-*` cleanup backlog:** Legacy sub-pages (notably `app/admin/storage/page.tsx` with 168 hits, `app/admin/billing/new/page.tsx` with 110 hits, `app/admin/billing/page.tsx` with 93 hits) still carry direct Tailwind `slate-*`/`bg-white` classes that coexist alongside mapped semantic aliases (`graphite`, `steelblue`, `copper`, `mist`, `steel-navy`). Migrating those individual JSX class strings to canonical `paper`/`mineral`/`concrete`/`ink` tokens is a pure aesthetic follow-up that should be verified visually against a live seeded staging DB.

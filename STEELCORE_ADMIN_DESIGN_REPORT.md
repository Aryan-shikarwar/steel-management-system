# SteelCore ERP — Enterprise Admin Experience Design Report

**Date:** 2026-12-25  
**Design Direction:** Calm, warm-neutral industrial operations software — Warm Mineral (`#F2F0E9`), Chalk Surface (`#FBFAF6`), Cast-Iron Ink (`#252722`), restrained Foundry Pine (`#354B40`), Limestone Rules (`#D9D6CD`), and crisp tabular monospaced figures (`IBM Plex Mono`). Zero dark rainbow KPI card soup, zero manufactured statistics.

---

## 1. Admin Shell ([app/admin/layout.tsx](file:///Users/aryan/steel-management-system/app/admin/layout.tsx))
- **Collapsible Navigation Sidebar:** `w-64 ↔ w-[72px]` persisted in `localStorage`, organized into 3 clean groups: **Operations**, **Commercial**, and **Intelligence & System**.
- **Global Live Search (`⌘K`):** Debounced RBAC-filtered cross-entity search across SKUs, heat batches, dispatches, customers, invoices, and quotations.
- **Live Breadcrumbs:** Header displays dynamic `Operations / <Group> / <Module>` trail above the bold condensed module title.
- **User & Role Display / Controls:** Active authenticated user email, global sign-out, notification center, optional dark mode toggle, responsive mobile drawer with backdrop & `Escape` close.
- **Consistent Submenu Inheritance:** Every existing and new `/admin/*` route inherits the Warm Mineral / Foundry Pine / Cast-Iron palette through mapped semantic Tailwind tokens (`bg-mist`, `bg-graphite`, `bg-steelblue`, `bg-copper`, `border-mist-border`) without breaking permissions or workflows.

---

## 2. Executive Operations Dashboard ([app/admin/page.tsx](file:///Users/aryan/steel-management-system/app/admin/page.tsx))
Rebuilt as two calm hairline-ruled operational strips + one meaningful warehouse bar chart + interactive movement history table covering **all 11 requested metrics** from live server actions only:

1. **Inventory valuation** (`getInventoryDashboardStats()`)
2. **Physical stock** (summed across active yards)
3. **Available stock** (unreserved ledger balance)
4. **Reserved stock** (`physical − available`)
5. **Low / out-of-stock alerts** (`lowStockCount + outOfStockCount`, linked to `/admin/inventory/low-stock`)
6. **Pending purchase orders** (`getPurchases()`, non-received/non-cancelled)
7. **Pending quotations** (`getQuotations()`, draft/submitted/priced)
8. **Orders awaiting fulfilment** (`getDispatches()`, draft/loading)
9. **Outstanding invoices** (`getOutstandingInvoices()`, exact INR sum)
10. **Payments received (open invoices)** (`getOutstandingInvoices()`, partial settlements)
11. **Stock movement history** (filtered by period selector `7d / 30d / 90d / All`, inside upgraded `DataTable`)

- **Honest Empty States:** When zero records exist (e.g., empty warehouse distribution or no movements in the selected period), the UI explains why and provides a direct action button (e.g., **Record First Stock Movement**), never unexplained `--` placeholders or fabricated numbers.

---

## 3. Enterprise DataTable ([components/admin/data-table.tsx](file:///Users/aryan/steel-management-system/components/admin/data-table.tsx))
Upgraded with full enterprise table controls:
- **Consistent Alignment & Formatting:** Right-aligned numeric/currency columns with `IBM Plex Mono` `tabular-nums`.
- **Search & Filter Slot:** Built-in search input + extensible `filterSlot`.
- **Sorting & Pagination:** Column-level sort toggle (`asc`/`desc`) and paged navigation.
- **Column Visibility Selector:** Interactive **Columns** popover allowing operators to show/hide optional columns (`defaultHidden` supported).
- **Permission-Gated CSV Export:** Controlled by `canExport` prop with formula-injection neutralization (`=`, `+`, `-`, `@` prefixed with `'`).
- **Bulk Actions with Explicit Confirmation:** Row checkboxes, selection bar, and mandatory two-step confirmation bar before executing destructive/batch operations.
- **Actionable Empty States:** `emptyTitle`, `emptyMessage`, and `emptyAction` CTA slot.

---

## 4. Verification Results
- `npm run lint`: PASS (`0` warnings, `0` errors)
- `npm run typecheck`: PASS (`0` errors)
- `npm test`: PASS (**74/74 passed** across 17 suites)
- `npm run build`: PASS (confirmed in final build output)

> **Honest Note:** Live visual verification across `375px`/`768px`/`1440px` requires a Playwright/Chromium browser runner (not installed locally).

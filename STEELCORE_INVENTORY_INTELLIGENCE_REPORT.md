# SteelCore ERP — Inventory Health & Aging Intelligence Report

**Date:** 2026-12-26  
**Module:** Extended existing Inventory Aging Engine (zero duplicate tables or routes)  
**Files Updated / Added:**
- Engine: [lib/operations/inventory-aging.ts](file:///Users/aryan/steel-management-system/lib/operations/inventory-aging.ts)
- Unit Tests: [tests/operations/inventory-aging.test.ts](file:///Users/aryan/steel-management-system/tests/operations/inventory-aging.test.ts) (5 new tests)

---

## 1. Real Bugs Caught & Fixed

| Bug Found | Fix Applied |
| :--- | :--- |
| `warehouse_transfer` negative movements counted as sales consumption | Added strict `CONSUMPTION_TYPES` allowlist (`sales_deduction`, `sale`, `outward`, `dispatch`) — transfers no longer distort velocity or DOH |
| `customer_return` positive movements reset receipt aging clock | Added strict `RECEIPT_TYPES` allowlist (`opening_stock`, `purchase_receipt`, `inward`) — returns and transfer-ins no longer make old stock appear new |
| Missing `reservedStock`, `availableStock`, `avgDailyConsumption`, `daysOfInventoryOnHand` (DOH) | Added exact metrics computed from real movements and reservations |
| Negative or zero `unitCost` silently produced misleading figures | Added explicit `valuationWarning` flags while excluding negative costs from `BigInt` paise totals |

---

## 2. Capabilities & Transparent Formulas

- **Configurable Aging Buckets (`AgingThresholds`):** Default `0-30d`, `31-60d`, `61-90d`, `91-180d`, `180d+`, plus explicit **`no_movements`** when receipt history is unavailable (**never infers aging from aggregate balances**).
- **Exact Financial Valuation:** Uses `BigInt` integer paise (`divRoundHalfUp(parseScaled(physical, 3) * toPaise(safeUnitCost), 1000n)`).
- **Aggregations (`summarizeInventoryIntelligence()`):** Material carrying value by **aging bucket**, **warehouse**, and **product category**, plus `dormantValuePaise`, `excessValuePaise`, and `reorderCandidateCount`.
- **Advisory-Only Rationale:** Every row includes a plain-English `recommendation` explaining the formula trigger (`DOH > 120d`, `physical > 5 × reorderLevel`, `no sales in 90d`, etc.). **Never automatically purchases or disposes of stock.**

---

## 3. Verification Results & Limitations (`2026-12-26`)

| Gate | Result |
| :--- | :--- |
| **`npm run lint`** | **PASS** — 0 warnings, 0 errors |
| **`npm run typecheck`** | **PASS** — `tsc --noEmit` exit `0` |
| **`npm test`** | **PASS** — **`124 pass / 0 fail / 2 skipped`** (126 total, including all 5 new inventory aging tests covering transfers, returns, missing movement history, intermittent sales/DOH, negative/zero valuation warnings, and multiple receipt batches) |
| **`npm run build`** | **PASS** — `54/54` static/SSG routes compiled (shared First Load JS `87.3 kB`) |

> **Honest Integration Note:** Live batch-level aging queries against populated `stock_movements` and `v_inventory_stock_balances` require a staging PostgreSQL instance with migrations `001`–`018` applied.

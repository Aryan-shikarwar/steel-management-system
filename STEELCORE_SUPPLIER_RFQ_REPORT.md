# SteelCore ERP — Supplier RFQ & Comparative Statement Report

**Date:** 2026-12-26  
**Module:** Extended existing Supplier Comparison / RFQ module (zero duplicate supplier or purchase-order systems)  
**Files Updated / Added:**
- Engine: [lib/operations/supplier-comparison.ts](file:///Users/aryan/steel-management-system/lib/operations/supplier-comparison.ts)
- Server Action: [lib/actions/operations.ts](file:///Users/aryan/steel-management-system/lib/actions/operations.ts) (`awardSupplierQuote`)
- Unit Tests: [tests/operations/supplier-comparison.test.ts](file:///Users/aryan/steel-management-system/tests/operations/supplier-comparison.test.ts) (3 new tests)

---

## 1. Exact Decimal Landed-Cost & Compatibility Engine

Extended [lib/operations/supplier-comparison.ts](file:///Users/aryan/steel-management-system/lib/operations/supplier-comparison.ts) using exact `BigInt` integer paise (`lib/finance/decimal.ts`) — zero floating-point arithmetic:

- **Cost components:** `baseCost` + `GST` (`0–28%`) + `transportCost` + `loadingCost` + **`insuranceCost`** + **`otherAuthorizedCost`**.
- **Per-unit landed cost:** Computes exact `landedCostPerUnitPaise` and `landedCostPerUnitFormatted` across `kg`, `tonne`, `piece`, `length`, or custom pricing units.
- **Explicit incompatibility & partial-availability flags:**
  - `Grade mismatch` (e.g., `E350` vs. `E250`)
  - `Spec mismatch`
  - `Unit mismatch` (e.g., `kg` vs. `tonne`)
  - `Partial availability` (`offered < requested`)
  - `Technical non-compliance flagged` (non-compliant quotes **never outrank compliant offers**)
- **New `buildComparativeStatement()`:** Separates compliant vs. incompatible quotes and computes exact `BigInt` `lowestCompliantLandedPaise` and `spreadVsHighestPaise`.
- **Validation:** Rejects non-positive quantities, negative cost components, and out-of-range GST percentages.

---

## 2. Concurrency & Separation-of-Duties Fix in `awardSupplierQuote()`

Auditing [lib/actions/operations.ts](file:///Users/aryan/steel-management-system/lib/actions/operations.ts) surfaced a real race condition where two concurrent managers could both overwrite `purchase_rfqs.selected_quote_id` without checking prior status. Fixed cleanly:

1. **RBAC gate:** Preserved `canApproveLargeStockAdjustment` check (`Manager`, `Inventory Manager`, `Owner`, `Super Admin` only).
2. **Separation of Duties:** Rejects self-approval (`rfqRow.created_by === auth.session.userId`).
3. **Atomic status guard:** Filters `UPDATE ... WHERE id = rfqId AND status = 'open'`; returns `"Concurrent approval detected — this RFQ was already awarded."` if another session won the race.
4. **Audit trail:** Records optional `selectionRationale` inside `audit_logs` (`supplier_rfq.awarded`). Preserves all submitted supplier quotes and revisions without deleting prior entries.

---

## 3. Existing Procurement Integration

- Uses existing `purchase_rfqs`, `supplier_rfq_quotes` (migration `20261225000018_advanced_operations_suite.sql`), `suppliers`, and `purchase_orders` tables — zero duplicate procurement schemas.
- UI rendered in the **Supplier RFQs** tab of [app/admin/operations/page.tsx](file:///Users/aryan/steel-management-system/app/admin/operations/page.tsx).

---

## 4. Verification Results & Limitations (`2026-12-26`)

| Gate | Result |
| :--- | :--- |
| **`npm run lint`** | **PASS** — 0 warnings, 0 errors |
| **`npm run typecheck`** | **PASS** — `tsc --noEmit` exit `0` |
| **`npm test`** | **PASS** — **`111 pass / 0 fail / 2 skipped`** (113 total, including all 3 new RFQ tests covering exact BigInt landed cost incl. insurance/other costs, grade/spec/unit mismatch & partial-availability flags, and negative-cost/GST validation) |
| **`npm run build`** | **PASS** — `54/54` static/SSG routes compiled (`/admin/operations` `10.3 kB` / `105 kB` First Load JS; shared `87.3 kB`) |

> **Honest Concurrency Note:** Multi-session database concurrency tests against `awardSupplierQuote()` and live PO creation require a staging PostgreSQL instance with migration `018` applied and could **not** be executed locally.

# SteelCore ERP — Weighbridge & Material Reconciliation Report

**Date:** 2026-12-26  
**Module:** Extended existing Weighbridge Reconciliation module (zero duplicate tables, actions, or routes)  
**Files Updated / Added:**
- Engine: [lib/operations/weighbridge.ts](file:///Users/aryan/steel-management-system/lib/operations/weighbridge.ts)
- Server Action: [lib/actions/operations.ts](file:///Users/aryan/steel-management-system/lib/actions/operations.ts) (`recordWeighbridgeTicket`)
- Workspace UI: [app/admin/operations/page.tsx](file:///Users/aryan/steel-management-system/app/admin/operations/page.tsx) (Weighbridge tab)
- Unit Tests: [tests/operations/weighbridge.test.ts](file:///Users/aryan/steel-management-system/tests/operations/weighbridge.test.ts) (6 new tests)

---

## 1. Engine Capabilities Implemented

| Function | Purpose |
| :--- | :--- |
| **`evaluateWeighbridgeTicket()`** | Computes exact `Net = Gross − Tare` (rounded to `0.001 kg`), rejects non-positive/zero/negative net weight (`tare >= gross`) and out-of-range tolerance (`0–25%`), and flags exceptions for review. |
| **`evaluateTwoPassWeighment()`** | Supports first-pass / second-pass capture in either order (loaded-first for inward or empty-first for outward) while rejecting impossible gross/tare order. |
| **`assertAndNormalizeWeighmentUnits()`** | Enforces unit consistency across gross, tare, and expected readings (`kg` or `tonne`); rejects mismatches unless `allowUnitConversion: true` is explicitly passed. |
| **`reconcileThreeWayWeighment()`** | Reconciles **PO qty vs. Supplier Invoice qty vs. Actual Weighbridge Weight** (inward) or **Expected Dispatch vs. Actual Dispatched Weight** (outward), returning per-pair variances, flags, and `requiresApproval`. |
| **`buildWeighbridgeDuplicateKey()`** | Computes deterministic normalized duplicate key (`plate | ref | gross | tare | UTC day`) to detect duplicate slip submissions. |
| **`evaluateReweighment()`** | Computes delta (`kg` & `%`) against an immutable original ticket (`preservesOriginalRecord: true`) — never overwrites historical readings. |

---

## 2. Server-Side Guards & Audit Integrity

Updated `recordWeighbridgeTicket()` in [lib/actions/operations.ts](file:///Users/aryan/steel-management-system/lib/actions/operations.ts):
- Requires authenticated staff with `canCreateStockMovement` permission (`authorizeStaffAction`).
- Validates vehicle registration format (`isValidIndianPlate`) and supporting document path (`isSafeDocPath`).
- Normalizes and checks unit consistency (`assertAndNormalizeWeighmentUnits`) and runs 3-way reconciliation (`reconcileThreeWayWeighment`).
- **Duplicate ticket guard:** Queries same-day rows on `weighbridge_tickets` matching the vehicle plate and rejects duplicate normalized fingerprints (`"Duplicate weighbridge ticket detected..."`).
- **Zero silent stock mutation:** Logging or evaluating a weighbridge reading **never creates a stock movement or overwrites inventory balances** — stock updates occur only through approved atomic ledger RPCs (`rpc_record_stock_movement`).
- **No fabricated measurements:** No synthetic weighbridge readings were inserted anywhere.

---

## 3. Operations Workspace UI ([app/admin/operations/page.tsx](file:///Users/aryan/steel-management-system/app/admin/operations/page.tsx))

Added a **Read-Only Weighbridge & 3-Way Reconciliation Check** form above the saved tickets table:
- Direction toggle (`Purchase Inward (PO + Invoice)` vs. `Customer Dispatch (Outward)`)
- Weight unit selector (`kg` or `Metric Tonnes`)
- Gross, Tare, Expected PO/Dispatch, optional Supplier Invoice weight, and configurable Discrepancy Tolerance (`%`)
- Live 4-tile readout: **Net Weight (`Gross − Tare`)**, **vs Expected**, **vs Supplier Invoice**, and **Review Status** (`matched` / `discrepancy_flagged`)
- Explicit banner reminding operators that readings are read-only previews and never post stock movements without authorized ledger approval.

---

## 4. Verification Results & Limitations (`2026-12-26`)

| Gate | Result |
| :--- | :--- |
| **`npm run lint`** | **PASS** — 0 warnings, 0 errors |
| **`npm run typecheck`** | **PASS** — `tsc --noEmit` exit `0` |
| **`npm test`** | **PASS** — **`108 pass / 0 fail / 2 skipped`** (110 total, including all 6 new weighbridge tests: invalid gross/tare order, two-pass empty-first, unit mismatch + conversion, 3-way PO/invoice/actual discrepancy, duplicate key normalization, and reweighment delta preservation) |
| **`npm run build`** | **PASS** — `54/54` static/SSG routes compiled (`/admin/operations` `10.3 kB` / `105 kB` First Load JS; shared `87.3 kB`) |

> **Honest Concurrency Note:** Concurrent multi-session database receipt processing and atomic PostgreSQL ticket uniqueness constraints require a staging PostgreSQL instance with migration `018` applied and could **not** be executed locally.

# SteelCore ERP — Cutting Optimization Engine Report

**Date:** 2026-12-26  
**Module:** Extended existing Cutting Optimization engine (no duplicate tables, actions, or routes created)  
**Files Updated / Added:**
- Engine: [lib/operations/cutting-optimizer.ts](file:///Users/aryan/steel-management-system/lib/operations/cutting-optimizer.ts)
- Server Action: [lib/actions/operations.ts](file:///Users/aryan/steel-management-system/lib/actions/operations.ts) (`createCuttingPlan` accepts optional `materialGrade`, `toleranceMm`, `costPerMeterPaise`)
- Workspace UI: [app/admin/operations/page.tsx](file:///Users/aryan/steel-management-system/app/admin/operations/page.tsx)
- Unit Tests: [tests/operations/cutting-optimizer.test.ts](file:///Users/aryan/steel-management-system/tests/operations/cutting-optimizer.test.ts) (7 new tests)

---

## 1. Optimization Algorithms Implemented

| Strategy | Type | Behavior |
| :--- | :--- | :--- |
| **`FFD`** | Heuristic | First-Fit Decreasing baseline placing each cut into the first open bar with enough capacity (`cut + kerf`). |
| **`BFD`** | Heuristic | Best-Fit Decreasing placing each cut into the open bar leaving the smallest remaining length. |
| **`REMNANT_AWARE_BEST_FIT`** | Heuristic | Penalizes offcuts just below `minReusableRemnantMm` (`+10,000` score) and selects feasible stock bars favoring exact fits or reusable remnants. |
| **`BOUNDED_EXACT_SEARCH`** | Bounded Exact | Branch-and-bound DFS (**strictly capped at `≤ 14` pieces and `12,000` nodes**) minimizing bars required, then scrap. Skipped cleanly for larger orders. |

**Honest Optimality Guarantee:** Every `CuttingOptimizationResult` returns `isExactForProblemSize` and `optimalityDisclaimer`. Heuristic runs explicitly state they **do NOT guarantee a globally optimal solution**.

---

## 2. Inputs & Outputs

### Inputs Supported
- `materialProfile` (required) & `materialGrade` (optional)
- `stockLengths`: array of `{ lengthMm, availableCount? }` (duplicate lengths merged cleanly; finite `availableCount` enforced)
- `cutRequirements`: `{ label?, lengthMm, quantity }` (positive integer quantities `1–2000`, total piece cap `5,000`, fractional mm rounded via `round2`)
- `kerfMm` (`0–25 mm`, default `3`), `toleranceMm` (`0–25 mm`, default `1`), `minReusableRemnantMm` (`>= 0`, default `500`), `costPerMeterPaise` (optional exact integer paise per metre)
- **CSV Cut-List Upload:** `parseCutListCsv()` parses headered or headerless `length,qty[,label]` or `label,length,qty` CSV/TSV files with strict validation

### Outputs Returned
- `barsRequired`, `totalMaterialMm`, `totalUsedMm` (cut sum), `totalKerfLossMm`, `totalReusableMm`, `totalScrapMm`
- `materialUtilizationPercent` (cuts ÷ total material)
- `efficiencyPercent` ((cuts + reusable remnants) ÷ total material)
- `wastagePercent` ((scrap + kerf) ÷ total material)
- `estimatedCostPaise` (exact integer paise from `totalMaterialMm / 1000 * costPerMeterPaise`)
- `patterns[]`: grouped unique cutting patterns with `repeatCount`, `cutsMm`, `kerfLossMm`, `reusableRemnantMm`, `scrapMm`
- `comparison[]`: full side-by-side results for every candidate algorithm executed
- `requiresHumanApproval: true` (always enforced)

---

## 3. Cutting-Plan Workspace UI ([app/admin/operations/page.tsx](file:///Users/aryan/steel-management-system/app/admin/operations/page.tsx))

- Added inputs for **`Material Grade`**, **`Tolerance (mm)`**, **`Cost per Metre (₹)`**, and **`Upload Cut-List CSV`**.
- Added **6-metric summary strip**: Stock Material, Cut Length, Kerf Loss, Reusable Offcuts, Scrap / Wastage %, and Estimated Material Cost.
- Added **interactive algorithm comparison table** — clicking any row switches the active preview and cutting schematic to that strategy.
- Added **proportional bar-packing visual strips** displaying each pattern's repeat count, cuts (Forest), reusable remnants (Soft Green), and scrap (Oxide).
- Added **formula-injection-safe CSV Cutting Sheet export** (`safeCell()` prefixes leading `=`, `+`, `-`, `@`, tab, CR with `'`).
- Fixed stale empty-state notice (`migration 017` → `migration 018`).

---

## 4. Inventory Safety & Concurrency Status

- **Zero mutation during optimization:** Running `optimizeSteelCuttingPlan()` or `createCuttingPlan()` **never deducts or reserves stock**.
- **Approval & SoD boundary:** Persisted plans save in `pending_approval` inside `cutting_plans`, guarded by database Separation of Duties constraint `ck_cutting_plan_sod` and RLS in migration `20261225000018_advanced_operations_suite.sql`.
- **Honest verification note:** Unit tests verify algorithm logic, edge cases, and finite-stock exhaustion. **Concurrent multi-session database stock reservations** could **not** be executed locally because no staging PostgreSQL instance with migration `018` applied is configured.

---

## 5. Verification Results (`2026-12-26`)

| Gate | Result |
| :--- | :--- |
| **`npm run lint`** | **PASS** — 0 warnings, 0 errors |
| **`npm run typecheck`** | **PASS** — `tsc --noEmit` exit `0` |
| **`npm test`** | **PASS** — **`102 pass / 0 fail / 2 skipped`** (104 total, including all 7 new cutting optimizer edge-case tests covering duplicates, 250-piece scale, zero/negative/fractional rejects, kerf overflow, finite stock exhaustion, exact decimal precision, and CSV parsing) |
| **`npm run build`** | **PASS** — `54/54` static/SSG routes compiled (`/admin/operations` `8.63 kB` / `103 kB` First Load JS; shared `87.3 kB`) |

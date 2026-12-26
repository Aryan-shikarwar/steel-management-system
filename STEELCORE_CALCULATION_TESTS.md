# SteelCore ERP — Steel Weight & Financial Calculation Test Report

**Date:** 2026-12-25  
**Implementation Modules:**
- [lib/inventory/steel-calculator.ts](file:///Users/aryan/steel-management-system/lib/inventory/steel-calculator.ts)
- [lib/inventory/units.ts](file:///Users/aryan/steel-management-system/lib/inventory/units.ts)
- [lib/finance/decimal.ts](file:///Users/aryan/steel-management-system/lib/finance/decimal.ts)

**Automated Test Suites:**
- [tests/integrity/steel-calculations.test.ts](file:///Users/aryan/steel-management-system/tests/integrity/steel-calculations.test.ts)
- [tests/integrity/decimal-finance.test.ts](file:///Users/aryan/steel-management-system/tests/integrity/decimal-finance.test.ts)
- [tests/integrity/concurrency-and-ledger.test.ts](file:///Users/aryan/steel-management-system/tests/integrity/concurrency-and-ledger.test.ts)

---

## 1. Explicit Material Density & Dimensional Assumptions

| Material Key | Density (kg/m³) | Notes |
|---|---:|---|
| `mild_steel` / `carbon_steel` | **7,850** | Standard IS 2062 / Fe 410 / Fe 500 structural steel |
| `galvanized_steel` | **7,850** | Base mild steel mass; zinc coating adds ~1–4% surface mass unless custom density provided |
| `stainless_304` | **7,930** | Austenitic SS 304 |
| `stainless_316` | **8,000** | Austenitic SS 316 |
| `aluminium` | **2,700** | Structural alloys 6061 / 6063 |
| `custom` | caller-supplied | Positive `customDensityKgPerM3` override supported on every formula |

- **Units:** Cross-section dimensions in `mm`, section length in `m` (sheets/plates accept `lengthMm` & `widthMm`), output mass in `kg`.
- **Master Formula:** `mass (kg) = Area (mm²) × Length (m) × Density (kg/m³) / 1,000,000`.
- **Geometric Simplification:** Idealized sharp-corner cross-sections omit small mill root/toe/corner radii (noted in every result's `assumptions[]` array). Actual weighbridge mass is stored separately (`actual_weight_kg`) from theoretical mass (`theoretical_weight_kg`), and `compareActualVsTheoreticalWeight()` reports `varianceKg`, `variancePercent`, and `withinTolerance` (default ±2.5%).

---

## 2. Verified Steel Section Formulas & Test Cases (Mild Steel, ρ = 7,850 kg/m³)

| # | Section | Formula (`A` in mm²) | Test Input | Reference Result | Status |
|---|---|---|---|---|---|
| 1 | **Round Bar** | `π · d² / 4` | `d=20mm`, `L=6m`, `qty=2` | `2.4662 kg/m`, `14.797 kg/pc`, `29.594 kg` total | **PASS** |
| 2 | **Square Bar** | `side²` | `s=25mm`, `L=6m` | `4.9063 kg/m`, `29.438 kg/pc` | **PASS** |
| 3 | **Rectangular Flat** | `width · thickness` | `50×6mm`, `L=6m`, `qty=5` | `2.3550 kg/m`, `14.130 kg/pc`, `70.650 kg` total | **PASS** |
| 4 | **Equal Angle** | `(A + B − t) · t` | `50×50×6mm`, `L=6m` | `4.4274 kg/m`, `26.564 kg/pc` | **PASS** |
| 4b | **Unequal Angle** | `(A + B − t) · t` | `75×50×6mm`, `L=6m` | `5.6049 kg/m` | **PASS** |
| 5 | **Channel (ISMC)** | `h·tw + 2·(b − tw)·tf` | `h=100, b=50, tw=4.7, tf=7.5mm` | `A=1149.5 mm²`, `9.0236 kg/m` | **PASS** |
| 6 | **SHS** | `s² − (s − 2t)²` | `50×50×2.5mm`, `L=6m` | `A=475 mm²`, `3.7288 kg/m`, `22.373 kg/pc` | **PASS** |
| 7 | **RHS** | `w·h − (w − 2t)(h − 2t)` | `80×40×3mm`, `L=6m` | `A=684 mm²`, `5.3694 kg/m` | **PASS** |
| 8 | **Circular Pipe (CHS)** | `π · (OD − t) · t` | `OD=48.3mm, t=3.2mm`, `L=6m` | `3.5591 kg/m` | **PASS** |
| 9 | **Sheet / Plate** | `width · length · thickness · ρ` | Sheet `1250×2500×2mm`; Plate `1500×6000×12mm` | Sheet `49.063 kg`; Plate `847.800 kg` | **PASS** |
| 10 | **Density Overrides** | All grades | `20×20mm, 1m` MS / SS304 / Al / custom `8900` | Strictly ordered `Al < MS < SS304 < custom` | **PASS** |
| 11 | **Geometry Guards** | Domain checks | `t ≥ leg`, `2t ≥ OD/side`, `tw ≥ flange` | Throws explicit error | **PASS** |
| 12 | **Actual vs Theoretical** | `(actual − theo) / theo × 100` | `1000 vs 1018 kg`; `1000 vs 960 kg` (±2.5%) | `+1.8%` (pass), `−4.0%` (flag) | **PASS** |

---

## 3. Verified Multi-Unit Conversion Cases

Spec: `lengthMetersPerPiece = 6`, `piecesPerBundle = 10`, `kgPerMeter = 2.5`.
- `2 bundles → 20 pieces → 120 m → 300 kg → 0.300 tonne` — **PASS**
- `1.5 tonnes → 1500 kg → 10 bundles` — **PASS**
- `150 kg → 60 m → 10 pieces` — **PASS**
- Missing conversion factors throw explicit errors — **PASS**

---

## 4. Verified Exact Financial Calculation Cases (BigInt Paise)

- **IEEE 754 drift eliminated:** `0.10 + 0.20 === 0.30` (`30n` paise) — **PASS**
- **Mixed GST (18% / 0% / 12%) + 5.5% invoice discount + rupee round-off:** All 5 invariants hold exactly (`subtotal - discount === taxable`, `sum(lineTaxable) === taxable`, `sum(lineTax) === totalTax`, `cgst + sgst + igst === totalTax`, `rawTotal + roundOff === grandTotal`) — **PASS**
- **Odd-paise intra-state GST split:** `₹100.05 @ 18%` → tax `₹18.01` split as CGST `₹9.00` + SGST `₹9.01` — **PASS**
- **Inter-state IGST & Gross Profit (excl. GST):** `10 × ₹480 − ₹300 = ₹4,500` taxable, IGST `₹810`, grand total `₹5,310`, COGS `₹4,000`, profit `₹500.00` (`11.11%` margin) — **PASS**
- **FIFO Payment Allocation:** `₹1,500` allocated `₹800` to earliest due invoice (`0.00` remaining) and `₹700` to next (`₹300` remaining) — **PASS**
- **Partial Payment + Credit Note + Overpayment Detection:** `₹1,000 − ₹400 payment − ₹236 credit note = ₹364` (`partially_paid`), final `₹364` → `₹0.00` (`paid`), `₹1,000.01` → `isOverpaid: true` — **PASS**

---

## 5. Concurrency, Rollback, Idempotency & Reconciliation Test Results

- **Overselling race blocked:** 10 units available; requests `[6, 6, 4, 2]` allow `6 + 4 = 10` and reject the conflicting `6` and `2` — **PASS**
- **Idempotent duplicate submission:** Replaying `grn-2026-001-line-1` returns the original movement ID and leaves balance at `50.000` (not `100.000`) — **PASS**
- **Atomic warehouse transfer rollback & mass conservation:** Failed transfer `25` from yard holding `20` leaves source `20` & dest `5` untouched; valid transfer `7.5` executes idempotently and conserves `12.5 + 12.5 === 25.0` — **PASS**
- **Concurrent payment overpayment blocked:** `₹600` then `₹600` against `₹1,000` rejects the second; trailing `₹400` settles to `₹0.00` — **PASS**
- **Migration 014 & rollback contract verified:** Presence of backup requirement header, all new tables, atomic RPCs, locks, idempotency indexes, reconciliation views, and rollback script — **PASS**

---

## 6. Full Suite Execution Summary

`npm test` (`node --test tests/unit/*.test.ts tests/integration/*.test.ts tests/security/*.test.ts tests/integrity/*.test.ts`):
- **Suites:** 16  
- **Tests:** **59**  
- **Passed:** **59**  
- **Failed:** **0**  
- **Lint (`npm run lint`):** `✔ No ESLint warnings or errors`  
- **TypeScript (`npm run typecheck`):** `0 errors`

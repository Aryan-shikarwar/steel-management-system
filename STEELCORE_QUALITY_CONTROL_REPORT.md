# SteelCore ERP — Quality Control & Material Inspection Report

**Date:** 2026-12-26  
**Module:** Extended existing Quality Inspection & Batch Traceability/MTC subsystem (zero duplicate tables or routes)  
**Files Added / Updated:**
- Engine: [lib/operations/quality-control.ts](file:///Users/aryan/steel-management-system/lib/operations/quality-control.ts)
- Server Action: [lib/actions/operations.ts](file:///Users/aryan/steel-management-system/lib/actions/operations.ts) (`recordQualityInspection`)
- Unit Tests: [tests/operations/quality-control.test.ts](file:///Users/aryan/steel-management-system/tests/operations/quality-control.test.ts) (5 new tests)

---

## 1. Real Gaps Caught & Fixed

Auditing the prior `recordQualityInspection()` implementation identified 5 concrete quality/security gaps — all fixed server-side:

| Gap Found | Fix Applied |
| :--- | :--- |
| Allowed `decision: "approved"` even when `dimensionPass === false` | Blocked inside `evaluateQualityInspection()` (checks overall, thickness, and length pass) |
| No material grade verification check | Added normalized `expectedGrade` vs. `observedGrade` comparison; blocks `approved` on mismatch |
| Allowed `approved` with missing or unverified Mill Test Certificate (MTC) | Server action now reads `mill_test_certificates.verification_status` from DB and blocks `approved` if required MTC is missing or not `"verified"` — **never auto-verifies certificates** |
| No quality workflow FSM or quarantine release justification | Added `validateQualityTransition()` enforcing `RECEIVED → INSPECTION_PENDING → APPROVED / QUARANTINED / REJECTED` and requiring a `≥10`-char justification note to release from `QUARANTINED` |
| No binary magic-byte check on certificate uploads | Added `validateCertificateDocumentBytes()` verifying authentic `%PDF-`, PNG (`89 50 4E 47 0D 0A 1A 0A`), and JPEG (`FF D8 FF`) headers, rejecting SVG/HTML/path-traversal/`>10 MB` payloads |

---

## 2. Batch Traceability & Stock Release Integration

- **Existing tables reused:** `quality_inspections` (migration `018`), `stock_batches`, and `mill_test_certificates` (migration `016`).
- **Role enforcement:** Only `Inventory Manager`, `Manager`, `Owner`, and `Super Admin` (`canApproveLargeStockAdjustment`) can record or approve inspections.
- **No premature stock release:** `evaluateQualityInspection()` sets `canReleaseToAvailableStock = true` strictly when `allowed && decision === "approved" && acceptedQty > 0`.
- **Quantity integrity:** `accepted + rejected === inspected` (tolerance `0.001`) enforced server-side; `approved` blocked when `acceptedQty === 0`.

---

## 3. Verification Results & Limitations (`2026-12-26`)

| Gate | Result |
| :--- | :--- |
| **`npm run lint`** | **PASS** — 0 warnings, 0 errors |
| **`npm run typecheck`** | **PASS** — `tsc --noEmit` exit `0` |
| **`npm test`** | **PASS** — **`116 pass / 0 fail / 2 skipped`** (118 total, including all 5 new QC tests: missing/unverified MTC, grade mismatch/failed dimensions/weight variance, rejected lot quantity integrity, FSM & quarantine release justification, and magic-byte validation rejecting disguised HTML/SVG/traversal/oversized files) |
| **`npm run build`** | **PASS** — `54/54` static/SSG routes compiled (shared First Load JS `87.3 kB`) |

> **Honest Integration Note:** Authenticated Supabase Storage signed URL issuance, live RLS enforcement across `mill_test_certificates` and `quality_inspections`, and multi-user approval tests require a staging PostgreSQL/Supabase deployment with migrations `016` and `018` applied.

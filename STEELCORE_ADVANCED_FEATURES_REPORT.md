# SteelCore ERP — Advanced Steel Distribution Platform Report

**Date:** 2026-12-25  
**Scope:** Implementation of 16 steel distribution capabilities with additive PostgreSQL schema (`migration 015`), rollback script, 8-role RBAC server actions, exact BigInt financial math, mandatory human-in-the-loop safety gates, zero new npm dependencies, and automated verification.

---

## 1. Capability Implementation Matrix (16 / 16)

| # | Capability | Database Integration (`migration 015`) | Domain Engine & Server Actions | UI Entry Point | Safety / Governance Controls |
|---|---|---|---|---|---|
| 1 | **Advanced Steel Weight Calculator** | `weight_calculations` | Extended `lib/inventory/steel-calculator.ts` (13 sections: added ISMB I-Beam, T-Section, Chequered Plate, TMT Rebar `d²/162.2`), surface area, cut-list & exact BigInt cost estimator; `saveWeightCalculation()` | [components/tools/steel-calculator-client.tsx](file:///Users/aryan/steel-management-system/components/tools/steel-calculator-client.tsx) (`/calculator`) | Explicit density assumptions, geometry guards, BigInt INR paise math |
| 2 | **Heat Number & Batch Traceability** | `steel_batches`, `stock_movements.batch_id`, `invoice_items.batch_id` | `getSteelBatches`, `createSteelBatch`, `traceHeatNumber` (`lib/actions/traceability.ts`) | [app/admin/traceability/page.tsx](file:///Users/aryan/steel-management-system/app/admin/traceability/page.tsx) | RBAC (`canCreateStockMovement`), audit logging, theoretical vs actual weight fields |
| 3 | **Mill Test Certificate (MTC) Management** | `mill_test_certificates` | `getMillTestCertificates`, `createMillTestCertificate`, `verifyMillTestCertificate` (`lib/actions/traceability.ts`) | [app/admin/traceability/page.tsx](file:///Users/aryan/steel-management-system/app/admin/traceability/page.tsx) | Safe file-path/HTTPS validation (no traversal/XSS), approval role gate (`canApproveLargeStockAdjustment`) |
| 4 | **Barcode & QR Inventory Scanning** | `product_variants.barcode_value`, `steel_batches.barcode_value` | Pure-TS Code-39 SVG generator & `SC1\|...` QR payload encoder/parser (`lib/inventory/barcode.ts`); `lookupInventoryByScanCode()` | [app/admin/traceability/page.tsx](file:///Users/aryan/steel-management-system/app/admin/traceability/page.tsx) | Zero external deps, SVG XML label escaping, printable tag preview, USB HID scanner support |
| 5 | **Multi-Warehouse Stock Allocation** | Uses `stock_locations`, `stock_storage_bins`, `v_inventory_stock_balances` | Verified existing `lib/inventory/allocation.ts`; added RBAC-guarded read-only planner `planMultiWarehouseAllocation()` (`lib/actions/traceability.ts`) | Admin Inventory & Traceability | Single-warehouse-first & split strategies; read-only until confirmed via ledger |
| 6 | **Customer-Specific Dynamic Pricing** | `customer_price_lists` | `resolveCustomerUnitPricePaise()` (`lib/pricing/engine.ts`); `getCustomerPriceLists`, `createCustomerPriceRule`, `toggleCustomerPriceRule` (`lib/actions/pricing-approvals.ts`) | [app/admin/pricing/page.tsx](file:///Users/aryan/steel-management-system/app/admin/pricing/page.tsx) | Priority + volume tiers + date validity; exact BigInt paise math; Manager/Owner/Super Admin write gate |
| 7 | **Margin Protection & Discount Approvals** | `business_settings.min_margin_percent` + `approval_requests` | `evaluateMarginProtection()` (`lib/pricing/engine.ts`); `previewCustomerPriceAndMargin()` (`lib/actions/pricing-approvals.ts`) | [app/admin/pricing/page.tsx](file:///Users/aryan/steel-management-system/app/admin/pricing/page.tsx) | Checks both exact gross margin floor & role `maxDiscountPercent`; flags `discount_approval` / `margin_exception` / `both` |
| 8 | **BOQ Document Upload & Extraction** | `boq_uploads`, `boq_extracted_lines` | Pure-TS CSV/TSV/Text parser with formula-injection neutralization (`lib/boq/parser.ts`); `createBoqUploadFromContent`, `verifyBoqLines`, `convertVerifiedBoqToQuotation` (`lib/actions/boq-intelligence.ts`) | [app/admin/boq/page.tsx](file:///Users/aryan/steel-management-system/app/admin/boq/page.tsx) | **Mandatory Human Verification:** always saved as `awaiting_verification`; conversion blocked server-side AND via DB `CHECK (ck_boq_verified_audit)` until every line is human-verified |
| 9 | **Intelligent Reorder Recommendations** | Reads `product_variants`, `stock_movements`, `business_settings.default_lead_time_days` | Statistical velocity & 95% service-level safety stock engine `computeReorderRecommendations()` (`lib/analytics/intelligence.ts`); `getReorderRecommendations()` | [app/admin/analytics/page.tsx](file:///Users/aryan/steel-management-system/app/admin/analytics/page.tsx) | **Advisory Only:** `advisoryOnly: true`; ZERO autonomous PO creation or stock mutation |
| 10 | **Purchase Cost & Profitability Intelligence** | Reads `purchase_items`, `invoice_items` | Weighted-average landed cost & gross margin analyzer (`lib/analytics/intelligence.ts`) | [app/admin/analytics/page.tsx](file:///Users/aryan/steel-management-system/app/admin/analytics/page.tsx) | **Read-Only:** exact BigInt paise calculations; low-margin & loss leak alerts |
| 11 | **Vehicle & Dispatch Management** | `vehicles`, `dispatches`, `dispatch_items` | Plate validation & payload overload checker (`lib/notifications/templates.ts`); `getVehicles`, `createVehicle`, `getDispatches`, `createDispatch` (`lib/actions/logistics.ts`) | [app/admin/logistics/page.tsx](file:///Users/aryan/steel-management-system/app/admin/logistics/page.tsx) | Blocks overloaded dispatches (`loadedWeightKg > maxPayloadKg`) server-side |
| 12 | **Delivery Tracking** | `dispatch_events` (append-only trigger) | `recordDispatchEvent`, `trackDeliveryByCode` (`lib/actions/logistics.ts`) | [app/admin/logistics/page.tsx](file:///Users/aryan/steel-management-system/app/admin/logistics/page.tsx) & [app/track/page.tsx](file:///Users/aryan/steel-management-system/app/track/page.tsx) | Append-only DB trigger (`trg_immutable_dispatch_events`); public tracker uses opaque `TRK-XXXXXXXXXX` token with zero internal IDs/PII |
| 13 | **Automated Customer Notifications** | `notification_templates`, `notification_queue` | Safe template renderer with HTML escaping for email & idempotency keys (`lib/notifications/templates.ts`); `enqueueCustomerNotification`, `getNotificationQueue` | [app/admin/logistics/page.tsx](file:///Users/aryan/steel-management-system/app/admin/logistics/page.tsx) (Outbox tab) | Honest `queued` outbox state until external gateway delivers; zero `eval`; duplicate key skipped |
| 14 | **Approval Workflows** | `approval_requests` | `getApprovalRequests`, `submitApprovalRequest`, `decideApprovalRequest` (`lib/actions/pricing-approvals.ts`) | [app/admin/approvals/page.tsx](file:///Users/aryan/steel-management-system/app/admin/approvals/page.tsx) | **Separation of Duties (SoD)** enforced server-side & in DB (`ck_approval_separation_of_duties`: requester ≠ approver); mandatory decision notes |
| 15 | **Global Command Palette** | Live RBAC search across 6 entities | `globalCommandSearch()` (`lib/actions/search.ts`) | [components/admin/command-palette.tsx](file:///Users/aryan/steel-management-system/components/admin/command-palette.tsx) (`⌘K`) | Debounced server search strictly filtered by caller RBAC permissions; keyboard accessible (`↑↓`, `↵`, `Esc`) |
| 16 | **Advanced Business Analytics** | Live SQL aggregations + aging buckets | `computeReceivablesAging()`, `getAdvancedBusinessAnalytics()` (`lib/actions/boq-intelligence.ts`) | [app/admin/analytics/page.tsx](file:///Users/aryan/steel-management-system/app/admin/analytics/page.tsx) | Real DB data only; explicit empty/unconfigured notices; zero invented statistics |

---

## 2. Database Migration, Rollback & Backup Sync
- **Additive Migration:** [20261225000015_advanced_distribution_features.sql](file:///Users/aryan/steel-management-system/supabase/migrations/20261225000015_advanced_distribution_features.sql) (13 new tables, all with `ENABLE ROW LEVEL SECURITY` and least-privilege `public.has_any_role(...)` policies, zero destructive DDL).
- **Rollback Script:** [20261225000015_rollback.sql](file:///Users/aryan/steel-management-system/supabase/migrations/rollback/20261225000015_rollback.sql).
- **Backup Engine Sync:** Updated `CORE_BUSINESS_TABLES` in [lib/backup/engine.ts](file:///Users/aryan/steel-management-system/lib/backup/engine.ts) from **27 → 40** tables so encrypted backups cover every new distribution table.

---

## 3. Dependencies
- **Zero new npm dependencies added.** All barcode SVG generation, QR payload serialization, CSV/TSV BOQ parsing, statistical reorder calculations, BigInt decimal pricing/margin math, and HTML-safe notification templates are implemented in pure TypeScript.

---

## 4. Automated Test & Build Verification

- **New Test Suite:** [tests/advanced/distribution-features.test.ts](file:///Users/aryan/steel-management-system/tests/advanced/distribution-features.test.ts) (7 comprehensive tests covering all 16 capabilities, XSS/formula-injection defense, mandatory human BOQ verification, advisory-only reorder rules, BigInt profitability/aging math, payload limits, migration 015 RLS/SoD constraints, and backup table sync).
- **`npm run lint`:** PASS (0 warnings, 0 errors)
- **`npm run typecheck`:** PASS (0 errors)
- **`npm test`:** PASS (**70/70 passed** across 17 suites)
- **`npm run build`:** PASS — compiled successfully, **48/48 static pages generated** (including `/admin/analytics`, `/admin/approvals`, `/admin/boq`, `/admin/logistics`, `/admin/pricing`, `/admin/traceability`, `/calculator`, and `/track`).

---

## 5. Honest Operational Prerequisites & Follow-Ups
1. **Apply Migrations:** Take & verify an encrypted backup before applying migrations `013`, `014`, and `015` in order to Supabase PostgreSQL.
2. **Typed DB Definitions:** Regenerate `types/database.types.ts` via Supabase CLI after applying migrations `013`–`015` to replace `as any` casts in the 5 new server action modules.
3. **External Notification Worker:** Connect a scheduled worker / WhatsApp Business / SMTP provider to drain `notification_queue` rows from `queued` → `sent` (currently queues honestly without claiming delivery).
4. **Live Camera Scanning & Binary PDF BOQ/OCR:** Current BOQ extraction supports structured CSV, TSV, and plain text safely with zero external dependencies; binary `.pdf`/`.xlsx` OCR extraction would require an explicit parser/OCR service choice plus human review. Current scanner supports USB HID barcode guns + structured QR payloads + printable Code-39 SVG tags.
5. **Creation Forms for Secondary Entities:** Dedicated inline creation forms on `/admin/traceability` (batch/MTC create modal), `/admin/pricing` (new contract rule modal), `/admin/logistics` (new vehicle modal), and `/admin/approvals` (manual request modal) can be wired to the already-implemented server actions (`createSteelBatch`, `createMillTestCertificate`, `createCustomerPriceRule`, `createVehicle`, `submitApprovalRequest`) in a follow-up UI pass.

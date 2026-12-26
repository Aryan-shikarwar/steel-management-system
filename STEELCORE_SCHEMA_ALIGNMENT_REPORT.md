# SteelCore ERP — P0-01 Schema Alignment & Type-Safety Report

**Date:** 2026-12-25  
**Scope:** Remediate **`P0-01`** from [STEELCORE_INDEPENDENT_RELEASE_REVIEW.md](file:///Users/aryan/steel-management-system/STEELCORE_INDEPENDENT_RELEASE_REVIEW.md) against authoritative SQL migrations `001`–`012` (core) and `013`–`017` (additive).  
**Production Safety:** Zero production data modified. Zero migrations applied. Zero columns invented or added to hide application bugs.

---

## 1. Executive Status

| Gate | Status | Details |
|---|---|---|
| **Static/Repo-Wide Schema Audit** | **PASS (`0` mismatches)** | All `.from().select()` queries across `lib/` and `app/` verified against parsed SQL migrations `001`–`017`. |
| **`as any` Removal in Target Files** | **PASS (`0` remaining)** | Eliminated every `as any` across all 6 target files + `lib/auth/customer-session.ts`. |
| **`npm run lint`** | **PASS** | `0` warnings, `0` errors. |
| **`npm run typecheck`** | **PASS** | `0` errors (strict typed `Database` client). |
| **`npm test`** | **83 passed / 0 failed / 1 skipped** | `tests/integrity/schema-alignment.test.ts` passed; `tests/integration/schema-alignment.db.test.ts` **explicitly SKIPPED** (no isolated staging DB locally). |
| **`npm run build`** | **PASS** | **52/52** static pages generated cleanly. |
| **Real PostgreSQL Execution** | **PENDING STAGING DB** | **Not claimed as passed.** Must execute `tests/integration/schema-alignment.db.test.ts` against an isolated staging Supabase instance before closing P0-01 for Production. |

---

## 2. Authoritative Schema Verification & Every Fixed Mismatch

| File | Previous (Broken) | Authoritative SQL Source | Fixed Implementation |
|---|---|---|---|
| [lib/actions/customer-portal.ts](file:///Users/aryan/steel-management-system/lib/actions/customer-portal.ts) | `invoices.invoice_date`, `invoices.balance_due` | `001_core_schema.sql`: `issue_date`, `balance_amount` | Queried, ordered, and summed using `issue_date` & `balance_amount` with exact BigInt paise math. |
| [lib/actions/customer-portal.ts](file:///Users/aryan/steel-management-system/lib/actions/customer-portal.ts) | `product_variants.{unit_price, tax_rate, current_stock, reorder_level}` | `001` + `005` + `003`: `selling_price` & `min_reorder_level` on `product_variants`; `tax_rate` on `products`; stock in `v_inventory_stock_balances` | Split queries cleanly (`product_variants` + `products` + `v_inventory_stock_balances`), **summing `current_stock` across all warehouse locations** per `variant_id`. |
| [lib/actions/customer-portal.ts](file:///Users/aryan/steel-management-system/lib/actions/customer-portal.ts) | `quotations.status = "new"` | `001` enum `quotation_status`: `draft \| submitted \| priced \| sent_to_customer \| accepted \| converted_to_invoice \| rejected \| expired` | Changed to **`"submitted"`**. Also validates `quotation_items.unit` against `MeasurementUnit`. |
| [lib/actions/customer-portal.ts](file:///Users/aryan/steel-management-system/lib/actions/customer-portal.ts) | `placeCustomerPortalOrder` queried `unit_price, tax_rate` on `product_variants` | `001` + `005`: `product_variants.selling_price`, `products.tax_rate` | Fetches `selling_price` from `product_variants` and `name, tax_rate` from `products`. |
| [lib/actions/customer-portal.ts](file:///Users/aryan/steel-management-system/lib/actions/customer-portal.ts) | Untyped `as any` + `Array<Record<string, unknown>>` returns | Typed `Database` client | Replaced all `as any` with exported `Portal*Summary` / `PortalInvoiceDetail` types; replaced nested PostgREST joins with deterministic `Map` joins. |
| [app/portal/page.tsx](file:///Users/aryan/steel-management-system/app/portal/page.tsx) | `i.invoice_date`, `i.balance_due` | `001`: `issue_date`, `balance_amount` | Updated display bindings to typed `i.issue_date` and `i.balance_amount`. |
| [app/portal/invoices/[id]/page.tsx](file:///Users/aryan/steel-management-system/app/portal/invoices/%5Bid%5D/page.tsx) | `inv.invoice_date`, `it.taxable_amount` fallback, `inv.balance_due` | `001`: `issue_date`, `invoice_items.total_price`, `balance_amount` | Updated to typed `inv.issue_date`, `it.total_price` (removed bogus `taxable_amount` fallback), and `inv.balance_amount`. |
| [lib/actions/boq-intelligence.ts](file:///Users/aryan/steel-management-system/lib/actions/boq-intelligence.ts) | `product_variants.theoretical_weight_per_unit` | `001`: `conversion_factor` (unit weight kg), `weight_kg_per_meter`, `length_meters` | Queries real columns: uses `conversion_factor` when `> 0`, else `weight_kg_per_meter * length_meters`, else `null`. |
| [lib/actions/boq-intelligence.ts](file:///Users/aryan/steel-management-system/lib/actions/boq-intelligence.ts) | `product_variants.{current_stock, reorder_level, cost_price}` | `001` + `005` + `003`: `min_reorder_level`, `purchase_cost`, `v_inventory_stock_balances` | Queries `min_reorder_level` & `purchase_cost`, joins `products.name`, and **sums `v_inventory_stock_balances.current_stock` across locations**. |
| [lib/actions/boq-intelligence.ts](file:///Users/aryan/steel-management-system/lib/actions/boq-intelligence.ts) | `stock_movements.movement_type IN ('sale','outward','dispatch')` | `001` enum `stock_movement_type` | Replaced invalid literals with **`.eq("movement_type", "sales_deduction")`** (true customer outward demand velocity). |
| [lib/actions/boq-intelligence.ts](file:///Users/aryan/steel-management-system/lib/actions/boq-intelligence.ts) | `invoices.balance_due` | `001`: `balance_amount` | Queries `balance_amount` and maps to `computeReceivablesAging`. |
| [lib/actions/boq-intelligence.ts](file:///Users/aryan/steel-management-system/lib/actions/boq-intelligence.ts) | `invoice_items.taxable_amount` | `001` + `billing.ts:527` (`total_price: roundPaise(quantity * effPrice)`) | Queries `total_price` (verified pre-tax net line subtotal in `billing.ts`). |
| [lib/actions/boq-intelligence.ts](file:///Users/aryan/steel-management-system/lib/actions/boq-intelligence.ts) | `purchase_items.quantity` | `001`: `ordered_qty`, `received_qty` | Uses **`received_qty`** and skips unreceived lines (`<= 0`) so unfulfilled POs never distort weighted-average inventory cost. |
| [lib/actions/traceability.ts](file:///Users/aryan/steel-management-system/lib/actions/traceability.ts) | `stock_movements.reference_id` | `001`: `reference_doc_type`, `reference_doc_id` | Queries and returns real `reference_doc_type` and `reference_doc_id` (no deceptive renaming). |
| [lib/actions/traceability.ts](file:///Users/aryan/steel-management-system/lib/actions/traceability.ts) | `product_variants.current_stock` in barcode scan lookup | `001` + `011` (`v_warehouse_stock_summary`) | Removed `current_stock` from `product_variants` query; computes total physical stock by summing `physicalStock` from `getWarehouseStockForVariant()`. |
| [lib/actions/search.ts](file:///Users/aryan/steel-management-system/lib/actions/search.ts) | `customers.gst_number` (in `.select()`, `.or()`, subtitle) | `001`: `gstin` | Updated all 3 references to **`gstin`**. Removed `as any` and nested join. |
| [lib/auth/customer-session.ts](file:///Users/aryan/steel-management-system/lib/auth/customer-session.ts) | `as any` client cast | Typed `Database` client | Removed `as any`; split `customer_accounts` and `customers` lookup cleanly. |
| [lib/actions/operations.ts](file:///Users/aryan/steel-management-system/lib/actions/operations.ts) | **Bonus Bug:** `balMap.set(vid, qty)` overwrote multi-warehouse stock | `003` `v_inventory_stock_balances` (1 row per `variant_id × location_id`) | Changed to `balMap.set(vid, (balMap.get(vid) ?? 0) + Number(r.current_stock || 0))`. |

### Verified False Positives (Confirmed Real in Migrations)
- `business_settings.default_lead_time_days` — **REAL** (added in migration `015`).
- `invoices.igst_amount` / `cgst_amount` / `sgst_amount` / `taxable_amount` — **REAL** (added in migration `004`).
- `quotations.agreed_total` — **REAL** (added in migration `008`).
- `customer_orders.fulfilment_updated_at` — **REAL** (added in migration `017`).
- `public_leads.status = "new"` — **REAL** (`public_leads` CHECK constraint in migration `016`, distinct from `quotations.status`).

---

## 3. `types/database.types.ts` Alignment & Type-Generation Limitations

- Added the missing core `005` column **`products.reorder_threshold`**.
- Added exact SQL column definitions for the `014`–`017` extension columns on `business_settings`, `product_variants`, `stock_movements`, `invoices`, and `invoice_items`.
- Added exact SQL definitions for the 12 additive tables queried by the remediated modules (`weight_calculations`, `steel_batches`, `mill_test_certificates`, `approval_requests`, `boq_uploads`, `boq_extracted_lines`, `dispatches`, `customer_accounts`, `customer_addresses`, `customer_orders`, `customer_order_items`, `customer_support_tickets`).
- **Type-Generation Limitation:** Official `supabase gen types typescript` **could not be executed locally** because:
  1. `psql`, `pg_dump`, `docker`, and `podman` are **not installed** in this environment.
  2. `/opt/homebrew/bin/supabase` fails immediately on launch with `EEXIST: file already exists, mkdir '/Users/aryan/.supabase'`.
  3. No staging Supabase URL/project ref is linked locally.
- **Required Follow-Up:** After applying migrations `013`–`017` on staging, run:
  ```bash
  supabase gen types typescript --project-id <staging-ref> > types/database.types.ts
  ```
  and remove the remaining `as any` casts in the non-P0-01 files (`operations.ts`, `pricing-approvals.ts`, `leads.ts`, `credit-notes.ts`, `storage.ts`, `inventory.ts`, `allocation.ts`).

---

## 4. Database Integration Test Suite

Created **[tests/integration/schema-alignment.db.test.ts](file:///Users/aryan/steel-management-system/tests/integration/schema-alignment.db.test.ts)** covering all **9 required real-database workflows**:
1. Product catalogue (`selling_price`, `min_reorder_level`, `products.tax_rate`, summed `v_inventory_stock_balances.current_stock`)
2. Quotation creation (`quotations.status = "submitted"`)
3. Customer order placement (`customer_orders` + `customer_order_items`)
4. Invoice retrieval & customer dashboard (`issue_date`, `balance_amount`, `invoice_items.total_price`)
5. BOQ upload (`boq_uploads`, `product_variants.{conversion_factor, weight_kg_per_meter, length_meters}`)
6. Traceability lookup (`steel_batches`, `stock_movements.{reference_doc_type, reference_doc_id}`)
7. Global search (`customers.gstin`)
8. Reorder calculations (`stock_movements.movement_type = "sales_deduction"`, `business_settings.default_lead_time_days`)
9. Purchase items (`ordered_qty` vs `received_qty`)

**Honest Execution Status:** **SKIPPED locally** (not mocked!) because no isolated staging PostgreSQL/Supabase instance is configured here. Includes a built-in safety guard refusing to run against `steelcore-erp-two.vercel.app`.

### Command to Execute Against Isolated Staging Supabase
```bash
ALLOW_SCHEMA_INTEGRATION_TESTS=true \
TEST_SUPABASE_URL="https://<staging-ref>.supabase.co" \
TEST_SUPABASE_SERVICE_ROLE_KEY="<staging-service-role-key>" \
node --test tests/integration/schema-alignment.db.test.ts
```

Also added **[tests/integrity/schema-alignment.test.ts](file:///Users/aryan/steel-management-system/tests/integrity/schema-alignment.test.ts)** to prevent regressions on all fixed columns, enum values, multi-warehouse summing, and `as any` absence in the target files (**passing in `npm test`**).

---

## 5. Remaining Release Gate Before Closing P0-01
1. Resolve `P0-02` (split `migration 013` `ALTER TYPE ... ADD VALUE` into its own prerequisite migration).
2. Apply migrations `001`–`017` on an isolated staging Supabase project.
3. Run `tests/integration/schema-alignment.db.test.ts` against staging and confirm **PASS (not SKIP)**.
4. Regenerate `types/database.types.ts` directly via `supabase gen types typescript`.

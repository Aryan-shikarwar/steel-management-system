# SteelCore ERP — Feature Matrix & End-to-End Workflow Audit

**Audit Date:** 2026-12-25 (Strictly Read-Only)  
**Source HEAD:** `main` @ `6d9f5fa`

Legend: **LIVE** (DB-backed & wired) | **PARTIAL** (wired with verified gaps/bugs) | **MOCK/STATIC** (hardcoded/baseline only) | **SIMULATED** (fake async success) | **MISSING** (not implemented).

---

## 1. End-to-End Feature Matrix

| Feature / Module | Frontend Entry | Server Action / Route | DB Table / View / RPC / External | Auth / RBAC in Action | Status | Key Defects |
|---|---|---|---|---|---|---|
| Public Homepage Featured Catalog | `components/home/featured-products.tsx` | None (static import) | `lib/data/products.ts` | Public | **MOCK/STATIC** | Ignores live Supabase `products` table; shows `Demo Specification` |
| Public Products Catalog & Detail | `app/products/page.tsx`, `[slug]/page.tsx` | `getPublicCatalogProducts`, `getPublicProductBySlug` | `products`, `product_categories`, `product_variants` | Public | **PARTIAL** | TS type mismatch (`weightEst`/`standardLength` omitted); broken fallback `/images/products/placeholder-steel.jpg`; 3× full table scan on `[slug]`; falls back to demo data on error/0 rows |
| Public Contact Enquiry Form | `components/forms/contact-form.tsx` | **NONE** | **NONE** | Public | **SIMULATED** | `setTimeout(800)` only; customer queries lost |
| Public Quotation Request Form | `components/forms/quote-form.tsx` | **NONE** | **NONE** (opens `wa.me` on WhatsApp button) | Public | **SIMULATED** | `setTimeout(800)` only; `window.open` missing `noopener,noreferrer` |
| Staff Login | `app/admin/login/page.tsx` | Browser `signInWithPassword` | Supabase Auth | Public | **PARTIAL** | Remember-terminal checkbox & self-service reset are dead controls |
| Auth Callback & Signout | `/auth/callback`, `/auth/signout` | Route Handlers | Supabase Auth | Session | **PARTIAL** | Open redirect in callback; GET CSRF logout in signout |
| Admin Dashboard KPIs | `app/admin/page.tsx` | `getInventoryDashboardStats` | `v_inventory_stock_balances`, `stock_movements`, `products`, `stock_locations`, `invoice_item_allocations` | **NONE** | **PARTIAL** | Silent fallback to hardcoded stats (`1250` sold, `60/30/10%` split); valuation ignores `purchase_cost` (`68.5`/`950`) |
| Product Categories CRUD | `app/admin/inventory/products/page.tsx` | `getProductCategories`, `createCategory`, `deleteCategory` | `product_categories`, `products`, `audit_logs` | **NONE** | **LIVE** | Missing RBAC in action; native `alert()`/`window.confirm()` |
| Products Master CRUD | `app/admin/inventory/products/**` | `getProductsMaster`, `getProductDetails`, `createProductMaster`, `updateProductMaster`, `archiveProduct`, `createProductVariant`, `updateProductVariant` | `products`, `product_variants`, `v_inventory_stock_balances`, `audit_logs` | **NONE** | **PARTIAL** | **Infinite recursion** in `getProductsMaster()` catch (`products.ts:521`); `grade` ignored on variant write; `taxRate \|\| 18.0` bug; inverted boolean arg on duplicate `archiveProduct` exports; PostgREST `.or()` injection; exposes `purchaseCost` unauthenticated |
| Product Image Upload | `products/new/page.tsx` | `uploadProductImage` (`lib/supabase/storage.ts`) | Bucket `product-images` | Bucket RLS (`is_active_staff`) | **PARTIAL** | Double extension bug; zero MIME/size validation; bucket allows `image/svg+xml` (XSS); data-URL fallback |
| Opening Stock Policy | `products/new`, `products/[id]` | `recordOpeningStockForVariant` | `stock_movements`, `audit_logs` | **NONE** | **PARTIAL** | Unchecked insert error in `createProductMaster` (`products.ts:765`); hardcoded `BASELINE_LOCATIONS` in UI |
| Inventory Overview | `app/admin/inventory/page.tsx` | `getInventoryDashboardStats`, `getInventoryProducts` | `products`, `product_variants`, `v_inventory_stock_balances` | **NONE** | **PARTIAL** | Category filter static; `unit_cost_inr: 0` hardcoded; swallows view errors; wrong `"View Credentials Setup"` link |
| Stock Adjustment | `app/admin/inventory/adjust/page.tsx` | `recordStockMovement` | `v_inventory_stock_balances`, `stock_movements`, `audit_logs` | **NONE** (auto-escalates to `createAdminClient()`) | **PARTIAL** | Hardcoded `locationId`; caller-controlled `allowNegativeStockOverride` bypass |
| Warehouse-to-Warehouse Transfer | Mislabeled link on `app/admin/page.tsx:297` | **NONE** | **NONE** | N/A | **MISSING** | No transfer action, no `warehouse_transfer` enum, no source/destination selector |
| Low Stock Alerts | `app/admin/inventory/low-stock/page.tsx` | **NONE** | Static `BASELINE_PRODUCTS` | None | **MOCK/STATIC** | Ignores live DB entirely |
| Stock Movement Ledger | `app/admin/inventory/movements/page.tsx` | **NONE** | Static `BASELINE_MOVEMENTS` | None | **MOCK/STATIC** | Ignores live `stock_movements`; CSV exports static data |
| Inventory Reports | `app/admin/inventory/reports/page.tsx` | **NONE** | Static `BASELINE_*` | None | **MOCK/STATIC** | Hardcoded `"100% Balanced"` & `"68% Nominal"` |
| Suppliers CRUD | `app/admin/suppliers/page.tsx` | `getSuppliers`, `createSupplier` | `suppliers`, `audit_logs` | **NONE** | **PARTIAL** | Create/read only (no edit/delete); PostgREST `.or()` injection; no client GSTIN regex |
| Purchase History List | `app/admin/inventory/purchases/page.tsx` | **NONE** | Hardcoded `samplePurchases` (3 rows) | None | **MOCK/STATIC** | Real created purchases never appear |
| Purchase Receipt Creation | `app/admin/inventory/purchases/new/page.tsx` | `createPurchaseReceipt` | `suppliers`, `profiles`, `purchases`, `purchase_items`, `stock_movements`, `audit_logs` | **NONE** | **PARTIAL** | Auto-creates suppliers w/ fake phone/email; ignores `?sku=`/`?supplierId=`; picks first `profiles` row if unauth |
| Quotations & Negotiation | `app/admin/quotations/page.tsx` | **NONE** | Hardcoded React `useState` (3 quotes) | None | **MOCK/STATIC** | Edits lost on refresh; no DB persistence or approval workflow |
| Customers CRUD | `app/admin/customers/page.tsx` | `getCustomers`, `createCustomer` | `customers`, `audit_logs` | **NONE** | **PARTIAL** | Create/read only (no edit/delete); PostgREST `.or()` injection |
| Invoice Creation & Multi-Warehouse Allocation | `app/admin/billing/new/page.tsx` | `calculateAllocationAction`, `getVariantWarehouseStockAction`, `createInvoice` | `invoices`, `invoice_items`, `invoice_item_allocations`, `stock_movements`, `audit_logs` | **NONE** (`createAdminClient()` escalation) | **PARTIAL** | Hardcoded 18% GST; `cost * 1.15`; `Date.now().slice(-4)` collision; non-transactional; ignores allocation error; duplicate `variantId` collision; unrestricted discounts |
| Invoice Listing, Finalize & Cancel | `app/admin/billing/page.tsx` | `getInvoices`, `getInvoiceById`, `getInvoiceInternalDispatch`, `finalizeDraftInvoiceAction`, `cancelInvoiceAction` | `invoices`, `invoice_items`, `invoice_item_allocations`, `stock_movements`, `audit_logs` | **NONE** (`createAdminClient()`) | **PARTIAL** | Returns fake `BASELINE_INVOICES` on 0 live rows; `"Admin"` UUID bug on cancel; TOCTOU on finalize; allows cancelling paid invoices; `items_count: 1` hardcoded; filtered KPI bug |
| Invoice Print / Dispatch Slip | `app/admin/billing/[id]/print/page.tsx` | `getInvoiceById`, `getInvoicePayments`, `getBusinessSettings`, `getInvoiceInternalDispatch` | `invoices`, `payments`, `business_settings`, `invoice_item_allocations` | **NONE** | **PARTIAL** | Prints admin sidebar; never renders IGST; hardcoded bank/UPI; fallback line pre-tax bug |
| Payments & Outstanding | `app/admin/billing/payments/page.tsx` | `getOutstandingInvoices`, `recordPayment`, `getInvoicePayments` | `invoices`, `customers`, `payments`, `whatsapp_logs`, `audit_logs` | Auth checked on `recordPayment` only; **NO RBAC** | **PARTIAL** | TOCTOU race condition on balance; dummy actor UUID; `createAdminClient()` fallback on any error |
| Sales Returns / Credit Notes | Filter option only (`movements/page.tsx:135`) | **NONE** | Enum `customer_return` only | N/A | **MISSING** | No return UI, credit note table, or invoice reconciliation |
| WhatsApp Dispatch & Reminders | `billing`, `payments`, `print` | `checkWhatsAppStatus`, `dispatchWhatsAppInvoice`, `dispatchWhatsAppPaymentReminder`, `getInvoiceWhatsAppLogs` | Meta Graph API, `whatsapp_logs`, `invoices`, `customers` | **NO RBAC**; `getInvoiceWhatsAppLogs` has **NONE** | **SIMULATED / PARTIAL** | `testMode` simulates success; fabricates fake invoices (`Vikram Sharma`/`Kiran Verma`) if ID missing; `createAdminClient()` called before `isConfigured` |
| Storage Management & Cleanup | `app/admin/storage/page.tsx` | `getStorageOverview`, `getFullySettledInvoices`, `getRemainingInvoices`, `scanStorageFiles`, `cleanUnreferencedFiles` | RPCs `get_database_size`/`get_table_sizes`, bucket `product-images`, `invoices`, `customers`, `payments` | Cleanup checks `owner`/`admin` only; **4 read actions have NONE (`createAdminClient()`)** | **PARTIAL** | Leaks customer/invoice PII unauthenticated; no prefix/traversal validation on delete; `products` prefix limit 1000 only |
| Automated Backups & Restore Test | `app/admin/storage/page.tsx`, `/api/cron/backup` | `triggerManualBackup`, `triggerRestoreTest`, `getBackupDashboardSummary` | 19-table list (2 wrong!), `product-images`, R2 / `.backup-vault`, `backup_logs`, `backup_alerts`, `backup_execution_locks` | Cron bypass if `CRON_SECRET` unset; summary has **NONE** | **PARTIAL / BROKEN** | Queries non-existent `inventory_locations`/`purchase_orders`; swallows errors into `[]`; hardcoded encryption key; no `vercel.json` cron; misleading UI `"Verified Restorable"`; live cron times out |
| Business & GST Settings | `app/admin/settings/page.tsx` | `getBusinessSettings`, `updateBusinessSettings` | `business_settings`, `audit_logs` | **NONE** | **PARTIAL** | `staffDiscountLimitPercent: 5.0` hardcoded (never persisted); no bank/UPI fields; no Supabase credentials UI |

---

## 2. Detailed Business Workflow Traces

### Workflow 1: Purchase → Goods Receipt → Stock Ledger
- **Trace:** `purchases/new/page.tsx` → `createPurchaseReceipt()` (`lib/actions/inventory.ts`) → inserts `suppliers` (optional auto-create w/ fake phone/email) → `purchases` (`status: 'received'`) → `purchase_items` → `stock_movements` (`+qty`, `purchase_receipt`) → `audit_logs`.
- **Breaks:**
  1. No PO → Approval → Partial GRN lifecycle (`ordered_qty` vs `received_qty` always collapsed into immediate receipt).
  2. `purchases/page.tsx` renders static `samplePurchases` — created purchases never appear.
  3. `movements/page.tsx` renders static `BASELINE_MOVEMENTS` — inward ledger entries never appear.
  4. `purchases/new` ignores `?sku=` and `?supplierId=` query params.
  5. Unauthenticated `createPurchaseReceipt` picks the first `profiles` row as `created_by`.

### Workflow 2: Quotation → Negotiation → Approval → Invoice
- **Trace:** Public `quote-form.tsx` (**simulated**) → Admin `quotations/page.tsx` (**mock `useState`**) → Link `/admin/billing/new?quoteRef=&rate=` (**ignored**) → `billing/new/page.tsx`.
- **Breaks:** Completely broken end-to-end. Zero DB writes for quotations, zero customer approval workflow, zero server action converting `quotations` → `invoices` (`invoices.quotation_id` stays `NULL`).

### Workflow 3: Invoice → Payment → Outstanding Balance
- **Trace:** `billing/new/page.tsx` → `calculateAllocationAction()` → `createInvoice()` → `invoices` + `invoice_items` + `stock_movements` + `invoice_item_allocations` → `billing/payments/page.tsx` → `recordPayment()` → `payments` + updates `invoices.paid_amount/balance_amount/status`.
- **Breaks:**
  1. Hardcoded 18% GST overrides per-item `taxRate` (`billing.ts:310-316`).
  2. Half-paisa CGST/SGST division and discarded round-off (`Math.round()`).
  3. Non-transactional writes with unchecked `persistInvoiceStockAllocations` return value.
  4. Duplicate `variantId` line items collapse onto first allocation match.
  5. `finalizeDraftInvoiceAction` and `recordPayment` have TOCTOU race conditions (no row lock / atomic RPC).
  6. `uq_stock_movements_idempotency` omits `location_id`, breaking multi-warehouse split deductions (`23505`).
  7. `v_warehouse_stock_summary` ignores `status = 'allocated'` (default status), showing inflated available stock.
  8. `billing.ts:266` masks 0 live invoices with 3 fake `BASELINE_INVOICES`.

### Workflow 4: Warehouse Transfer → Source Deduction → Destination Receipt
- **Trace:** `app/admin/page.tsx:297` links to `/admin/inventory/adjust` labeled `"Stock Adjustment / Transfer"`.
- **Breaks:** **Not implemented.** `adjust/page.tsx:39` locks `locationId` to `BASELINE_LOCATIONS[0].id`. No destination warehouse, no paired `-qty`/`+qty` transfer RPC, no `warehouse_transfer` enum value in `stock_movement_type`.

### Workflow 5: Sales Return → Stock Reconciliation
- **Trace:** `movements/page.tsx:135` lists `customer_return` in filter dropdown; `admin/page.tsx:213` formats it with `+`.
- **Breaks:** **Not implemented.** No sales-return form, credit note table, tax reversal, or refund reconciliation exists anywhere (only full `cancelInvoiceAction`, which lacks check preventing cancellation of already-`paid` invoices and crashes with `"Admin"` UUID if unauth).

---

## 3. Existing `scratch/*.mjs` Script Coverage (NOT Executed)

| Script | Touches Live DB / FS? | Actual Coverage |
|---|---|---|
| `scratch/test_customer_price_negotiation.mjs` | Read-only `.select().limit(1)` if `.env.local` exists | Standalone math check + optional schema probe; stock checks are `console.log` strings only |
| `scratch/test_phase4_all_scenarios.mjs` | Purely in-memory | 12 simulated local JS helper functions — **imports 0 app files** |
| `scratch/test_phase5_backup_disaster_recovery.mjs` | Creates/deletes temp file in `.backup-vault/` | Tests Node `crypto`/`zlib` round-trip + simulated lock/retention/restore — **imports 0 `lib/backup/*` files** |
| `scratch/test_phase5_storage_scenarios.mjs` | Purely in-memory | 14 simulated local helpers — **imports 0 `lib/actions/storage.ts` code** |

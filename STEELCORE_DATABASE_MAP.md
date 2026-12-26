# SteelCore ERP — Complete Database & Migration Map

**Audit Date:** 2026-12-25 (Strictly Read-Only)  
**Scope:** `supabase/migrations/20261102000001..20261217000012` (12 files), `types/database.types.ts` (1,188 lines), 4 root migration review docs.  
**Shorthand:** `M01`–`M12` = migrations 001–012.

---

## 1. Schema Summary

- **Extensions:** `uuid-ossp`, `pgcrypto` (`M01:9-10`).
- **Base Tables:** **23** (all `ENABLE ROW LEVEL SECURITY`; **0** `FORCE ROW LEVEL SECURITY`).
- **Enums:** **7** (`user_role_type`, `measurement_unit`, `stock_movement_type`, `customer_type`, `quotation_status`, `invoice_status`, `payment_mode`).
- **Views:** **2** (`v_inventory_stock_balances`, `v_warehouse_stock_summary`).
- **Sequences / Materialized Views:** **0 / 0**.
- **Explicit Index Statements:** **32** (31 unique names; duplicates noted).
- **Functions (all `SECURITY DEFINER`):** **8**.
- **Triggers:** **8** (7 `updated_at` triggers + `on_auth_user_created`).
- **RLS Policies:** **58** (55 on `public.*`, 3 on `storage.objects`).
- **Storage Buckets:** **1** (`product-images`, public, 5 MB limit, allows `image/svg+xml`).

---

## 2. Enums (7 Total)

| Enum | Allowed Values | Defined |
|---|---|---|
| `user_role_type` | `'owner'`, `'admin'`, `'sales_staff'`, `'inventory_staff'` | `M01:16-20` |
| `measurement_unit` | `'piece'`, `'kg'`, `'meter'`, `'bundle'`, `'tonne'` | `M01:22-26` |
| `stock_movement_type` | `'opening_stock'`, `'purchase_receipt'`, `'sales_deduction'`, `'customer_return'`, `'supplier_return'`, `'damaged_scrap'`, `'inventory_adjustment'` | `M01:28-40` |
| `customer_type` | `'fabricator'`, `'builder_contractor'`, `'retail_walkin'`, `'institutional'` | `M01:42-46` |
| `quotation_status` | `'draft'`, `'submitted'`, `'priced'`, `'sent_to_customer'`, `'accepted'`, `'converted_to_invoice'`, `'rejected'`, `'expired'` | `M01:48-61` |
| `invoice_status` | `'draft'`, `'issued'`, `'partially_paid'`, `'paid'`, `'cancelled'` | `M01:63-67` |
| `payment_mode` | `'cash'`, `'upi'`, `'neft_rtgs'`, `'cheque'`, `'card'` | `M01:69-73` |

---

## 3. Base Tables (23 Effective Tables After M01–M12)

| # | Table | PK | Key Columns & Notable ALTERs | Foreign Keys (`ON DELETE`) | Constraints / Notes |
|---|---|---|---|---|---|
| 1 | `profiles` | `id UUID` | `full_name`, `phone`, `department`, `is_active`, `created_at`, `updated_at` | `id -> auth.users(id) CASCADE` | Trigger `updated_at` |
| 2 | `user_roles` | `id UUID` | `user_id`, `role user_role_type`, `granted_by`, `created_at` | `user_id -> profiles CASCADE`, `granted_by -> profiles SET NULL` | `UNIQUE(user_id, role)` (allows multi-role users!) |
| 3 | `business_settings` | `id UUID` | `business_name` (`'SteelCore Industrial Systems'`), `trade_name`, `gstin`, `pan`, `address_line1/2`, `city` (`'Bengaluru'`), `state` (`'Karnataka'`), `pincode` (`'560058'`), `primary_phone`, `whatsapp_number`, `email`, `default_tax_rate`, `invoice_prefix` (`'SJ-INV-'`), `quotation_prefix` (`'SJ-QTN-'`), `updated_by`, `updated_at` | `updated_by -> profiles SET NULL` | No 0–100 CHECK on `default_tax_rate`; legacy `SJ-` prefix default |
| 4 | `product_categories` | `id UUID` | `slug UNIQUE`, `name`, `description`, `image_url`, `display_order`, `is_active`, `created_at`, `updated_at` | — | Trigger `updated_at` |
| 5 | `products` | `id UUID` | `category_id`, `slug UNIQUE`, `name`, `short_description`, `description`, `brand`, `grade`, `material`, `standard_code`, `hsn_code`, `tax_rate`, `is_active`, `is_featured`, `image_url`, `reorder_threshold` *(M05)*, timestamps | `category_id -> product_categories RESTRICT` | No 0–100 CHECK on `tax_rate`; duplicates `grade`/`reorder_threshold` w/ variants |
| 6 | `product_variants` | `id UUID` | `product_id`, `sku UNIQUE`, `variant_name`, `dimension_text`, `thickness_mm`, `length_meters`, `weight_kg_per_meter`, `primary_unit`, `secondary_unit`, `conversion_factor`, `min_reorder_level`, `is_active`, `purchase_cost` *(M05)*, `selling_price` *(M05)*, `grade` *(M05)*, timestamps | `product_id -> products CASCADE` | Trigger `updated_at` |
| 7 | `stock_locations` | `id UUID` | `code UNIQUE`, `name`, `location_type` (`TEXT`), `description`, `is_active`, `created_at` | — | `location_type` unconstrained TEXT |
| 8 | `stock_movements` | `id UUID` | `variant_id`, `location_id`, `movement_type`, `quantity NUMERIC(14,3)`, `unit`, `reference_doc_type`, `reference_doc_id`, `reason`, `recorded_by`, `created_at` | `variant_id -> product_variants RESTRICT`, `location_id -> stock_locations RESTRICT`, `recorded_by -> profiles SET NULL` | `ck_stock_movement_nonzero`, `ck_stock_movement_direction`; **no DB immutability trigger**; **`uq_stock_movements_idempotency` missing `location_id`!** |
| 9 | `customers` | `id UUID` | `name`, `company_name`, `customer_type`, `phone`, `whatsapp`, `email`, `gstin`, `pan`, `billing_address`, `shipping_address`, `credit_limit`, `credit_days`, `is_active`, timestamps | — | Trigger `updated_at` |
| 10 | `suppliers` | `id UUID` | `name`, `contact_person`, `phone`, `email`, `gstin`, `address`, `materials_supplied TEXT[]`, `is_active`, timestamps | — | Trigger `updated_at` |
| 11 | `purchases` | `id UUID` | `purchase_number UNIQUE`, `supplier_id`, `invoice_date`, `status` (`TEXT`), `total_amount`, `tax_amount`, `notes`, `created_by`, `created_at` | `supplier_id -> suppliers RESTRICT`, `created_by -> profiles RESTRICT` | `status` unconstrained TEXT (backup engine wrongly calls this `purchase_orders`!) |
| 12 | `purchase_items` | `id UUID` | `purchase_id`, `variant_id`, `ordered_qty`, `received_qty NOT NULL` *(no DEFAULT!)*, `unit`, `unit_price`, `tax_rate`, `total_price` | `purchase_id -> purchases CASCADE`, `variant_id -> product_variants RESTRICT` | Drift vs `database.types.ts:525` (`received_qty?:`) |
| 13 | `quotations` | `id UUID` | `quotation_number UNIQUE`, `customer_id NULL`, `prospect_name/phone/email`, `company_name`, `status`, `subtotal`, `tax_amount`, `total_amount`, `validity_days`, `delivery_location`, `source`, `notes`, `created_by`, `customer_expected_total` *(M08)*, `agreed_total` *(M08)*, `created_at` | `customer_id -> customers SET NULL`, `created_by -> profiles SET NULL` | `customer_id` nullable; `source` unconstrained |
| 14 | `quotation_items` | `id UUID` | `quotation_id`, `variant_id NULL`, `custom_item_name`, `quantity`, `unit`, `unit_price`, `tax_rate`, `total_price`, `customer_expected_price` *(M08)*, `agreed_price` *(M08)* | `quotation_id -> quotations CASCADE`, `variant_id -> product_variants SET NULL` | — |
| 15 | `invoices` | `id UUID` | `invoice_number UNIQUE`, `customer_id`, `quotation_id NULL`, `issue_date`, `due_date`, `status`, `subtotal`, `tax_amount`, `total_amount`, `paid_amount`, `balance_amount`, `eway_bill_number`, `created_by`, `discount_type/value/amount/reason/approved_by` *(M04)*, `taxable_amount/cgst/sgst/igst` *(M04)*, `customer_expected_total/counter_offer_total/agreed_total/negotiation_notes` *(M07)*, `created_at` | `customer_id -> customers RESTRICT`, `quotation_id -> quotations SET NULL`, `created_by -> profiles RESTRICT`, `discount_approved_by -> profiles SET NULL` | `CHECK (discount_type IN ('none','percentage','fixed'))`; no non-negative checks |
| 16 | `invoice_items` | `id UUID` | `invoice_id`, `variant_id`, `description`, `quantity`, `unit`, `unit_price`, `tax_rate`, `total_price`, `standard_price/negotiated_price/discount_amount` *(M04)*, `customer_expected_price/counter_offer_price` *(M07)* | `invoice_id -> invoices CASCADE`, `variant_id -> product_variants RESTRICT` | No `UPDATE`/`DELETE` SQL grant in M06–M08 |
| 17 | `payments` | `id UUID` | `invoice_id`, `customer_id`, `payment_date`, `amount`, `payment_mode`, `reference_number`, `notes`, `recorded_by`, `created_at` | `invoice_id -> invoices RESTRICT`, `customer_id -> customers RESTRICT`, `recorded_by -> profiles RESTRICT` | **Missing `CHECK (amount > 0)`**; no check that `customer_id` matches invoice |
| 18 | `audit_logs` | `id UUID` | `user_id NULL`, `action`, `entity_type`, `entity_id`, `ip_address`, `user_agent`, `details JSONB`, `created_at` | `user_id -> profiles SET NULL` | Append-only via RLS (no immutability trigger) |
| 19 | `whatsapp_logs` *(M08)* | `id UUID` | `invoice_id`, `customer_id`, `phone_number`, `message_type`, `template_name`, `status`, `meta_message_id`, `error_message`, `payload JSONB`, `sent_by`, `sent_at`, `created_at` | `invoice_id -> invoices SET NULL`, `customer_id -> customers SET NULL`, `sent_by -> profiles SET NULL` | `message_type`/`status` unconstrained |
| 20 | `backup_logs` *(M09/M10)* | `id UUID` | `backup_type`, `status`, `size_bytes`, `destination`, `backup_reference`, `notes`, `completed_at`, `checksum_sha256`, `encryption_algorithm`, `verified`, `verification_notes`, `restoration_tested_at`, `record_counts JSONB`, `created_at` | — | `backup_type`/`status` unconstrained |
| 21 | `backup_execution_locks` *(M10)* | `id TEXT` | `is_running`, `locked_at`, `locked_by`, `last_heartbeat` | — | No singleton CHECK |
| 22 | `backup_alerts` *(M10)* | `id UUID` | `alert_type`, `severity`, `message`, `details JSONB`, `resolved`, `resolved_at`, `created_at` | — | Unconstrained text enums |
| 23 | `invoice_item_allocations` *(M11)* | `id UUID` | `invoice_id`, `invoice_item_id`, `variant_id`, `location_id`, `allocated_quantity`, `unit`, `status`, `stock_movement_id`, `notes`, `created_at`, `updated_at` | `invoice_id -> invoices CASCADE`, `invoice_item_id -> invoice_items CASCADE`, `variant_id -> product_variants RESTRICT`, `location_id -> stock_locations RESTRICT`, `stock_movement_id -> stock_movements SET NULL` | `CHECK (allocated_quantity > 0)`, `CHECK (status IN ('reserved','allocated','dispatched','released'))`; **missing `updated_at` trigger** |

---

## 4. Views, Functions & Triggers

### Views (2)
1. **`v_inventory_stock_balances`** (`M03:157-210`): aggregates `stock_movements` per `(variant, location)`; omits `c.is_active = true`; **not `security_invoker = true`** (bypasses RLS); ignores reserved allocations.
2. **`v_warehouse_stock_summary`** (`M11:70-117`): 4 correlated subqueries per row; **not `security_invoker = true`**; missing `REVOKE FROM anon`; **BUG:** subtracts only `status = 'reserved'`, ignoring default `status = 'allocated'` (`M11:22`); `GREATEST(0, ...)` hides negative stock.

### Functions (8 — ALL `SECURITY DEFINER`)
| Function | `search_path` | Verified Defect |
|---|---|---|
| `is_active_staff()` (`M02:34`) | `public, auth` | Executable by `PUBLIC` |
| `current_user_role()` (`M02:48`) | `public, auth` | Nondeterministic `LIMIT 1` without `ORDER BY`; ignores `profiles.is_active` |
| `is_owner()` (`M02:61`) | `public, auth` | **CRITICAL:** ignores `profiles.is_active` |
| `is_owner_or_admin()` (`M02:76`) | `public, auth` | **CRITICAL:** ignores `profiles.is_active` (allows self-reactivation!) |
| `handle_updated_at()` (`M03:11`) | `public` | Over-privileged (`SECURITY DEFINER` unnecessary) |
| `handle_new_user()` (`M03:50`) | `public, auth` | **HIGH:** TOCTOU race condition (no lock around first-owner check); audit log inserted even on profile conflict |
| `get_database_size()` (`M09:7`) | **MISSING** | **HIGH:** no `search_path`, no role check, no `REVOKE FROM PUBLIC, anon` |
| `get_table_sizes()` (`M09:16`) | **MISSING** | **HIGH:** no `search_path`, no role check, no `REVOKE FROM PUBLIC, anon` |

### Triggers
- 7 `handle_updated_at()` triggers (`profiles`, `business_settings`, `product_categories`, `products`, `product_variants`, `customers`, `suppliers`). **Missing on `invoice_item_allocations` (M11).**
- 1 `on_auth_user_created` trigger on `auth.users` (`M03:138-149`).
- **Missing:** Immutability triggers on `stock_movements` and `audit_logs`.

---

## 5. Notable RLS Policy Defects & Conflicts (58 Total Active Policies)

1. **`M11:45` [FATAL `22P02`]:** References `'inventory_manager'` instead of `'inventory_staff'`. Missing `DROP POLICY IF EXISTS`.
2. **`M11:39` [CRITICAL]:** `invoice_item_allocations` SELECT uses `USING (true)` for `authenticated`. Missing `DROP POLICY IF EXISTS`.
3. **`M02:406` [VERIFIED BUG]:** `quotation_items` anonymous INSERT checks `EXISTS (SELECT 1 FROM public.quotations ...)`, which fails because `anon` has no `SELECT` policy on `quotations`.
4. **`M02:428` [VERIFIED BUG]:** `quotations` staff policy is `UPDATE` only — no staff `INSERT`/`DELETE` for counter/phone/draft quotes.
5. **`M02:195-200`, `213`, `222`, `251`, `540`:** Rely on `is_owner()` / `is_owner_or_admin()` which ignore `profiles.is_active`.
6. **`M02:213`:** `"Only Owner can manage owner roles"` actually permits managing *all* roles and self-deletion.
7. **`M02:251`:** Policy named `"Only Owner can modify business settings"` permits `admin` too.
8. **`M02:477`:** Allows `sales_staff` to `DELETE` issued invoices (no draft-only restriction).
9. **`M02:363,477,525` & `M08:38`:** Omit `created_by = auth.uid()` / `recorded_by = auth.uid()` / `sent_by = auth.uid()`.
10. **Storage (`M05:68-90`, `M09:67-76`):** `product-images` allows `image/svg+xml` (XSS); any `is_active_staff()` can upload anywhere; no `UPDATE` policy.

### Duplicate / Redundant Indexes
- `idx_invoices_status` declared twice (`M01:389` & `M04:25`).
- `idx_invoices_customer_id` (`M04:27`) duplicates `idx_invoices_customer` (`M01:388`).
- `idx_products_is_active` (`M05:62`) duplicates `idx_products_active` (`M01:377`).
- `idx_variants_sku` (`M01:379`) and `idx_categories_slug` (`M05:65`) duplicate UNIQUE constraint indexes.

---

## 6. Seed Data vs. Empty Tables

- **Seeded:** 1 `business_settings` (`SteelCore Industrial Systems`, prefixes `SJ-INV-`/`SJ-QTN-`), 3 `stock_locations` (`LAG-YARD-A`, `LAG-SHED-B`, `PEE-WH-C`), 10 `product_categories`, 5 `products`, 7 `product_variants`, 1 `storage.buckets` (`product-images`), 1 `backup_execution_locks` (`daily_backup_lock`).
- **NOT Seeded (0 rows):** `stock_movements`, `customers`, `suppliers`, `purchases`, `purchase_items`, `quotations`, `quotation_items`, `invoices`, `invoice_items`, `invoice_item_allocations`, `payments`, `whatsapp_logs`, `backup_logs`, `backup_alerts`, `profiles`, `user_roles`, `audit_logs`.
- **Migration 012 Zero-Row Bug (`M12:10-45`):** UPDATE filters for `'Sri Jenukal ...'` and `'Peenya Regional Warehouse C'`, whereas M03/M11 insert `'SteelCore Industrial Systems'` and `'Peenya Industrial Warehouse'` → **0 rows updated** on clean deploy!

---

## 7. Drift: SQL Schema vs. `types/database.types.ts`

- **`[VERIFIED BUG]` `purchase_items.Insert.received_qty`** (`types:525`): optional in TS (`?:`), `NOT NULL` with no default in SQL (`M01:264`).
- **All `Relationships: []`:** Missing FK metadata for typed joins.
- **Wrongly optional on `Row`:** `quotations.customer_expected_total/agreed_total`, `quotation_items.customer_expected_price/agreed_price`, `backup_logs.checksum_sha256/encryption_algorithm/verified/verification_notes/restoration_tested_at/record_counts`.
- **Wrongly required on `Insert` (SQL has DEFAULT):** `business_settings` (`business_name`, `address_line1`, `city`, `state`, `pincode`), `products` (`grade`, `material`), `product_variants` (`primary_unit`), `stock_locations` (`location_type`), `purchases` (`invoice_date`), `quotation_items` (`unit_price`, `total_price`), `invoices` (`issue_date`, `due_date`), `payments` (`payment_date`, `payment_mode`).
- **Outdated Markdown Docs:** All 4 root docs (`final-sql-deployment-checklist.md`, `migration-003-error-fix-report.md`, `supabase-pre-migration-review.md`, `supabase-production-migration-review.md`) only describe M01–M03 and `Sri Jenukal Steel & Hardware`, claiming zero TOCTOU race and blocked `sales_staff` supplier reads (both false in actual SQL).

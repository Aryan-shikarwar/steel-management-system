# Supabase Pre-Migration Verification & Architecture Review
## Sri Jenukal Steel & Hardware • Laggere, Bengaluru

**Document Status:** Complete & Awaiting Migration Approval  
**Audit Date:** November 2, 2026  
**Auditor Role:** Principal PostgreSQL Architect & Application Security Engineer  
**Execution Policy:** Read-Only Audit (No SQL executed, no files modified, credentials protected)  

---

## 1. Executive Pre-Migration Verdict

| Status Check | Result | Details |
| :--- | :--- | :--- |
| **Environment Variable Detection** | **Confirmed Valid** | `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, and `SUPABASE_SERVICE_ROLE_KEY` are detected in `.env.local`. Valid `https://` endpoint verified without exposing secrets. |
| **SQL Syntax & Dependencies** | **Passed** | Clean DDL order: Types $\rightarrow$ Tables $\rightarrow$ Indexes $\rightarrow$ Constraints $\rightarrow$ RLS Policies $\rightarrow$ Functions & Triggers $\rightarrow$ View $\rightarrow$ Seed Data. |
| **RLS Coverage** | **100% Covered** | All 18 tables have RLS enabled with explicit SELECT, INSERT, UPDATE, and DELETE policies. |
| **Security DEFINER Hardening** | **Passed** | All 6 functions explicitly lock `SET search_path = public, auth` to prevent search-path injection. |
| **Ledger Immutability** | **Guaranteed** | No `UPDATE` or `DELETE` policies on `stock_movements` or `audit_logs`. |
| **Duplicate Seed Risk** | **Actionable Finding** | Opening stock ledger entries in Migration 003 lack a unique natural key if executed more than once. |
| **Demo Data Isolation** | **Flagged** | GSTIN, PAN, Phone, and 8,900 kg opening stock are demonstration data that must not be confused with physical yard stock. |
| **Migration Readiness** | **Ready with Recommendations** | Migrations are ready to apply upon user approval. |

---

## 2. Environment & Connection Verification

- **Environment Detection:** The Next.js environment loader confirms that `NEXT_PUBLIC_SUPABASE_URL` is populated with a valid HTTPS Supabase project host (`*.supabase.co`).
- **Secret Protection:** `SUPABASE_SERVICE_ROLE_KEY` is present and excluded from client-side bundles. Browser execution guard in `lib/supabase/env.ts` is active.
- **Git Protection:** `.gitignore` excludes `.env*.local`.

---

## 3. Migration Dependency & Syntax Audit

The three migration files in `supabase/migrations/` follow strict dependency sequencing:

```mermaid
flowchart TD
    M1["1. 20261102000001_core_schema.sql"] -->|Defines tables, enums, FKs & indexes| M2["2. 20261102000002_row_level_security.sql"]
    M2 -->|Enables RLS, grants role access| M3["3. 20261102000003_seed_and_functions.sql"]
    M3 -->|Triggers, stock view & seed records| LIVE["Live Supabase Database Ready"]
```

### 3.1 Migration 1: `20261102000001_core_schema.sql` (391 lines)
- **Extensions:** Installs `uuid-ossp` and `pgcrypto` if not exists.
- **Enums (7):** `user_role_type`, `measurement_unit`, `stock_movement_type`, `customer_type`, `quotation_status`, `invoice_status`, `payment_mode`. Wrapped in `DO $$ BEGIN ... EXCEPTION WHEN duplicate_object THEN null; END $$;` to ensure idempotency.
- **Tables (15 Core Business Tables):**
  1. `profiles` (references `auth.users(id) ON DELETE CASCADE`)
  2. `user_roles` (references `profiles(id)`, unique constraint `uq_user_roles(user_id, role)`)
  3. `business_settings` (organization GSTIN, address, prefixes)
  4. `product_categories` (slug, display_order)
  5. `products` (references `product_categories(id) ON DELETE RESTRICT`)
  6. `product_variants` (references `products(id) ON DELETE CASCADE`, unique `sku`)
  7. `stock_locations` (unique `code`)
  8. `stock_movements` (references `product_variants`, `stock_locations`, `profiles`)
  9. `customers` (customer type, credit limit, phone, GSTIN)
  10. `suppliers` (contact, materials supplied array, phone)
  11. `purchases` (references `suppliers`, unique `purchase_number`)
  12. `purchase_items` (references `purchases`, `product_variants`)
  13. `quotations` (references `customers`, `profiles`, unique `quotation_number`)
  14. `quotation_items` (references `quotations`, `product_variants`)
  15. `invoices` (references `customers`, `quotations`, `profiles`, unique `invoice_number`)
  16. `invoice_items` (references `invoices`, `product_variants`)
  17. `payments` (references `invoices`, `customers`, `profiles`)
  18. `audit_logs` (references `profiles`, JSONB payload)
- **Constraints & Indexes:**
  - `ck_stock_movement_nonzero`: Enforces `quantity != 0`.
  - `ck_stock_movement_direction`: Inward movements (`opening_stock`, `purchase_receipt`, `customer_return`) must be $> 0$; outward movements (`sales_deduction`, `supplier_return`, `damaged_scrap`) must be $< 0$.
  - `uq_stock_movements_idempotency`: Partial unique index `ON public.stock_movements (reference_doc_type, reference_doc_id, variant_id, movement_type) WHERE reference_doc_id IS NOT NULL;`.
  - B-tree indexes created on all foreign key columns and search vectors.

### 3.2 Migration 2: `20261102000002_row_level_security.sql` (515 lines)
- **RLS Enabled:** `ALTER TABLE ... ENABLE ROW LEVEL SECURITY;` on all 18 tables.
- **Helper Functions:**
  - `is_active_staff()`: STABLE, SECURITY DEFINER, checks `profiles.is_active = true`.
  - `current_user_role()`: STABLE, SECURITY DEFINER, returns user's primary role.
  - `is_owner()`: STABLE, SECURITY DEFINER, checks if user has `owner` role.
  - `is_owner_or_admin()`: STABLE, SECURITY DEFINER, checks if role $\in$ (`owner`, `admin`).
- **Policy Enforcement Matrix:**
  - **Public / Anonymous:** Can `SELECT` only active product categories, active products, and active product variants (`is_active = true`). Can `INSERT` quotation enquiries where `source = 'website'` and `status = 'submitted'`.
  - **Authenticated Staff:** Can read stock locations, stock movements, business settings, quotations, and active profiles.
  - **Sales Staff:** Can create/update quotations, invoices, payments, and customers.
  - **Inventory Staff:** Can record purchases and insert stock movements.
  - **Owner / Admin:** Full authority to manage products, variants, staff accounts, and view audit logs.
  - **Privilege Escalation Defense:** Staff cannot modify their own `user_roles` record (`user_id != auth.uid()`). Only existing owners can assign or grant the `owner` role.
  - **Immutability:** No `UPDATE` or `DELETE` policies on `stock_movements` or `audit_logs`.

### 3.3 Migration 3: `20261102000003_seed_and_functions.sql` (310 lines)
- **Automated `updated_at` Trigger:** `handle_updated_at()` dynamically attached to all mutable tables (excluding append-only tables `stock_movements` and `audit_logs`).
- **User Bootstrap Trigger (`handle_new_user`):**
  - Attached to `auth.users` on `AFTER INSERT`.
  - First registrant on a clean database is automatically provisioned as active `owner`.
  - All subsequent registrants are provisioned with `assigned_role := NULL` and `is_active := false`, requiring administrator activation.
- **Aggregated Real-Time View (`v_inventory_stock_balances`):**
  - Joins variants, products, categories, locations, and movements.
  - Calculates `current_stock = COALESCE(SUM(quantity), 0)`.
  - Derives status: `OUT_OF_STOCK` (stock $\le 0$), `LOW_STOCK` (stock $\le$ min reorder level), or `IN_STOCK`.
  - Restricted to `authenticated` staff (`REVOKE ALL ON v_inventory_stock_balances FROM anon;`).

---

## 4. Database Function Security & Search Path Audit

Every database function complies with PostgreSQL application security hardening standards:

| Function | Security Definer | Volatility | Explicit `search_path` | Risk Assessment |
| :--- | :--- | :--- | :--- | :--- |
| `public.is_active_staff()` | Yes | STABLE | `SET search_path = public, auth` | **Secure** (No hijack risk) |
| `public.current_user_role()` | Yes | STABLE | `SET search_path = public, auth` | **Secure** (No hijack risk) |
| `public.is_owner()` | Yes | STABLE | `SET search_path = public, auth` | **Secure** (No hijack risk) |
| `public.is_owner_or_admin()` | Yes | STABLE | `SET search_path = public, auth` | **Secure** (No hijack risk) |
| `public.handle_updated_at()` | Yes | VOLATILE | `SET search_path = public` | **Secure** (No hijack risk) |
| `public.handle_new_user()` | Yes | VOLATILE | `SET search_path = public, auth` | **Secure** (No hijack risk) |

---

## 5. Seed Inventory & Demo Data Identification

### 5.1 Seeded Product Hierarchy
- **10 Industrial Categories Seeded:**
  `cr-hr-pipes`, `ms-angles`, `steel-channels`, `square-rods`, `flats`, `hexagon-rods`, `round-bars`, `window-sections`, `hr-cr-sheets`, `gp-sheets`.
- **2 Storage Locations Seeded:**
  - `LAG-YARD-A`: Laggere Central Yard (outdoor yard)
  - `LAG-SHED-B`: Laggere Covered Shed B (indoor warehouse)
- **5 Representative Products Seeded:**
  1. `ms-square-hollow-section` (SHS Pipe - IS 4923)
  2. `ms-round-erw-pipe` (ERW Pipe - IS 1239)
  3. `equal-ms-angle` (Equal Angle - IS 2062)
  4. `ismc-structural-channel` (ISMC Channel - IS 808)
  5. `hot-rolled-ms-flat` (HR Flat - IS 1731)
- **7 SKUs & Variants Seeded:**
  - `SHS-25x25x2.0` (25x25mm - 2.0mm)
  - `SHS-50x50x2.5` (50x50mm - 2.5mm)
  - `PIP-RND-1.5IN-B` (1.5" NB Class B)
  - `ANG-50x50x5` (50x50x5mm)
  - `ANG-75x75x6` (75x75x6mm)
  - `CHN-ISMC-100` (ISMC 100x50mm)
  - `FLT-50x6` (50x6mm)

### 5.2 Critical Demo Data Identification
> [!IMPORTANT]
> The following records are baseline demonstration data and **must NOT be mistaken for actual physical counts or verified client business filings**:
> 1. **Placeholder GSTIN & PAN:** `business_settings` seeds GSTIN `29ABCDE1234F1Z5` and PAN `ABCDE1234F`. These must be updated with Sri Jenukal's real government registration numbers before issuing official invoices.
> 2. **Demo Opening Stock Balances:**
>    - 120 pcs `SHS-25x25x2.0`
>    - 85 pcs `SHS-50x50x2.5`
>    - 60 pcs `PIP-RND-1.5IN-B`
>    - 1,500 kg `ANG-50x50x5`
>    - 2,400 kg `ANG-75x75x6`
>    - 3,200 kg `CHN-ISMC-100`
>    - 1,800 kg `FLT-50x6`
>    **Total Demo Stock:** 265 pieces + 8,900 kg (~8.9 metric tonnes).  
>    These figures exist solely to populate baseline charts and test reorder alerts.

---

## 6. Schema Consistency, Duplicate Seed Risks & GST Audit

### 6.1 Application Schema vs. Migration Consistency
- Verified TypeScript definitions in [`types/database.types.ts`](file:///Users/aryan/Desktop/WEBD1/types/database.types.ts) are a **100% exact match** for table structures, column data types, nullability, relationships, and enum values.

### 6.2 Duplicate Seed Risk (Idempotency Audit)
- **Findings in Migration 003 Section 4.6:**
  The `stock_movements` opening stock seeds use `reference_doc_id = NULL`.  
  The unique index `uq_stock_movements_idempotency` only indexes rows `WHERE reference_doc_id IS NOT NULL`.  
  **Impact:** If Migration 003 is executed multiple times, PostgreSQL's `ON CONFLICT DO NOTHING` on `stock_movements` will not detect a conflict (because primary keys are newly generated UUIDs and the partial unique index ignores null reference IDs). This would insert duplicate opening stock rows, doubling the baseline inventory count.
  **Mitigation:** Ensure Migration 003 is executed exactly once during initial database provisioning.

### 6.3 Hardcoded GST Audit
- `default_tax_rate NUMERIC(5,2) NOT NULL DEFAULT 18.00` is hardcoded across tables and `business_settings`.
- While 18% is standard for structural steel under Indian GST (Chapters 72 and 73), other items (paints, fasteners, hand tools) vary between 12% and 28%.
- The schema currently stores a scalar `tax_amount` and `tax_rate` rather than splitting into separate `cgst_amount`, `sgst_amount`, and `igst_amount` columns. In Phase 4 (Billing), these should be calculated dynamically based on GSTIN state prefixes.

---

## 7. Migration Execution Readiness & Recommendations

### Recommended Execution Path:
When approved, apply the migrations sequentially using the Supabase SQL Editor or Supabase CLI:
1. `supabase/migrations/20261102000001_core_schema.sql`
2. `supabase/migrations/20261102000002_row_level_security.sql`
3. `supabase/migrations/20261102000003_seed_and_functions.sql`

### Pre-requisites for the User:
- Have your Supabase project dashboard open at [https://supabase.com/dashboard](https://supabase.com/dashboard).
- If using the Supabase Web Dashboard, paste each file into the **SQL Editor** and run them in sequence (1, then 2, then 3).

**Waiting for user authorization before applying migrations.**

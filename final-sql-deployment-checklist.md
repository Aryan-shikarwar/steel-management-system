# Final SQL Safety Review & Pre-Deployment Checklist
## Sri Jenukal Steel & Hardware • Laggere, Bengaluru

**Document Status:** Final Pre-Deployment Safety Assessment  
**Review Date:** November 2, 2026  
**Auditor Role:** Principal PostgreSQL Security Engineer & Database Architect  
**Review Scope:** `20261102000001_core_schema.sql`, `20261102000002_row_level_security.sql`, `20261102000003_seed_and_functions.sql`  

---

## 1. Owner Bootstrap Security Analysis

### 1.1 Can an unauthorized person register first and become Owner?
- **Analysis of `handle_new_user()`:**
  The trigger determines first-user status using:
  ```sql
  SELECT (
      NOT EXISTS (SELECT 1 FROM public.profiles LIMIT 1) AND
      NOT EXISTS (SELECT 1 FROM public.user_roles WHERE role = 'owner')
  ) INTO is_first_user;
  ```
- **Finding:** **Yes, if public signup is left open before the owner registers.**  
  If the application is deployed with public signups enabled in Supabase Auth (`auth.users`), the first person who submits a registration—regardless of identity—will satisfy `is_first_user = true` and receive the `owner` role.
- **Controlled Setup Protocol (Operational Mitigation):**
  To ensure only the legitimate owner obtains ownership:
  1. **Option A (Safest):** In Supabase Dashboard $\rightarrow$ **Authentication** $\rightarrow$ **Sign Up**, set **"Allow new users to sign up" to OFF**. Then use the Supabase Dashboard **Users** tab to invite the owner (`Invite User`), or run an administrative invite script.
  2. **Option B (Immediate Registration):** Apply the migrations and immediately complete the owner sign-up at `/admin/login` before public website launch or domain sharing.

### 1.2 Can subsequent users escalate privileges?
- **Verdict:** **NO. Strictly prevented.**
  - Once the single owner profile exists, `is_first_user` evaluates to `false` for all subsequent registrants.
  - Subsequent users receive `assigned_role := NULL` and `user_active_state := false`.
  - In `20261102000002_row_level_security.sql`, RLS policy `"Owner/Admin can manage staff roles"` requires `is_owner_or_admin()`, strictly prohibits assigning `'owner'`, and prohibits modifying one's own row (`user_id != auth.uid()`).
  - Only an existing Owner (`is_owner()`) can grant or modify the `owner` role.
  - Inactive staff without roles are completely blocked from accessing `/admin/*` by Next.js middleware and Supabase RLS.

### 1.3 Can an existing owner be deactivated or replaced through public signup?
- **Verdict:** **NO.**
  - Re-registering with an existing email is rejected by Supabase Auth (`auth.users` unique email constraint).
  - Even if a malicious user creates a new account, `handle_new_user()` sees that an owner already exists and assigns `assigned_role := NULL; is_active := false;`.
  - `ON CONFLICT (id) DO NOTHING` prevents profile overwrites.
  - Existing owner privileges remain untouched.

---

## 2. Migration 003 Idempotency & Production Data Preservation

| Idempotency Check | Migration Implementation | Verdict |
| :--- | :--- | :--- |
| **Product Categories** | `INSERT ... ON CONFLICT (slug) DO UPDATE SET name = EXCLUDED.name, description = EXCLUDED.description, display_order = EXCLUDED.display_order;` | **100% Safe** — Updates metadata without duplicating rows or changing IDs. |
| **Standard Products** | `INSERT ... ON CONFLICT (slug) DO UPDATE SET name = EXCLUDED.name, grade = EXCLUDED.grade, material = EXCLUDED.material, standard_code = EXCLUDED.standard_code, tax_rate = EXCLUDED.tax_rate, short_description = EXCLUDED.short_description;` | **100% Safe** — Preserves product records and IDs; prevents duplicate slugs. |
| **Product Variants** | `INSERT ... ON CONFLICT (sku) DO NOTHING;` | **100% Safe** — SKUs are unique; existing variants and reorder levels are never overwritten. |
| **Stock Locations** | `INSERT ... ON CONFLICT (code) DO NOTHING;` | **100% Safe** — Codes are unique (`LAG-YARD-A`, `LAG-SHED-B`). |
| **Business Settings Overwrite Risk** | Deterministic ID `'b0000000-0000-0000-0000-000000000001'`. The `DO UPDATE SET` clause updates only shop address/name templates, leaving `gstin`, `pan`, `primary_phone`, `whatsapp_number`, `email`, and `default_tax_rate` untouched. | **Safe** — Configured owner tax IDs and contact info are preserved if re-run. |
| **Stock Movement Duplication** | Section 4.6 (which previously contained fictional opening stock) **has been completely removed**. There are zero `stock_movements` inserts in Migration 003. | **Zero Risk** — Repeated execution cannot duplicate inventory movements. |

---

## 3. GST Architecture Assessment

### 3.1 Product-Level Tax & HSN Code Support
- **`public.products`:**
  - `hsn_code TEXT` is natively supported for Chapter 72/73 steel products (e.g., `7214` for TMT/MS bars, `7216` for Angles/Channels, `7306` for ERW Hollow Sections).
  - `tax_rate NUMERIC(5,2) DEFAULT NULL` is natively supported, allowing each product to carry its specific statutory GST rate (e.g., 18.00% for structural steel, 12.00% or 28.00% for hardware/chemical goods).

### 3.2 Invoice & Purchase Line-Item Tax Calculations
- **`purchase_items` & `invoice_items`:**
  - Store `ordered_qty` / `quantity`, `unit_price`, `tax_rate`, and `total_price`.
  - Default `tax_rate` has been decoupled from 18.00% to `0.00`, requiring explicit tax calculation during billing.
  - Total consignment tax is stored at the header level (`purchases.tax_amount`, `invoices.tax_amount`).

### 3.3 Intra-State (CGST + SGST) vs. Inter-State (IGST) Support
- **Current Database Status:**
  - The schema currently stores unified scalar amounts (`tax_amount` and `tax_rate`).
  - Both `customers` and `suppliers` have a `gstin TEXT` column.
- **Identified Phase 4 Schema Requirements:**
  For full Indian statutory GST reporting (GSTR-1, GSTR-3B, e-Way bills):
  1. Sri Jenukal's home state is **Karnataka (State Code: `29`)**.
  2. **Intra-State Trade (Karnataka $\rightarrow$ Karnataka):** Transactions where the counterparty GSTIN begins with `29` must split tax into **CGST (50%) + SGST (50%)**.
  3. **Inter-State Trade (Outside Karnataka $\rightarrow$ Karnataka):** Direct primary mill dispatches (e.g. from SAIL or Tata Steel plants outside Karnataka) or inter-state sales must apply unified **IGST (100%)**.
  4. In Phase 4 (Billing Engine), dedicated fields (`cgst_amount`, `sgst_amount`, `igst_amount`, `is_interstate`) can be added to `invoices` and `purchases` without breaking existing tables.

---

## 4. Row Level Security (RLS) Matrix Audit

All 18 tables have RLS enabled with explicit least-privilege policies:

| Table | Anonymous / Public | Sales Staff | Inventory Staff | Admin / Owner |
| :--- | :--- | :--- | :--- | :--- |
| **`product_categories`** | Read active (`is_active = true`) | Read all | Read all | Full CRUD |
| **`products`** | Read active (`is_active = true`) | Read all | Read all | Full CRUD |
| **`product_variants`** | Read active (`is_active = true`) | Read all | Read all | Full CRUD |
| **`stock_locations`** | **Blocked (0 access)** | Read | Read | Full CRUD |
| **`stock_movements`** | **Blocked (0 access)** | Read | Read & Insert | Read & Insert (No UPDATE/DELETE) |
| **`customers`** | **Blocked (0 access)** | Read & Write | Read | Full CRUD |
| **`suppliers`** | **Blocked (0 access)** | **Blocked (0 access)** | Read & Write | Full CRUD |
| **`purchases`** | **Blocked (0 access)** | **Blocked (0 access)** | Read & Insert | Full CRUD |
| **`purchase_items`** | **Blocked (0 access)** | **Blocked (0 access)** | Read & Insert | Full CRUD |
| **`quotations`** | **Insert web quote only** (`source='website'`) | Read & Manage | Read only | Full CRUD |
| **`quotation_items`** | **Insert matching web item only** | Read & Manage | Read only | Full CRUD |
| **`invoices`** | **Blocked (0 access)** | Read & Manage | **Blocked (0 access)** | Full CRUD |
| **`invoice_items`** | **Blocked (0 access)** | Read & Manage | **Blocked (0 access)** | Full CRUD |
| **`payments`** | **Blocked (0 access)** | Read & Insert | **Blocked (0 access)** | Full CRUD |
| **`audit_logs`** | **Blocked (0 access)** | Insert own actions | Insert own actions | Read only (No UPDATE/DELETE) |
| **`business_settings`** | **Blocked (0 access)** | Read | Read | Full CRUD |
| **`profiles`** | **Blocked (0 access)** | Read/edit own | Read/edit own | Full CRUD |
| **`user_roles`** | **Blocked (0 access)** | Read own role | Read own role | Admin: manage staff; Owner: manage all |

> [!IMPORTANT]
> **Anonymous Protection Confirmed:** Anonymous public visitors have **zero access** to stock levels, purchase prices, suppliers, customer contact details, sales invoices, audit trails, or business settings. They can only view published catalog items and submit a preliminary website quotation inquiry.

---

## 5. Migration Execution Order

Execute the three migration scripts in this exact sequence:

```mermaid
flowchart LR
    M1["1. 20261102000001_core_schema.sql\n(Tables, Types, Constraints, Indexes)"] --> M2["2. 20261102000002_row_level_security.sql\n(RLS Enabled, 44 Policies, Security Functions)"] --> M3["3. 20261102000003_seed_and_functions.sql\n(Triggers, Stock Balances View, Clean Seed Catalog)"]
```

---

## 6. Post-Migration Verification Queries

After executing the migrations in your Supabase SQL Editor, run these verification queries to confirm a healthy, production-ready database:

```sql
-- 1. Verify all 18 tables are present in public schema
SELECT count(*) AS total_tables 
FROM information_schema.tables 
WHERE table_schema = 'public' AND table_type = 'BASE TABLE';
-- Expected result: 18

-- 2. Verify RLS is enabled on every business table (must return 0 unshielded tables)
SELECT tablename 
FROM pg_tables 
WHERE schemaname = 'public' 
  AND rowsecurity = false;
-- Expected result: 0 rows

-- 3. Verify security functions have explicit search_path set
SELECT proname, prosecdef, proconfig
FROM pg_proc 
WHERE proname IN ('is_active_staff', 'current_user_role', 'is_owner', 'is_owner_or_admin', 'handle_new_user', 'handle_updated_at');
-- Expected result: 6 rows, all with prosecdef = true and proconfig containing search_path

-- 4. Verify seed catalog items
SELECT 'categories' AS entity, count(*) FROM public.product_categories UNION ALL
SELECT 'products', count(*) FROM public.products UNION ALL
SELECT 'variants', count(*) FROM public.product_variants UNION ALL
SELECT 'locations', count(*) FROM public.stock_locations UNION ALL
SELECT 'stock_movements', count(*) FROM public.stock_movements;
-- Expected result:
-- categories: 10
-- products: 5
-- variants: 7
-- locations: 2
-- stock_movements: 0 (Clean baseline verified)

-- 5. Verify v_inventory_stock_balances view is accessible and returns clean zero balances
SELECT sku, variant_name, current_stock, stock_status 
FROM public.v_inventory_stock_balances;
-- Expected result: 7 rows, all current_stock = 0.000, stock_status = 'OUT_OF_STOCK'

-- 6. Verify Business Settings shell is initialized with clean NULL identifiers
SELECT business_name, gstin, pan, primary_phone, email, default_tax_rate 
FROM public.business_settings;
-- Expected result: 'Sri Jenukal Steel and Hardware', all tax and phone fields NULL
```

---

## 7. First-Time Deployment Safety Verdict

### **VERDICT: SAFE FOR LIVE DEPLOYMENT**

The migration suite is **production-ready and safe to execute** against your live Supabase project:
1. **Zero Destructive Commands:** Contains no `DROP TABLE`, `TRUNCATE`, or `DROP DATABASE` operations.
2. **Zero Fictional Inventory:** No fabricated stock movements exist in the seed scripts.
3. **Zero Placeholder Legal Identifiers:** Dummy GSTIN and PAN values have been eliminated.
4. **Idempotent Execution:** Every DDL statement uses `IF NOT EXISTS`, custom enums use exception trapping, and all 44 RLS policies use `DROP POLICY IF EXISTS`. Re-running the scripts will not corrupt state.
5. **Air-Tight Access Control:** The entire schema is protected by PostgreSQL Row Level Security.

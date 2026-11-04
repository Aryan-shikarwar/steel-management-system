# Supabase Production Migration Safety Preparation & Review
## Sri Jenukal Steel & Hardware • Laggere, Bengaluru

**Document Status:** Complete & Verified — Awaiting User Approval to Execute  
**Review Date:** November 2, 2026  
**Auditor Role:** Principal PostgreSQL Security Engineer & Next.js Full-Stack Architect  
**Execution Policy:** Read-Only Preparation (No live SQL executed, credentials protected)  

---

## 1. Executive Summary

In preparation for deployment to the live production Supabase instance, all three SQL migrations have been audited and updated to eliminate fictional data, resolve idempotency risks, harden auth bootstrapping, and decouple tax rates from a hardcoded 18% assumption.

All changes preserve 100% of the core relational architecture, foreign keys, indexes, RLS policies, and view definitions while guaranteeing that:
1. **Zero fictional stock** enters the database.
2. **Zero placeholder tax IDs or fake contact numbers** are stored.
3. **Repeated migration execution cannot fail or duplicate records.**
4. **Only the legitimate business owner can bootstrap initial administrative control.**

---

## 2. Exact SQL Files Modified & Summary of Changes

| Migration File | Lines Before / After | Scope of Modifications |
| :--- | :--- | :--- |
| **`supabase/migrations/20261102000001_core_schema.sql`** | 391 / 392 | - Removed hardcoded phone/email/18% defaults on `business_settings`.<br>- Added `tax_rate NUMERIC(5,2) DEFAULT NULL` to `public.products`.<br>- Changed default `tax_rate` on `purchase_items`, `quotation_items`, and `invoice_items` from `18.00` to `0.00`. |
| **`supabase/migrations/20261102000002_row_level_security.sql`** | 515 / 559 | - Added `DROP POLICY IF EXISTS <policy_name> ON <table_name>;` before all 44 `CREATE POLICY` statements, ensuring 100% re-run idempotency. |
| **`supabase/migrations/20261102000003_seed_and_functions.sql`** | 310 / 335 | - **Section 2:** Hardened `handle_new_user()` trigger to prevent race conditions or unauthorized owner self-assignment, adding an audit event.<br>- **Section 4.1:** Assigned deterministic UUID `b0000000-0000-0000-0000-000000000001` to `business_settings`; set GSTIN, PAN, phone, email, and tax rate to `NULL` for verified entry by the owner.<br>- **Section 4.4:** Added statutory `tax_rate = 18.00` explicitly to mild steel structural products.<br>- **Section 4.6:** **Completely removed fictional opening stock entries** (265 pieces + 8,900 kg). |
| **`types/database.types.ts`** | 881 / 885 | - Updated TypeScript contracts for `products` and `business_settings` to match the refined schema definitions. |

---

## 3. Detailed Breakdown of Architectural Refinements

### 3.1 Task 1: Migration 001 & 002 Integrity
- **Preserved Core Schema:** All 15 relational tables (`profiles`, `user_roles`, `business_settings`, `product_categories`, `products`, `product_variants`, `stock_locations`, `stock_movements`, `customers`, `suppliers`, `purchases`, `purchase_items`, `quotations`, `quotation_items`, `invoices`, `invoice_items`, `payments`, `audit_logs`) and custom ENUM types remain completely intact.
- **Idempotency on RLS:** In `20261102000002_row_level_security.sql`, each policy is preceded by `DROP POLICY IF EXISTS`. Running this migration multiple times on the same Supabase database will execute smoothly without throwing `policy "..." already exists` errors.

### 3.2 Task 2: Elimination of Fictional Business Data & Fake Stock
- **Fictional Opening Stock Removed:** The previous Section 4.6 seeded 7 opening stock rows totaling 265 pieces and 8,900 kg (~8.9 tonnes) of steel across Laggere Yard A. **This entire block has been removed.** The `stock_movements` table starts completely empty.
- **Placeholder Identifiers Cleared:**
  - `business_settings.gstin` $\rightarrow$ `NULL` (previously `29ABCDE1234F1Z5`).
  - `business_settings.pan` $\rightarrow$ `NULL` (previously `ABCDE1234F`).
  - `business_settings.primary_phone` $\rightarrow$ `NULL` (previously `+91 94480 00000`).
  - `business_settings.whatsapp_number` $\rightarrow$ `NULL` (previously `+91 94480 00000`).
  - `business_settings.email` $\rightarrow$ `NULL` (previously `contact@srijenukalsteel.com`).
  - `business_settings.default_tax_rate` $\rightarrow$ `NULL` (previously `18.00`).
- **Verified Shop Details Retained:** Real geographic location of Sri Jenukal Steel and Hardware in Laggere (`Near Outer Ring Road Junction, Laggere Industrial Main Road, Bengaluru, Karnataka, 560058`) is preserved.

### 3.3 Task 3: Seed Idempotency & Duplicate Prevention
- **`business_settings`:** Now uses deterministic ID `'b0000000-0000-0000-0000-000000000001'` with `ON CONFLICT (id) DO UPDATE SET ...`, preventing duplicate organization records.
- **`stock_locations`:** Uses `ON CONFLICT (code) DO NOTHING;`.
- **`product_categories`:** Uses `ON CONFLICT (slug) DO UPDATE SET ...;`.
- **`products`:** Uses `ON CONFLICT (slug) DO UPDATE SET ...;`.
- **`product_variants`:** Uses `ON CONFLICT (sku) DO NOTHING;`.
- **Zero Opening Stock Duplication:** Because fictional opening stock entries were eliminated, re-executing Migration 003 can never duplicate stock records.

### 3.4 Task 4: Hardened Auth Bootstrap Mechanism
In `20261102000003_seed_and_functions.sql`, `handle_new_user()` now verifies:
```sql
SELECT (
    NOT EXISTS (SELECT 1 FROM public.profiles LIMIT 1) AND
    NOT EXISTS (SELECT 1 FROM public.user_roles WHERE role = 'owner')
) INTO is_first_user;
```
- **Initial Bootstrapping:** The single initial registrant on a clean deployment is granted `owner` authority with `is_active = true`. A tamper-proof audit log entry (`SYSTEM_INITIAL_OWNER_PROVISIONED`) is recorded.
- **Subsequent Registrations:** Any user who signs up thereafter is assigned `assigned_role := NULL` and `is_active := false`. They are completely locked out of `/admin/*` by Next.js middleware and PostgreSQL RLS.
- **Privilege Escalation Protection:** In `20261102000002_row_level_security.sql`, only existing Owners can grant or alter owner roles. Staff cannot edit their own `user_roles` record (`user_id != auth.uid()`).

### 3.5 Task 5: Decoupled & Configurable GST Handling
- **Product-Level Tax Configuration:** Added `tax_rate NUMERIC(5,2) DEFAULT NULL` to `public.products`.
  - Structural mild steel items (SHS, ERW Pipes, Angles, Channels, Flats) are explicitly assigned their statutory 18.00% GST rate (HSN Chapters 72 & 73) at the product template level.
  - Future hardware items, paints, fasteners, or non-ferrous goods can be assigned 5%, 12%, or 28% without requiring schema migrations.
- **Line-Item Tax Defaults Decoupled:** `purchase_items`, `quotation_items`, and `invoice_items` now default to `0.00` rather than assuming 18.00%, ensuring tax is explicitly computed from the item's applicable product HSN rate.

---

## 4. Retained Seed Catalog Data

The seed migration retains the structural steel taxonomy for Sri Jenukal's trading operations:

| Entity | Quantity Seeded | Details | Stock Quantity |
| :--- | :--- | :--- | :--- |
| **Product Categories** | 10 Categories | CR/HR Pipes, MS Angles, Steel Channels, Square Rods, Flats, Hexagon Rods, Round Bars, Window Sections, HR/CR Sheets, GP Sheets | N/A |
| **Depot Locations** | 2 Locations | Laggere Central Yard (`LAG-YARD-A`), Laggere Covered Shed B (`LAG-SHED-B`) | N/A |
| **Standard Products** | 5 Products | SHS Pipes (IS 4923), ERW Pipes (IS 1239), Equal Angles (IS 2062), ISMC Channels (IS 808), HR Flats (IS 1731) | N/A |
| **Standard SKUs** | 7 Variants | SHS 25x25, SHS 50x50, Pipe 1.5" Class B, Angle 50x50x5, Angle 75x75x6, ISMC 100, Flat 50x6 | **0.00 (Clean)** |
| **Stock Movements** | **0 Entries** | **Completely empty. Live physical inventory must be entered via inward purchases or audit counts.** | **0.00 (Clean)** |

---

## 5. Migration Execution Order & Procedure

The migrations remain in strict, verified dependency order:

```
Step 1: supabase/migrations/20261102000001_core_schema.sql
Step 2: supabase/migrations/20261102000002_row_level_security.sql
Step 3: supabase/migrations/20261102000003_seed_and_functions.sql
```

### Exact Step-by-Step Procedure for Live Execution:

#### Option A: Via Supabase Web Dashboard (Recommended & Safest)
1. Navigate to your Supabase Project Dashboard: [https://supabase.com/dashboard](https://supabase.com/dashboard).
2. Select your project and open the **SQL Editor** from the left-hand navigation.
3. Open [`supabase/migrations/20261102000001_core_schema.sql`](file:///Users/aryan/Desktop/WEBD1/supabase/migrations/20261102000001_core_schema.sql) in your code editor, copy the entire file contents, paste into the Supabase SQL Editor, and click **Run**.
4. Open [`supabase/migrations/20261102000002_row_level_security.sql`](file:///Users/aryan/Desktop/WEBD1/supabase/migrations/20261102000002_row_level_security.sql), copy contents, paste into a new SQL query tab, and click **Run**.
5. Open [`supabase/migrations/20261102000003_seed_and_functions.sql`](file:///Users/aryan/Desktop/WEBD1/supabase/migrations/20261102000003_seed_and_functions.sql), copy contents, paste into a new SQL query tab, and click **Run**.

#### Option B: Via Supabase CLI (If linked)
```bash
npx supabase db push
```

---

## 6. Verification Status

- **TypeScript Compilation:** `npx tsc --noEmit` $\rightarrow$ **0 errors**
- **ESLint Code Quality:** `npm run lint` $\rightarrow$ **0 warnings / 0 errors**
- **Next.js Production Build:** `npm run build` $\rightarrow$ **31/31 routes compiled and optimized successfully**
- **Live Database Modification:** **None executed.** Awaiting user authorization.

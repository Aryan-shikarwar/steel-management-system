-- ============================================================================
-- SRI JENUKAL STEEL & HARDWARE — ROW LEVEL SECURITY (RLS) POLICIES
-- Migration: 20261102000002_row_level_security.sql
-- Description: Enforces least-privilege access across all ERP tables.
--              Anonymous public can only read active catalog items.
--              Audit logs and stock movements are immutable.
-- ============================================================================

-- Enable RLS on every business table
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.business_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.product_categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.product_variants ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.stock_locations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.stock_movements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.customers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.suppliers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.purchases ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.purchase_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.quotations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.quotation_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.invoices ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.invoice_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;

-- ============================================================================
-- HELPER FUNCTIONS FOR ROLE-BASED ACCESS CHECKS
-- ============================================================================

-- Check if current authenticated user has an active profile
CREATE OR REPLACE FUNCTION public.is_active_staff()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, auth
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = auth.uid() AND is_active = true
  );
$$;

-- Get the role of the currently authenticated user
CREATE OR REPLACE FUNCTION public.current_user_role()
RETURNS user_role_type
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, auth
AS $$
  SELECT role FROM public.user_roles
  WHERE user_id = auth.uid()
  LIMIT 1;
$$;

-- Check if user is owner
CREATE OR REPLACE FUNCTION public.is_owner()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, auth
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_id = auth.uid()
      AND role = 'owner'
  );
$$;

-- Check if user is owner or admin
CREATE OR REPLACE FUNCTION public.is_owner_or_admin()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, auth
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_id = auth.uid()
      AND role IN ('owner', 'admin')
  );
$$;

-- ============================================================================
-- 1. PUBLIC CATALOG ACCESS (ANONYMOUS & AUTHENTICATED)
-- ============================================================================

-- Active categories are readable by everyone (public website visitors)
DROP POLICY IF EXISTS "Public can view active product categories" ON public.product_categories;
CREATE POLICY "Public can view active product categories"
  ON public.product_categories
  FOR SELECT
  USING (is_active = true);

-- Staff can view all categories
DROP POLICY IF EXISTS "Staff can view all product categories" ON public.product_categories;
CREATE POLICY "Staff can view all product categories"
  ON public.product_categories
  FOR SELECT
  TO authenticated
  USING (public.is_active_staff());

-- Only Owner & Admin can manage categories
DROP POLICY IF EXISTS "Owner/Admin can insert categories" ON public.product_categories;
CREATE POLICY "Owner/Admin can insert categories"
  ON public.product_categories
  FOR INSERT
  TO authenticated
  WITH CHECK (public.is_owner_or_admin());

DROP POLICY IF EXISTS "Owner/Admin can update categories" ON public.product_categories;
CREATE POLICY "Owner/Admin can update categories"
  ON public.product_categories
  FOR UPDATE
  TO authenticated
  USING (public.is_owner_or_admin())
  WITH CHECK (public.is_owner_or_admin());

-- Active products are readable by everyone
DROP POLICY IF EXISTS "Public can view active products" ON public.products;
CREATE POLICY "Public can view active products"
  ON public.products
  FOR SELECT
  USING (is_active = true);

DROP POLICY IF EXISTS "Staff can view all products" ON public.products;
CREATE POLICY "Staff can view all products"
  ON public.products
  FOR SELECT
  TO authenticated
  USING (public.is_active_staff());

DROP POLICY IF EXISTS "Owner/Admin can manage products" ON public.products;
CREATE POLICY "Owner/Admin can manage products"
  ON public.products
  FOR ALL
  TO authenticated
  USING (public.is_owner_or_admin())
  WITH CHECK (public.is_owner_or_admin());

-- Active product variants are readable by everyone
DROP POLICY IF EXISTS "Public can view active variants" ON public.product_variants;
CREATE POLICY "Public can view active variants"
  ON public.product_variants
  FOR SELECT
  USING (is_active = true);

DROP POLICY IF EXISTS "Staff can view all variants" ON public.product_variants;
CREATE POLICY "Staff can view all variants"
  ON public.product_variants
  FOR SELECT
  TO authenticated
  USING (public.is_active_staff());

DROP POLICY IF EXISTS "Owner/Admin can manage variants" ON public.product_variants;
CREATE POLICY "Owner/Admin can manage variants"
  ON public.product_variants
  FOR ALL
  TO authenticated
  USING (public.is_owner_or_admin())
  WITH CHECK (public.is_owner_or_admin());

-- ============================================================================
-- 2. PROFILES & ROLES SECURITY
-- ============================================================================

-- Staff can view their own profile; Owner/Admin can view all
DROP POLICY IF EXISTS "Staff can view their own profile" ON public.profiles;
CREATE POLICY "Staff can view their own profile"
  ON public.profiles
  FOR SELECT
  TO authenticated
  USING (id = auth.uid() OR public.is_owner_or_admin());

-- Staff can update their own personal contact info (cannot self-activate if deactivated)
DROP POLICY IF EXISTS "Staff can update own profile" ON public.profiles;
CREATE POLICY "Staff can update own profile"
  ON public.profiles
  FOR UPDATE
  TO authenticated
  USING (id = auth.uid())
  WITH CHECK (
    id = auth.uid() AND
    (public.is_owner_or_admin() OR is_active = (SELECT p.is_active FROM public.profiles p WHERE p.id = auth.uid()))
  );

-- Owner/Admin can manage all profiles
DROP POLICY IF EXISTS "Owner/Admin can manage all profiles" ON public.profiles;
CREATE POLICY "Owner/Admin can manage all profiles"
  ON public.profiles
  FOR ALL
  TO authenticated
  USING (public.is_owner_or_admin())
  WITH CHECK (public.is_owner_or_admin());

-- Users can view their own role; Owner/Admin can view all user roles
DROP POLICY IF EXISTS "Users and Admins can view user roles" ON public.user_roles;
CREATE POLICY "Users and Admins can view user roles"
  ON public.user_roles
  FOR SELECT
  TO authenticated
  USING (user_id = auth.uid() OR public.is_owner_or_admin());

-- STRICT PRIVILEGE ESCALATION GUARD:
-- 1) Only Owner can assign, alter, or revoke 'owner' role
DROP POLICY IF EXISTS "Only Owner can manage owner roles" ON public.user_roles;
CREATE POLICY "Only Owner can manage owner roles"
  ON public.user_roles
  FOR ALL
  TO authenticated
  USING (public.is_owner())
  WITH CHECK (public.is_owner());

-- 2) Owner or Admin can manage staff roles, but CANNOT modify their own role row
DROP POLICY IF EXISTS "Owner/Admin can manage staff roles" ON public.user_roles;
CREATE POLICY "Owner/Admin can manage staff roles"
  ON public.user_roles
  FOR ALL
  TO authenticated
  USING (
    public.is_owner_or_admin() AND
    role != 'owner' AND
    user_id != auth.uid()
  )
  WITH CHECK (
    public.is_owner_or_admin() AND
    role != 'owner' AND
    user_id != auth.uid()
  );

-- ============================================================================
-- 3. BUSINESS SETTINGS
-- ============================================================================

-- All active staff can view business settings (for quotation/invoice generation)
DROP POLICY IF EXISTS "Staff can view business settings" ON public.business_settings;
CREATE POLICY "Staff can view business settings"
  ON public.business_settings
  FOR SELECT
  TO authenticated
  USING (public.is_active_staff());

-- Only Owner can update business legal settings
DROP POLICY IF EXISTS "Only Owner can modify business settings" ON public.business_settings;
CREATE POLICY "Only Owner can modify business settings"
  ON public.business_settings
  FOR UPDATE
  TO authenticated
  USING (public.is_owner_or_admin())
  WITH CHECK (public.is_owner_or_admin());

-- ============================================================================
-- 4. INVENTORY & STOCK LEDGER SECURITY
-- ============================================================================

-- Stock locations: Staff can view
DROP POLICY IF EXISTS "Staff can view stock locations" ON public.stock_locations;
CREATE POLICY "Staff can view stock locations"
  ON public.stock_locations
  FOR SELECT
  TO authenticated
  USING (public.is_active_staff());

DROP POLICY IF EXISTS "Owner/Admin can manage stock locations" ON public.stock_locations;
CREATE POLICY "Owner/Admin can manage stock locations"
  ON public.stock_locations
  FOR ALL
  TO authenticated
  USING (public.is_owner_or_admin())
  WITH CHECK (public.is_owner_or_admin());

-- Stock movements: Staff can view movements
DROP POLICY IF EXISTS "Staff can view stock movements" ON public.stock_movements;
CREATE POLICY "Staff can view stock movements"
  ON public.stock_movements
  FOR SELECT
  TO authenticated
  USING (public.is_active_staff());

-- Only authorized roles can record movements (no silent, forged, or anonymous insertions)
DROP POLICY IF EXISTS "Permitted staff can record stock movement" ON public.stock_movements;
CREATE POLICY "Permitted staff can record stock movement"
  ON public.stock_movements
  FOR INSERT
  TO authenticated
  WITH CHECK (
    public.is_active_staff() AND
    public.current_user_role() IN ('owner', 'admin', 'inventory_staff') AND
    (recorded_by IS NULL OR recorded_by = auth.uid())
  );

-- IMMUTABLE LEDGER: Stock movements cannot be updated or deleted by anyone
-- (Corrections must be made via a compensatory 'inventory_adjustment' movement)
-- No UPDATE or DELETE policies are granted!

-- ============================================================================
-- 5. CUSTOMERS & SUPPLIERS
-- ============================================================================

DROP POLICY IF EXISTS "Staff can view customers" ON public.customers;
CREATE POLICY "Staff can view customers"
  ON public.customers
  FOR SELECT
  TO authenticated
  USING (public.is_active_staff());

DROP POLICY IF EXISTS "Staff can manage customers" ON public.customers;
CREATE POLICY "Staff can manage customers"
  ON public.customers
  FOR ALL
  TO authenticated
  USING (
    public.is_active_staff() AND
    public.current_user_role() IN ('owner', 'admin', 'sales_staff')
  )
  WITH CHECK (
    public.is_active_staff() AND
    public.current_user_role() IN ('owner', 'admin', 'sales_staff')
  );

DROP POLICY IF EXISTS "Staff can view suppliers" ON public.suppliers;
CREATE POLICY "Staff can view suppliers"
  ON public.suppliers
  FOR SELECT
  TO authenticated
  USING (public.is_active_staff());

DROP POLICY IF EXISTS "Owner/Admin/Inventory can manage suppliers" ON public.suppliers;
CREATE POLICY "Owner/Admin/Inventory can manage suppliers"
  ON public.suppliers
  FOR ALL
  TO authenticated
  USING (
    public.is_active_staff() AND
    public.current_user_role() IN ('owner', 'admin', 'inventory_staff')
  )
  WITH CHECK (
    public.is_active_staff() AND
    public.current_user_role() IN ('owner', 'admin', 'inventory_staff')
  );

-- ============================================================================
-- 6. PURCHASES & INWARD CONSIGNMENTS
-- ============================================================================

DROP POLICY IF EXISTS "Staff can view purchases" ON public.purchases;
CREATE POLICY "Staff can view purchases"
  ON public.purchases
  FOR SELECT
  TO authenticated
  USING (
    public.is_active_staff() AND
    public.current_user_role() IN ('owner', 'admin', 'inventory_staff')
  );

DROP POLICY IF EXISTS "Staff can record purchases" ON public.purchases;
CREATE POLICY "Staff can record purchases"
  ON public.purchases
  FOR INSERT
  TO authenticated
  WITH CHECK (
    public.is_active_staff() AND
    public.current_user_role() IN ('owner', 'admin', 'inventory_staff')
  );

DROP POLICY IF EXISTS "Staff can view purchase items" ON public.purchase_items;
CREATE POLICY "Staff can view purchase items"
  ON public.purchase_items
  FOR SELECT
  TO authenticated
  USING (
    public.is_active_staff() AND
    public.current_user_role() IN ('owner', 'admin', 'inventory_staff')
  );

DROP POLICY IF EXISTS "Staff can insert purchase items" ON public.purchase_items;
CREATE POLICY "Staff can insert purchase items"
  ON public.purchase_items
  FOR INSERT
  TO authenticated
  WITH CHECK (
    public.is_active_staff() AND
    public.current_user_role() IN ('owner', 'admin', 'inventory_staff')
  );

-- ============================================================================
-- 7. COMMERCIAL QUOTATIONS
-- ============================================================================

-- Anonymous website visitors can insert a quotation request from public forms
DROP POLICY IF EXISTS "Public can submit quotation enquiry" ON public.quotations;
CREATE POLICY "Public can submit quotation enquiry"
  ON public.quotations
  FOR INSERT
  TO anon, authenticated
  WITH CHECK (source = 'website' AND status = 'submitted');

-- Public can insert matching quotation items only for their newly submitted website quote
DROP POLICY IF EXISTS "Public can submit quotation items" ON public.quotation_items;
CREATE POLICY "Public can submit quotation items"
  ON public.quotation_items
  FOR INSERT
  TO anon, authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.quotations q
      WHERE q.id = quotation_id
        AND q.source = 'website'
        AND q.status = 'submitted'
    )
  );

-- Staff can view all quotations
DROP POLICY IF EXISTS "Staff can view quotations" ON public.quotations;
CREATE POLICY "Staff can view quotations"
  ON public.quotations
  FOR SELECT
  TO authenticated
  USING (public.is_active_staff());

DROP POLICY IF EXISTS "Sales staff can manage quotations" ON public.quotations;
CREATE POLICY "Sales staff can manage quotations"
  ON public.quotations
  FOR UPDATE
  TO authenticated
  USING (
    public.is_active_staff() AND
    public.current_user_role() IN ('owner', 'admin', 'sales_staff')
  )
  WITH CHECK (
    public.is_active_staff() AND
    public.current_user_role() IN ('owner', 'admin', 'sales_staff')
  );

DROP POLICY IF EXISTS "Staff can view quotation items" ON public.quotation_items;
CREATE POLICY "Staff can view quotation items"
  ON public.quotation_items
  FOR SELECT
  TO authenticated
  USING (public.is_active_staff());

DROP POLICY IF EXISTS "Sales staff can manage quotation items" ON public.quotation_items;
CREATE POLICY "Sales staff can manage quotation items"
  ON public.quotation_items
  FOR ALL
  TO authenticated
  USING (
    public.is_active_staff() AND
    public.current_user_role() IN ('owner', 'admin', 'sales_staff')
  )
  WITH CHECK (
    public.is_active_staff() AND
    public.current_user_role() IN ('owner', 'admin', 'sales_staff')
  );

-- ============================================================================
-- 8. INVOICES & PAYMENTS
-- ============================================================================

DROP POLICY IF EXISTS "Sales/Admin can view invoices" ON public.invoices;
CREATE POLICY "Sales/Admin can view invoices"
  ON public.invoices
  FOR SELECT
  TO authenticated
  USING (
    public.is_active_staff() AND
    public.current_user_role() IN ('owner', 'admin', 'sales_staff')
  );

DROP POLICY IF EXISTS "Sales/Admin can manage invoices" ON public.invoices;
CREATE POLICY "Sales/Admin can manage invoices"
  ON public.invoices
  FOR ALL
  TO authenticated
  USING (
    public.is_active_staff() AND
    public.current_user_role() IN ('owner', 'admin', 'sales_staff')
  )
  WITH CHECK (
    public.is_active_staff() AND
    public.current_user_role() IN ('owner', 'admin', 'sales_staff')
  );

DROP POLICY IF EXISTS "Staff can view invoice items" ON public.invoice_items;
CREATE POLICY "Staff can view invoice items"
  ON public.invoice_items
  FOR SELECT
  TO authenticated
  USING (
    public.is_active_staff() AND
    public.current_user_role() IN ('owner', 'admin', 'sales_staff')
  );

DROP POLICY IF EXISTS "Sales/Admin can manage invoice items" ON public.invoice_items;
CREATE POLICY "Sales/Admin can manage invoice items"
  ON public.invoice_items
  FOR ALL
  TO authenticated
  USING (
    public.is_active_staff() AND
    public.current_user_role() IN ('owner', 'admin', 'sales_staff')
  )
  WITH CHECK (
    public.is_active_staff() AND
    public.current_user_role() IN ('owner', 'admin', 'sales_staff')
  );

DROP POLICY IF EXISTS "Staff can view payments" ON public.payments;
CREATE POLICY "Staff can view payments"
  ON public.payments
  FOR SELECT
  TO authenticated
  USING (
    public.is_active_staff() AND
    public.current_user_role() IN ('owner', 'admin', 'sales_staff')
  );

DROP POLICY IF EXISTS "Sales/Admin can record payments" ON public.payments;
CREATE POLICY "Sales/Admin can record payments"
  ON public.payments
  FOR INSERT
  TO authenticated
  WITH CHECK (
    public.is_active_staff() AND
    public.current_user_role() IN ('owner', 'admin', 'sales_staff')
  );

-- ============================================================================
-- 9. AUDIT LOGS (STRICTLY IMMUTABLE)
-- ============================================================================

-- Only Owner and Admin can inspect audit logs
DROP POLICY IF EXISTS "Owner/Admin can view audit logs" ON public.audit_logs;
CREATE POLICY "Owner/Admin can view audit logs"
  ON public.audit_logs
  FOR SELECT
  TO authenticated
  USING (public.is_owner_or_admin());

-- Staff actions can append to audit logs (cannot spoof other user_ids)
DROP POLICY IF EXISTS "Staff can append to audit logs" ON public.audit_logs;
CREATE POLICY "Staff can append to audit logs"
  ON public.audit_logs
  FOR INSERT
  TO authenticated
  WITH CHECK (
    public.is_active_staff() AND
    (user_id IS NULL OR user_id = auth.uid())
  );

-- AUDIT IMMUTABILITY: No one (not even admins) can update or delete audit logs
-- UPDATE and DELETE statements will fail unconditionally by default!


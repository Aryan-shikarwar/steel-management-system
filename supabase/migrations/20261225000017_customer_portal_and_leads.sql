-- =============================================================================
-- Migration 017: Customer Self-Service Portal & Public Enquiry Lead Pipeline
-- =============================================================================
-- SECURITY MODEL:
--   Strict multi-tenant customer isolation via public.current_customer_id().
--   A logged-in customer can NEVER read or mutate another customer's records.
--   Public leads allow zero anonymous SELECT — only server-side creation and
--   authorized sales/management staff read/update access.
--
-- BACKUP REQUIREMENT: Take & verify an encrypted backup before applying in production.
-- DATA PRESERVATION: Strictly additive & idempotent. Zero destructive DDL.
-- ROLLBACK: supabase/migrations/rollback/20261225000016_rollback.sql
-- =============================================================================

-- -----------------------------------------------------------------------------
-- 1. Customer Portal Account Mapping (Auth User <-> Customer Record)
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.customer_accounts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL UNIQUE REFERENCES auth.users(id) ON DELETE CASCADE,
  customer_id UUID NOT NULL REFERENCES public.customers(id) ON DELETE RESTRICT,
  email TEXT NOT NULL,
  is_active BOOLEAN NOT NULL DEFAULT true,
  last_login_at TIMESTAMPTZ NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);
CREATE INDEX IF NOT EXISTS idx_customer_accounts_customer ON public.customer_accounts (customer_id);
ALTER TABLE public.customer_accounts ENABLE ROW LEVEL SECURITY;

-- Deterministic helper returning the authenticated caller's active customer_id (or NULL)
CREATE OR REPLACE FUNCTION public.current_customer_id()
RETURNS UUID
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, auth
AS $$
  SELECT ca.customer_id
  FROM public.customer_accounts ca
  WHERE ca.user_id = auth.uid()
    AND ca.is_active = true
  LIMIT 1;
$$;

REVOKE ALL ON FUNCTION public.current_customer_id() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.current_customer_id() TO authenticated, service_role;

-- -----------------------------------------------------------------------------
-- 2. Customer Delivery Addresses
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.customer_addresses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_id UUID NOT NULL REFERENCES public.customers(id) ON DELETE CASCADE,
  label TEXT NOT NULL,
  recipient_name TEXT NOT NULL,
  phone TEXT NOT NULL,
  address_line1 TEXT NOT NULL,
  address_line2 TEXT NULL,
  city TEXT NOT NULL,
  state TEXT NOT NULL,
  pincode TEXT NOT NULL,
  is_default BOOLEAN NOT NULL DEFAULT false,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);
CREATE INDEX IF NOT EXISTS idx_customer_addresses_customer ON public.customer_addresses (customer_id, is_active);
ALTER TABLE public.customer_addresses ENABLE ROW LEVEL SECURITY;

-- -----------------------------------------------------------------------------
-- 3. Customer Self-Service Orders
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.customer_orders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_number TEXT NOT NULL UNIQUE,
  customer_id UUID NOT NULL REFERENCES public.customers(id) ON DELETE RESTRICT,
  delivery_address_id UUID NULL REFERENCES public.customer_addresses(id) ON DELETE SET NULL,
  delivery_address_snapshot TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending_review'
    CHECK (status IN ('pending_review', 'confirmed', 'processing', 'dispatched', 'delivered', 'cancelled')),
  subtotal NUMERIC(14,2) NOT NULL DEFAULT 0 CHECK (subtotal >= 0),
  tax_amount NUMERIC(14,2) NOT NULL DEFAULT 0 CHECK (tax_amount >= 0),
  total_amount NUMERIC(14,2) NOT NULL DEFAULT 0 CHECK (total_amount >= 0),
  customer_notes TEXT NULL,
  idempotency_key TEXT NULL UNIQUE,
  linked_invoice_id UUID NULL REFERENCES public.invoices(id) ON DELETE SET NULL,
  linked_dispatch_id UUID NULL REFERENCES public.dispatches(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);
CREATE INDEX IF NOT EXISTS idx_customer_orders_customer ON public.customer_orders (customer_id, created_at DESC);
ALTER TABLE public.customer_orders ENABLE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.customer_order_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id UUID NOT NULL REFERENCES public.customer_orders(id) ON DELETE CASCADE,
  variant_id UUID NOT NULL REFERENCES public.product_variants(id) ON DELETE RESTRICT,
  sku TEXT NOT NULL,
  item_name TEXT NOT NULL,
  quantity NUMERIC(14,3) NOT NULL CHECK (quantity > 0),
  unit TEXT NOT NULL,
  unit_price NUMERIC(14,2) NOT NULL CHECK (unit_price > 0),
  tax_rate NUMERIC(5,2) NOT NULL DEFAULT 18 CHECK (tax_rate >= 0 AND tax_rate <= 28),
  line_total NUMERIC(14,2) NOT NULL CHECK (line_total >= 0)
);
ALTER TABLE public.customer_order_items ENABLE ROW LEVEL SECURITY;

-- -----------------------------------------------------------------------------
-- 4. Customer Support Requests
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.customer_support_tickets (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  ticket_number TEXT NOT NULL UNIQUE,
  customer_id UUID NOT NULL REFERENCES public.customers(id) ON DELETE CASCADE,
  category TEXT NOT NULL DEFAULT 'general'
    CHECK (category IN ('general', 'order_issue', 'delivery', 'billing', 'quality_mtc', 'returns')),
  subject TEXT NOT NULL,
  message TEXT NOT NULL,
  reference_number TEXT NULL,
  priority TEXT NOT NULL DEFAULT 'normal' CHECK (priority IN ('low', 'normal', 'high', 'urgent')),
  status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'in_progress', 'resolved', 'closed')),
  staff_response TEXT NULL,
  resolved_at TIMESTAMPTZ NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);
CREATE INDEX IF NOT EXISTS idx_support_tickets_customer ON public.customer_support_tickets (customer_id, created_at DESC);
ALTER TABLE public.customer_support_tickets ENABLE ROW LEVEL SECURITY;

-- -----------------------------------------------------------------------------
-- 5. Public Enquiry Leads (Replaces Simulated Contact Form)
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.public_leads (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  reference_number TEXT NOT NULL UNIQUE,
  idempotency_key TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  phone TEXT NOT NULL,
  email TEXT NULL,
  company_name TEXT NULL,
  subject TEXT NULL,
  message TEXT NOT NULL,
  source TEXT NOT NULL DEFAULT 'contact_form',
  status TEXT NOT NULL DEFAULT 'new' CHECK (status IN ('new', 'contacted', 'qualified', 'converted', 'spam', 'closed')),
  ip_address TEXT NULL,
  user_agent TEXT NULL,
  assigned_to UUID NULL REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);
CREATE INDEX IF NOT EXISTS idx_public_leads_status ON public.public_leads (status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_public_leads_phone_created ON public.public_leads (phone, created_at DESC);
ALTER TABLE public.public_leads ENABLE ROW LEVEL SECURITY;

-- -----------------------------------------------------------------------------
-- 6. Strict Multi-Tenant Row-Level Security Policies
-- -----------------------------------------------------------------------------

-- customer_accounts: customer reads own mapping only; admins manage
DROP POLICY IF EXISTS ca_self_select ON public.customer_accounts;
CREATE POLICY ca_self_select ON public.customer_accounts FOR SELECT TO authenticated
  USING (user_id = auth.uid() OR public.has_any_role(ARRAY['super_admin','owner','manager','admin']::public.user_role_type[]));

DROP POLICY IF EXISTS ca_admin_write ON public.customer_accounts;
CREATE POLICY ca_admin_write ON public.customer_accounts FOR ALL TO authenticated
  USING (public.has_any_role(ARRAY['super_admin','owner','manager','admin']::public.user_role_type[]))
  WITH CHECK (public.has_any_role(ARRAY['super_admin','owner','manager','admin']::public.user_role_type[]));

-- customer_addresses: strict customer_id match
DROP POLICY IF EXISTS addr_customer_select ON public.customer_addresses;
CREATE POLICY addr_customer_select ON public.customer_addresses FOR SELECT TO authenticated
  USING (
    customer_id = public.current_customer_id()
    OR public.has_any_role(ARRAY['super_admin','owner','manager','admin','sales_executive','sales_staff']::public.user_role_type[])
  );

DROP POLICY IF EXISTS addr_customer_insert ON public.customer_addresses;
CREATE POLICY addr_customer_insert ON public.customer_addresses FOR INSERT TO authenticated
  WITH CHECK (customer_id = public.current_customer_id());

DROP POLICY IF EXISTS addr_customer_update ON public.customer_addresses;
CREATE POLICY addr_customer_update ON public.customer_addresses FOR UPDATE TO authenticated
  USING (customer_id = public.current_customer_id())
  WITH CHECK (customer_id = public.current_customer_id());

-- customer_orders: strict customer_id match
DROP POLICY IF EXISTS co_customer_select ON public.customer_orders;
CREATE POLICY co_customer_select ON public.customer_orders FOR SELECT TO authenticated
  USING (
    customer_id = public.current_customer_id()
    OR public.has_any_role(ARRAY['super_admin','owner','manager','admin','sales_executive','sales_staff','accountant','inventory_manager']::public.user_role_type[])
  );

DROP POLICY IF EXISTS co_customer_insert ON public.customer_orders;
CREATE POLICY co_customer_insert ON public.customer_orders FOR INSERT TO authenticated
  WITH CHECK (customer_id = public.current_customer_id());

DROP POLICY IF EXISTS co_staff_update ON public.customer_orders;
CREATE POLICY co_staff_update ON public.customer_orders FOR UPDATE TO authenticated
  USING (public.has_any_role(ARRAY['super_admin','owner','manager','admin','sales_executive','sales_staff']::public.user_role_type[]))
  WITH CHECK (public.has_any_role(ARRAY['super_admin','owner','manager','admin','sales_executive','sales_staff']::public.user_role_type[]));

-- customer_order_items: scoped via parent customer_orders
DROP POLICY IF EXISTS coi_select ON public.customer_order_items;
CREATE POLICY coi_select ON public.customer_order_items FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.customer_orders o
      WHERE o.id = customer_order_items.order_id
        AND (
          o.customer_id = public.current_customer_id()
          OR public.has_any_role(ARRAY['super_admin','owner','manager','admin','sales_executive','sales_staff','accountant']::public.user_role_type[])
        )
    )
  );

DROP POLICY IF EXISTS coi_insert ON public.customer_order_items;
CREATE POLICY coi_insert ON public.customer_order_items FOR INSERT TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.customer_orders o
      WHERE o.id = customer_order_items.order_id
        AND o.customer_id = public.current_customer_id()
    )
  );

-- customer_support_tickets: strict customer_id match
DROP POLICY IF EXISTS ticket_select ON public.customer_support_tickets;
CREATE POLICY ticket_select ON public.customer_support_tickets FOR SELECT TO authenticated
  USING (
    customer_id = public.current_customer_id()
    OR public.has_any_role(ARRAY['super_admin','owner','manager','admin','sales_executive','sales_staff']::public.user_role_type[])
  );

DROP POLICY IF EXISTS ticket_insert ON public.customer_support_tickets;
CREATE POLICY ticket_insert ON public.customer_support_tickets FOR INSERT TO authenticated
  WITH CHECK (customer_id = public.current_customer_id());

DROP POLICY IF EXISTS ticket_staff_update ON public.customer_support_tickets;
CREATE POLICY ticket_staff_update ON public.customer_support_tickets FOR UPDATE TO authenticated
  USING (public.has_any_role(ARRAY['super_admin','owner','manager','admin','sales_executive','sales_staff']::public.user_role_type[]))
  WITH CHECK (public.has_any_role(ARRAY['super_admin','owner','manager','admin','sales_executive','sales_staff']::public.user_role_type[]));

-- public_leads: ZERO public/anon SELECT; sales & managers read/manage
DROP POLICY IF EXISTS leads_staff_select ON public.public_leads;
CREATE POLICY leads_staff_select ON public.public_leads FOR SELECT TO authenticated
  USING (public.has_any_role(ARRAY['super_admin','owner','manager','admin','sales_executive','sales_staff','auditor']::public.user_role_type[]));

DROP POLICY IF EXISTS leads_staff_update ON public.public_leads;
CREATE POLICY leads_staff_update ON public.public_leads FOR UPDATE TO authenticated
  USING (public.has_any_role(ARRAY['super_admin','owner','manager','admin','sales_executive','sales_staff']::public.user_role_type[]))
  WITH CHECK (public.has_any_role(ARRAY['super_admin','owner','manager','admin','sales_executive','sales_staff']::public.user_role_type[]));

-- Scoped read-only customer portal access on existing business tables (strict customer_id filter)
DROP POLICY IF EXISTS portal_quotations_own_select ON public.quotations;
CREATE POLICY portal_quotations_own_select ON public.quotations FOR SELECT TO authenticated
  USING (customer_id IS NOT NULL AND customer_id = public.current_customer_id());

DROP POLICY IF EXISTS portal_invoices_own_select ON public.invoices;
CREATE POLICY portal_invoices_own_select ON public.invoices FOR SELECT TO authenticated
  USING (customer_id = public.current_customer_id() AND status <> 'draft');

DROP POLICY IF EXISTS portal_invoice_items_own_select ON public.invoice_items;
CREATE POLICY portal_invoice_items_own_select ON public.invoice_items FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.invoices i
      WHERE i.id = invoice_items.invoice_id
        AND i.customer_id = public.current_customer_id()
        AND i.status <> 'draft'
    )
  );

DROP POLICY IF EXISTS portal_payments_own_select ON public.payments;
CREATE POLICY portal_payments_own_select ON public.payments FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.invoices i
      WHERE i.id = payments.invoice_id
        AND i.customer_id = public.current_customer_id()
    )
  );

DROP POLICY IF EXISTS portal_dispatches_own_select ON public.dispatches;
CREATE POLICY portal_dispatches_own_select ON public.dispatches FOR SELECT TO authenticated
  USING (customer_id IS NOT NULL AND customer_id = public.current_customer_id());

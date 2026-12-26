-- =============================================================================
-- Migration 018: Advanced Steel Operations (Features A–F)
-- =============================================================================
-- Covers (reusing existing steel_batches, mill_test_certificates, suppliers,
-- customer_orders, purchases, stock_movements, approval_requests — zero duplicates):
--   A. Cutting Optimization Plans (cutting_plans)
--   B. Weighbridge Reconciliation Tickets (weighbridge_tickets)
--   C. Supplier RFQ & Quotation Comparison (purchase_rfqs, supplier_rfq_quotes)
--   D. Order Fulfilment Board state & partial allocation (customer_orders col + order_fulfilment_items)
--   E. Inventory Aging (computed purely from actual stock_movements — no duplicate table)
--   F. Quality Inspections (quality_inspections)
--
-- BACKUP REQUIREMENT: Take & verify an encrypted backup before applying in production.
-- TRANSACTION SAFETY: Uses TEXT CHECK constraints (zero same-tx ALTER TYPE ADD VALUE).
-- ROLLBACK: supabase/migrations/rollback/20261225000017_rollback.sql
-- =============================================================================

-- A. Cutting Optimization Plans
CREATE TABLE IF NOT EXISTS public.cutting_plans (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  plan_number TEXT NOT NULL UNIQUE,
  material_profile TEXT NOT NULL,
  variant_id UUID NULL REFERENCES public.product_variants(id) ON DELETE SET NULL,
  kerf_mm NUMERIC(6,2) NOT NULL DEFAULT 3.00 CHECK (kerf_mm >= 0 AND kerf_mm <= 25),
  min_reusable_remnant_mm NUMERIC(10,2) NOT NULL DEFAULT 500 CHECK (min_reusable_remnant_mm >= 0),
  stock_lengths_json JSONB NOT NULL,
  cut_requirements_json JSONB NOT NULL,
  proposed_patterns_json JSONB NOT NULL,
  selected_algorithm TEXT NOT NULL,
  stock_bars_required INTEGER NOT NULL CHECK (stock_bars_required > 0),
  total_material_mm NUMERIC(14,2) NOT NULL CHECK (total_material_mm > 0),
  total_used_mm NUMERIC(14,2) NOT NULL CHECK (total_used_mm >= 0),
  total_scrap_mm NUMERIC(14,2) NOT NULL CHECK (total_scrap_mm >= 0),
  total_reusable_mm NUMERIC(14,2) NOT NULL DEFAULT 0 CHECK (total_reusable_mm >= 0),
  efficiency_percent NUMERIC(5,2) NOT NULL CHECK (efficiency_percent >= 0 AND efficiency_percent <= 100),
  approval_status TEXT NOT NULL DEFAULT 'pending_approval'
    CHECK (approval_status IN ('pending_approval', 'approved', 'rejected', 'reserved')),
  approved_by UUID NULL REFERENCES public.profiles(id) ON DELETE SET NULL,
  approved_at TIMESTAMPTZ NULL,
  idempotency_key TEXT NULL UNIQUE,
  created_by UUID NULL REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
  CONSTRAINT ck_cutting_plan_sod CHECK (
    approved_by IS NULL OR created_by IS NULL OR approved_by <> created_by
  )
);
ALTER TABLE public.cutting_plans ENABLE ROW LEVEL SECURITY;

-- B. Weighbridge Reconciliation Tickets
CREATE TABLE IF NOT EXISTS public.weighbridge_tickets (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  ticket_number TEXT NOT NULL UNIQUE,
  party_type TEXT NOT NULL CHECK (party_type IN ('supplier', 'customer')),
  party_name TEXT NOT NULL,
  reference_type TEXT NOT NULL CHECK (reference_type IN ('purchase', 'dispatch', 'manual')),
  reference_code TEXT NULL,
  vehicle_number TEXT NOT NULL,
  weighed_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
  gross_weight_kg NUMERIC(14,3) NOT NULL CHECK (gross_weight_kg > 0),
  tare_weight_kg NUMERIC(14,3) NOT NULL CHECK (tare_weight_kg >= 0),
  net_weight_kg NUMERIC(14,3) NOT NULL CHECK (net_weight_kg > 0),
  expected_weight_kg NUMERIC(14,3) NOT NULL CHECK (expected_weight_kg > 0),
  variance_kg NUMERIC(14,3) NOT NULL,
  variance_percent NUMERIC(8,3) NOT NULL,
  tolerance_percent NUMERIC(5,2) NOT NULL DEFAULT 1.50 CHECK (tolerance_percent >= 0),
  document_path TEXT NULL,
  reconciliation_status TEXT NOT NULL DEFAULT 'pending'
    CHECK (reconciliation_status IN ('matched', 'discrepancy_flagged', 'approved', 'rejected')),
  reviewed_by UUID NULL REFERENCES public.profiles(id) ON DELETE SET NULL,
  reviewed_at TIMESTAMPTZ NULL,
  review_notes TEXT NULL,
  idempotency_key TEXT NULL UNIQUE,
  created_by UUID NULL REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
  CONSTRAINT ck_wb_net_check CHECK (net_weight_kg = gross_weight_kg - tare_weight_kg)
);
CREATE INDEX IF NOT EXISTS idx_wb_status ON public.weighbridge_tickets (reconciliation_status, weighed_at DESC);
ALTER TABLE public.weighbridge_tickets ENABLE ROW LEVEL SECURITY;

-- C. Supplier Comparison (RFQs & Supplier Quotations)
CREATE TABLE IF NOT EXISTS public.purchase_rfqs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  rfq_number TEXT NOT NULL UNIQUE,
  material_grade TEXT NOT NULL,
  specification TEXT NOT NULL,
  quantity NUMERIC(14,3) NOT NULL CHECK (quantity > 0),
  unit TEXT NOT NULL,
  required_by_date DATE NULL,
  status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'awarded', 'cancelled')),
  selected_quote_id UUID NULL,
  awarded_by UUID NULL REFERENCES public.profiles(id) ON DELETE SET NULL,
  awarded_at TIMESTAMPTZ NULL,
  created_by UUID NULL REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);
ALTER TABLE public.purchase_rfqs ENABLE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.supplier_rfq_quotes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  rfq_id UUID NOT NULL REFERENCES public.purchase_rfqs(id) ON DELETE CASCADE,
  supplier_id UUID NULL REFERENCES public.suppliers(id) ON DELETE SET NULL,
  supplier_name TEXT NOT NULL,
  material_grade TEXT NOT NULL,
  specification TEXT NOT NULL,
  quantity NUMERIC(14,3) NOT NULL CHECK (quantity > 0),
  base_cost NUMERIC(14,2) NOT NULL CHECK (base_cost >= 0),
  gst_percent NUMERIC(5,2) NOT NULL DEFAULT 18.00 CHECK (gst_percent >= 0 AND gst_percent <= 28),
  transport_cost NUMERIC(14,2) NOT NULL DEFAULT 0 CHECK (transport_cost >= 0),
  loading_cost NUMERIC(14,2) NOT NULL DEFAULT 0 CHECK (loading_cost >= 0),
  landed_cost NUMERIC(14,2) NOT NULL CHECK (landed_cost >= 0),
  delivery_days INTEGER NOT NULL CHECK (delivery_days >= 0 AND delivery_days <= 365),
  performance_score NUMERIC(5,2) NOT NULL DEFAULT 80.00 CHECK (performance_score >= 0 AND performance_score <= 100),
  notes TEXT NULL,
  is_selected BOOLEAN NOT NULL DEFAULT false,
  created_by UUID NULL REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);
CREATE INDEX IF NOT EXISTS idx_rfq_quotes_rfq ON public.supplier_rfq_quotes (rfq_id);
ALTER TABLE public.supplier_rfq_quotes ENABLE ROW LEVEL SECURITY;

-- D. Order Fulfilment Board (extends existing customer_orders — zero duplicate order table)
ALTER TABLE public.customer_orders
  ADD COLUMN IF NOT EXISTS fulfilment_state TEXT NOT NULL DEFAULT 'CONFIRMED'
    CHECK (fulfilment_state IN (
      'CONFIRMED', 'RESERVED', 'PICKING', 'READY_FOR_LOADING',
      'LOADED', 'DISPATCHED', 'DELIVERED', 'CANCELLED'
    )),
  ADD COLUMN IF NOT EXISTS fulfilment_updated_at TIMESTAMPTZ NULL;

CREATE TABLE IF NOT EXISTS public.order_fulfilment_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id UUID NOT NULL REFERENCES public.customer_orders(id) ON DELETE CASCADE,
  variant_id UUID NOT NULL REFERENCES public.product_variants(id) ON DELETE RESTRICT,
  location_id UUID NULL REFERENCES public.stock_locations(id) ON DELETE SET NULL,
  ordered_qty NUMERIC(14,3) NOT NULL CHECK (ordered_qty > 0),
  allocated_qty NUMERIC(14,3) NOT NULL DEFAULT 0 CHECK (allocated_qty >= 0),
  picked_qty NUMERIC(14,3) NOT NULL DEFAULT 0 CHECK (picked_qty >= 0),
  dispatched_qty NUMERIC(14,3) NOT NULL DEFAULT 0 CHECK (dispatched_qty >= 0),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);
CREATE INDEX IF NOT EXISTS idx_fulfilment_order ON public.order_fulfilment_items (order_id);
ALTER TABLE public.order_fulfilment_items ENABLE ROW LEVEL SECURITY;

-- F. Quality Inspections (references existing steel_batches & mill_test_certificates)
CREATE TABLE IF NOT EXISTS public.quality_inspections (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  inspection_number TEXT NOT NULL UNIQUE,
  batch_id UUID NULL REFERENCES public.steel_batches(id) ON DELETE SET NULL,
  mtc_id UUID NULL REFERENCES public.mill_test_certificates(id) ON DELETE SET NULL,
  variant_id UUID NULL REFERENCES public.product_variants(id) ON DELETE SET NULL,
  inspector_id UUID NULL REFERENCES public.profiles(id) ON DELETE SET NULL,
  verified_dimensions TEXT NOT NULL,
  dimension_pass BOOLEAN NOT NULL DEFAULT true,
  inspected_qty NUMERIC(14,3) NOT NULL CHECK (inspected_qty > 0),
  accepted_qty NUMERIC(14,3) NOT NULL CHECK (accepted_qty >= 0),
  rejected_qty NUMERIC(14,3) NOT NULL DEFAULT 0 CHECK (rejected_qty >= 0),
  decision TEXT NOT NULL CHECK (decision IN ('approved', 'quarantined', 'rejected')),
  inspection_notes TEXT NULL,
  document_path TEXT NULL,
  idempotency_key TEXT NULL UNIQUE,
  inspected_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
  CONSTRAINT ck_qi_qty_sum CHECK (accepted_qty + rejected_qty = inspected_qty)
);
CREATE INDEX IF NOT EXISTS idx_qi_batch ON public.quality_inspections (batch_id, inspected_at DESC);
ALTER TABLE public.quality_inspections ENABLE ROW LEVEL SECURITY;

-- -----------------------------------------------------------------------------
-- Row-Level Security Policies (Least-Privilege RBAC)
-- -----------------------------------------------------------------------------
DO $$
DECLARE
  tbl TEXT;
BEGIN
  FOREACH tbl IN ARRAY ARRAY[
    'cutting_plans',
    'weighbridge_tickets',
    'purchase_rfqs',
    'supplier_rfq_quotes',
    'order_fulfilment_items',
    'quality_inspections'
  ] LOOP
    EXECUTE format('DROP POLICY IF EXISTS %I ON public.%I;', tbl || '_staff_select', tbl);
    EXECUTE format(
      'CREATE POLICY %I ON public.%I FOR SELECT TO authenticated USING (public.has_any_role(ARRAY[''super_admin'',''owner'',''manager'',''admin'',''accountant'',''inventory_manager'',''inventory_staff'',''sales_executive'',''sales_staff'',''warehouse_staff'',''auditor'']::public.user_role_type[]));',
      tbl || '_staff_select', tbl
    );
  END LOOP;
END $$;

DROP POLICY IF EXISTS cutting_plans_write ON public.cutting_plans;
CREATE POLICY cutting_plans_write ON public.cutting_plans FOR ALL TO authenticated
  USING (public.has_any_role(ARRAY['super_admin','owner','manager','admin','inventory_manager','inventory_staff','sales_executive','sales_staff']::public.user_role_type[]))
  WITH CHECK (public.has_any_role(ARRAY['super_admin','owner','manager','admin','inventory_manager','inventory_staff','sales_executive','sales_staff']::public.user_role_type[]));

DROP POLICY IF EXISTS wb_write ON public.weighbridge_tickets;
CREATE POLICY wb_write ON public.weighbridge_tickets FOR ALL TO authenticated
  USING (public.has_any_role(ARRAY['super_admin','owner','manager','admin','inventory_manager','inventory_staff','warehouse_staff']::public.user_role_type[]))
  WITH CHECK (public.has_any_role(ARRAY['super_admin','owner','manager','admin','inventory_manager','inventory_staff','warehouse_staff']::public.user_role_type[]));

DROP POLICY IF EXISTS rfq_write ON public.purchase_rfqs;
CREATE POLICY rfq_write ON public.purchase_rfqs FOR ALL TO authenticated
  USING (public.has_any_role(ARRAY['super_admin','owner','manager','admin','inventory_manager','inventory_staff']::public.user_role_type[]))
  WITH CHECK (public.has_any_role(ARRAY['super_admin','owner','manager','admin','inventory_manager','inventory_staff']::public.user_role_type[]));

DROP POLICY IF EXISTS rfq_quotes_write ON public.supplier_rfq_quotes;
CREATE POLICY rfq_quotes_write ON public.supplier_rfq_quotes FOR ALL TO authenticated
  USING (public.has_any_role(ARRAY['super_admin','owner','manager','admin','inventory_manager','inventory_staff']::public.user_role_type[]))
  WITH CHECK (public.has_any_role(ARRAY['super_admin','owner','manager','admin','inventory_manager','inventory_staff']::public.user_role_type[]));

DROP POLICY IF EXISTS fulfilment_items_write ON public.order_fulfilment_items;
CREATE POLICY fulfilment_items_write ON public.order_fulfilment_items FOR ALL TO authenticated
  USING (public.has_any_role(ARRAY['super_admin','owner','manager','admin','inventory_manager','inventory_staff','warehouse_staff']::public.user_role_type[]))
  WITH CHECK (public.has_any_role(ARRAY['super_admin','owner','manager','admin','inventory_manager','inventory_staff','warehouse_staff']::public.user_role_type[]));

DROP POLICY IF EXISTS qi_write ON public.quality_inspections;
CREATE POLICY qi_write ON public.quality_inspections FOR ALL TO authenticated
  USING (public.has_any_role(ARRAY['super_admin','owner','manager','admin','inventory_manager','inventory_staff']::public.user_role_type[]))
  WITH CHECK (public.has_any_role(ARRAY['super_admin','owner','manager','admin','inventory_manager','inventory_staff']::public.user_role_type[]));

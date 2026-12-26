-- =============================================================================
-- Migration 016: Advanced Steel Distribution Platform Features
-- =============================================================================
-- Covers:
--   1. Saved Steel Weight Estimates (weight_calculations)
--   2. Heat Number & Batch Traceability (steel_batches + batch_id refs)
--   3. Mill Test Certificate Management (mill_test_certificates)
--   4. Barcode / QR Identifier columns on product_variants & steel_batches
--   5. Multi-Warehouse Allocation Plans (warehouse_allocation_plans)
--   6. Customer-Specific Dynamic Pricing (customer_price_lists)
--   7. Margin Protection floor settings on business_settings
--   8. BOQ Upload & Human-Verified Extraction (boq_uploads, boq_extracted_lines)
--   9. Vehicle & Dispatch Management (vehicles, dispatches, dispatch_items)
--  10. Delivery Tracking Timeline (dispatch_events)
--  11. Automated Customer Notification Queue (notification_templates, notification_queue)
--  12. Unified Approval Workflows with Separation of Duties (approval_requests)
--
-- BACKUP REQUIREMENT: Take & verify an encrypted backup before applying in production.
-- DATA PRESERVATION: Strictly additive & idempotent. Zero destructive DDL.
-- ROLLBACK: supabase/migrations/rollback/20261225000016_rollback.sql
-- =============================================================================

-- -----------------------------------------------------------------------------
-- 1. Margin floor & notification defaults on business_settings
-- -----------------------------------------------------------------------------
ALTER TABLE public.business_settings
  ADD COLUMN IF NOT EXISTS min_margin_percent NUMERIC(5,2) NOT NULL DEFAULT 8.00
    CHECK (min_margin_percent >= 0 AND min_margin_percent <= 100),
  ADD COLUMN IF NOT EXISTS auto_notifications_enabled BOOLEAN NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS default_lead_time_days INTEGER NOT NULL DEFAULT 7
    CHECK (default_lead_time_days >= 1 AND default_lead_time_days <= 365);

-- -----------------------------------------------------------------------------
-- 2. Saved steel weight calculations (project cut-lists / estimations)
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.weight_calculations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  reference_code TEXT NULL,
  material_grade TEXT NOT NULL,
  density_kg_per_m3 NUMERIC(8,2) NOT NULL CHECK (density_kg_per_m3 > 0),
  lines_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  total_theoretical_weight_kg NUMERIC(14,3) NOT NULL CHECK (total_theoretical_weight_kg >= 0),
  total_surface_area_m2 NUMERIC(14,3) NOT NULL DEFAULT 0 CHECK (total_surface_area_m2 >= 0),
  estimated_wastage_percent NUMERIC(5,2) NOT NULL DEFAULT 0 CHECK (estimated_wastage_percent >= 0 AND estimated_wastage_percent <= 50),
  estimated_steel_cost NUMERIC(14,2) NULL CHECK (estimated_steel_cost IS NULL OR estimated_steel_cost >= 0),
  created_by UUID NULL REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);
ALTER TABLE public.weight_calculations ENABLE ROW LEVEL SECURITY;

-- -----------------------------------------------------------------------------
-- 3. Barcode/QR column on product_variants (nullable unique index)
-- -----------------------------------------------------------------------------
ALTER TABLE public.product_variants
  ADD COLUMN IF NOT EXISTS barcode_value TEXT NULL;

CREATE UNIQUE INDEX IF NOT EXISTS uq_product_variants_barcode
  ON public.product_variants (barcode_value)
  WHERE barcode_value IS NOT NULL;

-- -----------------------------------------------------------------------------
-- 4. Heat Number & Batch Traceability
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.steel_batches (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  batch_code TEXT NOT NULL UNIQUE,
  heat_number TEXT NOT NULL,
  barcode_value TEXT NULL UNIQUE,
  variant_id UUID NOT NULL REFERENCES public.product_variants(id) ON DELETE RESTRICT,
  location_id UUID NOT NULL REFERENCES public.stock_locations(id) ON DELETE RESTRICT,
  bin_id UUID NULL REFERENCES public.stock_storage_bins(id) ON DELETE RESTRICT,
  supplier_id UUID NULL REFERENCES public.suppliers(id) ON DELETE SET NULL,
  purchase_id UUID NULL REFERENCES public.purchases(id) ON DELETE SET NULL,
  mill_name TEXT NOT NULL,
  material_grade TEXT NOT NULL,
  received_date DATE NOT NULL DEFAULT CURRENT_DATE,
  initial_weight_kg NUMERIC(14,3) NOT NULL CHECK (initial_weight_kg > 0),
  remaining_weight_kg NUMERIC(14,3) NOT NULL CHECK (remaining_weight_kg >= 0),
  theoretical_weight_kg NUMERIC(14,3) NULL CHECK (theoretical_weight_kg IS NULL OR theoretical_weight_kg >= 0),
  actual_weight_kg NUMERIC(14,3) NULL CHECK (actual_weight_kg IS NULL OR actual_weight_kg >= 0),
  quantity_pieces NUMERIC(14,3) NULL CHECK (quantity_pieces IS NULL OR quantity_pieces >= 0),
  chemical_composition JSONB NOT NULL DEFAULT '{}'::jsonb,
  mechanical_properties JSONB NOT NULL DEFAULT '{}'::jsonb,
  status TEXT NOT NULL DEFAULT 'approved' CHECK (status IN ('quarantined', 'approved', 'hold', 'depleted')),
  notes TEXT NULL,
  created_by UUID NULL REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);
CREATE INDEX IF NOT EXISTS idx_steel_batches_heat ON public.steel_batches (heat_number);
CREATE INDEX IF NOT EXISTS idx_steel_batches_variant_loc ON public.steel_batches (variant_id, location_id);
ALTER TABLE public.steel_batches ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.stock_movements
  ADD COLUMN IF NOT EXISTS batch_id UUID NULL REFERENCES public.steel_batches(id) ON DELETE RESTRICT;

ALTER TABLE public.invoice_items
  ADD COLUMN IF NOT EXISTS batch_id UUID NULL REFERENCES public.steel_batches(id) ON DELETE RESTRICT;

-- -----------------------------------------------------------------------------
-- 5. Mill Test Certificates (MTC)
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.mill_test_certificates (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  certificate_number TEXT NOT NULL UNIQUE,
  heat_number TEXT NOT NULL,
  batch_id UUID NULL REFERENCES public.steel_batches(id) ON DELETE RESTRICT,
  supplier_id UUID NULL REFERENCES public.suppliers(id) ON DELETE SET NULL,
  purchase_id UUID NULL REFERENCES public.purchases(id) ON DELETE SET NULL,
  mill_name TEXT NOT NULL,
  standard_spec TEXT NOT NULL,
  issue_date DATE NOT NULL,
  file_path TEXT NULL,
  file_sha256 TEXT NULL,
  chemical_summary JSONB NOT NULL DEFAULT '{}'::jsonb,
  mechanical_summary JSONB NOT NULL DEFAULT '{}'::jsonb,
  verification_status TEXT NOT NULL DEFAULT 'pending' CHECK (verification_status IN ('pending', 'verified', 'rejected')),
  verified_by UUID NULL REFERENCES public.profiles(id) ON DELETE SET NULL,
  verified_at TIMESTAMPTZ NULL,
  verification_notes TEXT NULL,
  created_by UUID NULL REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);
CREATE INDEX IF NOT EXISTS idx_mtc_heat ON public.mill_test_certificates (heat_number);
ALTER TABLE public.mill_test_certificates ENABLE ROW LEVEL SECURITY;

-- -----------------------------------------------------------------------------
-- 6. Customer-Specific Dynamic Pricing Lists
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.customer_price_lists (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_id UUID NOT NULL REFERENCES public.customers(id) ON DELETE RESTRICT,
  variant_id UUID NOT NULL REFERENCES public.product_variants(id) ON DELETE RESTRICT,
  pricing_mode TEXT NOT NULL DEFAULT 'fixed_unit_price' CHECK (pricing_mode IN ('fixed_unit_price', 'discount_percent')),
  unit_price NUMERIC(14,2) NULL CHECK (unit_price IS NULL OR unit_price > 0),
  discount_percent NUMERIC(5,2) NULL CHECK (discount_percent IS NULL OR (discount_percent >= 0 AND discount_percent <= 100)),
  min_quantity NUMERIC(14,3) NOT NULL DEFAULT 1 CHECK (min_quantity > 0),
  priority INTEGER NOT NULL DEFAULT 100,
  effective_from DATE NOT NULL DEFAULT CURRENT_DATE,
  effective_to DATE NULL,
  notes TEXT NULL,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_by UUID NULL REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
  CONSTRAINT ck_price_list_dates CHECK (effective_to IS NULL OR effective_to >= effective_from),
  CONSTRAINT ck_price_list_value CHECK (
    (pricing_mode = 'fixed_unit_price' AND unit_price IS NOT NULL)
    OR (pricing_mode = 'discount_percent' AND discount_percent IS NOT NULL)
  )
);
CREATE INDEX IF NOT EXISTS idx_cpl_customer_variant ON public.customer_price_lists (customer_id, variant_id, is_active);
ALTER TABLE public.customer_price_lists ENABLE ROW LEVEL SECURITY;

-- -----------------------------------------------------------------------------
-- 7. Unified Approval Workflows (with Separation of Duties constraint)
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.approval_requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  request_type TEXT NOT NULL CHECK (request_type IN (
    'discount_approval',
    'margin_exception',
    'large_stock_adjustment',
    'negative_stock_override',
    'po_approval',
    'credit_limit_override',
    'boq_conversion',
    'mtc_verification'
  )),
  entity_type TEXT NOT NULL,
  entity_id TEXT NOT NULL,
  title TEXT NOT NULL,
  reason TEXT NOT NULL,
  payload JSONB NOT NULL DEFAULT '{}'::jsonb,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected', 'cancelled')),
  requester_id UUID NULL REFERENCES public.profiles(id) ON DELETE SET NULL,
  approver_id UUID NULL REFERENCES public.profiles(id) ON DELETE SET NULL,
  decision_notes TEXT NULL,
  decided_at TIMESTAMPTZ NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
  CONSTRAINT ck_approval_separation_of_duties CHECK (
    approver_id IS NULL OR requester_id IS NULL OR approver_id <> requester_id
  )
);
CREATE INDEX IF NOT EXISTS idx_approval_requests_status ON public.approval_requests (status, request_type);
ALTER TABLE public.approval_requests ENABLE ROW LEVEL SECURITY;

-- -----------------------------------------------------------------------------
-- 8. BOQ Document Uploads & Human-Verified Extraction Lines
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.boq_uploads (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  reference_number TEXT NOT NULL UNIQUE,
  customer_id UUID NULL REFERENCES public.customers(id) ON DELETE SET NULL,
  project_name TEXT NOT NULL,
  file_name TEXT NOT NULL,
  source_format TEXT NOT NULL CHECK (source_format IN ('csv', 'tsv', 'text')),
  raw_preview TEXT NOT NULL,
  file_sha256 TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'awaiting_verification'
    CHECK (status IN ('awaiting_verification', 'verified', 'converted', 'rejected')),
  parsed_line_count INTEGER NOT NULL DEFAULT 0 CHECK (parsed_line_count >= 0),
  total_estimated_weight_kg NUMERIC(14,3) NOT NULL DEFAULT 0 CHECK (total_estimated_weight_kg >= 0),
  verified_by UUID NULL REFERENCES public.profiles(id) ON DELETE SET NULL,
  verified_at TIMESTAMPTZ NULL,
  verification_notes TEXT NULL,
  converted_quotation_id UUID NULL REFERENCES public.quotations(id) ON DELETE SET NULL,
  created_by UUID NULL REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
  CONSTRAINT ck_boq_verified_audit CHECK (
    status NOT IN ('verified', 'converted') OR verified_at IS NOT NULL
  )
);
ALTER TABLE public.boq_uploads ENABLE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.boq_extracted_lines (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  boq_upload_id UUID NOT NULL REFERENCES public.boq_uploads(id) ON DELETE CASCADE,
  line_number INTEGER NOT NULL CHECK (line_number > 0),
  raw_text TEXT NOT NULL,
  section_type TEXT NOT NULL,
  material_grade TEXT NULL,
  dimensions_text TEXT NULL,
  quantity NUMERIC(14,3) NOT NULL CHECK (quantity > 0),
  unit TEXT NOT NULL,
  estimated_weight_kg NUMERIC(14,3) NULL CHECK (estimated_weight_kg IS NULL OR estimated_weight_kg >= 0),
  matched_variant_id UUID NULL REFERENCES public.product_variants(id) ON DELETE SET NULL,
  confidence_score NUMERIC(4,3) NOT NULL DEFAULT 0.5 CHECK (confidence_score >= 0 AND confidence_score <= 1),
  human_verified BOOLEAN NOT NULL DEFAULT false,
  reviewer_notes TEXT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);
CREATE INDEX IF NOT EXISTS idx_boq_lines_upload ON public.boq_extracted_lines (boq_upload_id, line_number);
ALTER TABLE public.boq_extracted_lines ENABLE ROW LEVEL SECURITY;

-- -----------------------------------------------------------------------------
-- 9. Vehicles, Dispatches & Delivery Tracking
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.vehicles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  registration_number TEXT NOT NULL UNIQUE,
  vehicle_type TEXT NOT NULL CHECK (vehicle_type IN ('trailer', 'flatbed', 'truck_10w', 'tempo', 'pickup', 'third_party')),
  transporter_name TEXT NULL,
  driver_name TEXT NOT NULL,
  driver_phone TEXT NOT NULL,
  max_payload_tonnes NUMERIC(8,2) NOT NULL CHECK (max_payload_tonnes > 0),
  insurance_expiry DATE NULL,
  fitness_expiry DATE NULL,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);
ALTER TABLE public.vehicles ENABLE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.dispatches (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  dispatch_number TEXT NOT NULL UNIQUE,
  tracking_code TEXT NOT NULL UNIQUE,
  invoice_id UUID NULL REFERENCES public.invoices(id) ON DELETE RESTRICT,
  customer_id UUID NULL REFERENCES public.customers(id) ON DELETE SET NULL,
  vehicle_id UUID NOT NULL REFERENCES public.vehicles(id) ON DELETE RESTRICT,
  origin_location_id UUID NULL REFERENCES public.stock_locations(id) ON DELETE RESTRICT,
  destination_address TEXT NOT NULL,
  eway_bill_number TEXT NULL,
  total_weight_kg NUMERIC(14,3) NOT NULL CHECK (total_weight_kg >= 0),
  delivered_weight_kg NUMERIC(14,3) NULL CHECK (delivered_weight_kg IS NULL OR delivered_weight_kg >= 0),
  status TEXT NOT NULL DEFAULT 'draft'
    CHECK (status IN ('draft', 'loading', 'dispatched', 'in_transit', 'delivered', 'returned', 'cancelled')),
  scheduled_dispatch_at TIMESTAMPTZ NULL,
  dispatched_at TIMESTAMPTZ NULL,
  delivered_at TIMESTAMPTZ NULL,
  receiver_name TEXT NULL,
  receiver_phone TEXT NULL,
  pod_reference TEXT NULL,
  notes TEXT NULL,
  created_by UUID NULL REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);
CREATE INDEX IF NOT EXISTS idx_dispatches_tracking ON public.dispatches (tracking_code);
CREATE INDEX IF NOT EXISTS idx_dispatches_status ON public.dispatches (status);
ALTER TABLE public.dispatches ENABLE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.dispatch_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  dispatch_id UUID NOT NULL REFERENCES public.dispatches(id) ON DELETE CASCADE,
  variant_id UUID NULL REFERENCES public.product_variants(id) ON DELETE RESTRICT,
  batch_id UUID NULL REFERENCES public.steel_batches(id) ON DELETE RESTRICT,
  item_label TEXT NOT NULL,
  quantity NUMERIC(14,3) NOT NULL CHECK (quantity > 0),
  unit TEXT NOT NULL,
  weight_kg NUMERIC(14,3) NOT NULL CHECK (weight_kg >= 0)
);
ALTER TABLE public.dispatch_items ENABLE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.dispatch_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  dispatch_id UUID NOT NULL REFERENCES public.dispatches(id) ON DELETE CASCADE,
  event_type TEXT NOT NULL CHECK (event_type IN (
    'created', 'loaded', 'gate_out', 'in_transit', 'reached_site', 'unloading', 'delivered', 'exception', 'returned'
  )),
  location_note TEXT NULL,
  details TEXT NULL,
  recorded_by UUID NULL REFERENCES public.profiles(id) ON DELETE SET NULL,
  occurred_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);
CREATE INDEX IF NOT EXISTS idx_dispatch_events_dispatch ON public.dispatch_events (dispatch_id, occurred_at DESC);
ALTER TABLE public.dispatch_events ENABLE ROW LEVEL SECURITY;

-- -----------------------------------------------------------------------------
-- 10. Automated Customer Notification Queue & Templates
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.notification_templates (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  event_type TEXT NOT NULL,
  channel TEXT NOT NULL CHECK (channel IN ('whatsapp', 'email', 'in_app')),
  subject_template TEXT NULL,
  body_template TEXT NOT NULL,
  is_active BOOLEAN NOT NULL DEFAULT true,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
  CONSTRAINT uq_notif_template_event_channel UNIQUE (event_type, channel)
);
ALTER TABLE public.notification_templates ENABLE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.notification_queue (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  idempotency_key TEXT NOT NULL UNIQUE,
  event_type TEXT NOT NULL,
  channel TEXT NOT NULL CHECK (channel IN ('whatsapp', 'email', 'in_app')),
  customer_id UUID NULL REFERENCES public.customers(id) ON DELETE SET NULL,
  recipient TEXT NOT NULL,
  subject TEXT NULL,
  body TEXT NOT NULL,
  entity_type TEXT NULL,
  entity_id TEXT NULL,
  status TEXT NOT NULL DEFAULT 'queued' CHECK (status IN ('queued', 'sent', 'failed', 'cancelled', 'skipped')),
  attempts INTEGER NOT NULL DEFAULT 0 CHECK (attempts >= 0),
  last_error TEXT NULL,
  scheduled_for TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
  sent_at TIMESTAMPTZ NULL,
  created_by UUID NULL REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);
CREATE INDEX IF NOT EXISTS idx_notif_queue_status ON public.notification_queue (status, scheduled_for);
ALTER TABLE public.notification_queue ENABLE ROW LEVEL SECURITY;

-- -----------------------------------------------------------------------------
-- 11. Row-Level Security Policies (Least-Privilege RBAC)
-- -----------------------------------------------------------------------------
-- Helper: staff read
DO $$
DECLARE
  tbl TEXT;
BEGIN
  FOREACH tbl IN ARRAY ARRAY[
    'weight_calculations',
    'steel_batches',
    'mill_test_certificates',
    'customer_price_lists',
    'approval_requests',
    'boq_uploads',
    'boq_extracted_lines',
    'vehicles',
    'dispatches',
    'dispatch_items',
    'dispatch_events',
    'notification_templates',
    'notification_queue'
  ] LOOP
    EXECUTE format('DROP POLICY IF EXISTS %I ON public.%I;', tbl || '_staff_select', tbl);
    EXECUTE format(
      'CREATE POLICY %I ON public.%I FOR SELECT TO authenticated USING (public.has_any_role(ARRAY[''super_admin'',''owner'',''manager'',''admin'',''accountant'',''inventory_manager'',''inventory_staff'',''sales_executive'',''sales_staff'',''warehouse_staff'',''auditor'']::public.user_role_type[]));',
      tbl || '_staff_select', tbl
    );
  END LOOP;
END $$;

-- Write policies scoped by business domain
DROP POLICY IF EXISTS steel_batches_write ON public.steel_batches;
CREATE POLICY steel_batches_write ON public.steel_batches FOR ALL TO authenticated
  USING (public.has_any_role(ARRAY['super_admin','owner','manager','admin','inventory_manager','inventory_staff','warehouse_staff']::public.user_role_type[]))
  WITH CHECK (public.has_any_role(ARRAY['super_admin','owner','manager','admin','inventory_manager','inventory_staff','warehouse_staff']::public.user_role_type[]));

DROP POLICY IF EXISTS mtc_write ON public.mill_test_certificates;
CREATE POLICY mtc_write ON public.mill_test_certificates FOR ALL TO authenticated
  USING (public.has_any_role(ARRAY['super_admin','owner','manager','admin','inventory_manager','inventory_staff']::public.user_role_type[]))
  WITH CHECK (public.has_any_role(ARRAY['super_admin','owner','manager','admin','inventory_manager','inventory_staff']::public.user_role_type[]));

DROP POLICY IF EXISTS cpl_write ON public.customer_price_lists;
CREATE POLICY cpl_write ON public.customer_price_lists FOR ALL TO authenticated
  USING (public.has_any_role(ARRAY['super_admin','owner','manager','admin']::public.user_role_type[]))
  WITH CHECK (public.has_any_role(ARRAY['super_admin','owner','manager','admin']::public.user_role_type[]));

DROP POLICY IF EXISTS approval_insert ON public.approval_requests;
CREATE POLICY approval_insert ON public.approval_requests FOR INSERT TO authenticated
  WITH CHECK (public.has_any_role(ARRAY['super_admin','owner','manager','admin','accountant','inventory_manager','inventory_staff','sales_executive','sales_staff']::public.user_role_type[]));

DROP POLICY IF EXISTS approval_decide ON public.approval_requests;
CREATE POLICY approval_decide ON public.approval_requests FOR UPDATE TO authenticated
  USING (public.has_any_role(ARRAY['super_admin','owner','manager','admin']::public.user_role_type[]))
  WITH CHECK (public.has_any_role(ARRAY['super_admin','owner','manager','admin']::public.user_role_type[]));

DROP POLICY IF EXISTS boq_write ON public.boq_uploads;
CREATE POLICY boq_write ON public.boq_uploads FOR ALL TO authenticated
  USING (public.has_any_role(ARRAY['super_admin','owner','manager','admin','sales_executive','sales_staff']::public.user_role_type[]))
  WITH CHECK (public.has_any_role(ARRAY['super_admin','owner','manager','admin','sales_executive','sales_staff']::public.user_role_type[]));

DROP POLICY IF EXISTS boq_lines_write ON public.boq_extracted_lines;
CREATE POLICY boq_lines_write ON public.boq_extracted_lines FOR ALL TO authenticated
  USING (public.has_any_role(ARRAY['super_admin','owner','manager','admin','sales_executive','sales_staff']::public.user_role_type[]))
  WITH CHECK (public.has_any_role(ARRAY['super_admin','owner','manager','admin','sales_executive','sales_staff']::public.user_role_type[]));

DROP POLICY IF EXISTS logistics_vehicles_write ON public.vehicles;
CREATE POLICY logistics_vehicles_write ON public.vehicles FOR ALL TO authenticated
  USING (public.has_any_role(ARRAY['super_admin','owner','manager','admin','inventory_manager','inventory_staff']::public.user_role_type[]))
  WITH CHECK (public.has_any_role(ARRAY['super_admin','owner','manager','admin','inventory_manager','inventory_staff']::public.user_role_type[]));

DROP POLICY IF EXISTS logistics_dispatches_write ON public.dispatches;
CREATE POLICY logistics_dispatches_write ON public.dispatches FOR ALL TO authenticated
  USING (public.has_any_role(ARRAY['super_admin','owner','manager','admin','inventory_manager','inventory_staff','warehouse_staff']::public.user_role_type[]))
  WITH CHECK (public.has_any_role(ARRAY['super_admin','owner','manager','admin','inventory_manager','inventory_staff','warehouse_staff']::public.user_role_type[]));

DROP POLICY IF EXISTS logistics_dispatch_items_write ON public.dispatch_items;
CREATE POLICY logistics_dispatch_items_write ON public.dispatch_items FOR ALL TO authenticated
  USING (public.has_any_role(ARRAY['super_admin','owner','manager','admin','inventory_manager','inventory_staff','warehouse_staff']::public.user_role_type[]))
  WITH CHECK (public.has_any_role(ARRAY['super_admin','owner','manager','admin','inventory_manager','inventory_staff','warehouse_staff']::public.user_role_type[]));

DROP POLICY IF EXISTS logistics_events_insert ON public.dispatch_events;
CREATE POLICY logistics_events_insert ON public.dispatch_events FOR INSERT TO authenticated
  WITH CHECK (public.has_any_role(ARRAY['super_admin','owner','manager','admin','inventory_manager','inventory_staff','warehouse_staff']::public.user_role_type[]));

DROP POLICY IF EXISTS notif_templates_write ON public.notification_templates;
CREATE POLICY notif_templates_write ON public.notification_templates FOR ALL TO authenticated
  USING (public.has_any_role(ARRAY['super_admin','owner','manager','admin']::public.user_role_type[]))
  WITH CHECK (public.has_any_role(ARRAY['super_admin','owner','manager','admin']::public.user_role_type[]));

DROP POLICY IF EXISTS notif_queue_write ON public.notification_queue;
CREATE POLICY notif_queue_write ON public.notification_queue FOR ALL TO authenticated
  USING (public.has_any_role(ARRAY['super_admin','owner','manager','admin','accountant','sales_executive','sales_staff']::public.user_role_type[]))
  WITH CHECK (public.has_any_role(ARRAY['super_admin','owner','manager','admin','accountant','sales_executive','sales_staff']::public.user_role_type[]));

DROP POLICY IF EXISTS weight_calcs_write ON public.weight_calculations;
CREATE POLICY weight_calcs_write ON public.weight_calculations FOR INSERT TO authenticated
  WITH CHECK (public.has_any_role(ARRAY['super_admin','owner','manager','admin','inventory_manager','inventory_staff','sales_executive','sales_staff']::public.user_role_type[]));

-- Immutable tracking timeline: prevent updates/deletes on dispatch_events
CREATE OR REPLACE FUNCTION public.prevent_dispatch_event_mutation()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  RAISE EXCEPTION 'dispatch_events is an append-only tracking ledger and cannot be modified or deleted.';
END;
$$;
DROP TRIGGER IF EXISTS trg_immutable_dispatch_events ON public.dispatch_events;
CREATE TRIGGER trg_immutable_dispatch_events
  BEFORE UPDATE OR DELETE ON public.dispatch_events
  FOR EACH ROW EXECUTE FUNCTION public.prevent_dispatch_event_mutation();

REVOKE ALL ON FUNCTION public.prevent_dispatch_event_mutation() FROM PUBLIC, anon, authenticated;

-- =============================================================================
-- Migration 015: Atomic Ledger, Multi-Bin Storage, Financial Precision & Reconciliation
-- =============================================================================
-- BACKUP REQUIREMENT (MANDATORY BEFORE APPLYING TO PRODUCTION):
--   1. Take a verified encrypted database backup via /api/cron/backup OR pg_dump.
--   2. Confirm SHA-256 checksum and test restore into a staging instance.
--   3. Apply during a low-traffic window inside a transaction where supported.
--
-- DATA PRESERVATION:
--   Strictly additive & idempotent. Zero destructive DROP/TRUNCATE of business data.
--   Existing columns, balances, invoices, and payments remain intact.
--
-- ROLLBACK PLAN:
--   Companion script: supabase/migrations/rollback/20261225000015_rollback.sql
--   (Drops new RPCs, views, tables, and optional added columns cleanly.)
-- =============================================================================

-- 1. Multiple storage locations / bays / racks inside each warehouse
CREATE TABLE IF NOT EXISTS public.stock_storage_bins (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  location_id UUID NOT NULL REFERENCES public.stock_locations(id) ON DELETE RESTRICT,
  bin_code TEXT NOT NULL,
  zone_name TEXT NOT NULL,
  bin_type TEXT NOT NULL DEFAULT 'rack' CHECK (bin_type IN ('rack', 'bay', 'yard_zone', 'shed_slot', 'staging')),
  capacity_tonnes NUMERIC(12,3) NULL CHECK (capacity_tonnes IS NULL OR capacity_tonnes > 0),
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
  CONSTRAINT uq_location_bin_code UNIQUE (location_id, bin_code)
);

ALTER TABLE public.stock_storage_bins ENABLE ROW LEVEL SECURITY;

-- 2. Extend stock_movements with optional storage bin, theoretical vs actual weights & idempotency key
ALTER TABLE public.stock_movements
  ADD COLUMN IF NOT EXISTS bin_id UUID NULL REFERENCES public.stock_storage_bins(id) ON DELETE RESTRICT,
  ADD COLUMN IF NOT EXISTS idempotency_key TEXT NULL,
  ADD COLUMN IF NOT EXISTS theoretical_weight_kg NUMERIC(14,3) NULL CHECK (theoretical_weight_kg IS NULL OR theoretical_weight_kg >= 0),
  ADD COLUMN IF NOT EXISTS actual_weight_kg NUMERIC(14,3) NULL CHECK (actual_weight_kg IS NULL OR actual_weight_kg >= 0);

CREATE UNIQUE INDEX IF NOT EXISTS uq_stock_movements_idempotency_key
  ON public.stock_movements (idempotency_key)
  WHERE idempotency_key IS NOT NULL;

-- 3. Extend invoices with explicit round_off column (exact NUMERIC(10,2))
ALTER TABLE public.invoices
  ADD COLUMN IF NOT EXISTS round_off NUMERIC(10,2) NOT NULL DEFAULT 0.00;

-- 3b. Extend payments with idempotency_key to prevent duplicate payment retries
ALTER TABLE public.payments
  ADD COLUMN IF NOT EXISTS idempotency_key TEXT NULL;

CREATE UNIQUE INDEX IF NOT EXISTS uq_payments_idempotency_key
  ON public.payments (idempotency_key)
  WHERE idempotency_key IS NOT NULL;

-- 4. Multi-invoice Payment Allocations table
CREATE TABLE IF NOT EXISTS public.payment_allocations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  payment_id UUID NOT NULL REFERENCES public.payments(id) ON DELETE RESTRICT,
  invoice_id UUID NOT NULL REFERENCES public.invoices(id) ON DELETE RESTRICT,
  allocated_amount NUMERIC(14,2) NOT NULL CHECK (allocated_amount > 0),
  created_by UUID NULL REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
  CONSTRAINT uq_payment_invoice_alloc UNIQUE (payment_id, invoice_id)
);

ALTER TABLE public.payment_allocations ENABLE ROW LEVEL SECURITY;

-- 5. Credit Notes & Sales Return tables
CREATE TABLE IF NOT EXISTS public.credit_notes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  credit_note_number TEXT NOT NULL UNIQUE,
  invoice_id UUID NOT NULL REFERENCES public.invoices(id) ON DELETE RESTRICT,
  customer_id UUID NOT NULL REFERENCES public.customers(id) ON DELETE RESTRICT,
  issue_date DATE NOT NULL DEFAULT CURRENT_DATE,
  status TEXT NOT NULL DEFAULT 'issued' CHECK (status IN ('draft', 'issued', 'void')),
  reason TEXT NOT NULL,
  subtotal NUMERIC(14,2) NOT NULL CHECK (subtotal >= 0),
  cgst_amount NUMERIC(14,2) NOT NULL DEFAULT 0.00 CHECK (cgst_amount >= 0),
  sgst_amount NUMERIC(14,2) NOT NULL DEFAULT 0.00 CHECK (sgst_amount >= 0),
  igst_amount NUMERIC(14,2) NOT NULL DEFAULT 0.00 CHECK (igst_amount >= 0),
  tax_amount NUMERIC(14,2) NOT NULL DEFAULT 0.00 CHECK (tax_amount >= 0),
  total_amount NUMERIC(14,2) NOT NULL CHECK (total_amount >= 0),
  idempotency_key TEXT NULL,
  created_by UUID NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
  CONSTRAINT ck_credit_note_tax_sum CHECK (cgst_amount + sgst_amount + igst_amount = tax_amount),
  CONSTRAINT ck_credit_note_total_sum CHECK (subtotal + tax_amount = total_amount)
);

CREATE UNIQUE INDEX IF NOT EXISTS uq_credit_notes_idempotency_key
  ON public.credit_notes (idempotency_key)
  WHERE idempotency_key IS NOT NULL;

CREATE TABLE IF NOT EXISTS public.credit_note_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  credit_note_id UUID NOT NULL REFERENCES public.credit_notes(id) ON DELETE CASCADE,
  variant_id UUID NOT NULL REFERENCES public.product_variants(id) ON DELETE RESTRICT,
  description TEXT NOT NULL,
  quantity NUMERIC(14,3) NOT NULL CHECK (quantity > 0),
  unit public.measurement_unit NOT NULL,
  unit_price NUMERIC(14,2) NOT NULL CHECK (unit_price >= 0),
  tax_rate NUMERIC(5,2) NOT NULL CHECK (tax_rate >= 0 AND tax_rate <= 100),
  line_subtotal NUMERIC(14,2) NOT NULL CHECK (line_subtotal >= 0),
  line_tax NUMERIC(14,2) NOT NULL CHECK (line_tax >= 0),
  restocked_location_id UUID NULL REFERENCES public.stock_locations(id) ON DELETE RESTRICT,
  stock_movement_id UUID NULL REFERENCES public.stock_movements(id) ON DELETE SET NULL
);

ALTER TABLE public.credit_notes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.credit_note_items ENABLE ROW LEVEL SECURITY;

-- Prevent mutation of issued credit notes
CREATE OR REPLACE FUNCTION public.prevent_issued_credit_note_mutation()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF OLD.status = 'issued' THEN
    RAISE EXCEPTION 'Issued credit note % cannot be modified or deleted.', OLD.credit_note_number;
  END IF;
  RETURN COALESCE(NEW, OLD);
END;
$$;

DROP TRIGGER IF EXISTS trg_credit_notes_issued_immutable ON public.credit_notes;
CREATE TRIGGER trg_credit_notes_issued_immutable
  BEFORE UPDATE OR DELETE ON public.credit_notes
  FOR EACH ROW
  EXECUTE FUNCTION public.prevent_issued_credit_note_mutation();

REVOKE ALL ON FUNCTION public.prevent_issued_credit_note_mutation() FROM PUBLIC, anon, authenticated;

-- 6. RLS Policies for New Tables
DROP POLICY IF EXISTS "Active staff can view storage bins" ON public.stock_storage_bins;
CREATE POLICY "Active staff can view storage bins"
  ON public.stock_storage_bins FOR SELECT TO authenticated
  USING (public.is_active_staff());

DROP POLICY IF EXISTS "Inventory roles can manage storage bins" ON public.stock_storage_bins;
CREATE POLICY "Inventory roles can manage storage bins"
  ON public.stock_storage_bins FOR ALL TO authenticated
  USING (public.has_any_role(ARRAY['super_admin','owner','manager','admin','inventory_manager','inventory_staff']::public.user_role_type[]))
  WITH CHECK (public.has_any_role(ARRAY['super_admin','owner','manager','admin','inventory_manager','inventory_staff']::public.user_role_type[]));

DROP POLICY IF EXISTS "Finance roles can view payment allocations" ON public.payment_allocations;
CREATE POLICY "Finance roles can view payment allocations"
  ON public.payment_allocations FOR SELECT TO authenticated
  USING (public.has_any_role(ARRAY['super_admin','owner','manager','admin','accountant','sales_executive','sales_staff','auditor']::public.user_role_type[]));

DROP POLICY IF EXISTS "Finance roles can insert payment allocations" ON public.payment_allocations;
CREATE POLICY "Finance roles can insert payment allocations"
  ON public.payment_allocations FOR INSERT TO authenticated
  WITH CHECK (public.has_any_role(ARRAY['super_admin','owner','manager','admin','accountant']::public.user_role_type[]));

DROP POLICY IF EXISTS "Finance roles can view credit notes" ON public.credit_notes;
CREATE POLICY "Finance roles can view credit notes"
  ON public.credit_notes FOR SELECT TO authenticated
  USING (public.has_any_role(ARRAY['super_admin','owner','manager','admin','accountant','sales_executive','sales_staff','auditor']::public.user_role_type[]));

DROP POLICY IF EXISTS "Authorized roles can issue credit notes" ON public.credit_notes;
CREATE POLICY "Authorized roles can issue credit notes"
  ON public.credit_notes FOR INSERT TO authenticated
  WITH CHECK (public.has_any_role(ARRAY['super_admin','owner','manager','admin','accountant']::public.user_role_type[]));

DROP POLICY IF EXISTS "Finance roles can view credit note items" ON public.credit_note_items;
CREATE POLICY "Finance roles can view credit note items"
  ON public.credit_note_items FOR SELECT TO authenticated
  USING (public.has_any_role(ARRAY['super_admin','owner','manager','admin','accountant','sales_executive','sales_staff','auditor']::public.user_role_type[]));

DROP POLICY IF EXISTS "Authorized roles can insert credit note items" ON public.credit_note_items;
CREATE POLICY "Authorized roles can insert credit note items"
  ON public.credit_note_items FOR INSERT TO authenticated
  WITH CHECK (public.has_any_role(ARRAY['super_admin','owner','manager','admin','accountant']::public.user_role_type[]));

-- 7. Atomic RPC #1: Record stock movement with advisory lock & idempotency
CREATE OR REPLACE FUNCTION public.rpc_record_stock_movement(
  p_variant_id UUID,
  p_location_id UUID,
  p_movement_type public.stock_movement_type,
  p_quantity NUMERIC(14,3),
  p_unit public.measurement_unit,
  p_reason TEXT,
  p_reference_doc_type TEXT DEFAULT 'manual',
  p_reference_doc_id UUID DEFAULT NULL,
  p_bin_id UUID DEFAULT NULL,
  p_idempotency_key TEXT DEFAULT NULL,
  p_theoretical_weight_kg NUMERIC(14,3) DEFAULT NULL,
  p_actual_weight_kg NUMERIC(14,3) DEFAULT NULL,
  p_allow_negative_override BOOLEAN DEFAULT false
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
DECLARE
  v_existing_id UUID;
  v_signed_qty NUMERIC(14,3);
  v_balance NUMERIC(14,3);
  v_reserved NUMERIC(14,3);
  v_available NUMERIC(14,3);
  v_movement_id UUID;
  v_lock_key BIGINT;
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Unauthorized: authenticated session required.';
  END IF;

  IF NOT public.has_any_role(ARRAY['super_admin','owner','manager','admin','inventory_manager','inventory_staff','warehouse_staff']::public.user_role_type[]) THEN
    RAISE EXCEPTION 'Forbidden: insufficient permissions to record stock movement.';
  END IF;

  IF p_allow_negative_override AND NOT public.is_owner() THEN
    RAISE EXCEPTION 'Forbidden: only Owner or Super Admin may override negative stock.';
  END IF;

  IF p_quantity IS NULL OR p_quantity = 0 THEN
    RAISE EXCEPTION 'Stock movement quantity must be non-zero.';
  END IF;

  IF p_reason IS NULL OR btrim(p_reason) = '' THEN
    RAISE EXCEPTION 'Stock movement reason is required.';
  END IF;

  -- Serialize concurrent movements on the same (variant, location) BEFORE idempotency & balance checks
  v_lock_key := hashtextextended(p_variant_id::text || ':' || p_location_id::text, 0);
  PERFORM pg_advisory_xact_lock(v_lock_key);

  -- Idempotency check inside advisory lock (prevents concurrent retry races)
  IF p_idempotency_key IS NOT NULL AND btrim(p_idempotency_key) <> '' THEN
    SELECT id INTO v_existing_id FROM public.stock_movements WHERE idempotency_key = p_idempotency_key;
    IF v_existing_id IS NOT NULL THEN
      RETURN v_existing_id;
    END IF;
  END IF;

  -- Normalize signed quantity per movement direction
  IF p_movement_type IN ('opening_stock', 'purchase_receipt', 'customer_return') THEN
    v_signed_qty := ABS(p_quantity);
  ELSIF p_movement_type IN ('sales_deduction', 'supplier_return', 'damaged_scrap') THEN
    v_signed_qty := -ABS(p_quantity);
  ELSE
    v_signed_qty := p_quantity;
  END IF;

  IF v_signed_qty < 0 AND NOT p_allow_negative_override THEN
    SELECT COALESCE(SUM(quantity), 0)
    INTO v_balance
    FROM public.stock_movements
    WHERE variant_id = p_variant_id AND location_id = p_location_id;

    -- Respect active stock reservations (reserved/allocated) for non-sales deductions or oversell protection
    SELECT COALESCE(SUM(allocated_quantity), 0)
    INTO v_reserved
    FROM public.invoice_item_allocations
    WHERE variant_id = p_variant_id
      AND location_id = p_location_id
      AND status IN ('reserved', 'allocated');

    IF p_movement_type = 'sales_deduction' THEN
      v_available := v_balance;
    ELSE
      v_available := v_balance - v_reserved;
    END IF;

    IF v_available + v_signed_qty < 0 THEN
      RAISE EXCEPTION 'Insufficient available stock: physical %, reserved %, available %, requested deduction %.',
        v_balance, v_reserved, v_available, ABS(v_signed_qty);
    END IF;
  END IF;

  INSERT INTO public.stock_movements (
    variant_id, location_id, bin_id, movement_type, quantity, unit,
    reference_doc_type, reference_doc_id, reason, recorded_by,
    idempotency_key, theoretical_weight_kg, actual_weight_kg
  ) VALUES (
    p_variant_id, p_location_id, p_bin_id, p_movement_type, v_signed_qty, p_unit,
    p_reference_doc_type, p_reference_doc_id, btrim(p_reason), auth.uid(),
    p_idempotency_key, p_theoretical_weight_kg, p_actual_weight_kg
  )
  RETURNING id INTO v_movement_id;

  INSERT INTO public.audit_logs (user_id, action, entity_type, entity_id, details)
  VALUES (
    auth.uid(),
    'RPC_STOCK_MOVEMENT',
    'stock_movements',
    v_movement_id,
    jsonb_build_object(
      'variant_id', p_variant_id,
      'location_id', p_location_id,
      'bin_id', p_bin_id,
      'movement_type', p_movement_type,
      'quantity', v_signed_qty,
      'theoretical_weight_kg', p_theoretical_weight_kg,
      'actual_weight_kg', p_actual_weight_kg,
      'negative_override', p_allow_negative_override
    )
  );

  RETURN v_movement_id;
END;
$$;

REVOKE ALL ON FUNCTION public.rpc_record_stock_movement FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.rpc_record_stock_movement TO authenticated, service_role;

-- 8. Atomic RPC #2: Deadlock-free Warehouse Transfer (paired source deduction + destination receipt)
CREATE OR REPLACE FUNCTION public.rpc_transfer_stock(
  p_variant_id UUID,
  p_source_location_id UUID,
  p_dest_location_id UUID,
  p_quantity NUMERIC(14,3),
  p_unit public.measurement_unit,
  p_reason TEXT,
  p_source_bin_id UUID DEFAULT NULL,
  p_dest_bin_id UUID DEFAULT NULL,
  p_idempotency_key TEXT DEFAULT NULL
)
RETURNS TABLE(source_movement_id UUID, dest_movement_id UUID)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
DECLARE
  v_qty NUMERIC(14,3);
  v_lock_a BIGINT;
  v_lock_b BIGINT;
  v_source_balance NUMERIC(14,3);
  v_source_reserved NUMERIC(14,3);
  v_source_available NUMERIC(14,3);
  v_transfer_id UUID := gen_random_uuid();
  v_src_key TEXT;
  v_dst_key TEXT;
  v_src_id UUID;
  v_dst_id UUID;
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Unauthorized: authenticated session required.';
  END IF;

  IF NOT public.has_any_role(ARRAY['super_admin','owner','manager','admin','inventory_manager','inventory_staff','warehouse_staff']::public.user_role_type[]) THEN
    RAISE EXCEPTION 'Forbidden: insufficient permissions to transfer stock.';
  END IF;

  IF p_source_location_id = p_dest_location_id AND COALESCE(p_source_bin_id, '00000000-0000-0000-0000-000000000000'::uuid) = COALESCE(p_dest_bin_id, '00000000-0000-0000-0000-000000000000'::uuid) THEN
    RAISE EXCEPTION 'Source and destination warehouse/bin must differ.';
  END IF;

  v_qty := ABS(p_quantity);
  IF v_qty IS NULL OR v_qty <= 0 THEN
    RAISE EXCEPTION 'Transfer quantity must be strictly positive.';
  END IF;

  IF p_reason IS NULL OR btrim(p_reason) = '' THEN
    RAISE EXCEPTION 'Transfer reason is required.';
  END IF;

  -- Deterministic lock ordering avoids deadlocks across concurrent opposite transfers
  v_lock_a := hashtextextended(p_variant_id::text || ':' || LEAST(p_source_location_id::text, p_dest_location_id::text), 0);
  v_lock_b := hashtextextended(p_variant_id::text || ':' || GREATEST(p_source_location_id::text, p_dest_location_id::text), 0);
  PERFORM pg_advisory_xact_lock(v_lock_a);
  IF v_lock_b <> v_lock_a THEN
    PERFORM pg_advisory_xact_lock(v_lock_b);
  END IF;

  -- Idempotency check inside deterministic locks
  IF p_idempotency_key IS NOT NULL AND btrim(p_idempotency_key) <> '' THEN
    v_src_key := p_idempotency_key || ':out';
    v_dst_key := p_idempotency_key || ':in';
    SELECT id INTO v_src_id FROM public.stock_movements WHERE idempotency_key = v_src_key;
    SELECT id INTO v_dst_id FROM public.stock_movements WHERE idempotency_key = v_dst_key;
    IF v_src_id IS NOT NULL AND v_dst_id IS NOT NULL THEN
      RETURN QUERY SELECT v_src_id, v_dst_id;
      RETURN;
    END IF;
  END IF;

  SELECT COALESCE(SUM(quantity), 0)
  INTO v_source_balance
  FROM public.stock_movements
  WHERE variant_id = p_variant_id AND location_id = p_source_location_id;

  SELECT COALESCE(SUM(allocated_quantity), 0)
  INTO v_source_reserved
  FROM public.invoice_item_allocations
  WHERE variant_id = p_variant_id
    AND location_id = p_source_location_id
    AND status IN ('reserved', 'allocated');

  v_source_available := v_source_balance - v_source_reserved;
  IF v_source_available < v_qty THEN
    RAISE EXCEPTION 'Insufficient unreserved source warehouse stock: physical %, reserved %, available %, requested %.',
      v_source_balance, v_source_reserved, v_source_available, v_qty;
  END IF;

  INSERT INTO public.stock_movements (
    variant_id, location_id, bin_id, movement_type, quantity, unit,
    reference_doc_type, reference_doc_id, reason, recorded_by, idempotency_key
  ) VALUES (
    p_variant_id, p_source_location_id, p_source_bin_id, 'inventory_adjustment', -v_qty, p_unit,
    'warehouse_transfer', v_transfer_id, '[TRANSFER OUT] ' || btrim(p_reason), auth.uid(), v_src_key
  )
  RETURNING id INTO v_src_id;

  INSERT INTO public.stock_movements (
    variant_id, location_id, bin_id, movement_type, quantity, unit,
    reference_doc_type, reference_doc_id, reason, recorded_by, idempotency_key
  ) VALUES (
    p_variant_id, p_dest_location_id, p_dest_bin_id, 'inventory_adjustment', v_qty, p_unit,
    'warehouse_transfer', v_transfer_id, '[TRANSFER IN] ' || btrim(p_reason), auth.uid(), v_dst_key
  )
  RETURNING id INTO v_dst_id;

  INSERT INTO public.audit_logs (user_id, action, entity_type, entity_id, details)
  VALUES (
    auth.uid(),
    'RPC_WAREHOUSE_TRANSFER',
    'stock_movements',
    v_transfer_id,
    jsonb_build_object(
      'variant_id', p_variant_id,
      'source_location_id', p_source_location_id,
      'dest_location_id', p_dest_location_id,
      'quantity', v_qty,
      'unit', p_unit,
      'source_movement_id', v_src_id,
      'dest_movement_id', v_dst_id
    )
  );

  RETURN QUERY SELECT v_src_id, v_dst_id;
END;
$$;

REVOKE ALL ON FUNCTION public.rpc_transfer_stock FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.rpc_transfer_stock TO authenticated, service_role;

-- 9. Atomic RPC #3: Record payment with SELECT ... FOR UPDATE row lock & idempotency
DROP FUNCTION IF EXISTS public.rpc_record_payment_atomic(UUID, NUMERIC, public.payment_mode, DATE, TEXT, TEXT);
CREATE OR REPLACE FUNCTION public.rpc_record_payment_atomic(
  p_invoice_id UUID,
  p_amount NUMERIC(14,2),
  p_payment_mode public.payment_mode,
  p_payment_date DATE DEFAULT CURRENT_DATE,
  p_reference_number TEXT DEFAULT NULL,
  p_notes TEXT DEFAULT NULL,
  p_idempotency_key TEXT DEFAULT NULL
)
RETURNS TABLE(payment_id UUID, new_paid_amount NUMERIC(14,2), new_balance_amount NUMERIC(14,2), new_status public.invoice_status)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
DECLARE
  v_inv RECORD;
  v_existing RECORD;
  v_paid NUMERIC(14,2);
  v_balance NUMERIC(14,2);
  v_status public.invoice_status;
  v_payment_id UUID;
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Unauthorized: authenticated session required.';
  END IF;

  IF NOT public.has_any_role(ARRAY['super_admin','owner','manager','admin','accountant']::public.user_role_type[]) THEN
    RAISE EXCEPTION 'Forbidden: only Accountant, Manager, Owner, or Super Admin may record payments.';
  END IF;

  IF p_amount IS NULL OR p_amount <= 0 THEN
    RAISE EXCEPTION 'Payment amount must be strictly positive.';
  END IF;

  -- Lock invoice row BEFORE checking idempotency & balance (prevents concurrent overpayments & duplicate retries)
  SELECT * INTO v_inv FROM public.invoices WHERE id = p_invoice_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Invoice not found.';
  END IF;

  IF p_idempotency_key IS NOT NULL AND btrim(p_idempotency_key) <> '' THEN
    SELECT p.id INTO v_existing
    FROM public.payments p
    WHERE p.idempotency_key = p_idempotency_key;
    IF FOUND THEN
      RETURN QUERY SELECT v_existing.id, v_inv.paid_amount, v_inv.balance_amount, v_inv.status;
      RETURN;
    END IF;
  END IF;

  IF v_inv.status IN ('cancelled', 'draft') THEN
    RAISE EXCEPTION 'Cannot record payment against invoice in status %.', v_inv.status;
  END IF;

  IF ROUND(p_amount, 2) > v_inv.balance_amount THEN
    RAISE EXCEPTION 'Overpayment blocked: amount % exceeds balance %.', ROUND(p_amount, 2), v_inv.balance_amount;
  END IF;

  INSERT INTO public.payments (
    invoice_id, customer_id, payment_date, amount, payment_mode, reference_number, notes, recorded_by, idempotency_key
  ) VALUES (
    v_inv.id, v_inv.customer_id, p_payment_date, ROUND(p_amount, 2), p_payment_mode, p_reference_number, p_notes, auth.uid(), p_idempotency_key
  )
  RETURNING id INTO v_payment_id;

  INSERT INTO public.payment_allocations (payment_id, invoice_id, allocated_amount, created_by)
  VALUES (v_payment_id, v_inv.id, ROUND(p_amount, 2), auth.uid());

  v_paid := ROUND(v_inv.paid_amount + ROUND(p_amount, 2), 2);
  v_balance := GREATEST(0, ROUND(v_inv.balance_amount - ROUND(p_amount, 2), 2));
  IF v_balance = 0 THEN
    v_status := 'paid';
  ELSE
    v_status := 'partially_paid';
  END IF;

  UPDATE public.invoices
  SET paid_amount = v_paid, balance_amount = v_balance, status = v_status
  WHERE id = v_inv.id;

  INSERT INTO public.audit_logs (user_id, action, entity_type, entity_id, details)
  VALUES (
    auth.uid(),
    'RPC_RECORD_PAYMENT',
    'payments',
    v_payment_id,
    jsonb_build_object(
      'invoice_id', v_inv.id,
      'amount', ROUND(p_amount, 2),
      'new_paid_amount', v_paid,
      'new_balance_amount', v_balance,
      'status', v_status
    )
  );

  RETURN QUERY SELECT v_payment_id, v_paid, v_balance, v_status;
END;
$$;

REVOKE ALL ON FUNCTION public.rpc_record_payment_atomic FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.rpc_record_payment_atomic TO authenticated, service_role;

-- 9b. Atomic RPC #4: Issue Credit Note (invoice lock, cumulative check, stock return, audit log)
CREATE OR REPLACE FUNCTION public.rpc_issue_credit_note_atomic(
  p_invoice_id UUID,
  p_credit_note_number TEXT,
  p_reason TEXT,
  p_is_inter_state BOOLEAN,
  p_items JSONB,
  p_idempotency_key TEXT DEFAULT NULL
)
RETURNS TABLE(credit_note_id UUID, credit_note_number TEXT, total_amount NUMERIC(14,2), new_invoice_balance NUMERIC(14,2), new_invoice_status public.invoice_status)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
DECLARE
  v_inv RECORD;
  v_existing RECORD;
  v_existing_credits NUMERIC(14,2);
  v_subtotal NUMERIC(14,2) := 0.00;
  v_tax NUMERIC(14,2) := 0.00;
  v_cgst NUMERIC(14,2) := 0.00;
  v_sgst NUMERIC(14,2) := 0.00;
  v_igst NUMERIC(14,2) := 0.00;
  v_total NUMERIC(14,2) := 0.00;
  v_new_balance NUMERIC(14,2);
  v_new_status public.invoice_status;
  v_cn_id UUID;
  v_item JSONB;
  v_variant_id UUID;
  v_loc_id UUID;
  v_qty NUMERIC(14,3);
  v_unit_price NUMERIC(14,2);
  v_tax_rate NUMERIC(5,2);
  v_unit public.measurement_unit;
  v_desc TEXT;
  v_line_sub NUMERIC(14,2);
  v_line_tax NUMERIC(14,2);
  v_mv_id UUID;
  v_lock_key BIGINT;
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Unauthorized: authenticated session required.';
  END IF;

  IF NOT public.has_any_role(ARRAY['super_admin','owner','manager','admin','accountant']::public.user_role_type[]) THEN
    RAISE EXCEPTION 'Forbidden: only Accountant, Manager, Owner, or Super Admin may issue credit notes.';
  END IF;

  IF p_reason IS NULL OR btrim(p_reason) = '' THEN
    RAISE EXCEPTION 'Credit note reason is required.';
  END IF;

  IF p_credit_note_number IS NULL OR btrim(p_credit_note_number) = '' THEN
    RAISE EXCEPTION 'Credit note number is required.';
  END IF;

  IF p_items IS NULL OR jsonb_typeof(p_items) <> 'array' OR jsonb_array_length(p_items) = 0 THEN
    RAISE EXCEPTION 'At least one return item is required.';
  END IF;

  -- Lock invoice row BEFORE any idempotency, balance, or credit note insert
  SELECT * INTO v_inv FROM public.invoices WHERE id = p_invoice_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Invoice not found.';
  END IF;

  IF p_idempotency_key IS NOT NULL AND btrim(p_idempotency_key) <> '' THEN
    SELECT cn.id, cn.credit_note_number, cn.total_amount
    INTO v_existing
    FROM public.credit_notes cn
    WHERE cn.idempotency_key = p_idempotency_key;
    IF FOUND THEN
      RETURN QUERY SELECT v_existing.id, v_existing.credit_note_number, v_existing.total_amount, v_inv.balance_amount, v_inv.status;
      RETURN;
    END IF;
  END IF;

  IF v_inv.status IN ('cancelled', 'draft') THEN
    RAISE EXCEPTION 'Cannot issue credit note against invoice in status %.', v_inv.status;
  END IF;

  -- Pre-validate ALL items & compute authoritative server-side NUMERIC(14,2) totals BEFORE inserting immutable credit note
  FOR v_item IN SELECT * FROM jsonb_array_elements(p_items) LOOP
    v_variant_id := (v_item ->> 'variant_id')::uuid;
    v_qty := (v_item ->> 'quantity')::numeric(14,3);
    v_unit_price := (v_item ->> 'unit_price')::numeric(14,2);
    v_tax_rate := COALESCE((v_item ->> 'tax_rate')::numeric(5,2), 18.00);
    v_unit := (v_item ->> 'unit')::public.measurement_unit;
    v_loc_id := NULLIF(v_item ->> 'restock_location_id', '')::uuid;

    IF v_qty IS NULL OR v_qty <= 0 THEN
      RAISE EXCEPTION 'Return quantity must be strictly positive.';
    END IF;
    IF v_unit_price IS NULL OR v_unit_price < 0 THEN
      RAISE EXCEPTION 'Return unit price must be non-negative.';
    END IF;
    IF v_tax_rate < 0 OR v_tax_rate > 100 THEN
      RAISE EXCEPTION 'Return tax rate must be between 0 and 100.';
    END IF;
    IF NOT EXISTS (SELECT 1 FROM public.product_variants WHERE id = v_variant_id) THEN
      RAISE EXCEPTION 'Returned product variant % not found.', v_variant_id;
    END IF;
    IF v_loc_id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM public.stock_locations WHERE id = v_loc_id AND is_active = true) THEN
      RAISE EXCEPTION 'Restock warehouse location % not found or inactive.', v_loc_id;
    END IF;

    v_line_sub := ROUND(v_qty * v_unit_price, 2);
    v_line_tax := ROUND(v_line_sub * v_tax_rate / 100.0, 2);
    v_subtotal := ROUND(v_subtotal + v_line_sub, 2);
    v_tax := ROUND(v_tax + v_line_tax, 2);
  END LOOP;

  IF p_is_inter_state THEN
    v_igst := v_tax;
    v_cgst := 0.00;
    v_sgst := 0.00;
  ELSE
    v_cgst := ROUND(v_tax / 2.0, 2);
    v_sgst := ROUND(v_tax - v_cgst, 2);
    v_igst := 0.00;
  END IF;

  v_total := ROUND(v_subtotal + v_tax, 2);

  -- Cumulative over-credit protection across ALL issued credit notes on this invoice
  SELECT COALESCE(SUM(cn.total_amount), 0.00)
  INTO v_existing_credits
  FROM public.credit_notes cn
  WHERE cn.invoice_id = v_inv.id AND cn.status = 'issued';

  IF v_existing_credits + v_total > v_inv.total_amount THEN
    RAISE EXCEPTION 'Credit note total % plus existing credits % exceeds original invoice total %.',
      v_total, v_existing_credits, v_inv.total_amount;
  END IF;

  -- All validations passed: now insert immutable issued credit note atomically
  INSERT INTO public.credit_notes (
    credit_note_number, invoice_id, customer_id, status, reason,
    subtotal, cgst_amount, sgst_amount, igst_amount, tax_amount, total_amount,
    idempotency_key, created_by
  ) VALUES (
    btrim(p_credit_note_number), v_inv.id, v_inv.customer_id, 'issued', btrim(p_reason),
    v_subtotal, v_cgst, v_sgst, v_igst, v_tax, v_total,
    NULLIF(btrim(COALESCE(p_idempotency_key, '')), ''), auth.uid()
  )
  RETURNING id INTO v_cn_id;

  -- Process each returned item + optional locked stock return movement
  FOR v_item IN SELECT * FROM jsonb_array_elements(p_items) LOOP
    v_variant_id := (v_item ->> 'variant_id')::uuid;
    v_qty := (v_item ->> 'quantity')::numeric(14,3);
    v_unit_price := (v_item ->> 'unit_price')::numeric(14,2);
    v_tax_rate := COALESCE((v_item ->> 'tax_rate')::numeric(5,2), 18.00);
    v_unit := (v_item ->> 'unit')::public.measurement_unit;
    v_desc := COALESCE(NULLIF(btrim(v_item ->> 'description'), ''), 'Returned steel item');
    v_loc_id := NULLIF(v_item ->> 'restock_location_id', '')::uuid;
    v_line_sub := ROUND(v_qty * v_unit_price, 2);
    v_line_tax := ROUND(v_line_sub * v_tax_rate / 100.0, 2);
    v_mv_id := NULL;

    IF v_loc_id IS NOT NULL THEN
      v_lock_key := hashtextextended(v_variant_id::text || ':' || v_loc_id::text, 0);
      PERFORM pg_advisory_xact_lock(v_lock_key);

      INSERT INTO public.stock_movements (
        variant_id, location_id, movement_type, quantity, unit,
        reference_doc_type, reference_doc_id, reason, recorded_by
      ) VALUES (
        v_variant_id, v_loc_id, 'customer_return', ABS(v_qty), v_unit,
        'credit_note', v_cn_id, 'Sales return ' || btrim(p_credit_note_number) || ': ' || btrim(p_reason), auth.uid()
      )
      RETURNING id INTO v_mv_id;
    END IF;

    INSERT INTO public.credit_note_items (
      credit_note_id, variant_id, description, quantity, unit,
      unit_price, tax_rate, line_subtotal, line_tax, restocked_location_id, stock_movement_id
    ) VALUES (
      v_cn_id, v_variant_id, v_desc, v_qty, v_unit,
      v_unit_price, v_tax_rate, v_line_sub, v_line_tax, v_loc_id, v_mv_id
    );
  END LOOP;

  v_new_balance := GREATEST(0.00, ROUND(v_inv.balance_amount - v_total, 2));
  IF v_new_balance = 0.00 THEN
    v_new_status := 'paid';
  ELSE
    v_new_status := 'partially_paid';
  END IF;

  UPDATE public.invoices
  SET balance_amount = v_new_balance, status = v_new_status
  WHERE id = v_inv.id;

  INSERT INTO public.audit_logs (user_id, action, entity_type, entity_id, details)
  VALUES (
    auth.uid(),
    'RPC_ISSUE_CREDIT_NOTE',
    'credit_notes',
    v_cn_id,
    jsonb_build_object(
      'credit_note_number', btrim(p_credit_note_number),
      'invoice_id', v_inv.id,
      'invoice_number', v_inv.invoice_number,
      'total_amount', v_total,
      'new_invoice_balance', v_new_balance,
      'new_invoice_status', v_new_status
    )
  );

  RETURN QUERY SELECT v_cn_id, btrim(p_credit_note_number), v_total, v_new_balance, v_new_status;
END;
$$;

REVOKE ALL ON FUNCTION public.rpc_issue_credit_note_atomic FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.rpc_issue_credit_note_atomic TO authenticated, service_role;

-- 10. Reconciliation Views (security_invoker = true, anon revoked)
CREATE OR REPLACE VIEW public.v_invoice_financial_reconciliation
WITH (security_invoker = true) AS
SELECT
  i.id AS invoice_id,
  i.invoice_number,
  i.status,
  i.total_amount,
  i.paid_amount AS stored_paid_amount,
  COALESCE(p.sum_payments, 0)::NUMERIC(14,2) AS ledger_payments_total,
  COALESCE(cn.sum_credits, 0)::NUMERIC(14,2) AS ledger_credit_notes_total,
  i.balance_amount AS stored_balance_amount,
  GREATEST(0, i.total_amount - COALESCE(p.sum_payments, 0) - COALESCE(cn.sum_credits, 0))::NUMERIC(14,2) AS computed_balance_amount,
  (
    i.paid_amount = COALESCE(p.sum_payments, 0)
    AND i.balance_amount = GREATEST(0, i.total_amount - COALESCE(p.sum_payments, 0) - COALESCE(cn.sum_credits, 0))
  ) AS is_reconciled
FROM public.invoices i
LEFT JOIN (
  SELECT invoice_id, SUM(amount)::NUMERIC(14,2) AS sum_payments
  FROM public.payments
  GROUP BY invoice_id
) p ON p.invoice_id = i.id
LEFT JOIN (
  SELECT invoice_id, SUM(total_amount)::NUMERIC(14,2) AS sum_credits
  FROM public.credit_notes
  WHERE status = 'issued'
  GROUP BY invoice_id
) cn ON cn.invoice_id = i.id;

CREATE OR REPLACE VIEW public.v_stock_movement_reconciliation
WITH (security_invoker = true) AS
SELECT
  sm.variant_id,
  sm.location_id,
  COALESCE(SUM(CASE WHEN sm.quantity > 0 THEN sm.quantity ELSE 0 END), 0)::NUMERIC(14,3) AS total_inward_qty,
  COALESCE(SUM(CASE WHEN sm.quantity < 0 THEN ABS(sm.quantity) ELSE 0 END), 0)::NUMERIC(14,3) AS total_outward_qty,
  COALESCE(SUM(sm.quantity), 0)::NUMERIC(14,3) AS net_balance_qty,
  COALESCE(SUM(sm.theoretical_weight_kg), 0)::NUMERIC(14,3) AS sum_theoretical_weight_kg,
  COALESCE(SUM(sm.actual_weight_kg), 0)::NUMERIC(14,3) AS sum_actual_weight_kg,
  COUNT(*) AS movement_count
FROM public.stock_movements sm
GROUP BY sm.variant_id, sm.location_id;

REVOKE ALL ON public.v_invoice_financial_reconciliation FROM PUBLIC, anon;
REVOKE ALL ON public.v_stock_movement_reconciliation FROM PUBLIC, anon;
GRANT SELECT ON public.v_invoice_financial_reconciliation TO authenticated, service_role;
GRANT SELECT ON public.v_stock_movement_reconciliation TO authenticated, service_role;

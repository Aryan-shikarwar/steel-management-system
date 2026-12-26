-- =============================================================================
-- Migration 019: Forward-Only Security Audit Remediation
-- Addresses verified HIGH/MEDIUM RLS, privilege-escalation, SoD, search_path,
-- immutability, and customer self-service findings from the 2026-12-26 audit.
--
-- IMPORTANT:
-- - Forward-only & idempotent (safe to apply on top of migrations 001..018).
-- - Take a verified database backup before applying to staging/production.
-- - Do NOT apply automatically without staging verification.
-- =============================================================================

-- -----------------------------------------------------------------------------
-- 1. Harden public.is_active_staff() (require active profile AND user_roles row)
-- -----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.is_active_staff()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, auth, pg_temp
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.profiles p
    INNER JOIN public.user_roles ur ON ur.user_id = p.id
    WHERE p.id = auth.uid()
      AND p.is_active = true
  );
$$;

REVOKE ALL ON FUNCTION public.is_active_staff() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.is_active_staff() TO authenticated, service_role;

-- -----------------------------------------------------------------------------
-- 2. Revoke public/anon execution on handle_updated_at() and harden search_path
-- -----------------------------------------------------------------------------
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM pg_proc p
    JOIN pg_namespace n ON n.oid = p.pronamespace
    WHERE n.nspname = 'public' AND p.proname = 'handle_updated_at'
  ) THEN
    ALTER FUNCTION public.handle_updated_at() SET search_path = public, pg_temp;
    REVOKE ALL ON FUNCTION public.handle_updated_at() FROM PUBLIC, anon, authenticated;
  END IF;
END $$;

-- -----------------------------------------------------------------------------
-- 3. Drop legacy permissive direct write policies on financial ledgers & quotes
-- -----------------------------------------------------------------------------
DROP POLICY IF EXISTS "Sales/Admin can manage invoices" ON public.invoices;
DROP POLICY IF EXISTS "Sales/Admin can manage invoice items" ON public.invoice_items;
DROP POLICY IF EXISTS "Sales/Admin can record payments" ON public.payments;
DROP POLICY IF EXISTS "Public can submit quotation enquiry" ON public.quotations;
DROP POLICY IF EXISTS "Public can submit quotation items" ON public.quotation_items;

-- Lock down payments: force all mutations through rpc_record_payment_atomic
REVOKE INSERT, UPDATE, DELETE ON public.payments FROM authenticated, anon;

-- Strict invoices policies: sales_executive may create/edit DRAFT only; accountant+ issues/updates
DROP POLICY IF EXISTS "invoices_draft_insert" ON public.invoices;
CREATE POLICY "invoices_draft_insert" ON public.invoices
  FOR INSERT TO authenticated
  WITH CHECK (
    public.has_any_role(ARRAY['super_admin','owner','manager','admin','accountant','sales_executive','sales_staff']::public.user_role_type[])
    AND (
      status = 'draft'
      OR public.has_any_role(ARRAY['super_admin','owner','manager','admin','accountant']::public.user_role_type[])
    )
    AND created_by = auth.uid()
  );

DROP POLICY IF EXISTS "invoices_role_update" ON public.invoices;
CREATE POLICY "invoices_role_update" ON public.invoices
  FOR UPDATE TO authenticated
  USING (
    (status = 'draft' AND public.has_any_role(ARRAY['super_admin','owner','manager','admin','accountant','sales_executive','sales_staff']::public.user_role_type[]))
    OR public.has_any_role(ARRAY['super_admin','owner','manager','admin','accountant']::public.user_role_type[])
  )
  WITH CHECK (
    (status = 'draft' AND public.has_any_role(ARRAY['super_admin','owner','manager','admin','accountant','sales_executive','sales_staff']::public.user_role_type[]))
    OR public.has_any_role(ARRAY['super_admin','owner','manager','admin','accountant']::public.user_role_type[])
  );

DROP POLICY IF EXISTS "invoices_no_delete_issued" ON public.invoices;
CREATE POLICY "invoices_no_delete_issued" ON public.invoices
  FOR DELETE TO authenticated
  USING (
    status = 'draft'
    AND public.has_any_role(ARRAY['super_admin','owner','manager','admin']::public.user_role_type[])
  );

-- Invoice items: draft edits for sales/accountant+, no silent deletion on issued invoices
DROP POLICY IF EXISTS "invoice_items_role_write" ON public.invoice_items;
CREATE POLICY "invoice_items_role_write" ON public.invoice_items
  FOR ALL TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.invoices i
      WHERE i.id = invoice_id
        AND (
          (i.status = 'draft' AND public.has_any_role(ARRAY['super_admin','owner','manager','admin','accountant','sales_executive','sales_staff']::public.user_role_type[]))
          OR public.has_any_role(ARRAY['super_admin','owner','manager','admin','accountant']::public.user_role_type[])
        )
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.invoices i
      WHERE i.id = invoice_id
        AND (
          (i.status = 'draft' AND public.has_any_role(ARRAY['super_admin','owner','manager','admin','accountant','sales_executive','sales_staff']::public.user_role_type[]))
          OR public.has_any_role(ARRAY['super_admin','owner','manager','admin','accountant']::public.user_role_type[])
        )
    )
  );

-- -----------------------------------------------------------------------------
-- 4. Prevent owner/manager/admin privilege escalation on user_roles & profiles
-- -----------------------------------------------------------------------------
DROP POLICY IF EXISTS "Super Admin or Owner can manage privileged roles" ON public.user_roles;
DROP POLICY IF EXISTS "user_roles_manage_insert" ON public.user_roles;
DROP POLICY IF EXISTS "user_roles_manage_update" ON public.user_roles;
DROP POLICY IF EXISTS "user_roles_manage_delete" ON public.user_roles;

CREATE POLICY "user_roles_manage_insert" ON public.user_roles
  FOR INSERT TO authenticated
  WITH CHECK (
    public.has_any_role(ARRAY['super_admin','owner']::public.user_role_type[])
    AND user_id <> auth.uid()
    AND granted_by = auth.uid()
    AND (role <> 'super_admin' OR public.has_any_role(ARRAY['super_admin']::public.user_role_type[]))
  );

CREATE POLICY "user_roles_manage_update" ON public.user_roles
  FOR UPDATE TO authenticated
  USING (
    public.has_any_role(ARRAY['super_admin','owner']::public.user_role_type[])
    AND user_id <> auth.uid()
    AND (role <> 'super_admin' OR public.has_any_role(ARRAY['super_admin']::public.user_role_type[]))
  )
  WITH CHECK (
    public.has_any_role(ARRAY['super_admin','owner']::public.user_role_type[])
    AND user_id <> auth.uid()
    AND granted_by = auth.uid()
    AND (role <> 'super_admin' OR public.has_any_role(ARRAY['super_admin']::public.user_role_type[]))
  );

CREATE POLICY "user_roles_manage_delete" ON public.user_roles
  FOR DELETE TO authenticated
  USING (
    public.has_any_role(ARRAY['super_admin','owner']::public.user_role_type[])
    AND user_id <> auth.uid()
    AND (role <> 'super_admin' OR public.has_any_role(ARRAY['super_admin']::public.user_role_type[]))
  );

DROP POLICY IF EXISTS "Owner/Admin can manage all profiles" ON public.profiles;
DROP POLICY IF EXISTS "profiles_owner_update" ON public.profiles;
CREATE POLICY "profiles_owner_update" ON public.profiles
  FOR UPDATE TO authenticated
  USING (
    public.has_any_role(ARRAY['super_admin','owner']::public.user_role_type[])
    AND (
      NOT EXISTS (
        SELECT 1 FROM public.user_roles ur
        WHERE ur.user_id = profiles.id AND ur.role = 'super_admin'
      )
      OR public.has_any_role(ARRAY['super_admin']::public.user_role_type[])
    )
  )
  WITH CHECK (
    public.has_any_role(ARRAY['super_admin','owner']::public.user_role_type[])
  );

-- -----------------------------------------------------------------------------
-- 5. Tighten Separation-of-Duties on approval_requests & cutting_plans
-- -----------------------------------------------------------------------------
DROP POLICY IF EXISTS "approval_insert" ON public.approval_requests;
CREATE POLICY "approval_insert" ON public.approval_requests
  FOR INSERT TO authenticated
  WITH CHECK (
    public.is_active_staff()
    AND status = 'pending'
    AND requester_id = auth.uid()
    AND approver_id IS NULL
    AND decided_at IS NULL
  );

DROP POLICY IF EXISTS "approval_decide" ON public.approval_requests;
CREATE POLICY "approval_decide" ON public.approval_requests
  FOR UPDATE TO authenticated
  USING (
    status = 'pending'
    AND public.has_any_role(ARRAY['super_admin','owner','manager','admin']::public.user_role_type[])
  )
  WITH CHECK (
    public.has_any_role(ARRAY['super_admin','owner','manager','admin']::public.user_role_type[])
    AND approver_id = auth.uid()
    AND requester_id IS NOT NULL
    AND approver_id <> requester_id
  );

DROP POLICY IF EXISTS "cutting_plans_write" ON public.cutting_plans;
DROP POLICY IF EXISTS "cutting_plans_insert" ON public.cutting_plans;
DROP POLICY IF EXISTS "cutting_plans_update" ON public.cutting_plans;

CREATE POLICY "cutting_plans_insert" ON public.cutting_plans
  FOR INSERT TO authenticated
  WITH CHECK (
    public.has_any_role(ARRAY['super_admin','owner','manager','admin','inventory_manager','inventory_staff','sales_executive','sales_staff']::public.user_role_type[])
    AND approval_status = 'draft'
    AND created_by = auth.uid()
    AND approved_by IS NULL
  );

CREATE POLICY "cutting_plans_update" ON public.cutting_plans
  FOR UPDATE TO authenticated
  USING (
    public.has_any_role(ARRAY['super_admin','owner','manager','admin','inventory_manager','inventory_staff','sales_executive','sales_staff']::public.user_role_type[])
  )
  WITH CHECK (
    (approval_status <> 'approved' AND approved_by IS NULL)
    OR (
      approval_status = 'approved'
      AND public.has_any_role(ARRAY['super_admin','owner','manager','admin']::public.user_role_type[])
      AND approved_by = auth.uid()
      AND created_by IS NOT NULL
      AND approved_by <> created_by
    )
  );

-- -----------------------------------------------------------------------------
-- 6. Tighten customer portal self-service INSERT policies (017)
-- -----------------------------------------------------------------------------
DROP POLICY IF EXISTS "co_customer_insert" ON public.customer_orders;
CREATE POLICY "co_customer_insert" ON public.customer_orders
  FOR INSERT TO authenticated
  WITH CHECK (
    customer_id = public.current_customer_id()
    AND status = 'pending_review'
    AND fulfilment_state = 'CONFIRMED'
    AND linked_invoice_id IS NULL
    AND linked_dispatch_id IS NULL
  );

DROP POLICY IF EXISTS "coi_insert" ON public.customer_order_items;
CREATE POLICY "coi_insert" ON public.customer_order_items
  FOR INSERT TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.customer_orders o
      WHERE o.id = order_id
        AND o.customer_id = public.current_customer_id()
        AND o.status = 'pending_review'
    )
    AND quantity > 0
    AND unit_price >= 0
    AND tax_rate >= 0 AND tax_rate <= 100
  );

DROP POLICY IF EXISTS "ticket_insert" ON public.customer_support_tickets;
CREATE POLICY "ticket_insert" ON public.customer_support_tickets
  FOR INSERT TO authenticated
  WITH CHECK (
    customer_id = public.current_customer_id()
    AND status = 'open'
    AND staff_response IS NULL
    AND resolved_at IS NULL
  );

-- -----------------------------------------------------------------------------
-- 7. Immutable ledger & credit_note_items guards + BEFORE TRUNCATE triggers
-- -----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.prevent_ledger_truncate()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  RAISE EXCEPTION 'TRUNCATE is prohibited on immutable ledger/audit table %', TG_TABLE_NAME;
END;
$$;

REVOKE ALL ON FUNCTION public.prevent_ledger_truncate() FROM PUBLIC, anon, authenticated;

DO $$
DECLARE
  tbl text;
BEGIN
  FOREACH tbl IN ARRAY ARRAY['stock_movements', 'audit_logs', 'credit_notes', 'credit_note_items', 'dispatch_events'] LOOP
    IF EXISTS (SELECT 1 FROM pg_tables WHERE schemaname = 'public' AND tablename = tbl) THEN
      EXECUTE format('DROP TRIGGER IF EXISTS trg_prevent_truncate_%I ON public.%I', tbl, tbl);
      EXECUTE format(
        'CREATE TRIGGER trg_prevent_truncate_%I BEFORE TRUNCATE ON public.%I FOR EACH STATEMENT EXECUTE FUNCTION public.prevent_ledger_truncate()',
        tbl, tbl
      );
    END IF;
  END LOOP;
END $$;

CREATE OR REPLACE FUNCTION public.prevent_issued_credit_note_item_mutation()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM public.credit_notes cn
    WHERE cn.id = OLD.credit_note_id AND cn.status = 'issued'
  ) THEN
    RAISE EXCEPTION 'Cannot modify or delete items belonging to an issued credit note.';
  END IF;
  RETURN COALESCE(NEW, OLD);
END;
$$;

REVOKE ALL ON FUNCTION public.prevent_issued_credit_note_item_mutation() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS trg_credit_note_items_immutable ON public.credit_note_items;
CREATE TRIGGER trg_credit_note_items_immutable
  BEFORE UPDATE OR DELETE ON public.credit_note_items
  FOR EACH ROW EXECUTE FUNCTION public.prevent_issued_credit_note_item_mutation();

-- -----------------------------------------------------------------------------
-- 8. Tighten product-images storage upload path (block traversal & bad names)
-- -----------------------------------------------------------------------------
DROP POLICY IF EXISTS "Staff can upload product images" ON storage.objects;
CREATE POLICY "Staff can upload product images" ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id = 'product-images'
    AND name ~ '^products/[A-Za-z0-9._-]+\.(jpg|jpeg|png|webp)$'
    AND name NOT LIKE '%..%'
    AND public.has_any_role(ARRAY['super_admin','owner','manager','admin','inventory_manager','inventory_staff']::public.user_role_type[])
  );

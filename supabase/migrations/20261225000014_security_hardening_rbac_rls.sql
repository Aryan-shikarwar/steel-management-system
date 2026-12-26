-- =============================================================================
-- Migration 014: Security Hardening — RBAC Helpers, RLS, Immutability & RPC Lockdown
-- =============================================================================
-- PREREQUISITE:
--   Migration 013 (20261225000013_roles_enum.sql) MUST execute and COMMIT
--   before this migration runs so all new public.user_role_type enum literals
--   are visible without triggering PostgreSQL ERROR 55P04.
--
-- Strictly additive & idempotent; does NOT rewrite historical migrations 001–012.
-- Companion rollback: supabase/migrations/rollback/20261225000014_rollback.sql
-- =============================================================================

-- 2. Harden role helper functions: enforce profiles.is_active = true & deterministic precedence
CREATE OR REPLACE FUNCTION public.current_user_role()
RETURNS public.user_role_type
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, auth
AS $$
  SELECT ur.role
  FROM public.user_roles ur
  INNER JOIN public.profiles p ON p.id = ur.user_id
  WHERE ur.user_id = auth.uid()
    AND p.is_active = true
  ORDER BY CASE ur.role::text
    WHEN 'super_admin' THEN 1
    WHEN 'owner' THEN 2
    WHEN 'manager' THEN 3
    WHEN 'admin' THEN 4
    WHEN 'accountant' THEN 5
    WHEN 'inventory_manager' THEN 6
    WHEN 'inventory_staff' THEN 7
    WHEN 'sales_executive' THEN 8
    WHEN 'sales_staff' THEN 9
    WHEN 'warehouse_staff' THEN 10
    WHEN 'auditor' THEN 11
    ELSE 99
  END
  LIMIT 1;
$$;

CREATE OR REPLACE FUNCTION public.has_any_role(allowed_roles public.user_role_type[])
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, auth
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.user_roles ur
    INNER JOIN public.profiles p ON p.id = ur.user_id
    WHERE ur.user_id = auth.uid()
      AND p.is_active = true
      AND ur.role = ANY(allowed_roles)
  );
$$;

CREATE OR REPLACE FUNCTION public.is_owner()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, auth
AS $$
  SELECT public.has_any_role(ARRAY['super_admin', 'owner']::public.user_role_type[]);
$$;

CREATE OR REPLACE FUNCTION public.is_owner_or_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, auth
AS $$
  SELECT public.has_any_role(ARRAY['super_admin', 'owner', 'manager', 'admin']::public.user_role_type[]);
$$;

REVOKE ALL ON FUNCTION public.has_any_role(public.user_role_type[]) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.has_any_role(public.user_role_type[]) TO authenticated, service_role;

REVOKE ALL ON FUNCTION public.current_user_role() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.current_user_role() TO authenticated, service_role;

REVOKE ALL ON FUNCTION public.is_owner() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.is_owner() TO authenticated, service_role;

REVOKE ALL ON FUNCTION public.is_owner_or_admin() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.is_owner_or_admin() TO authenticated, service_role;


-- 3. Harden first-owner bootstrap trigger against TOCTOU race conditions
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
DECLARE
  assigned_role public.user_role_type;
  has_any_owner boolean;
BEGIN
  -- Serialize bootstrap checks inside transaction
  PERFORM pg_advisory_xact_lock(9021042026);

  SELECT EXISTS (
    SELECT 1 FROM public.user_roles WHERE role IN ('super_admin', 'owner')
  ) INTO has_any_owner;

  IF NOT has_any_owner THEN
    assigned_role := 'owner';
  ELSE
    assigned_role := NULL;
  END IF;

  INSERT INTO public.profiles (id, full_name, is_active)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data ->> 'full_name', split_part(NEW.email, '@', 1)),
    assigned_role IS NOT NULL
  )
  ON CONFLICT (id) DO NOTHING;

  IF assigned_role IS NOT NULL THEN
    INSERT INTO public.user_roles (user_id, role)
    VALUES (NEW.id, assigned_role)
    ON CONFLICT (user_id, role) DO NOTHING;

    INSERT INTO public.audit_logs (user_id, action, entity_type, entity_id, details)
    VALUES (
      NEW.id,
      'OWNER_BOOTSTRAPPED',
      'user_roles',
      NEW.id,
      jsonb_build_object('role', assigned_role)
    );
  END IF;

  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.handle_new_user() FROM PUBLIC, anon, authenticated;

-- 4. Lock down SECURITY DEFINER metadata RPCs
CREATE OR REPLACE FUNCTION public.get_database_size()
RETURNS bigint
LANGUAGE sql
VOLATILE
SECURITY DEFINER
SET search_path = pg_catalog, public
AS $$
  SELECT CASE
    WHEN public.is_owner_or_admin() THEN pg_database_size(current_database())
    ELSE NULL
  END;
$$;

CREATE OR REPLACE FUNCTION public.get_table_sizes()
RETURNS TABLE(table_name text, size_bytes bigint)
LANGUAGE sql
VOLATILE
SECURITY DEFINER
SET search_path = pg_catalog, public
AS $$
  SELECT
    c.relname::text AS table_name,
    pg_total_relation_size(c.oid)::bigint AS size_bytes
  FROM pg_class c
  JOIN pg_namespace n ON n.oid = c.relnamespace
  WHERE n.nspname = 'public'
    AND c.relkind = 'r'
    AND public.is_owner_or_admin()
  ORDER BY size_bytes DESC;
$$;

REVOKE ALL ON FUNCTION public.get_database_size() FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.get_table_sizes() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_database_size() TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.get_table_sizes() TO authenticated, service_role;

-- 5. Enforce immutability triggers on stock_movements and audit_logs
CREATE OR REPLACE FUNCTION public.prevent_ledger_mutation()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  RAISE EXCEPTION 'Table % is strictly append-only; UPDATE and DELETE operations are prohibited.', TG_TABLE_NAME;
END;
$$;

REVOKE ALL ON FUNCTION public.prevent_ledger_mutation() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS trg_stock_movements_immutable ON public.stock_movements;
CREATE TRIGGER trg_stock_movements_immutable
  BEFORE UPDATE OR DELETE ON public.stock_movements
  FOR EACH ROW
  EXECUTE FUNCTION public.prevent_ledger_mutation();

DROP TRIGGER IF EXISTS trg_audit_logs_immutable ON public.audit_logs;
CREATE TRIGGER trg_audit_logs_immutable
  BEFORE UPDATE OR DELETE ON public.audit_logs
  FOR EACH ROW
  EXECUTE FUNCTION public.prevent_ledger_mutation();

-- 6. Repair multi-warehouse idempotency index (include location_id)
DROP INDEX IF EXISTS public.uq_stock_movements_idempotency;
CREATE UNIQUE INDEX IF NOT EXISTS uq_stock_movements_idempotency
  ON public.stock_movements (reference_doc_type, reference_doc_id, variant_id, location_id, movement_type)
  WHERE reference_doc_id IS NOT NULL;

-- 7. Tighten views to security_invoker = true and fix reserved/allocated aggregation
ALTER VIEW public.v_inventory_stock_balances SET (security_invoker = true);
REVOKE ALL ON public.v_inventory_stock_balances FROM PUBLIC, anon;

CREATE OR REPLACE VIEW public.v_warehouse_stock_summary
WITH (security_invoker = true) AS
SELECT
  pv.id AS variant_id,
  pv.sku,
  pv.variant_name,
  p.id AS product_id,
  p.name AS product_name,
  sl.id AS location_id,
  sl.code AS location_code,
  sl.name AS location_name,
  pv.primary_unit AS unit,
  COALESCE(SUM(sm.quantity), 0) AS physical_stock,
  COALESCE((
    SELECT SUM(iia.allocated_quantity)
    FROM public.invoice_item_allocations iia
    WHERE iia.variant_id = pv.id
      AND iia.location_id = sl.id
      AND iia.status IN ('reserved', 'allocated')
  ), 0) AS reserved_stock,
  GREATEST(0, COALESCE(SUM(sm.quantity), 0) - COALESCE((
    SELECT SUM(iia.allocated_quantity)
    FROM public.invoice_item_allocations iia
    WHERE iia.variant_id = pv.id
      AND iia.location_id = sl.id
      AND iia.status IN ('reserved', 'allocated')
  ), 0)) AS available_stock
FROM public.product_variants pv
INNER JOIN public.products p ON p.id = pv.product_id
CROSS JOIN public.stock_locations sl
LEFT JOIN public.stock_movements sm ON sm.variant_id = pv.id AND sm.location_id = sl.id
WHERE pv.is_active = true AND p.is_active = true AND sl.is_active = true
GROUP BY pv.id, pv.sku, pv.variant_name, p.id, p.name, sl.id, sl.code, sl.name, pv.primary_unit;

REVOKE ALL ON public.v_warehouse_stock_summary FROM PUBLIC, anon;
GRANT SELECT ON public.v_warehouse_stock_summary TO authenticated, service_role;

-- 8. Harden invoice_item_allocations RLS (remove USING (true) & invalid enum assumption)
DROP POLICY IF EXISTS "Staff can view invoice item allocations" ON public.invoice_item_allocations;
DROP POLICY IF EXISTS "Staff can manage invoice item allocations" ON public.invoice_item_allocations;

CREATE POLICY "Active staff can view invoice item allocations"
  ON public.invoice_item_allocations
  FOR SELECT
  TO authenticated
  USING (public.is_active_staff());

CREATE POLICY "Permitted roles can manage invoice item allocations"
  ON public.invoice_item_allocations
  FOR ALL
  TO authenticated
  USING (
    public.has_any_role(ARRAY['super_admin', 'owner', 'manager', 'admin', 'sales_executive', 'sales_staff', 'inventory_manager', 'inventory_staff']::public.user_role_type[])
  )
  WITH CHECK (
    public.has_any_role(ARRAY['super_admin', 'owner', 'manager', 'admin', 'sales_executive', 'sales_staff', 'inventory_manager', 'inventory_staff']::public.user_role_type[])
  );

-- 9. Harden audit_logs SELECT (allow owner, super_admin, manager, admin, accountant, auditor)
DROP POLICY IF EXISTS "Owner/Admin can view audit logs" ON public.audit_logs;
CREATE POLICY "Authorized roles can view audit logs"
  ON public.audit_logs
  FOR SELECT
  TO authenticated
  USING (
    public.has_any_role(ARRAY['super_admin', 'owner', 'manager', 'admin', 'accountant', 'auditor']::public.user_role_type[])
  );

-- 10. Harden business_settings UPDATE (owner / super_admin only)
DROP POLICY IF EXISTS "Only Owner can modify business settings" ON public.business_settings;
CREATE POLICY "Only Owner or Super Admin can modify business settings"
  ON public.business_settings
  FOR UPDATE
  TO authenticated
  USING (public.is_owner())
  WITH CHECK (public.is_owner());

-- 11. Tighten user_roles privilege escalation boundaries
DROP POLICY IF EXISTS "Only Owner can manage owner roles" ON public.user_roles;
DROP POLICY IF EXISTS "Owner/Admin can manage staff roles" ON public.user_roles;

CREATE POLICY "Super Admin or Owner can manage privileged roles"
  ON public.user_roles
  FOR ALL
  TO authenticated
  USING (public.is_owner() AND user_id != auth.uid())
  WITH CHECK (
    public.is_owner()
    AND user_id != auth.uid()
    AND (
      role != 'super_admin'
      OR public.has_any_role(ARRAY['super_admin']::public.user_role_type[])
    )
  );

-- 12. Harden storage bucket product-images (block SVG XSS & restrict uploads)
UPDATE storage.buckets
SET allowed_mime_types = ARRAY['image/jpeg', 'image/png', 'image/webp'],
    file_size_limit = 5242880
WHERE id = 'product-images';

DROP POLICY IF EXISTS "Staff can upload product images" ON storage.objects;
CREATE POLICY "Inventory staff can upload product images"
  ON storage.objects
  FOR INSERT
  TO authenticated
  WITH CHECK (
    bucket_id = 'product-images'
    AND name LIKE 'products/%'
    AND public.has_any_role(ARRAY['super_admin', 'owner', 'manager', 'admin', 'inventory_manager', 'inventory_staff']::public.user_role_type[])
  );

-- 13. Add safe NOT VALID integrity CHECK constraints (preserves existing rows)
ALTER TABLE public.payments
  DROP CONSTRAINT IF EXISTS ck_payments_positive_amount,
  ADD CONSTRAINT ck_payments_positive_amount CHECK (amount > 0) NOT VALID;

ALTER TABLE public.products
  DROP CONSTRAINT IF EXISTS ck_products_tax_rate_bounds,
  ADD CONSTRAINT ck_products_tax_rate_bounds CHECK (tax_rate IS NULL OR (tax_rate >= 0 AND tax_rate <= 100)) NOT VALID;

-- 14. Revoke overly broad default privileges on future public tables
ALTER DEFAULT PRIVILEGES IN SCHEMA public REVOKE SELECT, INSERT ON TABLES FROM authenticated;

-- ============================================================================
-- Sri Jenukal Steel and Hardware — ERP Database Migration 006
-- Fix SQL Table Permissions & RLS for Stock Movements and Staff Operations
-- ============================================================================
-- Resolves "permission denied for table stock_movements" (PostgreSQL Error 42501).
--
-- Why this happens:
-- PostgreSQL Row Level Security (RLS) is an access filter, NOT a replacement for
-- SQL table-level grants. When tables are created in PostgreSQL, the executing role
-- (postgres) owns them. If table privileges are not explicitly granted to the
-- 'authenticated' and 'service_role' roles, PostgreSQL halts with a table permission
-- denied error before evaluating RLS policies.
--
-- This migration securely grants required table-level privileges to 'authenticated'
-- and 'service_role' while keeping Row Level Security (RLS) fully enabled and active.
-- ============================================================================

-- 1. Ensure Schema Usage
GRANT USAGE ON SCHEMA public TO anon, authenticated, service_role;

-- 2. Grant Table Permissions to 'authenticated' (Logged-in Staff)
-- Note: Row Level Security (RLS) remains ACTIVE on all tables below and enforces
-- role and active-status restrictions per row.
GRANT SELECT, INSERT ON public.stock_movements TO authenticated;
GRANT SELECT ON public.stock_locations TO authenticated;
GRANT SELECT ON public.product_variants TO authenticated;
GRANT SELECT ON public.products TO authenticated;
GRANT SELECT ON public.product_categories TO authenticated;
GRANT SELECT ON public.profiles TO authenticated;
GRANT SELECT ON public.user_roles TO authenticated;
GRANT SELECT ON public.v_inventory_stock_balances TO authenticated;
GRANT INSERT ON public.audit_logs TO authenticated;

-- 3. Grant Full Permissions to 'service_role' (Internal Server Actions & Background Jobs)
GRANT ALL ON ALL TABLES IN SCHEMA public TO service_role;
GRANT ALL ON ALL SEQUENCES IN SCHEMA public TO service_role;
GRANT ALL ON ALL ROUTINES IN SCHEMA public TO service_role;

-- 4. Alter Default Privileges for any future tables/sequences created by postgres
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON TABLES TO service_role;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON SEQUENCES TO service_role;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT EXECUTE ON ROUTINES TO service_role;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT SELECT, INSERT ON TABLES TO authenticated;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT USAGE, SELECT ON SEQUENCES TO authenticated;

-- 5. Hardened RLS Policies for stock_movements
-- Ensure RLS is enabled
ALTER TABLE public.stock_movements ENABLE ROW LEVEL SECURITY;

-- Allow active staff with owner, admin, or inventory_staff role to insert movements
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

-- Allow all active staff to view the immutable stock movement ledger
DROP POLICY IF EXISTS "Staff can view stock movements" ON public.stock_movements;
CREATE POLICY "Staff can view stock movements"
  ON public.stock_movements
  FOR SELECT
  TO authenticated
  USING (public.is_active_staff());

-- Strict immutability: No UPDATE or DELETE policies are granted on stock_movements!


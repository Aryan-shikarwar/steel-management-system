-- =============================================================================
-- Companion Rollback Script for Migration 014 (Security Hardening RBAC & RLS)
-- =============================================================================
-- WARNING: Rolling back security hardening weakens least-privilege protections.
-- Only execute during controlled staging rollback testing — never leave
-- Production rolled back without compensating controls.
-- =============================================================================

-- 1. Drop immutability triggers added by Migration 014
DROP TRIGGER IF EXISTS trg_audit_logs_immutable ON public.audit_logs;
DROP TRIGGER IF EXISTS trg_stock_movements_immutable ON public.stock_movements;
DROP FUNCTION IF EXISTS public.prevent_ledger_mutation();

-- 2. Drop new NOT VALID constraints (does not alter table rows)
ALTER TABLE public.products DROP CONSTRAINT IF EXISTS ck_products_tax_rate_bounds;
ALTER TABLE public.payments DROP CONSTRAINT IF EXISTS ck_payments_positive_amount;

-- 3. Drop policies introduced by Migration 014 (note: keep RLS enabled!)
DROP POLICY IF EXISTS "Inventory staff can upload product images" ON storage.objects;
DROP POLICY IF EXISTS "Super Admin or Owner can manage privileged roles" ON public.user_roles;
DROP POLICY IF EXISTS "Only Owner or Super Admin can modify business settings" ON public.business_settings;
DROP POLICY IF EXISTS "Authorized roles can view audit logs" ON public.audit_logs;
DROP POLICY IF EXISTS "Permitted roles can manage invoice item allocations" ON public.invoice_item_allocations;
DROP POLICY IF EXISTS "Active staff can view invoice item allocations" ON public.invoice_item_allocations;

-- 4. Drop helper added by Migration 014 (only after dependent policies in 015-018 are rolled back!)
DROP FUNCTION IF EXISTS public.has_any_role(public.user_role_type[]);

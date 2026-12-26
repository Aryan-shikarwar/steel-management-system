-- =============================================================================
-- Migration 013: Expand user_role_type Enum (Prerequisite — Own Transaction)
-- =============================================================================
-- P0-02 FIX (PostgreSQL ERROR 55P04):
--   PostgreSQL rejects using newly added enum literals inside the same
--   transaction that ran ALTER TYPE ... ADD VALUE.
--
--   This migration ONLY adds the 7 canonical RBAC enum literals (retaining
--   legacy aliases 'owner', 'admin', 'sales_staff', 'inventory_staff').
--   It MUST be committed before Migration 014 references these values in
--   functions, triggers, or RLS policies.
--
-- Strictly additive & idempotent. Zero data modified. Zero enum recreation.
-- Companion rollback note: supabase/migrations/rollback/20261225000013_rollback.sql
-- =============================================================================

ALTER TYPE public.user_role_type ADD VALUE IF NOT EXISTS 'super_admin';
ALTER TYPE public.user_role_type ADD VALUE IF NOT EXISTS 'manager';
ALTER TYPE public.user_role_type ADD VALUE IF NOT EXISTS 'accountant';
ALTER TYPE public.user_role_type ADD VALUE IF NOT EXISTS 'inventory_manager';
ALTER TYPE public.user_role_type ADD VALUE IF NOT EXISTS 'sales_executive';
ALTER TYPE public.user_role_type ADD VALUE IF NOT EXISTS 'warehouse_staff';
ALTER TYPE public.user_role_type ADD VALUE IF NOT EXISTS 'auditor';

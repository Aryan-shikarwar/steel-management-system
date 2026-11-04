-- ============================================================================
-- Sri Jenukal Steel and Hardware — ERP Database Migration 009
-- Phase 5: Storage Management, Safe File Cleanup & Backup Architecture
-- ============================================================================

-- 1. Helper function to measure actual PostgreSQL database size in bytes
CREATE OR REPLACE FUNCTION public.get_database_size()
RETURNS bigint
LANGUAGE sql
SECURITY DEFINER
AS $$
  SELECT pg_database_size(current_database());
$$;

-- 2. Helper function to measure individual table storage usage
CREATE OR REPLACE FUNCTION public.get_table_sizes()
RETURNS TABLE(table_name text, size_bytes bigint)
LANGUAGE sql
SECURITY DEFINER
AS $$
  SELECT
    relname::text AS table_name,
    pg_total_relation_size(c.oid) AS size_bytes
  FROM pg_class c
  JOIN pg_namespace n ON n.oid = c.relnamespace
  WHERE n.nspname = 'public' AND c.relkind = 'r'
  ORDER BY size_bytes DESC;
$$;

-- 3. Backup Logs table to record verified snapshot & backup history
CREATE TABLE IF NOT EXISTS public.backup_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  backup_type TEXT NOT NULL, -- 'database', 'storage', 'full_archive'
  status TEXT NOT NULL,      -- 'completed', 'failed', 'not_configured'
  size_bytes BIGINT,
  destination TEXT,          -- e.g. 'Supabase Managed PITR / WAL-G', 'Offsite S3 Vault'
  backup_reference TEXT,
  notes TEXT,
  completed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

ALTER TABLE public.backup_logs ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Owner/Admin can view backup logs" ON public.backup_logs;
CREATE POLICY "Owner/Admin can view backup logs"
  ON public.backup_logs
  FOR SELECT
  TO authenticated
  USING (
    public.is_active_staff() AND
    public.current_user_role() IN ('owner', 'admin')
  );

DROP POLICY IF EXISTS "Owner/Admin can insert backup logs" ON public.backup_logs;
CREATE POLICY "Owner/Admin can insert backup logs"
  ON public.backup_logs
  FOR INSERT
  TO authenticated
  WITH CHECK (
    public.is_active_staff() AND
    public.current_user_role() IN ('owner', 'admin')
  );

-- 4. Storage Bucket Delete Policy for Owner and Admin
DROP POLICY IF EXISTS "Admin/Owner can delete product images" ON storage.objects;
CREATE POLICY "Admin/Owner can delete product images"
  ON storage.objects
  FOR DELETE
  TO authenticated
  USING (
    bucket_id = 'product-images' AND
    public.is_active_staff() AND
    public.current_user_role() IN ('owner', 'admin')
  );

-- 5. Explicit table & function grants
GRANT EXECUTE ON FUNCTION public.get_database_size() TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.get_table_sizes() TO authenticated, service_role;
GRANT SELECT, INSERT ON public.backup_logs TO authenticated;
GRANT ALL ON public.backup_logs TO service_role;

CREATE INDEX IF NOT EXISTS idx_backup_logs_date ON public.backup_logs(created_at DESC);


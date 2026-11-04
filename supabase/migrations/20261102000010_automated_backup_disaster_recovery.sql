-- ============================================================================
-- Sri Jenukal Steel and Hardware — ERP Database Migration 010
-- Automated Disaster Recovery & Cloudflare R2 Independent Backup Architecture
-- ============================================================================

-- 1. Extend backup_logs with cryptographic verification & restoration metadata
ALTER TABLE public.backup_logs
  ADD COLUMN IF NOT EXISTS checksum_sha256 TEXT DEFAULT NULL,
  ADD COLUMN IF NOT EXISTS encryption_algorithm TEXT DEFAULT 'AES-256-GCM',
  ADD COLUMN IF NOT EXISTS verified BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS verification_notes TEXT DEFAULT NULL,
  ADD COLUMN IF NOT EXISTS restoration_tested_at TIMESTAMPTZ DEFAULT NULL,
  ADD COLUMN IF NOT EXISTS record_counts JSONB DEFAULT NULL;

-- 2. Concurrency Lock Table to strictly prevent overlapping backup executions
CREATE TABLE IF NOT EXISTS public.backup_execution_locks (
  id TEXT PRIMARY KEY DEFAULT 'daily_backup_lock',
  is_running BOOLEAN NOT NULL DEFAULT false,
  locked_at TIMESTAMPTZ,
  locked_by TEXT,
  last_heartbeat TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- Seed single singleton lock row
INSERT INTO public.backup_execution_locks (id, is_running, locked_at, locked_by)
VALUES ('daily_backup_lock', false, NULL, NULL)
ON CONFLICT (id) DO NOTHING;

ALTER TABLE public.backup_execution_locks ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Owner/Admin can manage backup locks" ON public.backup_execution_locks;
CREATE POLICY "Owner/Admin can manage backup locks"
  ON public.backup_execution_locks
  FOR ALL
  TO authenticated
  USING (
    public.is_active_staff() AND
    public.current_user_role() IN ('owner', 'admin')
  )
  WITH CHECK (
    public.is_active_staff() AND
    public.current_user_role() IN ('owner', 'admin')
  );

-- 3. Alert Tracking Table with Deduplication
CREATE TABLE IF NOT EXISTS public.backup_alerts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  alert_type TEXT NOT NULL, -- 'database_failed', 'storage_failed', 'verification_failed', 'schedule_missed'
  severity TEXT NOT NULL DEFAULT 'error', -- 'warning', 'error', 'critical'
  message TEXT NOT NULL,
  details JSONB,
  resolved BOOLEAN NOT NULL DEFAULT false,
  resolved_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

ALTER TABLE public.backup_alerts ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Owner/Admin can view backup alerts" ON public.backup_alerts;
CREATE POLICY "Owner/Admin can view backup alerts"
  ON public.backup_alerts
  FOR ALL
  TO authenticated
  USING (
    public.is_active_staff() AND
    public.current_user_role() IN ('owner', 'admin')
  )
  WITH CHECK (
    public.is_active_staff() AND
    public.current_user_role() IN ('owner', 'admin')
  );

-- 4. Explicit Grants
GRANT SELECT, INSERT, UPDATE, DELETE ON public.backup_execution_locks TO authenticated;
GRANT ALL ON public.backup_execution_locks TO service_role;

GRANT SELECT, INSERT, UPDATE ON public.backup_alerts TO authenticated;
GRANT ALL ON public.backup_alerts TO service_role;

GRANT SELECT, INSERT, UPDATE ON public.backup_logs TO authenticated;
GRANT ALL ON public.backup_logs TO service_role;

CREATE INDEX IF NOT EXISTS idx_backup_alerts_unresolved 
  ON public.backup_alerts (alert_type, resolved) 
  WHERE resolved = false;


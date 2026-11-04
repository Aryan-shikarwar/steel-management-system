-- ============================================================================
-- Sri Jenukal Steel and Hardware — ERP Database Migration 008
-- Phase 4: Payments, Outstanding Balances, WhatsApp Logs & Quotation Negotiation
-- ============================================================================

-- 1. Create WhatsApp message audit trail table
CREATE TABLE IF NOT EXISTS public.whatsapp_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  invoice_id UUID REFERENCES public.invoices(id) ON DELETE SET NULL,
  customer_id UUID REFERENCES public.customers(id) ON DELETE SET NULL,
  phone_number TEXT NOT NULL,
  message_type TEXT NOT NULL, -- 'invoice_dispatch', 'payment_reminder'
  template_name TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'sent', -- 'sent', 'failed', 'delivered', 'simulated_test'
  meta_message_id TEXT,
  error_message TEXT,
  payload JSONB,
  sent_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  sent_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- Enable RLS on whatsapp_logs
ALTER TABLE public.whatsapp_logs ENABLE ROW LEVEL SECURITY;

-- WhatsApp logs RLS policies
DROP POLICY IF EXISTS "Staff can view whatsapp logs" ON public.whatsapp_logs;
CREATE POLICY "Staff can view whatsapp logs"
  ON public.whatsapp_logs
  FOR SELECT
  TO authenticated
  USING (
    public.is_active_staff() AND
    public.current_user_role() IN ('owner', 'admin', 'sales_staff')
  );

DROP POLICY IF EXISTS "Staff can insert whatsapp logs" ON public.whatsapp_logs;
CREATE POLICY "Staff can insert whatsapp logs"
  ON public.whatsapp_logs
  FOR INSERT
  TO authenticated
  WITH CHECK (
    public.is_active_staff() AND
    public.current_user_role() IN ('owner', 'admin', 'sales_staff')
  );

-- 2. Extend quotation tables with customer expected price and agreed rates
ALTER TABLE public.quotations
  ADD COLUMN IF NOT EXISTS customer_expected_total NUMERIC(14,2) DEFAULT NULL,
  ADD COLUMN IF NOT EXISTS agreed_total NUMERIC(14,2) DEFAULT NULL;

ALTER TABLE public.quotation_items
  ADD COLUMN IF NOT EXISTS customer_expected_price NUMERIC(14,2) DEFAULT NULL,
  ADD COLUMN IF NOT EXISTS agreed_price NUMERIC(14,2) DEFAULT NULL;

-- 3. Explicit Table Grants for authenticated and service_role
GRANT SELECT, INSERT, UPDATE ON public.payments TO authenticated;
GRANT ALL ON public.payments TO service_role;

GRANT SELECT, INSERT, UPDATE ON public.invoices TO authenticated;
GRANT ALL ON public.invoices TO service_role;

GRANT SELECT, INSERT, UPDATE ON public.quotations TO authenticated;
GRANT ALL ON public.quotations TO service_role;

GRANT SELECT, INSERT, UPDATE ON public.quotation_items TO authenticated;
GRANT ALL ON public.quotation_items TO service_role;

GRANT SELECT, INSERT ON public.whatsapp_logs TO authenticated;
GRANT ALL ON public.whatsapp_logs TO service_role;

-- 4. High-performance indexes
CREATE INDEX IF NOT EXISTS idx_payments_invoice ON public.payments(invoice_id);
CREATE INDEX IF NOT EXISTS idx_payments_date ON public.payments(payment_date);
CREATE INDEX IF NOT EXISTS idx_whatsapp_logs_invoice ON public.whatsapp_logs(invoice_id, message_type);
CREATE INDEX IF NOT EXISTS idx_quotation_items_quotation ON public.quotation_items(quotation_id);


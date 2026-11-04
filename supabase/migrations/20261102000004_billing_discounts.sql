-- ============================================================================
-- MIGRATION: 20261102000004_billing_discounts.sql
-- SRI JENUKAL STEEL AND HARDWARE — ERP BILLING & NEGOTIATED PRICING ENGINE
-- ============================================================================

-- Add discount and GST breakdown columns to public.invoices
ALTER TABLE public.invoices
  ADD COLUMN IF NOT EXISTS discount_type TEXT DEFAULT 'none' CHECK (discount_type IN ('none', 'percentage', 'fixed')),
  ADD COLUMN IF NOT EXISTS discount_value NUMERIC(14,2) DEFAULT 0,
  ADD COLUMN IF NOT EXISTS discount_amount NUMERIC(14,2) DEFAULT 0,
  ADD COLUMN IF NOT EXISTS discount_reason TEXT,
  ADD COLUMN IF NOT EXISTS discount_approved_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS taxable_amount NUMERIC(14,2) DEFAULT 0,
  ADD COLUMN IF NOT EXISTS cgst_amount NUMERIC(14,2) DEFAULT 0,
  ADD COLUMN IF NOT EXISTS sgst_amount NUMERIC(14,2) DEFAULT 0,
  ADD COLUMN IF NOT EXISTS igst_amount NUMERIC(14,2) DEFAULT 0;

-- Add negotiated pricing columns to public.invoice_items
ALTER TABLE public.invoice_items
  ADD COLUMN IF NOT EXISTS standard_price NUMERIC(14,2) DEFAULT NULL,
  ADD COLUMN IF NOT EXISTS negotiated_price NUMERIC(14,2) DEFAULT NULL,
  ADD COLUMN IF NOT EXISTS discount_amount NUMERIC(14,2) DEFAULT 0;

-- Add indexes for invoice status and discount reporting
CREATE INDEX IF NOT EXISTS idx_invoices_status ON public.invoices (status);
CREATE INDEX IF NOT EXISTS idx_invoices_issue_date ON public.invoices (issue_date);
CREATE INDEX IF NOT EXISTS idx_invoices_customer_id ON public.invoices (customer_id);


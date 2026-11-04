-- ============================================================================
-- Sri Jenukal Steel and Hardware — ERP Database Migration 007
-- Complete Customer Price Negotiation Architecture (Line-Item & Bill-Level)
-- ============================================================================
-- Upgrades the billing system to record full multi-tier customer negotiations:
-- 1. Product-level: Standard Price, Customer Expected Price, Counter-Offer, Final Agreed Rate.
-- 2. Total bill-level: Current Total, Customer Expected Total, Counter-Offer, Agreed Total.
-- ============================================================================

-- 1. Add customer price negotiation columns to public.invoice_items
ALTER TABLE public.invoice_items
  ADD COLUMN IF NOT EXISTS customer_expected_price NUMERIC(14,2) DEFAULT NULL,
  ADD COLUMN IF NOT EXISTS counter_offer_price NUMERIC(14,2) DEFAULT NULL;

-- 2. Add total-bill negotiation columns to public.invoices
ALTER TABLE public.invoices
  ADD COLUMN IF NOT EXISTS customer_expected_total NUMERIC(14,2) DEFAULT NULL,
  ADD COLUMN IF NOT EXISTS counter_offer_total NUMERIC(14,2) DEFAULT NULL,
  ADD COLUMN IF NOT EXISTS agreed_total NUMERIC(14,2) DEFAULT NULL,
  ADD COLUMN IF NOT EXISTS negotiation_notes TEXT DEFAULT NULL;

-- 3. Explicit Table Grants for authenticated staff and backend service role
GRANT SELECT, INSERT ON public.invoices TO authenticated;
GRANT SELECT, INSERT ON public.invoice_items TO authenticated;
GRANT ALL ON public.invoices TO service_role;
GRANT ALL ON public.invoice_items TO service_role;

-- 4. Helpful index for customer negotiation analytics
CREATE INDEX IF NOT EXISTS idx_invoice_items_negotiated 
  ON public.invoice_items (invoice_id, variant_id, negotiated_price);


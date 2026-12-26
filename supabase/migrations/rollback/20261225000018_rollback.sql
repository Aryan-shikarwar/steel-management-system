-- =============================================================================
-- Rollback Script for Migration 018 (Advanced Steel Operations Suite)
-- WARNING: Review and verify backups before running in production.
-- =============================================================================

DROP TABLE IF EXISTS public.quality_inspections;
DROP TABLE IF EXISTS public.order_fulfilment_items;
ALTER TABLE public.customer_orders
  DROP COLUMN IF EXISTS fulfilment_updated_at,
  DROP COLUMN IF EXISTS fulfilment_state;
DROP TABLE IF EXISTS public.supplier_rfq_quotes;
DROP TABLE IF EXISTS public.purchase_rfqs;
DROP TABLE IF EXISTS public.weighbridge_tickets;
DROP TABLE IF EXISTS public.cutting_plans;

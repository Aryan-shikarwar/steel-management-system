-- =============================================================================
-- Rollback Script for Migration 016 (Advanced Steel Distribution Features)
-- WARNING: Review and verify backups before running in production.
-- =============================================================================

DROP TRIGGER IF EXISTS trg_immutable_dispatch_events ON public.dispatch_events;
DROP FUNCTION IF EXISTS public.prevent_dispatch_event_mutation();

DROP TABLE IF EXISTS public.notification_queue;
DROP TABLE IF EXISTS public.notification_templates;
DROP TABLE IF EXISTS public.dispatch_events;
DROP TABLE IF EXISTS public.dispatch_items;
DROP TABLE IF EXISTS public.dispatches;
DROP TABLE IF EXISTS public.vehicles;
DROP TABLE IF EXISTS public.boq_extracted_lines;
DROP TABLE IF EXISTS public.boq_uploads;
DROP TABLE IF EXISTS public.approval_requests;
DROP TABLE IF EXISTS public.customer_price_lists;
DROP TABLE IF EXISTS public.mill_test_certificates;

ALTER TABLE public.invoice_items DROP COLUMN IF EXISTS batch_id;
ALTER TABLE public.stock_movements DROP COLUMN IF EXISTS batch_id;
DROP TABLE IF EXISTS public.steel_batches;

DROP INDEX IF EXISTS public.uq_product_variants_barcode;
ALTER TABLE public.product_variants DROP COLUMN IF EXISTS barcode_value;
DROP TABLE IF EXISTS public.weight_calculations;

ALTER TABLE public.business_settings
  DROP COLUMN IF EXISTS default_lead_time_days,
  DROP COLUMN IF EXISTS auto_notifications_enabled,
  DROP COLUMN IF EXISTS min_margin_percent;

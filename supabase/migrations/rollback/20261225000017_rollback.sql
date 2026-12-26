-- =============================================================================
-- Rollback Script for Migration 017 (Customer Portal & Public Leads)
-- WARNING: Review and verify backups before running in production.
-- =============================================================================

DROP POLICY IF EXISTS portal_dispatches_own_select ON public.dispatches;
DROP POLICY IF EXISTS portal_payments_own_select ON public.payments;
DROP POLICY IF EXISTS portal_invoice_items_own_select ON public.invoice_items;
DROP POLICY IF EXISTS portal_invoices_own_select ON public.invoices;
DROP POLICY IF EXISTS portal_quotations_own_select ON public.quotations;

DROP TABLE IF EXISTS public.public_leads;
DROP TABLE IF EXISTS public.customer_support_tickets;
DROP TABLE IF EXISTS public.customer_order_items;
DROP TABLE IF EXISTS public.customer_orders;
DROP TABLE IF EXISTS public.customer_addresses;

DROP FUNCTION IF EXISTS public.current_customer_id();
DROP TABLE IF EXISTS public.customer_accounts;

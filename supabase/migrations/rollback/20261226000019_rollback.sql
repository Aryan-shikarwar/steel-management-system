-- Rollback stub for 20261226000019_security_audit_remediation.sql
-- Only run on staging if rolling back migration 019 after verifying no production impact.

DROP TRIGGER IF EXISTS trg_credit_note_items_immutable ON public.credit_note_items;
DROP TRIGGER IF EXISTS trg_prevent_truncate_stock_movements ON public.stock_movements;
DROP TRIGGER IF EXISTS trg_prevent_truncate_audit_logs ON public.audit_logs;
DROP TRIGGER IF EXISTS trg_prevent_truncate_credit_notes ON public.credit_notes;
DROP TRIGGER IF EXISTS trg_prevent_truncate_credit_note_items ON public.credit_note_items;
DROP TRIGGER IF EXISTS trg_prevent_truncate_dispatch_events ON public.dispatch_events;

DROP FUNCTION IF EXISTS public.prevent_issued_credit_note_item_mutation();
DROP FUNCTION IF EXISTS public.prevent_ledger_truncate();

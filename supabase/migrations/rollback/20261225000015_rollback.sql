-- =============================================================================
-- Companion Rollback Script for Migration 015
-- WARNING: Review row counts before dropping tables containing production data!
-- =============================================================================

-- 1. Drop reconciliation views
DROP VIEW IF EXISTS public.v_stock_movement_reconciliation;
DROP VIEW IF EXISTS public.v_invoice_financial_reconciliation;

-- 2. Drop atomic RPC functions
DROP FUNCTION IF EXISTS public.rpc_issue_credit_note_atomic;
DROP FUNCTION IF EXISTS public.rpc_record_payment_atomic;
DROP FUNCTION IF EXISTS public.rpc_transfer_stock;
DROP FUNCTION IF EXISTS public.rpc_record_stock_movement;

-- 3. Drop triggers and trigger functions
DROP TRIGGER IF EXISTS trg_credit_notes_issued_immutable ON public.credit_notes;
DROP FUNCTION IF EXISTS public.prevent_issued_credit_note_mutation;

-- 4. Drop additive tables (verify zero unbacked data before uncommenting in production)
DROP TABLE IF EXISTS public.credit_note_items;
DROP TABLE IF EXISTS public.credit_notes;
DROP TABLE IF EXISTS public.payment_allocations;

-- 5. Remove optional additive columns on existing tables
DROP INDEX IF EXISTS public.uq_payments_idempotency_key;
ALTER TABLE public.payments DROP COLUMN IF EXISTS idempotency_key;
ALTER TABLE public.invoices DROP COLUMN IF EXISTS round_off;

DROP INDEX IF EXISTS public.uq_stock_movements_idempotency_key;
ALTER TABLE public.stock_movements
  DROP COLUMN IF EXISTS actual_weight_kg,
  DROP COLUMN IF EXISTS theoretical_weight_kg,
  DROP COLUMN IF EXISTS idempotency_key,
  DROP COLUMN IF EXISTS bin_id;

DROP TABLE IF EXISTS public.stock_storage_bins;

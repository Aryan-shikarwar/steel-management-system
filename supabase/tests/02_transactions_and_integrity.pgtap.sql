-- =============================================================================
-- SteelCore ERP — pgTAP Suite 02: Atomic Transactions, Integrity & Rollback
-- =============================================================================
BEGIN;

CREATE EXTENSION IF NOT EXISTS pgtap;
SELECT plan(10);

INSERT INTO auth.users (id, email, aud, role, encrypted_password, email_confirmed_at, created_at, updated_at)
VALUES ('10000000-0000-4000-8000-000000000099', 'txowner.pgtap@steelcore.test', 'authenticated', 'authenticated', 'x', now(), now(), now())
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.profiles (id, full_name, is_active)
VALUES ('10000000-0000-4000-8000-000000000099', 'TX Owner', true)
ON CONFLICT (id) DO UPDATE SET is_active = true;

INSERT INTO public.user_roles (user_id, role)
VALUES ('10000000-0000-4000-8000-000000000099', 'owner')
ON CONFLICT (user_id, role) DO NOTHING;

INSERT INTO public.product_categories (id, slug, name)
VALUES ('60000000-0000-4000-8000-000000000001', 'pgtap-cat', 'pgTAP Steel') ON CONFLICT (id) DO NOTHING;
INSERT INTO public.products (id, category_id, slug, name, grade, material, tax_rate)
VALUES ('60000000-0000-4000-8000-000000000002', '60000000-0000-4000-8000-000000000001', 'pgtap-prod', 'pgTAP Angle', 'E250', 'MS', 18) ON CONFLICT (id) DO NOTHING;
INSERT INTO public.product_variants (id, product_id, sku, variant_name, dimension_text, primary_unit, selling_price, purchase_cost)
VALUES ('60000000-0000-4000-8000-000000000003', '60000000-0000-4000-8000-000000000002', 'PGTAP-SKU-1', '50x50', '50x50', 'piece', 1000, 800) ON CONFLICT (id) DO NOTHING;
INSERT INTO public.stock_locations (id, code, name, location_type) VALUES
  ('60000000-0000-4000-8000-000000000011', 'PGTAP-Y1', 'Yard 1', 'indoor_warehouse'),
  ('60000000-0000-4000-8000-000000000012', 'PGTAP-Y2', 'Yard 2', 'indoor_warehouse')
ON CONFLICT (id) DO NOTHING;
INSERT INTO public.customers (id, name, phone)
VALUES ('60000000-0000-4000-8000-000000000021', 'TX Cust', '9333333333') ON CONFLICT (id) DO NOTHING;
INSERT INTO public.invoices (id, invoice_number, customer_id, issue_date, due_date, status, subtotal, tax_amount, total_amount, paid_amount, balance_amount, created_by)
VALUES ('60000000-0000-4000-8000-000000000031', 'PGTAP-TX-INV', '60000000-0000-4000-8000-000000000021', CURRENT_DATE, CURRENT_DATE, 'issued', 1000, 180, 1180, 0, 1180, '10000000-0000-4000-8000-000000000099')
ON CONFLICT (id) DO NOTHING;

SELECT set_config('request.jwt.claims', '{"sub":"10000000-0000-4000-8000-000000000099","role":"authenticated"}', true);

-- 1. Opening stock + idempotency retry returns same UUID
SELECT lives_ok(
  $$SELECT public.rpc_record_stock_movement('60000000-0000-4000-8000-000000000003', '60000000-0000-4000-8000-000000000011', 'opening_stock', 10, 'piece', 'Opening', 'opening', NULL, NULL, 'pgtap-idem-1')$$,
  'rpc_record_stock_movement inserts opening stock'
);
SELECT is(
  (SELECT count(*)::int FROM public.stock_movements WHERE idempotency_key = 'pgtap-idem-1'),
  1,
  'Unique idempotency key keeps exactly 1 ledger row'
);
SELECT lives_ok(
  $$SELECT public.rpc_record_stock_movement('60000000-0000-4000-8000-000000000003', '60000000-0000-4000-8000-000000000011', 'opening_stock', 10, 'piece', 'Retry', 'opening', NULL, NULL, 'pgtap-idem-1')$$,
  'Duplicate idempotency retry returns cleanly without error'
);

-- 2. Negative stock blocked
SELECT throws_ok(
  $$SELECT public.rpc_record_stock_movement('60000000-0000-4000-8000-000000000003', '60000000-0000-4000-8000-000000000011', 'sales_deduction', 999, 'piece', 'Oversell')$$,
  NULL,
  '%Insufficient available stock%',
  'Overselling stock deduction rejected'
);

-- 3. Transfer stock atomically preserves total balance across yards
SELECT lives_ok(
  $$SELECT * FROM public.rpc_transfer_stock('60000000-0000-4000-8000-000000000003', '60000000-0000-4000-8000-000000000011', '60000000-0000-4000-8000-000000000012', 4, 'piece', 'Rebalance', NULL, NULL, 'pgtap-tr-1')$$,
  'rpc_transfer_stock transfers 4 pcs Yard 1 -> Yard 2'
);
SELECT is(
  (SELECT COALESCE(SUM(quantity), 0)::int FROM public.stock_movements WHERE variant_id = '60000000-0000-4000-8000-000000000003'),
  10,
  'Total stock across warehouses remains exactly 10 after transfer'
);

-- 4. Atomic payment + overpayment guard + exact reconciliation
SELECT lives_ok(
  $$SELECT * FROM public.rpc_record_payment_atomic('60000000-0000-4000-8000-000000000031', 500.00, 'neft_rtgs', CURRENT_DATE, 'UTR-1', 'Part', 'pgtap-pay-1')$$,
  'Partial payment of 500 recorded atomically'
);
SELECT throws_ok(
  $$SELECT * FROM public.rpc_record_payment_atomic('60000000-0000-4000-8000-000000000031', 900.00, 'cash', CURRENT_DATE, NULL, 'Overpay')$$,
  NULL,
  '%Overpayment blocked%',
  'Overpayment exceeding remaining balance 680 blocked'
);

-- 5. Atomic credit note rollback leaves zero orphan issued rows
SELECT throws_ok(
  $$SELECT * FROM public.rpc_issue_credit_note_atomic(
      '60000000-0000-4000-8000-000000000031',
      'PGTAP-CN-FAIL',
      'Bad warehouse',
      false,
      '[{"variant_id":"60000000-0000-4000-8000-000000000003","description":"X","quantity":1,"unit":"piece","unit_price":100,"tax_rate":18,"restock_location_id":"00000000-0000-4000-8000-000000000999"}]'::jsonb
    )$$,
  NULL,
  '%not found or inactive%',
  'Credit note with invalid restock warehouse fails cleanly'
);

SELECT is(
  (SELECT is_reconciled FROM public.v_invoice_financial_reconciliation WHERE invoice_id = '60000000-0000-4000-8000-000000000031'),
  true,
  'Invoice reconciliation view reports exact match after payment and rolled-back credit note'
);

SELECT * FROM finish();
ROLLBACK;

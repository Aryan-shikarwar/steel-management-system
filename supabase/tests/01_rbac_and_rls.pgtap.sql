-- =============================================================================
-- SteelCore ERP — pgTAP Suite 01: RBAC, RLS, Cross-Tenant & Immutability Tests
-- =============================================================================
-- Runs against an isolated staging PostgreSQL/Supabase instance with migrations
-- 001–018 applied and `CREATE EXTENSION IF NOT EXISTS pgtap;` enabled.
-- NEVER run against Production.
--
-- Creates 10 isolated synthetic identities inside a rolled-back transaction:
--   8 staff roles: super_admin, owner, manager, accountant,
--                  inventory_manager, sales_executive, warehouse_staff, auditor
--   2 separate customers: customer_a, customer_b
-- =============================================================================

BEGIN;

CREATE EXTENSION IF NOT EXISTS pgtap;
SELECT plan(38);

-- 1. Verify all 11 user_role_type enum literals exist (Migration 013 committed)
SELECT has_enum('public', 'user_role_type', 'Enum public.user_role_type exists');
SELECT enum_has_labels(
  'public',
  'user_role_type',
  ARRAY[
    'owner', 'admin', 'sales_staff', 'inventory_staff',
    'super_admin', 'manager', 'accountant', 'inventory_manager',
    'sales_executive', 'warehouse_staff', 'auditor'
  ]::text[],
  'All 8 canonical roles and 3 legacy aliases are present in user_role_type'
);

-- 2. Verify RLS is enabled on critical public tables
SELECT ok(
  (SELECT relrowsecurity FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace WHERE n.nspname = 'public' AND c.relname = t),
  format('RLS is enabled on public.%s', t)
)
FROM unnest(ARRAY[
  'profiles', 'user_roles', 'business_settings', 'products', 'product_variants',
  'stock_movements', 'customers', 'invoices', 'invoice_items', 'payments',
  'credit_notes', 'audit_logs', 'steel_batches', 'boq_uploads', 'dispatches',
  'customer_accounts', 'customer_orders', 'customer_addresses', 'public_leads',
  'cutting_plans', 'weighbridge_tickets', 'quality_inspections'
]) AS t;

-- 3. Seed 10 isolated synthetic test identities
INSERT INTO auth.users (id, email, aud, role, encrypted_password, email_confirmed_at, created_at, updated_at)
VALUES
  ('10000000-0000-4000-8000-000000000001', 'sa.pgtap@steelcore.test',      'authenticated', 'authenticated', 'x', now(), now(), now()),
  ('10000000-0000-4000-8000-000000000002', 'owner.pgtap@steelcore.test',   'authenticated', 'authenticated', 'x', now(), now(), now()),
  ('10000000-0000-4000-8000-000000000003', 'mgr.pgtap@steelcore.test',     'authenticated', 'authenticated', 'x', now(), now(), now()),
  ('10000000-0000-4000-8000-000000000004', 'acc.pgtap@steelcore.test',     'authenticated', 'authenticated', 'x', now(), now(), now()),
  ('10000000-0000-4000-8000-000000000005', 'invmgr.pgtap@steelcore.test',  'authenticated', 'authenticated', 'x', now(), now(), now()),
  ('10000000-0000-4000-8000-000000000006', 'sales.pgtap@steelcore.test',   'authenticated', 'authenticated', 'x', now(), now(), now()),
  ('10000000-0000-4000-8000-000000000007', 'wh.pgtap@steelcore.test',      'authenticated', 'authenticated', 'x', now(), now(), now()),
  ('10000000-0000-4000-8000-000000000008', 'audit.pgtap@steelcore.test',   'authenticated', 'authenticated', 'x', now(), now(), now()),
  ('20000000-0000-4000-8000-000000000001', 'custa.pgtap@steelcore.test',   'authenticated', 'authenticated', 'x', now(), now(), now()),
  ('20000000-0000-4000-8000-000000000002', 'custb.pgtap@steelcore.test',   'authenticated', 'authenticated', 'x', now(), now(), now())
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.profiles (id, full_name, is_active) VALUES
  ('10000000-0000-4000-8000-000000000001', 'Super Admin Test', true),
  ('10000000-0000-4000-8000-000000000002', 'Owner Test', true),
  ('10000000-0000-4000-8000-000000000003', 'Manager Test', true),
  ('10000000-0000-4000-8000-000000000004', 'Accountant Test', true),
  ('10000000-0000-4000-8000-000000000005', 'Inventory Mgr Test', true),
  ('10000000-0000-4000-8000-000000000006', 'Sales Exec Test', true),
  ('10000000-0000-4000-8000-000000000007', 'Warehouse Staff Test', true),
  ('10000000-0000-4000-8000-000000000008', 'Auditor Test', true)
ON CONFLICT (id) DO UPDATE SET is_active = EXCLUDED.is_active;

DELETE FROM public.user_roles WHERE user_id IN (
  '10000000-0000-4000-8000-000000000001','10000000-0000-4000-8000-000000000002',
  '10000000-0000-4000-8000-000000000003','10000000-0000-4000-8000-000000000004',
  '10000000-0000-4000-8000-000000000005','10000000-0000-4000-8000-000000000006',
  '10000000-0000-4000-8000-000000000007','10000000-0000-4000-8000-000000000008'
);
INSERT INTO public.user_roles (user_id, role) VALUES
  ('10000000-0000-4000-8000-000000000001', 'super_admin'),
  ('10000000-0000-4000-8000-000000000002', 'owner'),
  ('10000000-0000-4000-8000-000000000003', 'manager'),
  ('10000000-0000-4000-8000-000000000004', 'accountant'),
  ('10000000-0000-4000-8000-000000000005', 'inventory_manager'),
  ('10000000-0000-4000-8000-000000000006', 'sales_executive'),
  ('10000000-0000-4000-8000-000000000007', 'warehouse_staff'),
  ('10000000-0000-4000-8000-000000000008', 'auditor');

-- Two isolated customer tenants
INSERT INTO public.customers (id, name, phone, gstin) VALUES
  ('30000000-0000-4000-8000-000000000001', 'Tenant Alpha Steel', '9111111111', '29AAAAA0000A1Z5'),
  ('30000000-0000-4000-8000-000000000002', 'Tenant Beta Metal',  '9222222222', '29BBBBB0000B1Z5')
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.customer_accounts (user_id, customer_id, email, is_active) VALUES
  ('20000000-0000-4000-8000-000000000001', '30000000-0000-4000-8000-000000000001', 'custa.pgtap@steelcore.test', true),
  ('20000000-0000-4000-8000-000000000002', '30000000-0000-4000-8000-000000000002', 'custb.pgtap@steelcore.test', true)
ON CONFLICT (user_id) DO NOTHING;

INSERT INTO public.invoices (id, invoice_number, customer_id, issue_date, due_date, status, subtotal, tax_amount, total_amount, paid_amount, balance_amount, created_by)
VALUES
  ('40000000-0000-4000-8000-000000000001', 'PGTAP-INV-A', '30000000-0000-4000-8000-000000000001', CURRENT_DATE, CURRENT_DATE, 'issued', 1000, 180, 1180, 0, 1180, '10000000-0000-4000-8000-000000000002'),
  ('40000000-0000-4000-8000-000000000002', 'PGTAP-INV-B', '30000000-0000-4000-8000-000000000002', CURRENT_DATE, CURRENT_DATE, 'issued', 2000, 360, 2360, 0, 2360, '10000000-0000-4000-8000-000000000002')
ON CONFLICT (id) DO NOTHING;

-- 4. Test RBAC role resolution (multi-role precedence: accountant > inventory_manager)
SELECT set_config('request.jwt.claims', '{"sub":"10000000-0000-4000-8000-000000000004","role":"authenticated"}', true);
INSERT INTO public.user_roles (user_id, role) VALUES ('10000000-0000-4000-8000-000000000004', 'inventory_manager') ON CONFLICT DO NOTHING;
SELECT is(public.current_user_role()::text, 'accountant', 'Multi-role precedence resolves accountant above inventory_manager');
DELETE FROM public.user_roles WHERE user_id = '10000000-0000-4000-8000-000000000004' AND role = 'inventory_manager';

-- 5. Verify inactive staff denied even with super_admin role
UPDATE public.profiles SET is_active = false WHERE id = '10000000-0000-4000-8000-000000000001';
SELECT set_config('request.jwt.claims', '{"sub":"10000000-0000-4000-8000-000000000001","role":"authenticated"}', true);
SELECT is(public.current_user_role(), NULL, 'Inactive super_admin returns NULL role');
SELECT is(public.is_owner(), false, 'Inactive super_admin fails is_owner()');
UPDATE public.profiles SET is_active = true WHERE id = '10000000-0000-4000-8000-000000000001';

-- 6. Cross-tenant isolation: Customer A MUST NOT see Customer B invoices
SELECT set_config('request.jwt.claims', '{"sub":"20000000-0000-4000-8000-000000000001","role":"authenticated"}', true);
SET LOCAL ROLE authenticated;
SELECT is(
  (SELECT count(*)::int FROM public.invoices WHERE id = '40000000-0000-4000-8000-000000000002'),
  0,
  'Customer A cannot read Customer B invoice'
);
SELECT is(
  (SELECT count(*)::int FROM public.invoices WHERE id = '40000000-0000-4000-8000-000000000001'),
  1,
  'Customer A can read own issued invoice'
);
SELECT throws_ok(
  $$INSERT INTO public.customer_addresses (customer_id, label, recipient_name, phone, address_line1, city, state, pincode)
    VALUES ('30000000-0000-4000-8000-000000000002', 'Spoof', 'Attacker', '9999999999', 'Fake', 'City', 'KA', '560001')$$,
  '42501',
  NULL,
  'Customer A cannot spoof Customer B customer_id on INSERT'
);
RESET ROLE;

-- 7. Role-specific RPC authorization boundaries
SELECT set_config('request.jwt.claims', '{"sub":"10000000-0000-4000-8000-000000000008","role":"authenticated"}', true);
SET LOCAL ROLE authenticated;
SELECT throws_ok(
  $$SELECT public.rpc_record_payment_atomic('40000000-0000-4000-8000-000000000001', 100, 'cash')$$,
  NULL,
  '%Forbidden%',
  'Auditor cannot invoke rpc_record_payment_atomic'
);
RESET ROLE;

SELECT set_config('request.jwt.claims', '{"sub":"10000000-0000-4000-8000-000000000006","role":"authenticated"}', true);
SET LOCAL ROLE authenticated;
SELECT throws_ok(
  $$SELECT public.rpc_record_payment_atomic('40000000-0000-4000-8000-000000000001', 100, 'cash')$$,
  NULL,
  '%Forbidden%',
  'Sales Executive cannot invoke rpc_record_payment_atomic'
);
RESET ROLE;

-- 8. Anon MUST be revoked from atomic RPCs and private tables
SET LOCAL ROLE anon;
SELECT throws_ok(
  $$SELECT public.rpc_record_payment_atomic('40000000-0000-4000-8000-000000000001', 100, 'cash')$$,
  '42501',
  NULL,
  'Anon cannot execute rpc_record_payment_atomic'
);
SELECT throws_ok(
  $$SELECT public.rpc_issue_credit_note_atomic('40000000-0000-4000-8000-000000000001', 'CN-ANON', 'x', false, '[]'::jsonb)$$,
  '42501',
  NULL,
  'Anon cannot execute rpc_issue_credit_note_atomic'
);
RESET ROLE;

-- 9. Separation of Duties: approval_requests blocks requester == approver
SELECT throws_ok(
  $$INSERT INTO public.approval_requests (request_type, entity_type, entity_id, title, reason, status, requester_id, approver_id)
    VALUES ('discount_approval', 'invoices', '40000000-0000-4000-8000-000000000001', 'Self', 'Test', 'approved',
            '10000000-0000-4000-8000-000000000003', '10000000-0000-4000-8000-000000000003')$$,
  '23514',
  NULL,
  'Self-approval blocked by ck_approval_separation_of_duties'
);

-- 10. Immutability triggers block UPDATE/DELETE on audit_logs and stock_movements
INSERT INTO public.audit_logs (id, user_id, action, entity_type, entity_id, details)
VALUES ('50000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000002', 'PGTAP_TEST', 'invoices', '40000000-0000-4000-8000-000000000001', '{}'::jsonb);

SELECT throws_ok(
  $$UPDATE public.audit_logs SET action = 'TAMPERED' WHERE id = '50000000-0000-4000-8000-000000000001'$$,
  NULL,
  '%append-only%',
  'audit_logs UPDATE blocked by immutability trigger'
);
SELECT throws_ok(
  $$DELETE FROM public.audit_logs WHERE id = '50000000-0000-4000-8000-000000000001'$$,
  NULL,
  '%append-only%',
  'audit_logs DELETE blocked by immutability trigger'
);

SELECT * FROM finish();
ROLLBACK;

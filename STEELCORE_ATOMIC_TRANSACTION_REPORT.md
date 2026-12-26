# SteelCore ERP — P0-03 Atomic PostgreSQL Transactions Report

**Date:** 2026-12-25  
**Scope:** Fix **`P0-03`** from [STEELCORE_INDEPENDENT_RELEASE_REVIEW.md](file:///Users/aryan/steel-management-system/STEELCORE_INDEPENDENT_RELEASE_REVIEW.md) — connect inventory, warehouse transfers, payments, and credit notes to hardened, atomic PostgreSQL RPCs.  
**Production Safety:** Zero production data modified. Zero migrations applied. Zero client-supplied actor IDs trusted.

---

## 1. Executive Status

| Gate | Status | Details |
|---|---|---|
| **Server Action RPC Wiring** | **COMPLETE** | `inventory.ts`, `payments.ts`, and `credit-notes.ts` now execute all writes through atomic PostgreSQL RPCs (**−388 lines** of non-atomic JS orchestration removed). |
| **SQL RPC Hardening & New Credit Note RPC** | **COMPLETE** | Hardened `rpc_record_stock_movement`, `rpc_transfer_stock`, `rpc_record_payment_atomic`; created **`rpc_issue_credit_note_atomic`** in [20261225000015_atomic_ledger_finance_integrity.sql](file:///Users/aryan/steel-management-system/supabase/migrations/20261225000015_atomic_ledger_finance_integrity.sql). |
| **Typed RPC Signatures** | **COMPLETE** | Added all 4 RPCs + `credit_notes` + reconciliation views to [types/database.types.ts](file:///Users/aryan/steel-management-system/types/database.types.ts). |
| **`npm run lint` / `typecheck` / `build`** | **PASS** | `0` lint warnings/errors, `0` TS errors, **52/52** static pages built. |
| **`npm test`** | **89 passed / 0 failed / 2 skipped** | [tests/integrity/atomic-rpc-wiring.test.ts](file:///Users/aryan/steel-management-system/tests/integrity/atomic-rpc-wiring.test.ts) passes; [tests/integration/atomic-rpcs.db.test.ts](file:///Users/aryan/steel-management-system/tests/integration/atomic-rpcs.db.test.ts) **explicitly SKIPPED**. |
| **Live Concurrent PostgreSQL Verification** | **PENDING STAGING DB** | **Concurrency safety is NOT claimed from unit/static tests.** Must execute `atomic-rpcs.db.test.ts` with real concurrent connections on isolated staging Supabase before Production. |

---

## 2. Hardening Applied to PostgreSQL RPCs (`Migration 015`)

| RPC Function | Defects Found in Original SQL | Fixes Implemented |
|---|---|---|
| **`rpc_record_stock_movement`** | Idempotency check ran *before* advisory lock (retry race); ignored `invoice_item_allocations` reservations; no explicit `auth.uid() IS NULL` guard. | Explicit `auth.uid() IS NULL` guard; `pg_advisory_xact_lock` acquired **before** idempotency and balance checks; subtracts active `reserved`/`allocated` quantities from available stock (for non-sales deductions); enforces `owner`/`super_admin` for negative-stock override; writes ledger + `audit_logs` atomically using `auth.uid()`. |
| **`rpc_transfer_stock`** | Idempotency check ran *before* deterministic lock pair; ignored active source warehouse reservations; missing `audit_logs` insert; no explicit `auth.uid() IS NULL` guard. | Explicit `auth.uid() IS NULL` guard; deterministically ordered lock pair `(LEAST, GREATEST)` acquired **before** idempotency check; blocks transferring reserved stock; inserts paired `[TRANSFER OUT]` / `[TRANSFER IN]` rows + `audit_logs` (`RPC_WAREHOUSE_TRANSFER`) atomically using `auth.uid()`. |
| **`rpc_record_payment_atomic`** | Missing `p_idempotency_key` (no duplicate-payment protection); no explicit `auth.uid() IS NULL` guard; unrounded `p_amount` comparisons. | Dropped old 6-arg overload to prevent PostgREST ambiguity; added `payments.idempotency_key` + partial unique index `uq_payments_idempotency_key`; explicit `auth.uid() IS NULL` guard; `SELECT ... FOR UPDATE` on `invoices` **before** idempotency & balance checks; exact `NUMERIC(14,2)` arithmetic; atomic `payments` + `payment_allocations` + `invoices` update + `audit_logs`. |
| **`rpc_issue_credit_note_atomic`** *(NEW)* | Did not exist; `credit-notes.ts` inserted an immutable `issued` row before creating items/stock movements/invoice updates. | Single transaction: `auth.uid() IS NULL` + role check (`super_admin`, `owner`, `manager`, `admin`, `accountant`); locks `invoices` row (`FOR UPDATE`); idempotency check inside lock; pre-validates **every** line (`variant_id`, `quantity > 0`, `unit_price >= 0`, `tax_rate ∈ [0,100]`, active `restock_location_id`); computes authoritative `NUMERIC(14,2)` GST with exact paisa split (`sgst = tax - cgst`); checks **cumulative** issued credits (`existing + new <= invoice.total_amount`); locks `(variant, location)` before inserting `customer_return` movements; **only after all checks pass** inserts immutable `credit_notes` + items, updates invoice balance/status, and records `audit_logs`. Any failure rolls back 100%. |

All 4 RPCs enforce:
- `SECURITY DEFINER`
- `SET search_path = public, auth`
- `REVOKE ALL ON FUNCTION ... FROM PUBLIC, anon`
- `GRANT EXECUTE ON FUNCTION ... TO authenticated, service_role`
- Actor recorded exclusively from `auth.uid()` (never client-supplied).

Companion rollback [rollback/20261225000015_rollback.sql](file:///Users/aryan/steel-management-system/supabase/migrations/rollback/20261225000015_rollback.sql) updated to drop `rpc_issue_credit_note_atomic`, `uq_payments_idempotency_key`, and `payments.idempotency_key`.

---

## 3. Application Server Actions Wired

| File | Function | Change |
|---|---|---|
| [lib/actions/inventory.ts](file:///Users/aryan/steel-management-system/lib/actions/inventory.ts) | `recordStockMovement()` | Replaced JS balance check + direct `stock_movements.insert()` + separate JS audit log with `supabase.rpc("rpc_record_stock_movement", ...)`. Added optional `binId`, `idempotencyKey`, `theoreticalWeightKg`, `actualWeightKg`. |
| [lib/actions/inventory.ts](file:///Users/aryan/steel-management-system/lib/actions/inventory.ts) | `transferStock()` | Replaced dual JS inserts + manual `[AUTO-REVERSAL]` compensating write with `supabase.rpc("rpc_transfer_stock", ...)`. Added optional `sourceBinId`, `destBinId`, `idempotencyKey`. |
| [lib/actions/payments.ts](file:///Users/aryan/steel-management-system/lib/actions/payments.ts) | `recordPayment()` | Replaced optimistic JS invoice update + manual compensating rollback + separate JS audit log with `supabase.rpc("rpc_record_payment_atomic", ...)`. Added optional `idempotencyKey`. |
| [lib/actions/credit-notes.ts](file:///Users/aryan/steel-management-system/lib/actions/credit-notes.ts) | `issueCreditNote()` | Replaced multi-step JS insert of immutable `issued` credit note with `supabase.rpc("rpc_issue_credit_note_atomic", ...)`. Added optional `idempotencyKey`. |

---

## 4. Concurrent PostgreSQL Test Suite & Honest Limitation

Created **[tests/integration/atomic-rpcs.db.test.ts](file:///Users/aryan/steel-management-system/tests/integration/atomic-rpcs.db.test.ts)** using **two separate authenticated Supabase client connections (`connA`, `connB`)** plus an unauthenticated `anon` client to test:
1. Duplicate idempotency retry (`rpc_record_stock_movement` returns identical ID).
2. Two simultaneous stock deductions (`7` + `7` from `10` pcs → exactly `1` succeeds, `1` fails, ledger balance = `3`).
3. Two simultaneous payments (`₹700` + `₹700` against `₹1,000` balance → exactly `1` succeeds, `1` fails, paid = `₹700`, balance = `₹300`).
4. Forced mid-transaction credit note rollback (valid line 1 + invalid `restock_location_id` line 2 → `0` `credit_notes` persisted).
5. Unauthorized `anon` invocation rejected on all 4 RPCs.
6. Final reconciliation verified against `v_stock_movement_reconciliation` and `v_invoice_financial_reconciliation` (`is_reconciled = true`).

**Honest Status:** **SKIPPED locally** — `psql`, `pg_dump`, `docker`, and `podman` are not installed in this environment, `/opt/homebrew/bin/supabase` exits on `EEXIST: mkdir '/Users/aryan/.supabase'`, and no staging credentials exist. **We do NOT claim concurrency safety until this suite passes against real PostgreSQL.**

### Command to Execute on Isolated Staging Supabase (After Migrations `001`–`018`)
```bash
ALLOW_ATOMIC_RPC_TESTS=true \
TEST_SUPABASE_URL="https://<staging-ref>.supabase.co" \
TEST_SUPABASE_ANON_KEY="<staging-anon-key>" \
TEST_SUPABASE_SERVICE_ROLE_KEY="<staging-service-role-key>" \
TEST_STAFF_OWNER_EMAIL="<staging-owner-email>" \
TEST_STAFF_OWNER_PASSWORD="<staging-owner-password>" \
node --test tests/integration/atomic-rpcs.db.test.ts
```

Note: Also test unauthorized staff roles (`sales_executive`, `auditor`, and inactive staff accounts) directly against staging RPCs during the staging verification pass.

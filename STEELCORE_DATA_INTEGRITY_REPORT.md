# SteelCore ERP — Data Integrity & Atomic Ledger Report

**Date:** 2026-12-25  
**Scope:** Multi-unit inventory, append-only ledger, atomic PostgreSQL RPCs, exact decimal financial arithmetic, migrations with backup & rollback plans, and reconciliation views.

---

## 1. Multi-Warehouse, Multi-Location & Multi-Unit Inventory Architecture

- **Supported Units:** `piece`, `bundle`, `meter` (running metres), `kg`, and `tonne` (metric tonnes), implemented in [lib/inventory/units.ts](file:///Users/aryan/steel-management-system/lib/inventory/units.ts). All conversions use explicit variant specs (`lengthMetersPerPiece`, `piecesPerBundle`, `kgPerMeter`, `kgPerPiece`) and fail loudly if a required factor is missing — zero implicit guesses.
- **Multiple Warehouses & Storage Locations (Bins/Bays/Racks):**
  - Existing `public.stock_locations` tracks warehouses/yards.
  - New additive table `public.stock_storage_bins` (`location_id`, `bin_code`, `zone_name`, `bin_type` ∈ `rack | bay | yard_zone | shed_slot | staging`, `capacity_tonnes`, `UNIQUE(location_id, bin_code)`) supports multiple storage locations within every warehouse.
  - `stock_movements` extended with nullable `bin_id`, `idempotency_key`, `theoretical_weight_kg`, and `actual_weight_kg`.

---

## 2. Append-Only Ledger, Atomic Operations, Idempotency & Concurrency

Defined in [supabase/migrations/20261225000014_atomic_ledger_finance_integrity.sql](file:///Users/aryan/steel-management-system/supabase/migrations/20261225000014_atomic_ledger_finance_integrity.sql) (building on immutability triggers in migration `013`):

- **Unauthorized Direct Balance Changes Blocked:** `stock_movements` and `audit_logs` are strictly append-only (`prevent_ledger_mutation()` raises exception on `UPDATE`/`DELETE`). Issued `credit_notes` are similarly protected by `prevent_issued_credit_note_mutation()`. Balances are always computed by aggregating ledger entries — never overwritten directly.
- **Atomic PostgreSQL RPCs (`SECURITY DEFINER`, `SET search_path = public, auth`, RBAC-checked, `REVOKE FROM PUBLIC, anon`):**
  1. **`rpc_record_stock_movement`** — Advisory lock (`pg_advisory_xact_lock(hashtextextended(variant||':'||location, 0))`) serializes concurrent deductions on the same SKU/warehouse, enforces non-negative balances (unless `owner`/`super_admin` explicitly overrides), deduplicates via `idempotency_key`, normalizes signed quantity direction, and writes an audit log entry inside the same transaction.
  2. **`rpc_transfer_stock`** — Atomic warehouse/bin transfer writing paired `[TRANSFER OUT]` (`-qty`) and `[TRANSFER IN]` (`+qty`) movements inside a single transaction. Acquires advisory locks in **deterministic sorted order** (`LEAST`/`GREATEST`) to eliminate deadlocks during opposite concurrent transfers; supports idempotent replay via `:out`/`:in` keys.
  3. **`rpc_record_payment_atomic`** — Acquires a `SELECT ... FOR UPDATE` row lock on `public.invoices`, rejects payments against `draft`/`cancelled` invoices or exceeding `balance_amount`, inserts `payments` + `payment_allocations`, updates `paid_amount`/`balance_amount`/`status` using exact `NUMERIC(14,2)`, and logs to `audit_logs` atomically.
- **Idempotency Constraints:**
  - `uq_stock_movements_idempotency_key` on `stock_movements(idempotency_key) WHERE idempotency_key IS NOT NULL`.
  - `uq_credit_notes_idempotency_key` on `credit_notes(idempotency_key) WHERE idempotency_key IS NOT NULL`.
  - `uq_payment_invoice_alloc` on `payment_allocations(payment_id, invoice_id)`.
  - `uq_stock_movements_idempotency` fixed in migration `013` to include `location_id` for multi-warehouse splits.

---

## 3. Exact Decimal Financial Engine (Zero Floating-Point Authoritative Math)

Implemented in [lib/finance/decimal.ts](file:///Users/aryan/steel-management-system/lib/finance/decimal.ts) using **integer BigInt paise** (`₹1.00 = 100n`) and scaled integers (`NUMERIC(14,3)` milli-units for quantities, basis points for tax/discount percentages, half-up rounding via `divRoundHalfUp`):

- **Eliminates IEEE 754 Drift:** `toPaise("0.10") + toPaise("0.20") === 30n` (`"0.30"`), never `0.30000000000000004`.
- **Invariants Guaranteed on Every Invoice:**
  - `taxablePaise === subtotalPaise - discountPaise`
  - `sum(line.taxablePaise) === taxablePaise` (discount allocated pro-rata; final line absorbs rounding remainder)
  - `sum(line.taxPaise) === totalTaxPaise`
  - `cgstPaise + sgstPaise + igstPaise === totalTaxPaise`
  - `rawGrandTotalPaise + roundOffPaise === grandTotalPaise`
  - `grossProfitPaise === taxablePaise - totalCogsPaise` (excludes GST!)
- **Supported Financial Operations:** Invoice totals, mixed per-item GST (0%/5%/12%/18%/28%), percentage & fixed discounts, FIFO multi-invoice payment allocations (`allocatePaymentFifo`), partial payments & overpayment detection (`computeOutstandingBalance`), credit notes & sales returns (`calculateCreditNote`), and gross profit / margin %.
- **Database Precision:** New columns and tables strictly use `NUMERIC(14,2)` (money), `NUMERIC(10,2)` (`round_off`), `NUMERIC(14,3)` (quantities/weights), and `NUMERIC(5,2)` (tax rates), backed by `CHECK` constraints (`cgst + sgst + igst = tax_amount`, `subtotal + tax_amount = total_amount`, `allocated_amount > 0`).

---

## 4. Reconciliation Views (`security_invoker = true`, `anon` Revoked)

1. **`public.v_invoice_financial_reconciliation`:** Compares stored `paid_amount`/`balance_amount` against `SUM(payments.amount)` and `SUM(credit_notes.total_amount)` (status `'issued'`), returning boolean `is_reconciled`.
2. **`public.v_stock_movement_reconciliation`:** Aggregates `total_inward_qty`, `total_outward_qty`, `net_balance_qty`, `sum_theoretical_weight_kg`, `sum_actual_weight_kg`, and `movement_count` per `(variant_id, location_id)`.

---

## 5. Migrations, Backup Requirement & Rollback Plan

- **Backup Requirement:** Take and checksum-verify an encrypted database backup (`/api/cron/backup` or `pg_dump`) and confirm restore viability in staging **before** applying migrations `013` and `014` to production.
- **Data Preservation:** Migrations `001`–`012` are preserved untouched. Migrations `013` and `014` are strictly additive and idempotent (`IF NOT EXISTS`, nullable/defaulted added columns, zero `DROP`/`TRUNCATE` of business data).
- **Backup Coverage Updated:** `CORE_BUSINESS_TABLES` in [lib/backup/engine.ts](file:///Users/aryan/steel-management-system/lib/backup/engine.ts) now covers all **27** SQL tables (including `stock_storage_bins`, `payment_allocations`, `credit_notes`, and `credit_note_items`), verified automatically by `tests/integration/contracts.test.ts`.
- **Rollback Script:** [supabase/migrations/rollback/20261225000014_rollback.sql](file:///Users/aryan/steel-management-system/supabase/migrations/rollback/20261225000014_rollback.sql) cleanly drops the new views, RPCs, trigger, tables, and optional added columns.

---

## 6. Verification & Follow-Up

- **Local Verification Passing:** `npm run lint` (0 errors/warnings), `npm run typecheck` (0 errors), `npm test` (**59/59 passed** across 16 suites), `npm run build` (clean).
- **Post-Deploy PostgreSQL Runtime Check (Required):** After applying migrations `013` and `014` to Supabase staging/production, execute concurrent pgTAP/SQL tests against the live PostgreSQL RPCs (`rpc_record_stock_movement`, `rpc_transfer_stock`, `rpc_record_payment_atomic`) and wire server actions to call those RPCs directly once the migration is live.
- **Related Report:** See [STEELCORE_CALCULATION_TESTS.md](file:///Users/aryan/steel-management-system/STEELCORE_CALCULATION_TESTS.md) for all steel formulas, densities, assumptions, and automated test results.

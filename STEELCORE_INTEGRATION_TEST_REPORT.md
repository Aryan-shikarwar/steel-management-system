# SteelCore ERP — Real Database Integration Testing Report

**Date:** 2026-12-26  
**Scope:** Replace static source-only confidence with real PostgreSQL, pgTAP, RBAC, RLS, cross-tenant, rollback, and concurrency integration test infrastructure.

---

## 1. Test Assets Created

| Asset | Coverage | Status Locally |
|---|---|---|
| [supabase/tests/01_rbac_and_rls.pgtap.sql](file:///Users/aryan/steel-management-system/supabase/tests/01_rbac_and_rls.pgtap.sql) | **10 isolated test identities** (`super_admin`, `owner`, `manager`, `accountant`, `inventory_manager`, `sales_executive`, `warehouse_staff`, `auditor`, `customer_a`, `customer_b`): 11 enum values, RLS enabled on 22 tables, multi-role precedence (`accountant > inventory_manager`), inactive `super_admin` denied, cross-tenant isolation (`customer_a` blocked from `customer_b` SELECT & INSERT spoof), unauthorized RPC calls (`auditor`, `sales_executive`, `anon`), SoD self-approval block, `audit_logs` immutability triggers. | **Ready — Blocked Locally** |
| [supabase/tests/02_transactions_and_integrity.pgtap.sql](file:///Users/aryan/steel-management-system/supabase/tests/02_transactions_and_integrity.pgtap.sql) | Opening stock + idempotency retry, negative stock rejection, paired warehouse transfer total conservation, atomic payment + overpayment guard, forced credit note rollback leaving zero orphan issued rows, `v_invoice_financial_reconciliation` verification. | **Ready — Blocked Locally** |
| [supabase/tests/run_db_tests.sh](file:///Users/aryan/steel-management-system/supabase/tests/run_db_tests.sh) | Sequential migration executor (`001`→`018`, `--single-transaction`, `ON_ERROR_STOP=1`) + pgTAP runner. **Exits non-zero (`1`) if `STAGING_DB_URL` is missing** (never silently skips!). | **Ready (`chmod +x`)** |
| [tests/integration/schema-alignment.db.test.ts](file:///Users/aryan/steel-management-system/tests/integration/schema-alignment.db.test.ts) | 9 real Supabase DB workflows (P0-01). | **Skipped (no staging DB)** |
| [tests/integration/atomic-rpcs.db.test.ts](file:///Users/aryan/steel-management-system/tests/integration/atomic-rpcs.db.test.ts) | Dual-connection concurrent stock deductions, dual-connection payments, duplicate retry idempotency, credit note rollback, `anon` rejection, reconciliation views (P0-03). | **Skipped (no staging DB)** |

---

## 2. Exact Local Blockers (Why Live DB Execution Did Not Run Here)
1. **`psql` / `pg_dump`:** Not installed locally.
2. **`docker` / `podman`:** Not installed locally (prevents `supabase start` or ephemeral Postgres containers).
3. **Supabase CLI (`/opt/homebrew/bin/supabase`):** Crashes on launch with `EEXIST: file already exists, mkdir '/Users/aryan/.supabase'`.
4. **Staging Credentials:** No `.env.local` or staging Supabase URL/keys exist in this workspace. Production credentials were **never** used.

---

## 3. Running Against Staging / CI
- **Local/Staging CLI:** `STAGING_DB_URL="postgresql://..." npm run test:db` (fails loudly if unset).
- **CI (Automated):** [.github/workflows/ci.yml](file:///Users/aryan/steel-management-system/.github/workflows/ci.yml) runs `supabase start`, applies migrations `001`→`018`, executes both pgTAP suites, and runs the Node DB concurrency suites when staging secrets are configured.
- **Unit/Contract Regression Suite (`npm test`):** **`95 passed / 0 failed / 2 skipped`** (the 2 skips are explicitly logged with the missing staging env var names).

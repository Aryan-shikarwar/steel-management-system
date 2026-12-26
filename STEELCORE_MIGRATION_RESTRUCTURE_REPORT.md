# SteelCore ERP — P0-02 Migration Restructure & PostgreSQL Safety Report

**Date:** 2026-12-25  
**Scope:** Fix **`P0-02`** (`ERROR 55P04` — single-transaction enum value addition + immediate policy/cast use) from [STEELCORE_INDEPENDENT_RELEASE_REVIEW.md](file:///Users/aryan/steel-management-system/STEELCORE_INDEPENDENT_RELEASE_REVIEW.md).  
**Production Safety:** Zero data dropped. Zero enum types recreated. Zero RLS policies disabled. Zero migrations applied to Production or Staging.

---

## 1. Applied Migration History Status

| Environment | Status | Verified Evidence |
|---|---|---|
| **Git Repository (`main` @ `5003da1`)** | `001`–`012` committed; **`013`–`017` never committed** | `git status --short supabase/` showed all old `20261225000013`–`017` files and `rollback/` as untracked (`??`). `git log -- supabase/migrations/20261225*` returned empty. |
| **Local Supabase CLI (`supabase/.temp`, `config.toml`)** | **Not linked** | Neither `supabase/config.toml` nor `supabase/.temp/` exists; no `.env.local` exists locally. |
| **Remote Staging / Production (`supabase_migrations.schema_migrations`)** | **UNVERIFIED (no credentials locally)** | Cannot query remote `schema_migrations` from this workspace. **Pre-flight check required before applying:** `SELECT version, name FROM supabase_migrations.schema_migrations ORDER BY version;` |

Because migrations `013`–`017` are strictly uncommitted local files with no linked environment showing them applied, restructuring them in place (rather than adding redundant corrective shims) is the clean, minimal approach. Historical migrations **`001`–`012` remain 100% untouched**.

---

## 2. Exact Old-to-New Migration Mapping

Note: The workspace already contained `20261225000017_advanced_operations_suite.sql`, so shifting cleanly yields sequence **`013`–`018`** with matching companion rollbacks for every file:

| Old Migration File | New Migration File | Companion Rollback | Purpose |
|---|---|---|---|
| `20261225000013_security_hardening_rbac_rls.sql` *(enum lines only)* | **[20261225000013_roles_enum.sql](file:///Users/aryan/steel-management-system/supabase/migrations/20261225000013_roles_enum.sql)** | [20261225000013_rollback.sql](file:///Users/aryan/steel-management-system/supabase/migrations/rollback/20261225000013_rollback.sql) *(safe no-op note)* | **ONLY** the 7 `ALTER TYPE public.user_role_type ADD VALUE IF NOT EXISTS ...` statements — committed in its own transaction. |
| `20261225000013_security_hardening_rbac_rls.sql` *(sections 2–14)* | **[20261225000014_security_hardening_rbac_rls.sql](file:///Users/aryan/steel-management-system/supabase/migrations/20261225000014_security_hardening_rbac_rls.sql)** | [20261225000014_rollback.sql](file:///Users/aryan/steel-management-system/supabase/migrations/rollback/20261225000014_rollback.sql) | Role helper functions, TOCTOU-safe bootstrap trigger, immutability triggers, metadata RPC lockdown, view `security_invoker`, RLS hardening, bucket SVG block, `NOT VALID` checks, **complete `REVOKE`/`GRANT` ACLs**. |
| `20261225000014_atomic_ledger_finance_integrity.sql` | **[20261225000015_atomic_ledger_finance_integrity.sql](file:///Users/aryan/steel-management-system/supabase/migrations/20261225000015_atomic_ledger_finance_integrity.sql)** | [20261225000015_rollback.sql](file:///Users/aryan/steel-management-system/supabase/migrations/rollback/20261225000015_rollback.sql) | Storage bins, idempotency keys, payment allocations, credit notes, atomic stock/transfer/payment RPCs, reconciliation views + trigger `REVOKE ALL`. |
| `20261225000015_advanced_distribution_features.sql` | **[20261225000016_advanced_distribution_features.sql](file:///Users/aryan/steel-management-system/supabase/migrations/20261225000016_advanced_distribution_features.sql)** | [20261225000016_rollback.sql](file:///Users/aryan/steel-management-system/supabase/migrations/rollback/20261225000016_rollback.sql) | Weight calculations, steel batches, MTCs, price lists, approvals, BOQ uploads, vehicles, dispatches, notifications + fixed `prevent_dispatch_event_mutation()` (`SECURITY DEFINER`, `SET search_path = public`, `REVOKE ALL`). |
| `20261225000016_customer_portal_and_leads.sql` | **[20261225000017_customer_portal_and_leads.sql](file:///Users/aryan/steel-management-system/supabase/migrations/20261225000017_customer_portal_and_leads.sql)** | [20261225000017_rollback.sql](file:///Users/aryan/steel-management-system/supabase/migrations/rollback/20261225000017_rollback.sql) | `current_customer_id()`, customer portal tables, tenant-isolated RLS policies, `public_leads`. |
| `20261225000017_advanced_operations_suite.sql` | **[20261225000018_advanced_operations_suite.sql](file:///Users/aryan/steel-management-system/supabase/migrations/20261225000018_advanced_operations_suite.sql)** | [20261225000018_rollback.sql](file:///Users/aryan/steel-management-system/supabase/migrations/rollback/20261225000018_rollback.sql) | Cutting plans, weighbridge tickets, RFQs, supplier quotes, order fulfilment board (`customer_orders` extension), quality inspections. |

---

## 3. Dependency Diagram

```mermaid
flowchart LR
  M012["001-012 Core Schema\n(Committed)"] --> M013["013_roles_enum.sql\nALTER TYPE ADD VALUE ONLY"]
  M013 --> COMMIT1(("TX COMMIT\nEnum literals visible"))
  COMMIT1 --> M014["014_security_hardening_rbac_rls.sql\nRole helpers, RLS, Triggers, Grants"]
  M014 --> M015["015_atomic_ledger_finance_integrity.sql\nBins, Credit Notes, Atomic RPCs"]
  M015 --> M016["016_advanced_distribution_features.sql\nBatches, MTCs, BOQ, Dispatches"]
  M015 --> M017["017_customer_portal_and_leads.sql\nCustomer Accounts, Orders, Leads"]
  M016 --> M017
  M016 --> M018["018_advanced_operations_suite.sql\nCutting, Weighbridge, RFQs, QC"]
  M017 --> M018
```

---

## 4. `SECURITY DEFINER`, `search_path`, Ownership & `EXECUTE` Grants Audit

Every function across migrations **`014`–`018`** now explicitly declares `SECURITY DEFINER`, sets a locked `search_path`, and revokes default `PUBLIC`/`anon` `EXECUTE` privileges:

| Migration | Function | `SECURITY DEFINER` | `search_path` | `EXECUTE` Grants (After Fix) |
|---|---|---|---|---|
| `014` | `public.current_user_role()` | Yes | `public, auth` | Revoked `PUBLIC, anon` → Granted `authenticated, service_role` *(added)* |
| `014` | `public.has_any_role(user_role_type[])` | Yes | `public, auth` | Revoked `PUBLIC, anon` → Granted `authenticated, service_role` |
| `014` | `public.is_owner()` | Yes | `public, auth` | Revoked `PUBLIC, anon` → Granted `authenticated, service_role` *(added)* |
| `014` | `public.is_owner_or_admin()` | Yes | `public, auth` | Revoked `PUBLIC, anon` → Granted `authenticated, service_role` *(added)* |
| `014` | `public.handle_new_user()` *(trigger)* | Yes | `public, auth` | Revoked `PUBLIC, anon, authenticated` *(added)* |
| `014` | `public.get_database_size()` | Yes | `pg_catalog, public` | Revoked `PUBLIC, anon` → Granted `authenticated, service_role` |
| `014` | `public.get_table_sizes()` | Yes | `pg_catalog, public` | Revoked `PUBLIC, anon` → Granted `authenticated, service_role` |
| `014` | `public.prevent_ledger_mutation()` *(trigger)* | Yes | `public` | Revoked `PUBLIC, anon, authenticated` *(added)* |
| `015` | `public.prevent_issued_credit_note_mutation()` *(trigger)* | Yes | `public` | Revoked `PUBLIC, anon, authenticated` *(added)* |
| `015` | `public.rpc_record_stock_movement(...)` | Yes | `public, auth` | Revoked `PUBLIC, anon` → Granted `authenticated, service_role` |
| `015` | `public.rpc_transfer_stock(...)` | Yes | `public, auth` | Revoked `PUBLIC, anon` → Granted `authenticated, service_role` |
| `015` | `public.rpc_record_payment_atomic(...)` | Yes | `public, auth` | Revoked `PUBLIC, anon` → Granted `authenticated, service_role` |
| `016` | `public.prevent_dispatch_event_mutation()` *(trigger)* | **Yes *(fixed)*** | **`public` *(fixed)*** | **Revoked `PUBLIC, anon, authenticated` *(added)*** |
| `017` | `public.current_customer_id()` | Yes | `public, auth` | Revoked `PUBLIC, anon` → Granted `authenticated, service_role` |

### Compatibility Notes Checked
- `user_roles` has `CONSTRAINT uq_user_roles UNIQUE (user_id, role)` in `001` — matches `ON CONFLICT (user_id, role) DO NOTHING` in `handle_new_user()`.
- `audit_logs` columns (`user_id`, `action`, `entity_type`, `entity_id`, `details`) match `handle_new_user()`.
- `uq_stock_movements_idempotency` exists in `001` and is cleanly dropped & recreated with `location_id` in `014`.
- `payments.ck_payments_positive_amount` and `products.ck_products_tax_rate_bounds` use `NOT VALID` to avoid blocking/failing on legacy rows.
- `013` enum additions are strictly additive — no table rewrites or enum recreation. Note PostgreSQL does not support `ALTER TYPE ... DROP VALUE`, documented honestly in `rollback/20261225000013_rollback.sql`.

---

## 5. Verification Results & Honest Execution Limitation

### Passed Locally
- Updated all 5 existing migration test references (`owasp-and-business.test.ts`, `concurrency-and-ledger.test.ts`, `distribution-features.test.ts`, `customer-portal-and-leads.test.ts`, `advanced-operations.test.ts`).
- Added **[tests/integrity/migration-sequence.test.ts](file:///Users/aryan/steel-management-system/tests/integrity/migration-sequence.test.ts)** verifying:
  - Sequence `013`–`018` + matching companion rollbacks `013`–`018`.
  - `013_roles_enum.sql` contains **only** the 7 `ALTER TYPE public.user_role_type ADD VALUE IF NOT EXISTS ...` statements.
  - **Zero** migration files mix `ALTER TYPE ... ADD VALUE` with `CREATE POLICY`, `CREATE FUNCTION`, or `::public.user_role_type` casts.
  - Every function in `014`–`018` declares `SECURITY DEFINER`, `SET search_path`, and `REVOKE ALL ON FUNCTION`.
- `npm run lint`: **PASS** (`0` warnings, `0` errors).
- `npm run typecheck`: **PASS** (`0` errors).
- `npm test`: **`87 passed / 0 failed / 1 skipped`** (`schema-alignment.db.test.ts` skipped pending staging DB).

### Pending Real PostgreSQL Execution (Mandatory Before Closing P0-02)
**Live PostgreSQL execution evidence does NOT exist yet in this workspace** because `psql`, `pg_dump`, `docker`, and `podman` are not installed, `/opt/homebrew/bin/supabase` fails on `EEXIST: mkdir '/Users/aryan/.supabase'`, and no staging DB URL is configured.

Run on a **clean isolated staging PostgreSQL/Supabase instance** (each file in its own committed transaction):

```bash
# 1. Confirm applied history first
psql "$STAGING_DB_URL" -v ON_ERROR_STOP=1 \
  -c "SELECT version, name FROM supabase_migrations.schema_migrations ORDER BY version;"

# 2. Apply migrations 001 -> 018 sequentially, committing each file independently
for f in supabase/migrations/2026*.sql; do
  echo "Applying $f ..."
  psql "$STAGING_DB_URL" -v ON_ERROR_STOP=1 --single-transaction -f "$f"
done

# 3. Verify enum values, SECURITY DEFINER search_path, and RLS enabled on every public table
psql "$STAGING_DB_URL" -v ON_ERROR_STOP=1 -c "
  SELECT enumlabel FROM pg_enum e
  JOIN pg_type t ON t.oid = e.enumtypid
  WHERE t.typname = 'user_role_type' ORDER BY e.enumsortorder;
"
```

Do **not** promote to Production until this staging execution succeeds with zero PostgreSQL errors (especially confirming zero `55P04`, `42P01`, `42703`, or `42883` errors).

#!/usr/bin/env bash
set -euo pipefail

# Runs SteelCore ERP migrations 001->018 sequentially (one committed tx per file)
# followed by pgTAP RBAC, RLS, cross-tenant, and transaction integrity suites.
#
# NEVER point STAGING_DB_URL at Production.

if [[ -z "${STAGING_DB_URL:-}" ]]; then
  echo "ERROR: STAGING_DB_URL is not set. Refusing to silently skip PostgreSQL integration tests." >&2
  exit 1
fi

if [[ "${STAGING_DB_URL}" == *"prod"* ]] && [[ "${ALLOW_PROD_OVERRIDE:-}" != "NO_NEVER" ]]; then
  echo "ERROR: Refusing to run destructive/integration tests against a URL containing 'prod'." >&2
  exit 1
fi

echo "==> Applying migrations 001 -> 018 sequentially (--single-transaction per file)"
for f in supabase/migrations/2026*.sql; do
  echo "  -> $f"
  psql "${STAGING_DB_URL}" -v ON_ERROR_STOP=1 --single-transaction -f "$f"
done

echo "==> Running pgTAP suites"
for t in supabase/tests/*.pgtap.sql; do
  echo "  -> $t"
  psql "${STAGING_DB_URL}" -v ON_ERROR_STOP=1 -f "$t"
done

echo "==> PostgreSQL migration & pgTAP suites completed cleanly."

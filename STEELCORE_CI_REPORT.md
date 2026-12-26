# SteelCore ERP — GitHub Actions CI Pipeline Report

**Date:** 2026-12-26  
**Workflow File:** [.github/workflows/ci.yml](file:///Users/aryan/steel-management-system/.github/workflows/ci.yml)

---

## 1. Pipeline Architecture

Triggers on `push` to `main` / `hotfix/**` and `pull_request` to `main`. Enforces least-privilege `permissions: contents: read` and per-branch concurrency cancellation.

| Job | Dependencies | Steps Executed | Secrets Required |
|---|---|---|---|
| **`quality-and-build`** | — | `npm ci`, `npm run lint`, `npm run typecheck`, `npm test`, `npm run build` | None |
| **`postgres-and-pgtap`** | `quality-and-build` | `supabase/setup-cli@v1` → `supabase start` (isolated PostgreSQL + Auth + PostgREST + pgTAP) → sequential `psql --single-transaction` migrations `001`→`018` → pgTAP suites `01` & `02` → optional staging Node DB concurrency tests (`schema-alignment.db.test.ts` + `atomic-rpcs.db.test.ts`) | Optional encrypted GitHub Secrets (`STAGING_SUPABASE_URL`, `STAGING_SUPABASE_ANON_KEY`, `STAGING_SUPABASE_SERVICE_ROLE_KEY`, `STAGING_OWNER_EMAIL`, `STAGING_OWNER_PASSWORD`) |
| **`playwright-e2e`** | `quality-and-build` | `npm ci`, `npx playwright install --with-deps chromium`, `npm run build`, `npx playwright test`, uploads `playwright-report/` and `tests/e2e-browser/__screenshots__/` artifacts (14-day retention) | None |

---

## 2. Security Guarantees
- **Zero committed secrets or `.env` files.**
- Never uses Production credentials in CI.
- Local execution of `npm run test:db` exits non-zero if `STAGING_DB_URL` is missing (never silently skips).
- Workflow status: **Created locally — not yet pushed to GitHub or executed on a GitHub runner** (push requires explicit operator approval).

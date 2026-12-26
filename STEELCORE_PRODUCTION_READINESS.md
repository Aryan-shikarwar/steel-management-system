# SteelCore ERP — Production Readiness & Controlled Deployment Runbook

**Date:** 2026-12-25  
**Role:** Senior DevOps & Site Reliability Engineer  
**Deployment Status:** **NOT YET DEPLOYED TO PREVIEW OR PRODUCTION** (blocked on credentials, CLI access, verified backups, and explicit owner approval).

> **Honesty & Safety Attestation:**
> - `vercel` CLI and `gh` CLI are **NOT installed** in this workspace; no `.env.local` or live Supabase/Vercel credentials are present.
> - **Preview deployment has NOT been executed yet.**
> - **No production database migrations were applied.**
> - **Backup restoration has NOT been executed or verified against live data** — do **not** treat backups as working until an end-to-end restore drill succeeds on staging.

---

## 1. Readiness Verification Checklist (All 18 Areas)

| # | Area | Status | Evidence / Action Required |
|---|---|---|---|
| 1 | **Environment Variables** | **READY (Template Updated)** | [.env.example](file:///Users/aryan/steel-management-system/.env.example) updated to document all **22** referenced env vars (placeholders only). Must populate in Vercel Preview & Production scopes. |
| 2 | **Secrets Hygiene** | **PASS (Repo Scan)** | Zero hardcoded `sk_live`, `rzp_live`, JWTs, or AWS keys found. `BACKUP_ENCRYPTION_KEY` & `CRON_SECRET` fail closed when missing. Rotate any keys ever shared outside vault. |
| 3 | **Production DB Migrations** | **PENDING (Approval Req.)** | Migrations `001`–`012` historical; additive migrations **`013`, `014`, `015`, `016`** ready in `supabase/migrations/` with rollback scripts for `014`–`016`. **Take & verify backup BEFORE applying.** |
| 4 | **Row-Level Security (RLS)** | **READY (Pending Apply)** | All 46 tables define `ENABLE ROW LEVEL SECURITY` across migrations `001`–`016`. Migration `013` drops legacy `USING (true)` on `invoice_item_allocations`. Verify via `pgTAP` on staging after apply. |
| 5 | **Auth Callbacks** | **PASS (Code) / CONFIG PENDING** | [app/auth/callback/route.ts](file:///Users/aryan/steel-management-system/app/auth/callback/route.ts) uses `normalizeSafeRedirectPath()` (blocks open redirects). Whitelist both Preview (`https://*.vercel.app/auth/callback`) & Production URLs in Supabase Auth settings. |
| 6 | **HTTPS & HSTS** | **PASS** | Vercel enforces TLS; [next.config.mjs](file:///Users/aryan/steel-management-system/next.config.mjs) sets `Strict-Transport-Security: max-age=63072000; includeSubDomains; preload`. |
| 7 | **CORS** | **PASS (Default Same-Origin)** | No permissive `Access-Control-Allow-Origin: *` headers configured on API routes; `verifySameOrigin()` protects state-changing auth sign-out. |
| 8 | **Security Headers** | **PASS** | `X-Frame-Options: SAMEORIGIN`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, `Permissions-Policy`, `HSTS`, and `CSP` configured in [next.config.mjs](file:///Users/aryan/steel-management-system/next.config.mjs) (Google Fonts allowed). Nonce-based `script-src` backlog item remains. |
| 9 | **Rate Limits** | **PARTIAL (Single-Instance)** | `lib/security/rate-limit.ts` enforces sliding-window limits on login, password reset, cron backup, public leads, and portal mutations. **Action:** Back with Upstash Redis / Vercel KV for multi-instance serverless defense. |
| 10 | **Error Monitoring** | **NOT CONFIGURED** | No Sentry / Datadog / Vercel Error Tracking SDK installed. Errors currently go to `console.error` / Vercel Runtime Logs. Add external alerting before GA. |
| 11 | **Structured Logging** | **PARTIAL** | `audit_logs` stores structured redacted security/business events in Postgres; runtime server logs are unstructured `console.*`. Adopt JSON log format + log drain. |
| 12 | **Uptime Monitoring** | **READY (Endpoint Added)** | Added lightweight [app/api/health/route.ts](file:///Users/aryan/steel-management-system/app/api/health/route.ts) (`200 ok` / `503 degraded`, zero secret leakage). Point an external monitor (UptimeRobot / Better Stack / Vercel Checks) at `GET /api/health`. |
| 13 | **Database Backup** | **CONFIG PENDING** | [app/api/cron/backup/route.ts](file:///Users/aryan/steel-management-system/app/api/cron/backup/route.ts) encrypts all **46** `CORE_BUSINESS_TABLES` (AES-256-GCM + SHA-256) to Cloudflare R2. Requires `CRON_SECRET`, `BACKUP_ENCRYPTION_KEY`, `R2_*`, and a scheduled trigger (Vercel Schedules / Cron). |
| 14 | **Backup Restoration Test** | **NOT YET EXECUTED** | **Cannot claim backups work** until a full encrypted archive is restored into an isolated staging Supabase database and row counts + checksums match. |
| 15 | **Storage Backup** | **CONFIG PENDING** | Included in `runAutomatedDailyBackup()` (`storageBackup`) — requires live `R2_*` bucket credentials and Supabase Storage bucket policies verified. |
| 16 | **Rollback Procedure** | **DOCUMENTED** | App: instant Vercel promotion rollback (`vercel rollback`). DB: companion scripts in `supabase/migrations/rollback/202612250000{14,15,16}_rollback.sql` + pre-migration `pg_dump`/R2 snapshot restore. |
| 17 | **Deployment Smoke Tests** | **SCRIPTED BELOW** | Automated local suite passes (**74/74**); live preview HTTP smoke commands documented below. |
| 18 | **CI/CD & Repo Hygiene** | **PENDING** | No `.github/workflows/` CI gate yet; **117 uncommitted files** remain on `main` (base `5003da1`). Commit/review PR before deploying! |

---

## 2. Controlled Preview-First Deployment Procedure

> Run these steps on a **separate Staging/Preview Supabase project first** — NEVER point Preview at Production DB.

1. **Commit & Push Branch** (do NOT push directly to prod branch until reviewed):
   - Review `git status`, verify no `.env.local` or secrets are staged, commit to a feature/release branch, and push.
2. **Install & Authenticate CLIs:**
   - Install Vercel CLI (`npm i -g vercel`) and sign in (`vercel login`), then link project (`vercel link`).
3. **Configure Preview Environment Variables in Vercel:**
   - Populate all required keys from [.env.example](file:///Users/aryan/steel-management-system/.env.example) scoped to **Preview** (pointing at **Staging** Supabase).
4. **Apply Migrations to Staging Supabase (Backup First!):**
   - Take a staging `pg_dump` snapshot.
   - Apply `013`, `014`, `015`, `016` sequentially via `supabase db push` or SQL editor.
   - Confirm zero errors and test `SELECT public.current_customer_id();`.
5. **Deploy Vercel Preview Build:**
   - Run `vercel` (Preview deployment — NOT `--prod`).
   - Whitelist `https://<preview-url>/auth/callback` in Staging Supabase Auth Redirect URLs.
6. **Execute Preview Smoke Tests & Critical Workflows:**
   - `curl -i https://<preview-url>/api/health` → expect `HTTP 200`, `{"status":"ok"}`.
   - `curl -i https://<preview-url>/admin` → expect `307/302` redirect to `/admin/login` (NOT `200`!).
   - `curl -i https://<preview-url>/portal` → expect `307/302` redirect to `/portal/login`.
   - `curl -i -X POST https://<preview-url>/api/cron/backup` (no token) → expect `HTTP 401`.
   - Manually verify on preview: public catalog/calculator/BOQ, contact lead submission (`LEAD-...` DB row), staff login + product/purchase/stock/quote/invoice/payment flow, customer portal login + tenant isolation (User A cannot open User B's `/portal/invoices/[id]`), approval SoD block, and BOQ human-verification block.
7. **Execute Full Backup & Restoration Drill on Staging:**
   - Trigger `/api/cron/backup` with `Authorization: Bearer <CRON_SECRET>`.
   - Download encrypted archive from R2, verify SHA-256, decrypt with `BACKUP_ENCRYPTION_KEY`, restore into a blank test DB, and verify row counts across all 46 tables.
8. **Production Cutover (Requires Explicit Approval Below):**
   - Take verified **production** DB + Storage backup **before** applying migrations `013`–`016`.
   - Apply migrations during low-traffic maintenance window.
   - Promote the verified Preview deployment (`vercel --prod` or Promote in Vercel Dashboard) with Production env vars.
   - Pin Vercel Functions region to match the Supabase database region (resolves prior `bom1::iad1` latency).
   - Run live smoke tests + monitor `/api/health` and logs for 30 minutes.

---

## 3. Rollback Procedure
- **Application Rollback (< 1 minute):** Promote previous healthy deployment in Vercel Dashboard (or `vercel rollback`).
- **Database Rollback (Additive Migrations Only):**
  1. First confirm whether new rows exist in `014`–`016` tables (`credit_notes`, `steel_batches`, `boq_uploads`, `dispatches`, `customer_orders`, `public_leads`).
  2. Export any newly created production data if needed.
  3. Run rollback scripts in **reverse order**: `20261225000016_rollback.sql` → `20261225000015_rollback.sql` → `20261225000014_rollback.sql` (or restore full pre-migration snapshot).
  4. Migration `013` enum additions cannot be dropped in PostgreSQL safely without recreating the enum; disable unused roles at app layer if reverting.

---

## 4. Remaining Risks & Mandatory Deployment Approval Requirements

### Remaining Risks
1. **Uncommitted Working Tree:** 117+ modified/untracked files exist locally on `main` above `5003da1`; must be reviewed and committed cleanly before deploying.
2. **Live Production Drift (`CRITICAL-01`):** Older Vercel build currently online does not enforce `/admin/*` auth redirects.
3. **Unverified Backup/Restore:** Backup code is tested in unit tests (`AES-256-GCM` round-trip, tamper check, 46-table sync), but **zero live R2 restoration drill has been run yet**.
4. **42 MB Uncompressed Images:** `public/images/` (`angles.jpg` 11 MB, etc.) will severely hurt mobile LCP; `services-wholesale.jpg` contains GPS EXIF metadata.
5. **In-Memory Rate Limiter:** Not shared across serverless instances; replace with Upstash Redis / Vercel KV for GA.
6. **No External Error Tracking / Alerting / CI Pipeline:** No Sentry/OTel SDK and no `.github/workflows/` PR gate configured yet.
7. **Playwright / Browser E2E Pending:** Not installed in local workspace; must execute cross-viewport & WCAG verification on staging runner.
8. **Missing `vercel.json` / Backup Schedule & SEO files (`app/robots.ts`, `app/sitemap.ts`).**

### Explicit Approval Sign-Off Required Before Production Promotion
- [ ] **Engineering Lead:** Reviewed & committed working tree; CI green (`lint`, `typecheck`, `test`, `build`).
- [ ] **Security Owner:** Preview auth redirects verified (`307` on `/admin`, `/portal`), `CRON_SECRET` & `BACKUP_ENCRYPTION_KEY` stored in vault, `pgTAP` RLS cross-tenant checks passed on staging.
- [ ] **SRE / DevOps:** **Successful live backup restoration drill completed** on staging; uptime alert pointed at `/api/health`; Vercel region aligned with Supabase DB region.
- [ ] **Business Owner:** Explicit written sign-off to execute migrations `013`–`016` and promote production.

# SteelCore ERP — Final Functional & Security Regression QA Report

**Date:** 2026-12-25  
**Scope:** End-to-end functional, security, and regression audit across **41** App Router pages (**52/52** build routes), **80** automated tests across **17** suites, and backend authorization invariants.  
**Deployment Rule:** **Zero deployments executed.**

---

## 1. Regression Gate Results

| Check | Result | Notes |
|---|---|---|
| **`npm run lint`** | **PASS** | `0` warnings, `0` errors |
| **`npm run typecheck`** | **PASS** | `0` errors |
| **`npm test`** | **PASS** | **80/80 passed** across 17 suites (`unit`, `integration`, `security`, `integrity`, `e2e`, `advanced`, `portal`, `operations`) |
| **`npm run build`** | **PASS** | **52/52 static pages generated** cleanly |

---

## 2. Functional Coverage Matrix (Code + Automated Tests vs Live DB)

| Area | Automated / Code Status | Live DB / Browser Status |
|---|---|---|
| **Login & Logout (`/admin/login`, `/portal/login`)** | **PASS (Code/Unit)** — rate limiting, anti-enumeration, CSRF sign-out, safe callback redirects | Staging Supabase auth test pending |
| **Navigation & Route Integrity** | **PASS** — 29/29 static internal links match real routes; 0 dead links | Live click-through pending browser |
| **Product Search, Filters, Compare & Basket** | **PASS (Code/Build)** — 7 technical facets, 4-item compare, `localStorage` BOQ basket | Live browser test pending |
| **Steel Weight Calculator (13 Profiles)** | **PASS (Unit)** — `steel-calculations.test.ts` + `distribution-features.test.ts` | Live interaction check pending |
| **BOQ Upload, Extraction & Human Gate** | **PASS (Unit)** — formula neutralization + mandatory human review gate | Staging DB persistence pending |
| **Quotations, Purchases, Inventory & Transfers** | **PASS (Code/Unit)** — server actions validated & RBAC-guarded | Blocked on P0-01/P0-02/P0-03 before prod (see Release Review) |
| **Invoices, Payments, Credit Notes** | **PASS (Unit)** — exact BigInt paise engine | Wire atomic RPCs (`P0-03`) before prod |
| **Traceability, MTC, Barcode/QR & Dispatch** | **PASS (Code/Unit)** — XSS-safe data-URI SVG, payload overload guard, opaque `/track` | Fix `traceability.ts` column refs (`P0-01`) before staging DB |
| **Operations Suite (A–F)** | **PASS (Unit)** — 3-algo cutting opt, weighbridge, RFQ BigInt landed cost, 8-state FSM, aging | Apply migration `017` on staging |
| **Customer Portal & Real Lead Pipeline** | **PASS (Code/Static)** — tenant RLS `current_customer_id()`, honeypot/rate-limit/idempotency | Fix `customer-portal.ts` column/enum refs (`P0-01`) before staging DB |
| **Isolated Guided Demo (`/demo`)** | **PASS (Build)** — read-only fictional data, 10-step tour, real RBAC matrix explorer | Live browser check pending |
| **Settings & Notifications** | **PASS (Code)** — safe HTML-escaped templates, honest `queued` outbox state | External gateway worker pending |

---

## 3. Security Regression Verification
- **No Design Work Weakened Backend Security:** Middleware auth redirects on `/admin/*` & `/portal/*`, `Cache-Control: private, no-store`, 8-role RBAC matrix, Separation of Duties `CHECK` constraints, `CRON_SECRET` fail-closed bearer check, `HSTS`/`CSP`, and rate limits all remain intact.
- **Zero XSS Sinks:** Executable codebase scan confirmed **0** `dangerouslySetInnerHTML`, `innerHTML`, `eval`, or `new Function` occurrences.
- **Zero Live Secrets:** Zero real API keys, private keys, or live JWTs in source files.
- **Pre-Production Blockers Still Standing:** Refer to [STEELCORE_INDEPENDENT_RELEASE_REVIEW.md](file:///Users/aryan/steel-management-system/STEELCORE_INDEPENDENT_RELEASE_REVIEW.md) — **do not deploy to production** until `P0-01` (SQL column/enum mismatches hidden by `as any`), `P0-02` (migration `013` single-transaction enum split), `P0-03` (wire migration `014` atomic RPCs), and `P0-04` (live Vercel drift) are resolved and verified against staging PostgreSQL.

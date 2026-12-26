# SteelCore ERP — Final Functional & Regression Audit

**Date:** 2026-12-26  
**Verdict:** Public UI, pure domain engines, and build regression gates **PASS**. Full database-backed ERP workflows and multi-session concurrency require a **staging PostgreSQL/Supabase instance** before production sign-off.

---

## 1. Regression Gate Summary (Actual Executed Results)

| Gate | Command | Result |
| :--- | :--- | :--- |
| **ESLint** | `npm run lint` | **PASS** — `No ESLint warnings or errors` |
| **TypeScript** | `npm run typecheck` | **PASS** — `tsc --noEmit` exit `0` |
| **Automated Unit / Integrity / Security / Operations Suite** | `npm test` | **PASS** — **`124 pass / 0 fail / 2 skipped`** (126 total, 17 suites, `383ms`) |
| **Production Build** | `npm run build` | **PASS** — **`55/55`** static/SSG routes compiled (shared First Load JS `87.3 kB`, Middleware `87.7 kB`) |
| **Playwright Browser E2E** | `npm run test:e2e` | **PASS** — **`12/12 passed`** (`5.5s`, desktop `1280×720` + mobile `390×844`) |

---

## 2. Severity-Classified Functional & Database Findings

| ID | Severity | Finding | Evidence / File | Required Action |
| :--- | :--- | :--- | :--- | :--- |
| **FUN-01** | **P0 BLOCKER** | Pending SQL migrations `013–018` have **not** been executed against a live PostgreSQL instance locally | Local environment lacks `psql`, `docker`, and staging credentials; `supabase/tests/*.pgtap.sql`, `schema-alignment.db.test.ts`, and `atomic-rpcs.db.test.ts` are **skipped** | Apply `001`–`018` sequentially on an isolated staging Supabase project and run `npm run test:db` + both DB integration suites |
| **FUN-02** | **P1 HIGH** | Multi-session concurrent RPC tests (stock deduction, payments, credit notes, RFQ double-award, fulfilment transitions) not yet executed against real Postgres | `tests/integration/atomic-rpcs.db.test.ts` skipped locally | Execute against staging PostgreSQL with concurrent clients |
| **FUN-03** | **P2 MEDIUM** | **`43` console `503` errors** on public routes during Playwright matrix caused by Next.js `<Link href="/admin...">` automatic prefetching when auth is unconfigured | `final_audit_matrix.mjs` (`GET /admin` returns intentional fail-closed `503`) | Add `prefetch={false}` on public TopBar/Navbar/Footer/Showcase links pointing to `/admin/**` and `/portal/**` |
| **FUN-04** | **P2 MEDIUM** | `60` `as any` casts remain in non-P0-01 `lib/actions/*` files | Static grep across `lib/actions/` | Run `supabase gen types typescript` against migrated staging schema and eliminate remaining `as any` casts |
| **FUN-05** | **P3 LOW** | Node v24 logs `MODULE_TYPELESS_PACKAGE_JSON` warnings on `.ts` unit tests | `npm test` stdout | Cosmetic only; optionally add `"type": "module"` or run via explicit flag |
| **FUN-06** | **P3 LOW** | `npm run test:e2e` leaves `.next/server/middleware.js` containing dev `eval-source-map` when run without rebuilding | Caught while running `next start` after `test:e2e` | Always run `npm run build` before `next start` or configure Playwright `webServer` to use production build |

---

## 3. Verified Working Subsystems (Local Evidence)
- **Steel Weight Calculator (`/calculator`):** 13 profiles, single tested `steel-calculator.ts` engine, live SVG cross-section schematics, weighbridge variance check.
- **BOQ Builder (`/boq`):** 2-step Build → Review → Submit, optional estimated weights, formula-injection-safe CSV export, wired to `submitPublicLeadAction()`.
- **Product Catalogue & Detail (`/products`, `/products/[slug]`):** 10 categories, search, technical facets, 4-product comparison, quote basket, 12-cell datasheet with `Unavailable` labels, cross-category related fallback.
- **Operations Engines:** Cutting optimizer (`FFD`/`BFD`/`REMNANT_AWARE`/`BOUNDED_EXACT_SEARCH`, 7 tests), Weighbridge 3-way reconciliation & duplicate key (6 tests), Supplier RFQ exact `BigInt` landed cost & compatibility flags (3 tests), Quality Control MTC/grade/dimension/magic-byte gates (5 tests), Order Fulfilment 8-state FSM & pre-dispatch reservation guard (3 tests), Inventory Health & Aging excluding transfers/returns (5 tests).
- **Guided Demo & Architecture (`/demo`, `/architecture`):** Unique 10-step tab rail, strictly isolated read-only fictional data, zero DB writes.

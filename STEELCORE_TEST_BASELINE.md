# SteelCore ERP — Test, Build & Dependency Baseline

**Audit Date:** 2026-12-25 (Strictly Read-Only — no installs, no edits, no DB mutations)  
**Environment:** macOS, Node `v24.19.0`, npm `11.17.0`

---

## 1. Local Check Execution Results

| Check | Command | Result | Evidence / Blocker |
|---|---|---|---|
| **Lint** | `npm run lint` (`next lint`) | **BLOCKED** | `sh: next: command not found` — `node_modules/` is **not installed** in workspace. Did NOT run `npm ci` to honor read-only rule. |
| **TypeScript** | `npx tsc --noEmit` | **BLOCKED** | `tsc` not installed locally; offline sandbox prevented registry download. *(Static audit caught a guaranteed `strict: true` error below!)* |
| **Dependency Audit** | `npm audit` | **BLOCKED** | Not runnable offline without registry access. Locked versions analyzed manually below. |
| **Production Build** | `npm run build` | **NOT RUN** | Requires `node_modules/` (`next` missing) and writes `.next/`. |
| **Unit / Integration / E2E Tests** | `package.json` scripts | **NONE EXIST** | No `test` script, no Vitest/Jest/Playwright/Cypress in `package.json`. |
| **Browser Inspection** | Chrome DevTools | **BLOCKED** | `DevToolsActivePort` ENOENT (Chrome remote debugging not enabled). Substituted with read-only `curl` HTTP/HTML probes. |

---

## 2. Static Defects That Will Fail Typecheck / Lint / Runtime

1. **TypeScript `strict: true` Error (`lib/actions/public-catalog.ts:69-78`):** Returns object properties `material`, `standardSpecification`, `length`, `thickness`, `weight`, `unit` that do **not** exist on `ProductItem` (`lib/data/products.ts:14-31`), while omitting `weightEst` and `standardLength` used by `ProductCard` and `app/products/[slug]/page.tsx`.
2. **Runtime Infinite Recursion (`lib/actions/products.ts:521`):** `getProductsMaster()`'s `catch` block executes `return getProductsMaster();`, causing stack overflow on any DB error.
3. **Database Type Drift (`types/database.types.ts:525`):** `purchase_items.Insert.received_qty` marked optional (`?:`), while SQL `M01:264` is `NOT NULL` with no `DEFAULT`.
4. **Lint Rule Weakening (`.eslintrc.json:4`):** `"@next/next/no-img-element": "off"` hides 42 MB of unoptimized raw `<img>` tags.
5. **Unused Imports & Dead State:** Over 15 files carry unused imports (`Badge`, `ProductItem`, Lucide icons, `router`, `AlertCircle`, etc.) and dead state (`loading`, `isConfigured`, `supplierSearch`, `notes`, `negotiationNotes`).
6. **Deprecated Config (`next.config.mjs:4`):** `images.domains` is deprecated in Next.js 14 (replace with `remotePatterns`).

---

## 3. Dependency Version Baseline (`package-lock.json`)

| Package | `package.json` Range | Locked Version | Security / Support Note |
|---|---|---|---|
| `next` | `^14.2.18` | **`14.2.35`** | Patched floor for CVE-2025-55184 / CVE-2025-67779 (RSC DoS). **Next.js 14 is EOL** — plan upgrade to 15/16. |
| `react` / `react-dom` | `^18.3.1` | `18.3.1` | Stable on 18.x line |
| `@supabase/ssr` | `^0.12.7` | `0.12.7` | No direct CVE advisory found (2026) |
| `@supabase/supabase-js` | `^2.118.0` | `2.118.0` | No direct CVE advisory found (2026); audit nested deps once `npm audit` is runnable |
| `tailwindcss` | `^3.4.15` | `3.4.19` | Current 3.x |
| `typescript` | `^5.6.3` | `5.9.3` | Strict mode enabled (`tsconfig.json:7`) |
| `eslint` | `^8.57.1` | `8.57.1` | ESLint 8 is EOL (plan upgrade to ESLint 9 w/ Next 15+) |
| `lucide-react` | `^0.460.0` | `0.460.0` | Minor outdated |
| `clsx` / `tailwind-merge` | `^2.1.1` / `^2.5.4` | — | Utility libs |

*Note on Node version:* Local host uses Node `24.19.0`; unmerged CI branch `origin/fix/backup-auth-and-encryption` (`74d8d0a`) targets Node `22`. Pin `engines.node` in `package.json`.

---

## 4. Existing `scratch/*.mjs` Audit (Not Executed)

- `test_customer_price_negotiation.mjs`: standalone math + optional 1-row DB column probe (if `.env.local` exists). Stock checks are `console.log` statements only.
- `test_phase4_all_scenarios.mjs`: 100% in-memory simulated helpers — imports zero application code.
- `test_phase5_backup_disaster_recovery.mjs`: Node `crypto`/`zlib` round-trip + temp file in `.backup-vault/` + simulated lock/retention/restore — imports zero `lib/backup/*` modules.
- `test_phase5_storage_scenarios.mjs`: 100% in-memory simulated helpers — imports zero `lib/actions/storage.ts` code.

**Verdict:** Effective automated test coverage of real application code, Server Actions, RLS policies, and UI workflows is **0%**.

---

## 5. Live Production Baseline Probes (`https://steelcore-erp-two.vercel.app`)

- **Public cached pages (`/`, `/about`, `/services`, `/contact`):** HTTP `200`, `x-vercel-cache: HIT`.
- **Public dynamic pages:** `/products` HTTP `200` (~7s, `MISS`, `bom1::iad1`, `private, no-cache`); `/products/angles` HTTP `404` (~7s); `/products/cr-square-hollow-pipe-50x50` & `/products/ms-equal-angle-50x50x6` listed in HTML.
- **SEO routes:** `/robots.txt` (`404`), `/sitemap.xml` (`404`).
- **Admin routes (all 14 tested):** HTTP `200` **unauthenticated** (`HIT` on `/admin`, `/admin/billing`).
- **Cron API (`/api/cron/backup`):** **Timeout (>15s)** unauthenticated (no immediate `401`).
- **Security headers:** Only `strict-transport-security` present; missing `CSP`, `X-Frame-Options`, `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`; emits `access-control-allow-origin: *`.

---

## 6. Recommended Baseline Verification Suite (Post-Fix)

1. **Static & CI (GitHub Actions on Node 22):** `npm ci`, `npm run lint` (re-enable `@next/next/no-img-element`), `npx tsc --noEmit`, `npm audit --audit-level=high`, `npm run build`.
2. **Unit Tests (Vitest):** GST/IGST/CGST/SGST rounding, discount limits, multi-warehouse allocation, `lib/backup/crypto.ts` (key required, random salt, `timingSafeEqual`), `lib/backup/engine.ts` (table names, error propagation), `lib/validations/auth.ts`.
3. **Database / RLS Integration Tests (local Supabase CLI / pgTAP):** Clean migration run M01–M12, `anon` vs `sales_staff` vs `inventory_staff` vs `admin` vs `owner` vs deactivated `owner`, `quotation_items` anon insert, concurrent `handle_new_user()`, multi-warehouse split deduction idempotency, atomic payment & finalize concurrency tests.
4. **E2E Tests (Playwright):** Unauthenticated `/admin/*` redirects to login; public enquiry persists to `quotations`; product creation → opening stock → purchase receipt → live ledger; quotation → negotiation → approval → invoice → payment → print PDF (CGST/SGST & IGST).

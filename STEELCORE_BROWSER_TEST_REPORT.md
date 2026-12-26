# SteelCore ERP — Real Playwright Browser E2E & Visual Regression Report

**Date:** 2026-12-26  
**Runner:** `@playwright/test` + cached Chromium headless shell (`1248`) against live production Next.js server (`next start -p 3100 -H 127.0.0.1`).  
**Viewports Tested:** `desktop-chromium` (`1440×900`) and `mobile-chromium` (`390×844`).

---

## 1. Real Execution Result

```text
npm run test:e2e
Running 12 tests using 1 worker
  12 passed (5.6s)
```

| Test | Desktop (`1440×900`) | Mobile (`390×844`) |
|---|---|---|
| Homepage `/`: HTTP 200, H1 visible, zero JS `pageerror`, zero horizontal overflow, hero image & screenshot | **PASS (`726ms`)** | **PASS (`505ms`)** |
| Public routes (`/about`, `/services`, `/boq`, `/track`, `/contact`, `/demo`): HTTP 200, zero overflow | **PASS (`349ms`)** | **PASS (`353ms`)** |
| Product catalogue `/products` & detail `/products/ms-equal-angle-50x50x6`: HTTP 200, H1 visible | **PASS (`562ms`)** | **PASS (`553ms`)** |
| Interactive steel weight calculator `/calculator`: live `kg` calculation rendered | **PASS (`139ms`)** | **PASS (`183ms`)** |
| Auth pages (`/admin/login`, `/portal/login`): accessible email/password inputs, zero overflow | **PASS (`190ms`)** | **PASS (`244ms`)** |
| Unauthenticated `/admin`, `/admin/{inventory,billing,customers,quotations,traceability,logistics,operations,settings}`: fail-closed `503` + `private, no-store` header | **PASS (`19ms`)** | **PASS (`18ms`)** |

---

## 2. Real Bugs Caught & Fixed by Browser Testing
1. **Fail-Open Unconfigured Middleware (`P0` caught in main tree!):** The initial Playwright run **failed** test #6/#12 because `lib/supabase/middleware.ts` still returned `HTTP 200` on `/admin` when Supabase env vars were unset. Fixed to fail closed with **`503` + `Cache-Control: private, no-store, max-age=0, must-revalidate` + `CDN-Cache-Control: no-store` + `Vercel-CDN-Cache-Control: no-store`**. Re-run passed **`12/12`**.
2. **Cold `/_next/image` AVIF transcode latency without `sharp`:** First cold image request exceeded 30s with `networkidle` (logged warning: `sharp` not installed). Resolved test stability with `waitUntil: "load"` + short settle wait; recommend installing `sharp` for production Node deployments (Vercel includes it automatically).
3. **Brand Label Observation (Visual Inspection):** Captured screenshots confirm navbar displays **`FF FORGEFLOW`** while homepage hero copy displays **`STEELCORE ERP`** — recommend unifying the brand string in `lib/config/site.ts` before public showcase launch.

---

## 3. Baseline Screenshots Captured (`tests/e2e-browser/__screenshots__/`)
12 real Chromium screenshots captured and stored locally:
- `desktop-chromium-{home,products,calculator,demo,admin-login,portal-login}.png` (`1440×900`)
- `mobile-chromium-{home,products,calculator,demo,admin-login,portal-login}.png` (`390×844`)

## 4. Authenticated Workflow Coverage Limitation
Authenticated ERP workflow tests (dashboard KPIs, products CRUD, procurement, inventory movements, quotations, invoices, payments, traceability, dispatch, customer portal) require a live staging Supabase instance with seeded test staff/customer credentials (`E2E_STAFF_EMAIL` / `E2E_STAFF_PASSWORD`) and were not run locally.

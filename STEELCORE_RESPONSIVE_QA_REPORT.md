# SteelCore ERP — Responsive QA Report

**Date:** 2026-12-26  
**Tool:** Playwright headless Chromium (`chromium_headless_shell-1248`) against local production `next start` build.  
**Matrix:** **12 routes × 6 viewports = 72 checks**.

---

## 1. Tested Viewports & Routes

- **Viewports:** `1440×900`, `1280×720` (with `reducedMotion: "reduce"`), `1024×768`, `768×1024`, `390×844`, `360×740`.
- **Routes:** `/`, `/about`, `/services`, `/products`, `/calculator`, `/boq`, `/demo`, `/architecture`, `/track`, `/contact`, `/admin/login`, `/portal/login`.

---

## 2. Automated Matrix Results

| Check | Result | Notes |
|---|---|---|
| Horizontal overflow (`scrollWidth > innerWidth`) | **`0 / 72` failures** | Zero overflow at every tested width down to `360px` |
| Console & uncaught page errors | **`0 / 72` errors** | Down from `43` console `503` prefetch errors prior to adding `prefetch={false}` on `/admin` and `/portal` links |
| Semantic `<h1>` count (`1440px`) | **`12 / 12` exact (`1` per route)** | Single landmark heading per page |
| Images missing `alt` (`1440px`) | **`0`** | All `<img>` tags carry non-empty `alt` text |
| `<main>` landmark present | **`12 / 12` public routes** | Skip-link target `#main-content` intact |
| Playwright E2E suite (`npm run test:e2e`) | **`12 / 12` passed (`6.1s`)** | Covers desktop (`1280×720`) and mobile (`390×844`) |
| Unauthenticated `/admin` guard | **`503` + `private, no-store, max-age=0, must-revalidate`** | Fail-closed middleware preserved verbatim |

---

## 3. Issues Found & Fixed During Visual Inspection

1. **Mobile liquid-glass drawer vertical centering bug (`390×844`):**
   - *Cause:* `#mobile-primary-nav` rendered inside the `flex items-center h-[74px]` sticky header wrapper, causing the open drawer to push the pill bar above `y = 0`.
   - *Fix:* Changed `#mobile-primary-nav` in [components/layout/navbar.tsx](file:///Users/aryan/steel-management-system/components/layout/navbar.tsx) to `absolute top-[calc(100%+2px)] left-3 right-3 sm:left-6 sm:right-6 max-h-[calc(100vh-116px)] overflow-y-auto` with denser `bg-[#F6F8F9]/92` readability surface.
   - *Re-verified:* Bbox `{ x: 12, y: 109, width: 366, height: 372 }`, visually confirmed in [home-390-drawer-fixed.png](file:///Users/aryan/.gemini/antigravity/brain/56762ca2-4f5c-4c24-ad72-889ceac370cf/scratch/after-metallic-screenshots/home-390-drawer-fixed.png).
2. **Customer portal login vertical centering (`1440×900`):**
   - *Fix:* Changed `min-h-screen` to `min-h-[calc(100vh-106px)]` in [app/portal/login/page.tsx](file:///Users/aryan/steel-management-system/app/portal/login/page.tsx) to account for the `32px` top bar + `74px` floating navbar height.
   - *Re-verified:* Visually confirmed centered in [portal-login-1440-fixed.png](file:///Users/aryan/.gemini/antigravity/brain/56762ca2-4f5c-4c24-ad72-889ceac370cf/scratch/after-metallic-screenshots/portal-login-1440-fixed.png).

---

## 4. Authenticated Admin Routes Limitation

Authenticated `/admin/*` interior pages (tables, forms, drawers, dark mode) require a live Supabase staging account and therefore could not be screenshotted in this local unconfigured environment; code-level styling for the solid Gunmetal sidebar, liquid-glass top bar, buttons, badges, cards, alerts, modals, and drawers was updated and verified through `npm run lint`, `npm run typecheck`, `npm test`, and `npm run build`.

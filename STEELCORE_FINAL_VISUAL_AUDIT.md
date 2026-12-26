# SteelCore ERP — Final Visual, Typography & AI-Design Audit

**Date:** 2026-12-26  
**Scope:** Independent visual review across **6 viewports** (`1440×900`, `1280×720`, `1024×768`, `768×1024`, `390×844`, `360×740`) and **12 public/auth routes** (`72` automated Playwright checks) + direct visual inspection of `home-1440.png`, `home-768.png`, `home-360.png`, `architecture-1440.png`, `calculator-diagram-preview.png`, `desktop-chromium-demo.png`, `desktop-chromium-products.png`, and `desktop-chromium-admin-login.png`.

---

## 1. Automated Multi-Viewport Matrix Results

| Check | Result | Evidence |
| :--- | :--- | :--- |
| Horizontal Overflow (`72` route×viewport checks) | **PASS (`0 / 72`)** | `scrollWidth <= innerWidth` across `1440`, `1280`, `1024`, `768`, `390`, `360` |
| Bundled Typography (`document.fonts`) | **PASS** | Strictly `Archivo`, `IBM Plex Sans`, and `IBM Plex Mono` loaded on all 12 routes |
| Active Gradients (`app/`, `components/showcase/`, `components/ui/`) | **1** | Down from 17; zero hero/card background gradients |
| `rounded-full` Count | **6** | Zero pill-button sprawl; canonical `2px` industrial radius |
| Legacy `ForgeFlow` Brand Hits | **0** | Verified across `app/`, `components/`, `lib/config/` |
| Baseline Accessibility (`h1` count, `img[alt]`, `<main>`) | **PASS (`0` issues)** | Verified at `1440×900` across all 12 routes |

---

## 2. Severity-Classified Visual & AI-Design Findings

| ID | Severity | Finding | Evidence / File | Required Action |
| :--- | :--- | :--- | :--- | :--- |
| **VIS-01** | **P1 HIGH** | 4 product catalogue photos depict wrong/low-fidelity subjects | `public/images/products/angles.jpg` (London Underground ceiling), `channels.jpg` (orange basement beam), `gp-sheets.jpg` (rusty backyard fence), `window-sections.jpg` (scanned B&W halftone brazing photo) | Replace with licensed or owner-supplied photographs before public release |
| **VIS-02** | **P2 MEDIUM** | Authenticated screenshots of the 21 live `/admin/**` modules could not be captured locally | Local runtime has no staging Supabase credentials; middleware fails closed (`503`) | Capture and visually inspect all 21 admin screens on a seeded staging deployment |
| **VIS-03** | **P2 MEDIUM** | Small filled `Button variant="copper"` measures `4.38:1` contrast (AA Large only, `0.12` below AA normal `4.5:1`) | `components/ui/button.tsx` (`Paper #FCFBF7` on `Oxide #B85C3C`) | Use `bg-oxide-hover` (`#9F4C2F`, `5.71:1`) or `bg-oxide-dark` (`#8E4126`, `6.91:1`) for small filled copper buttons |
| **VIS-04** | **P2 MEDIUM** | Legacy admin sub-pages still contain raw `slate-*` / `bg-white` strings alongside mapped tokens | `app/admin/storage/page.tsx` (168 hits), `billing/new` (110), `billing` (93) | Normalize JSX class strings during dedicated staging visual pass |
| **VIS-05** | **P3 LOW** | Literal markdown backticks rendered inside JSX table cells on `/architecture` | `architecture-1440.png` (e.g., `` `lib/actions/*` ``, `` `getUser()` ``, `` `001–018` ``) | Replace backticked substrings with `<code>` elements |
| **VIS-06** | **P3 LOW** | `services-retail.jpg` shows third-party *"Chatham Steel"* door branding; `warehouse-hero.jpg` (`640×480`) and `hr-cr-sheets.jpg` (`471×483`) are modest resolution | `public/images/general/services-retail.jpg`, `hero/warehouse-hero.jpg`, `products/hr-cr-sheets.jpg` | Replace with unbranded ≥`1200–1600px` licensed photos |
| **VIS-07** | **P3 LOW** | 8 unused legacy files remain in `components/home/` | `ls components/home/` | Archive/delete during final repo cleanup |

---

## 3. Direct Visual Inspection Verdict (Public Routes)
- **`home-1440.png`, `home-768.png`, `home-360.png`:** Strong bespoke Industrial Modernism editorial identity; split hero with authentic stockyard photo + genuine `/demo` screenshot visible above the fold on desktop; clean stacked CTAs with zero floating FAB overlap on `360px`/`390px`.
- **`desktop-chromium-demo.png`:** Unique 10-step rail (`01 PRODUCTS`–`10 AUDIT`), clear read-only sandbox banner, zero table overlap.
- **`calculator-diagram-preview.png`:** Clean live SHS cross-section SVG schematic alongside exact SI output.

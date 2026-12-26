# SteelCore ERP — Final Performance & Asset Audit

**Date:** 2026-12-26  
**Measurement Method:** Local `next start` production build tested with Playwright `PerformanceObserver` at `1440×900` + Next.js build bundle report. **These are local lab measurements, NOT field CrUX / Lighthouse scores.**

---

## 1. Bundle Size Summary (`next build`)

- **Shared First Load JS:** **`87.3 kB`** (`chunks/2117` `31.7 kB` + `chunks/fd9d1056` `53.6 kB` + `1.96 kB`)
- **Middleware:** **`87.7 kB`**
- **Added Animation Dependencies:** **`0 kB`** (zero-dependency CSS motion system)
- **Total Routes Compiled:** **`55 / 55`**

| Route | Route JS | First Load JS |
| :--- | ---: | ---: |
| `/` (13-section editorial showcase) | **`2.73 kB`** | `111 kB` |
| `/architecture` | **`181 B`** | `96.2 kB` |
| `/about` | **`181 B`** | `96.2 kB` |
| `/calculator` (+ 13 SVG schematics) | **`7.1 kB`** | `106 kB` |
| `/boq` (2-step review + safe CSV) | **`6.68 kB`** | `115 kB` |
| `/demo` (10-step sandbox) | **`7.31 kB`** | `113 kB` |
| `/products` | **`13.8 kB`** | `127 kB` |
| `/admin` | **`9.5 kB`** | `113 kB` |
| `/admin/operations` (Cut/WB/RFQ/Fulfil/Aging/QC) | **`10.8 kB`** | `105 kB` |

---

## 2. Local Lab Core Web Vitals (`1440×900`, `next start`)

| Route | LCP (Local Lab) | CLS | Doc Height | Loaded Fonts |
| :--- | ---: | ---: | ---: | :--- |
| `/` | **`72 ms`** | **`0`** | `9,208 px` | Archivo, IBM Plex Sans, IBM Plex Mono |
| `/about` | `24 ms` | **`0`** | `1,896 px` | Archivo, IBM Plex Sans, IBM Plex Mono |
| `/services` | `32 ms` | **`0`** | `2,305 px` | Archivo, IBM Plex Sans, IBM Plex Mono |
| `/products` | `48 ms` | **`0`** | `3,285 px` | Archivo, IBM Plex Sans, IBM Plex Mono |
| `/calculator` | `40 ms` | **`0`** | `1,757 px` | Archivo, IBM Plex Sans, IBM Plex Mono |
| `/boq` | `32 ms` | **`0`** | `1,642 px` | Archivo, IBM Plex Sans, IBM Plex Mono |
| `/demo` | `40 ms` | **`0`** | `2,302 px` | Archivo, IBM Plex Sans, IBM Plex Mono |
| `/architecture` | `20 ms` | **`0`** | `2,373 px` | Archivo, IBM Plex Sans, IBM Plex Mono |
| `/track` | `20 ms` | **`0`** | `1,363 px` | Archivo, IBM Plex Sans, IBM Plex Mono |
| `/contact` | `20 ms` | **`0`** | `1,618 px` | Archivo, IBM Plex Sans, IBM Plex Mono |
| `/admin/login` | `32 ms` | **`0`** | `900 px` | Archivo, IBM Plex Sans, IBM Plex Mono |
| `/portal/login` | `16 ms` | **`0`** | `1,363 px` | Archivo, IBM Plex Sans, IBM Plex Mono |

---

## 3. Image Asset & Wire-Size Budget

- **`public/images/` disk size:** Reduced from **`5.2 MB` → `3.3 MB`** (−36.5%; `window-sections.png` `1,388 KB` → `window-sections.jpg` `444 KB`, −68%). Originals preserved in scratch backup; **0 GPS EXIF metadata hits**.
- **Measured AVIF wire payloads:** `/` eager hero = **`14.6 KB`**, `/services` 3 images = **`58.6 KB`**, `/products` 9/10 settled = **`160.5 KB`**, `/calculator` = **`0 KB` raster + 1 inline SVG**.

---

## 4. Severity-Classified Performance Findings

| ID | Severity | Finding | Required Action |
| :--- | :--- | :--- | :--- |
| **PERF-01** | **P2 MEDIUM** | `sharp` is absent locally, causing slower cold AVIF transcodes (visible on `window-sections.jpg` within 800ms) | Ensure `sharp` is installed in self-hosted Node production builds (Vercel includes image optimization natively) |
| **PERF-02** | **P2 MEDIUM** | Staging **Lighthouse** (mobile/desktop) and real database query latency (`EXPLAIN ANALYZE`) have **not** been measured yet | Run Lighthouse against Vercel Preview deployment once deployed |
| **PERF-03** | **P3 LOW** | `/services` images render at `586px` wide on `1440px` desktop while default `IndustrialImage` `sizes` serves `w=480` | Pass `sizes="(max-width: 1024px) 100vw, 50vw"` on `app/services/page.tsx` |
| **PERF-04** | **P3 LOW** | Homepage document height is `9,208 px` on `1440px` desktop due to 13 rich editorial sections | Acceptable for narrative product showcase; monitor scroll engagement once live |

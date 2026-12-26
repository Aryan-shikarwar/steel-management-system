# SteelCore ERP — Performance Report (Post-Visual Transformation)

**Date:** 2026-12-26  
**Environment:** Local production build (`next start` on `127.0.0.1`, headless Chromium `1440×900`).  
**Honesty Note:** Metrics below are **local lab measurements** without CDN latency, mobile CPU throttling, or live Supabase round-trips. Real-world CrUX / Lighthouse scores require a deployed preview URL.

---

## 1. Bundle & Static Build Metrics (`npm run build`)

- **Routes built:** **`55 / 55`** static/SSG/dynamic routes cleanly compiled (`tsc --noEmit` + `next lint`: `0` warnings/errors).
- **Shared First Load JS:** **`87.3 kB`** (unchanged from pre-transformation baseline — **`+0.0 kB`** added for metallic textures, liquid glass, or scroll reveals).
- **Middleware:** **`87.7 kB`**.
- **Homepage (`/`):** `3.14 kB` route JS / `112 kB` First Load JS (`+0.41 kB` from `ScrollReveal` + sliding pill measurement).
- **Calculator (`/calculator`):** `7.1 kB` / `106 kB`.
- **Architecture (`/architecture`):** `181 B` / `96.2 kB`.
- **Zero new npm dependencies** added.

---

## 2. Asset & Font Footprint

- **`public/images/` total:** **`3.8 MB`** (includes `516 KB` of 6 refreshed `1280×800` application screenshots in `public/images/screenshots/`).
  - `screen-admin-login.jpg`: `72K`
  - `screen-boq.jpg`: `84K`
  - `screen-calculator.jpg`: `81K`
  - `screen-demo.jpg`: `93K`
  - `screen-products.jpg`: `136K`
  - `screen-track.jpg`: `32K`
- **Metallic textures:** **`0 KB`** image weight (pure CSS gradients + repeating-linear-gradient micro-grains).
- **Fonts (`next/font/google` build-time self-hosted):** `Barlow Condensed` (3 weights), `Source Sans 3` (4 weights), `IBM Plex Mono` (3 weights). Zero render-blocking external CSS `@import` requests; `adjustFontFallback: true` prevents font-swap CLS.

---

## 3. Local Lab Web Vitals (`1440×900`, `next start`)

| Route | LCP (local lab) | CLS | Document Height | `h1` Size | Loaded Fonts |
|---|---:|---:|---:|---:|---|
| `/` | `48ms` | `0` | `8898px` | `74.88px` | Barlow Condensed, Source Sans 3, IBM Plex Mono |
| `/about` | `28ms` | `0` | `1916px` | `48px` | Barlow Condensed, Source Sans 3, IBM Plex Mono |
| `/services` | `36ms` | `0` | `2296px` | `48px` | Barlow Condensed, Source Sans 3, IBM Plex Mono |
| `/products` | `52ms` | `0` | `3257px` | `36px` | Barlow Condensed, Source Sans 3, IBM Plex Mono |
| `/calculator` | `24ms` | `0` | `1776px` | `36px` | Barlow Condensed, Source Sans 3, IBM Plex Mono |
| `/boq` | `28ms` | `0` | `1665px` | `36px` | Barlow Condensed, Source Sans 3, IBM Plex Mono |
| `/demo` | `40ms` | `0` | `2260px` | `36px` | Barlow Condensed, Source Sans 3, IBM Plex Mono |
| `/architecture` | `28ms` | `0` | `2328px` | `51.84px` | Barlow Condensed, Source Sans 3, IBM Plex Mono |
| `/track` | `28ms` | `0` | `1401px` | `30px` | Barlow Condensed, Source Sans 3, IBM Plex Mono |
| `/contact` | `24ms` | `0` | `1639px` | `36px` | Barlow Condensed, Source Sans 3, IBM Plex Mono |
| `/admin/login` | `32ms` | `0` | `900px` | `30px` | Barlow Condensed, Source Sans 3, IBM Plex Mono |
| `/portal/login` | `32ms` | `0` | `1401px` | `30px` | Barlow Condensed, Source Sans 3, IBM Plex Mono |

---

## 4. Network Hygiene Improvement & Recommendations

- **Fixed:** Adding `prefetch={false}` on public links pointing to `/admin/**` and `/portal/**` eliminated **43 wasted `503` prefetch requests** across the 6-viewport audit.
- **Recommended next steps (outside this visual scope):**
  - Install `sharp` in production builds (`next/image` optimization warning emitted during `npm run test:e2e`).
  - Run Lighthouse / WebPageTest against a live preview deployment once Supabase staging & Upstash Redis env vars are configured.
  - Replace the 4 flagged legacy product stock photos with authentic steel photography and serve AVIF/WebP variants.

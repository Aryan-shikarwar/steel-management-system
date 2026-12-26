# SteelCore ERP — Performance & Security Hygiene Report

**Date:** 2026-12-26  
**Scope:** Images, bundled fonts, SEO (`robots.ts` / `sitemap.ts` / OG metadata), structured logging & error monitoring, `/api/health` hardening, distributed Upstash Redis rate limiting, and preserved/tightened CSP.

---

## 1. Images & Media Budget

| Metric | Original Baseline | Current Verified | Notes |
|---|---:|---:|---|
| **`public/images/` total size** | **42.0 MB** | **5.2 MB (−87.6%)** | 30 files total (15 raster + 15 SVG fallbacks). Originals preserved at `<artifact-dir>/scratch/original-images-backup/`. |
| **EXIF / GPS metadata** | Present | **Stripped on 14/14 JPEGs** | −85,929 bytes stripped. |
| **Largest remaining raster** | `angles.jpg` (11 MB) | `window-sections.png` (**1.4 MB**, `1070×960`, alpha PNG) | Transcoded to AVIF/WebP automatically by Next.js Image Optimizer. |
| **Next.js Image Optimization** | Basic `remotePatterns` | **`formats: ["image/avif", "image/webp"]`**, responsive `deviceSizes` / `imageSizes` | Configured in [next.config.mjs](file:///Users/aryan/steel-management-system/next.config.mjs). |
| **Component Upgrade** | Raw `<img>` only | **`<Image fill sizes="..." priority={...} />`** for local raster images | Updated [components/ui/industrial-image.tsx](file:///Users/aryan/steel-management-system/components/ui/industrial-image.tsx) with SVG/fallback error handling preserved. |

*Tooling note:* `cwebp`, `avifenc`, `magick`, and `sharp` are not installed locally. On Vercel, `sharp` is automatically active for AVIF/WebP edge transcoding. For self-hosted Node deployments, run `npm i sharp` (as noted by the Next.js build warning during local Playwright run).

---

## 2. Build-Time Bundled Fonts (Zero Render-Blocking `@import`)
- **Removed** external `@import url("https://fonts.googleapis.com/...")` from [app/globals.css](file:///Users/aryan/steel-management-system/app/globals.css) and `<link rel="preconnect">` from [app/layout.tsx](file:///Users/aryan/steel-management-system/app/layout.tsx).
- **Implemented `next/font/google`** in [app/layout.tsx](file:///Users/aryan/steel-management-system/app/layout.tsx) for:
  - `Barlow_Condensed` (`["600", "700"]`, `display: "swap"`, `adjustFontFallback: true`)
  - `Source_Sans_3` (`["400", "600", "700"]`, `display: "swap"`, `adjustFontFallback: true`)
  - `IBM_Plex_Mono` (`["400", "500", "600"]`, `display: "swap"`, `adjustFontFallback: true`)
- Wired CSS variables in [tailwind.config.ts](file:///Users/aryan/steel-management-system/tailwind.config.ts) and [app/globals.css](file:///Users/aryan/steel-management-system/app/globals.css) with offline metric-compatible fallbacks.
- **Zero external font requests at runtime.**

---

## 3. SEO & Metadata
- Added **[app/robots.ts](file:///Users/aryan/steel-management-system/app/robots.ts)** (`/robots.txt` built statically): allows public pages, **explicitly disallows `/admin`, `/admin/`, `/portal`, `/portal/`, `/api/`, `/auth/`**, references `/sitemap.xml`.
- Added **[app/sitemap.ts](file:///Users/aryan/steel-management-system/app/sitemap.ts)** (`/sitemap.xml` built statically): includes all 9 public routes + all published `PRODUCTS_CATALOG` slugs, **strictly excludes private routes**.
- Updated **[app/layout.tsx](file:///Users/aryan/steel-management-system/app/layout.tsx)** with `metadataBase`, `alternates.canonical`, Open Graph (`en_IN`), and `twitter` (`summary_large_image`) metadata.

---

## 4. Monitoring, Structured Logging & `/api/health`
- Added **[lib/observability/logger.ts](file:///Users/aryan/steel-management-system/lib/observability/logger.ts)** — zero-dependency structured JSON logger with automatic secret/PII key redaction (`password`, `secret`, `token`, `authorization`, `cookie`, `service_role`, `api_key`, `encryption_key`, `private_key`) and optional `ERROR_REPORTING_WEBHOOK_URL` hook (timeout 3s, never breaks user requests).
- Hardened **[app/api/health/route.ts](file:///Users/aryan/steel-management-system/app/api/health/route.ts)** — returns only `{ status: "ok" | "degraded", timestamp, checks: { app: "up", database: "configured" | "unconfigured" } }` with `Cache-Control: private, no-store, max-age=0, must-revalidate` and `X-Content-Type-Options: nosniff`. Removed anonymous disclosure of `backup_encryption_key`, `cron_secret`, and `r2_vault` presence.

---

## 5. Distributed Rate Limiting (Upstash Redis Evaluation)
- Extended **[lib/security/rate-limit.ts](file:///Users/aryan/steel-management-system/lib/security/rate-limit.ts)** with **`checkDistributedRateLimit()`** backed by the **Upstash Redis REST API** (`UPSTASH_REDIS_REST_URL` + `UPSTASH_REDIS_REST_TOKEN`, zero extra npm dependencies, atomic `INCR` + `PEXPIRE NX` + `PTTL` pipeline).
- Falls back gracefully to the process-local limiter when Upstash env vars are unset (documented explicitly as single-instance only — **configure Upstash Redis in Vercel Production for cross-instance protection**!).

---

## 6. Security Headers & CSP (Tightened, Never Weakened)
Preserved all headers in [next.config.mjs](file:///Users/aryan/steel-management-system/next.config.mjs) (`HSTS`, `X-Frame-Options`, `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`) and **tightened CSP** by removing `https://fonts.googleapis.com` and `https://fonts.gstatic.com` now that `next/font/google` bundles fonts into `'self'`:
- `style-src 'self' 'unsafe-inline'`
- `font-src 'self' data:`

---

## 7. Verification & Staging Lighthouse Status
- **`npm run lint`:** PASS (`0` warnings, `0` errors)
- **`npm run typecheck`:** PASS (`0` errors)
- **`npm test`:** **`95 passed / 0 failed / 2 skipped`**
- **`npm run build`:** PASS (**`54/54`** static pages generated incl. `/robots.txt` & `/sitemap.xml`; shared First Load JS **`87.3 kB`**, middleware **`87.7 kB`**)
- **`npm run test:e2e` (Real Chromium):** **`12 passed (5.6s)`** across `1440×900` and `390×844`.
- **Lighthouse on Staging Deployment:** **NOT EXECUTED** (no live staging deployment URL or `lighthouse` CLI locally). Run once staging is deployed:
  ```bash
  npx lighthouse https://<staging-url>/ --output=html --output-path=lighthouse-staging.html --chrome-flags="--headless=new"
  ```

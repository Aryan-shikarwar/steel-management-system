# SteelCore ERP — Final Performance QA Report

**Date:** 2026-12-25  
**Scope:** Real production bundle sizes, optimized image footprint, font-loading strategy, and honest Core Web Vitals / API / DB latency status.

> **Honesty Attestation:** Because `playwright`, `chromium`, `google-chrome`, and a live staging Supabase database are **not available** in this workspace, **no fabricated Lighthouse scores, field CrUX metrics, API p95 latencies, or `EXPLAIN ANALYZE` DB query timings are claimed.**

---

## 1. Verified Build & Asset Improvements

| Metric | Previous Baseline | Current Verified | Delta |
|---|---:|---:|---:|
| **`public/images/` total size** | **42.0 MB** | **5.2 MB** | **−36.8 MB (−87.6%)** |
| **JPEG EXIF/GPS metadata** | Present (`services-wholesale.jpg`, etc.) | **Stripped on 14/14 JPEGs** | **−85,929 B metadata** |
| **Homepage `/` First Load JS** | **122 kB** | **107 kB** (`3.96 kB` route) | **−15 kB** |
| **Shared First Load JS** | **87.3 kB** | **87.3 kB** | Stable |
| **Middleware bundle** | **87.5 kB** | **87.5 kB** | Stable |
| **Largest route (`/admin/inventory/products/new`)** | 183 kB | 184 kB | Stable |
| **Hero LCP priority** | Default lazy | `loading="eager"` + `fetchPriority="high"` | Improved |
| **Below-the-fold images** | No explicit lazy/async | `loading="lazy"` + `decoding="async"` | Improved |
| **All `<img>` containers** | Mixed | Explicit CSS aspect ratios (`aspect-[4/3]`, `aspect-[16/10]`) | CLS prevented |

---

## 2. Font Loading Strategy
- **3 families only:** `Barlow Condensed` (`600`, `700`), `Source Sans 3` (`400`, `600`, `700`), `IBM Plex Mono` (`400`, `500`, `600`).
- **Offline-safe CSS `@import` + metric-compatible fallbacks** (`Arial Narrow`, `system-ui`, `SFMono-Regular`).
- **Recommended upgrade before GA:** Switch from CSS `@import` to `next/font/google` inside a build environment with outbound access to eliminate external stylesheet render-blocking.

---

## 3. Pending Staging Measurements (Required Before GA)
1. **Core Web Vitals (Lighthouse CI / Playwright):** Measure real `LCP` (target ≤ 2.5s), `INP` (target ≤ 200ms), and `CLS` (target ≤ 0.1) on `/`, `/products`, `/calculator`, `/demo`, and `/admin`.
2. **Remaining Image Optimization:** Convert `window-sections.png` (`1.4 MB` alpha PNG) and JPEGs to **WebP/AVIF** in CI via `sharp`/`cwebp` to reach the **< 2.0 MB** total image budget.
3. **API & DB Latency:** Align Vercel Function region with Supabase project region (resolves prior `bom1::iad1` ~7–20s TTFB on `/products`), then benchmark p50/p95 query latency and `EXPLAIN ANALYZE` plans on staging after applying migrations `013`–`017`.

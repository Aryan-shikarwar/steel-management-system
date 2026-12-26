# SteelCore ERP — Asset Optimization & Visual Audit Report

**Date:** 2026-12-26  
**Scope:** Full audit of `public/images/`, visual authenticity review of all 15 raster assets, optimization of oversized files, technical cross-section SVG schematics, and live Playwright wire-size measurement.  
**Originals Backup:** Preserved outside `public/images/` in `/Users/aryan/.gemini/antigravity/brain/56762ca2-4f5c-4c24-ad72-889ceac370cf/scratch/original-images-backup/`.

---

## 1. Directory Size & Optimization Summary

| Metric | Before | After | Change |
| :--- | :--- | :--- | :--- |
| **`public/images/` Total Size** | **`5.2 MB`** | **`3.3 MB`** | **−36.5% (−1.9 MB)** |
| **Largest Single Asset** | `window-sections.png` (**`1,388 KB`**) | `window-sections.jpg` (**`444 KB`**) | **−68.0%** |
| **Total Assets** | 15 rasters + 15 SVG fallbacks = 30 files | 15 rasters + 15 SVG fallbacks = 30 files | Unchanged count |
| **Unreferenced Rasters** | 0 | 0 | All 15 referenced |
| **GPS EXIF Metadata Hits** | 0 | 0 | **Clean** (`sips -g allxml` scan across all 15 rasters) |
| **`/images/` Refs Inside Admin** | 0 | 0 | No unrelated photos inside admin tables/forms |

> **Why no AVIF/WebP files committed to `public/images/`:** CLI encoders (`cwebp`, `avifenc`, `magick`, `sharp`) are not installed locally. Resizing and JPEG re-encoding were performed with macOS `/usr/bin/sips` while **Next.js Image Optimization (`images.formats: ["image/avif", "image/webp"]`)** dynamically serves AVIF/WebP with responsive `deviceSizes` (`360`–`1920`).

### Per-File Disk Optimization Table

| File | Original Size | Original `W×H` | New Size | Action Taken |
| :--- | :--- | :--- | :--- | :--- |
| `products/window-sections.png` → `.jpg` | `1,388 KB` | `1070×960` | **`444 KB`** | Converted PNG → baseline JPEG (q82); updated 2 refs in [lib/data/products.ts](file:///Users/aryan/steel-management-system/lib/data/products.ts) |
| `products/pipes.jpg` | `384 KB` | `1600×900` | **`232 KB`** | Resized max `1200px` (q80) |
| `products/flats.jpg` | `496 KB` | `1400×1050` | **`372 KB`** | Resized max `1200px` (q80) |
| `products/square-rods.jpg` | `344 KB` | `1400×912` | **`236 KB`** | Resized max `1200px` (q80) |
| `products/angles.jpg` | `372 KB` | `1600×1084` | **`232 KB`** | Resized max `1200px` (q80) — *still flagged for owner photo swap* |
| `general/services-retail.jpg` | `400 KB` | `1400×933` | **`288 KB`** | Resized max `1200px` (q80) |
| `general/services-wholesale.jpg` | `428 KB` | `1400×1050` | **`336 KB`** | Resized max `1200px` (q80) |
| `general/services-bulk.jpg` | `252 KB` | `1400×1050` | **`196 KB`** | Resized max `1200px` (q80) |
| `general/stockyard.jpg` | `476 KB` | `1600×1162` | **`272 KB`** | Resized max `1200px` (q80) |
| `hero/warehouse-hero.jpg` | `96 KB` | `640×480` | `96 KB` | Kept untouched (already compact; HD replacement recommended) |
| `products/channels.jpg` | `44 KB` | `800×418` | `44 KB` | Kept untouched (*flagged for owner photo swap*) |
| `products/gp-sheets.jpg` | `64 KB` | `480×640` | `64 KB` | Kept untouched (*flagged for owner photo swap*) |
| `products/hex-rods.jpg` | `132 KB` | `675×1200` | `132 KB` | Kept untouched (clean scale-bar photo) |
| `products/hr-cr-sheets.jpg` | `52 KB` | `471×483` | `52 KB` | Kept untouched (sharp coil stack; HD replacement recommended) |
| `products/round-bars.jpg` | `352 KB` | `900×1200` | `352 KB` | Kept untouched (authentic rack photo) |

---

## 2. Visual Authenticity & Subject-Match Audit

Every raster file was visually inspected. **No AI-generated or fictional SteelCore facility photos were created.**

### Approved Authentic Industrial Photos
| Asset | Subject Observed | Notes |
| :--- | :--- | :--- |
| `hero/warehouse-hero.jpg` | Outdoor steel yard with overhead gantry crane & stacked beams | Strong composition; modest `640×480` resolution (replace with ≥`1600px` licensed photo when supplied) |
| `products/pipes.jpg` | Stacked large-diameter steel pipes on timber dunnage | Authentic; accurate category match |
| `products/round-bars.jpg` | Stamped solid round steel bars racked indoors | Authentic; accurate match |
| `products/square-rods.jpg` | Machined solid square & round steel bar ends | Crisp industrial material texture |
| `products/hex-rods.jpg` | Solid hexagonal bars next to 1 cm measurement scale | Authentic technical photography |
| `products/hr-cr-sheets.jpg` | Cold-rolled steel coils in warehouse rows | Authentic; modest `471×483` resolution |
| `general/services-wholesale.jpg` | Strapped coil on flatbed marked `354.5 kg / 350 kg` | Excellent real weighment/dispatch authenticity |
| `general/services-bulk.jpg` | Heavy industrial overhead gantry crane | Clean industrial reference |
| `products/flats.jpg` | Stacked heavy painted-end square/rectangular steel bars | Authentic steel yard stock, though visually closer to square billets than thin flat strip |
| `general/services-retail.jpg` | Red flatbed truck carrying structural steel | Authentic dispatch scene, but carries third-party *"Chatham Steel"* door branding — verify licensing/replace before commercial release |

### Flagged Misaligned Assets (Owner-Supplied Replacement Required)
| Asset | Actual Image Content | Why It Must Be Replaced |
| :--- | :--- | :--- |
| **`products/angles.jpg`** | London Underground station ceiling (`EAST LONDON LINE: PLATFORM 2: SOUTH`) | Does **not** show stacked MS equal/unequal angle sections |
| **`products/channels.jpg`** | Painted orange ceiling I-beam beside wood joists | Shows residential/basement I-beam, **not** stacked ISMC channels |
| **`products/gp-sheets.jpg`** | Rusty corrugated backyard fence | Shows weathered/corroded fencing, **not** new hot-dip galvanized plain sheets |
| **`products/window-sections.jpg`** | Scanned B&W halftone print of brazing a window | Low editorial fidelity compared to clean modern product photography |

> **Recommended replacement set (licensed or owner-supplied):** (1) stacked MS angles bundle, (2) stacked ISMC channels bundle, (3) bright hot-dip galvanized plain sheet stack/coil, (4) clean steel casement/F7D window profile end-cut, (5) `≥1600px` warehouse hero, (6) `≥1200px` cold-rolled coil photo, and (7) unbranded flatbed steel dispatch truck.

---

## 3. Clean Technical Cross-Section Diagrams (SVG)

Added [components/tools/steel-profile-diagram.tsx](file:///Users/aryan/steel-management-system/components/tools/steel-profile-diagram.tsx) and wired it into [components/tools/steel-calculator-client.tsx](file:///Users/aryan/steel-management-system/components/tools/steel-calculator-client.tsx).

- Covers all **13 calculator profiles**: `round_bar`, `square_bar`, `flat_bar`, `angle`, `channel`, `i_beam`, `t_section`, `shs`, `rhs`, `circular_pipe`, `tmt_rebar`, `sheet_plate`, `chequered_plate`.
- Updates live with entered millimetre dimensions (`s (mm) = 50`, `t = 2.5`, `OD`, `A`, `B`, `h`, `b`, `tf`, `tw`, `w`, `L`).
- Clearly labeled **`CROSS-SECTION SCHEMATIC (NOT TO SCALE)`** — used strictly as an engineering reference alongside the weight formula, **never** as a substitute for product photographs.
- Zero extra KB of image requests (inline vector SVG, crisp at all DPIs).
- Visually verified via screenshot (`calculator-diagram-preview.png`).

---

## 4. Measured Live Wire Sizes (Playwright + `next start`, `1440×900`)

Measured actual HTTP response payloads and DOM dimensions against the production Next.js build:

| Route | `<img>` Count | Loading Mode | Format Served | Total Wire Bytes | Detail |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **`/` (Homepage)** | `1` | `eager` (`loading=auto`) | **`image/avif`** | **`14.6 KB`** | `warehouse-hero.jpg` `w=480` → `nat=475×356`, `ren=339×260` |
| **`/services`** | `3` | `lazy` | **`image/avif`** | **`58.6 KB`** | `23.8 KB` + `23.4 KB` + `11.4 KB` (`w=480`, `ren=586×318` — see note below) |
| **`/products`** | `10` | `lazy` | **`image/avif`** | **`160.5 KB`** (9/10 settled in 800ms) | Individual AVIFs `6.5 KB`–`36.2 KB` (`nat=475px` wide, `ren=390×243`). `window-sections.jpg` was still completing cold AVIF transcoding within the 800ms window (verified valid `1070×960` baseline JPEG on disk). |
| **`/calculator`** | `0` | — | inline SVG | **`0.0 KB` raster** | 1 live dimensional cross-section `<svg role="img">` |

### Performance Follow-Ups Identified
1. **Install `sharp` in production/self-hosted builds:** Without `sharp`, Next.js uses WASM/slower cold AVIF encoding (visible in the 800ms wait on `/products`). Installing `sharp` dramatically speeds up first-hit image optimization.
2. **Tune `sizes` on `/services`:** Those 3 images render at `586px` wide on `1440px` desktop (`6/12` cols), while the default `IndustrialImage` `sizes` prop selected `w=480`. Passing `sizes="(max-width: 1024px) 100vw, 50vw"` delivers sharper `1:1` desktop resolution.
3. **Prevent excessive aspect-ratio crop on portrait product photos:** `hex-rods.jpg` (`675×1200`) and `round-bars.jpg` (`900×1200`) are portrait assets rendered inside `390×243` landscape card slots (`object-cover`); replacing or cropping to `16:10` / `4:3` improves framing.
4. **Admin preview visuals:** `app/admin/` and `components/admin/` contain zero decorative industrial photos. For the public showcase `ProductPreview`, replace live-coded HTML specimens with real captured Playwright PNG screenshots once a seeded staging demo database is available.

---

## 5. Verification Gates

| Gate | Result |
| :--- | :--- |
| **`npm run lint`** | **PASS** — 0 warnings, 0 errors |
| **`npm run typecheck`** | **PASS** — `tsc --noEmit` exit `0` |
| **`npm test`** | **PASS** — `95 pass / 0 fail / 2 skipped` (`310ms`; 2 live DB suites require staging creds) |
| **`npm run build`** | **PASS** — `54/54` static/SSG pages compiled cleanly (`/calculator` `7.08 kB` / `106 kB` First Load JS; shared `87.3 kB`) |
| **Image Integrity & GPS Scan** | **PASS** — `window-sections.jpg` valid baseline `1070×960` JPEG; **0** GPS metadata hits across all 15 rasters |

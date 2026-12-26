# SteelCore — Industrial Media & Asset Optimization Report

**Date:** 2026-12-25  
**Scope:** Full audit of `public/images/`, SHA-256 duplicate scan, unused fallback remediation, resizing/compression without damaging natural metal textures, GPS/EXIF metadata stripping, lazy-loading & LCP treatment, and asset budget reporting.

---

## 1. Executive Summary

| Metric | Before | After | Change |
|---|---:|---:|---:|
| **Total `public/images/` footprint** | **42.0 MB** | **5.2 MB** | **−36.8 MB (−87.6%)** |
| **Raster photo files** | 15 (14 JPG + 1 PNG) | 15 (14 JPG + 1 PNG) | Preserved all subjects |
| **Exact SHA-256 duplicate files** | 0 | 0 | None found |
| **Unused `.svg` fallback files** | **13 / 15 unused** | **0 / 15 unused** | Fixed circular self-fallbacks |
| **JPEGs stripped of EXIF/GPS/IPTC/COM** | 0 / 14 | **14 / 14** | **85,929 bytes** metadata removed |
| **Originals preserved safely** | — | Outside repo (`scratch/original-images-backup/`) | Zero git bloat |

> **Tooling Honesty Note:** `cwebp`, `avifenc`, `magick`, `exiftool`, `ffmpeg`, Python `Pillow`, and Node `sharp` are **NOT installed** in this environment; macOS native `sips` + a pure-Python JPEG binary marker stripper (removes `APP1`/EXIF/GPS/XMP, `APP13`/IPTC, `COM` while keeping `APP0`/JFIF and `APP2`/ICC color profile) were used with zero new npm dependencies. Converting the remaining **1.4 MB `window-sections.png`** (alpha PNG) and JPEGs to **WebP/AVIF** on a machine with `sharp` or `cwebp` will bring the total below the **< 2.0 MB** target budget.

---

## 2. Per-Asset Optimization Table

| Asset | Original Size | Original Dims | Optimized Size | Metadata Stripped | Notes |
|---|---:|---:|---:|---:|---|
| `products/angles.jpg` | **11.0 MB** | 5523 × 3744 | **369 KB** | 4,845 B | Max 1600px, q78 |
| `products/pipes.jpg` | **6.1 MB** | 4032 × 2268 | **384 KB** | 720 B | Max 1600px, q78 |
| `general/stockyard.jpg` | **5.5 MB** | 7019 × 5100 | **475 KB** | 176 B | Max 1600px, q78 |
| `products/flats.jpg` | **4.3 MB** | 3488 × 2616 | **494 KB** | 818 B | Max 1400px, q78 |
| `general/services-retail.jpg` | **3.7 MB** | 3888 × 2592 | **398 KB** | 3,444 B | Max 1400px, q78 |
| `general/services-wholesale.jpg` | **2.9 MB** | 4000 × 3000 | **426 KB** | 1,098 B | Max 1400px, q78 (EXIF/GPS removed) |
| `products/round-bars.jpg` | **2.8 MB** | 2736 × 3648 | **350 KB** | 3,650 B | Max 1200px, q78 |
| `general/services-bulk.jpg` | **2.4 MB** | 4096 × 3072 | **249 KB** | 714 B | Max 1400px, q78 |
| `products/window-sections.png` | **1.4 MB** | 1070 × 960 | **1.4 MB** | — | Alpha PNG preserved untouched to avoid damaging cutout; convert to lossless/alpha WebP via `sharp`/`cwebp` next |
| `products/hex-rods.jpg` | **765 KB** | 1080 × 1920 | **132 KB** | 3,177 B | Max 1200px, q78 |
| `products/square-rods.jpg` | **412 KB** | 3008 × 1960 | **341 KB** | 272 B | Max 1400px, q78 |
| `hero/warehouse-hero.jpg` | **99 KB** | 640 × 480 | **92 KB** | 7,129 B | Not upscaled; metadata stripped |
| `products/gp-sheets.jpg` | **83 KB** | 480 × 640 | **63 KB** | 19,886 B | Not upscaled; metadata stripped |
| `products/channels.jpg` | **80 KB** | 800 × 418 | **40 KB** | 39,999 B | Not upscaled; metadata stripped |
| `products/hr-cr-sheets.jpg` | **49 KB** | 471 × 483 | **49 KB** | 0 B | Already clean & compact |

---

## 3. Code & Treatment Fixes Applied
1. **Eliminated Circular Self-Fallbacks:** Fixed `fallbackImage` / `fallbackSrc` across [lib/data/products.ts](file:///Users/aryan/steel-management-system/lib/data/products.ts), [app/services/page.tsx](file:///Users/aryan/steel-management-system/app/services/page.tsx), and [components/home/about-section.tsx](file:///Users/aryan/steel-management-system/components/home/about-section.tsx) so all **15** `.svg` technical fallbacks actually activate if a raster photo fails to load.
2. **Lazy Loading & Async Decoding:** Updated [components/ui/industrial-image.tsx](file:///Users/aryan/steel-management-system/components/ui/industrial-image.tsx) to default to `loading="lazy"` and `decoding="async"`, removed artificial gradient overlay defaults and hardcoded depot text, and aligned surfaces to Warm Mineral / Cast-Iron tokens (`bg-mineral-deep` / `bg-basalt`).
3. **Hero LCP Priority:** Configured `loading="eager"` and `fetchPriority="high"` on the hero stockyard photograph in [components/home/hero.tsx](file:///Users/aryan/steel-management-system/components/home/hero.tsx) with a descriptive `alt` attribute (`Structural steel warehouse stockyard with stacked sections`).
4. **Zero AI-Generated Photos / Fictional Facility Claims:** Zero new synthetic photos introduced; existing photographic assets were preserved with natural industrial lighting & textures (zero HDR/filter manipulation).
5. **Layout Shift Prevention:** All image slots render inside explicit CSS `aspect-[4/3]` / `aspect-[16/10]` containers to prevent CLS.

---

## 4. Recommended Next Steps (Once WebP/AVIF & Real Photos Available)
1. **Recommended Asset Budget:** Target **< 2.0 MB** total `public/images/` (≤ 150 KB per product card, ≤ 220 KB hero).
2. **Convert to WebP/AVIF:** Convert `window-sections.png` (1.4 MB → ~90 KB alpha WebP) and generate responsive `640w` / `1200w` / `1600w` WebP/AVIF variants via `sharp` or `cwebp` on a CI machine.
3. **Real Photography Shoot List:** Replace low-res source files (`warehouse-hero.jpg` 640×480, `hr-cr-sheets.jpg` 471×483, `gp-sheets.jpg` 480×640) with licensed/owned ≥1600px photographs of actual steel coils, MS angles, SHS/RHS racks, weighbridge ticket operations, caliper inspection, forklift loading, and truck dispatch.
4. **Live Verification Pending:** Confirm visual clarity, `LCP`, and `CLS` in a real browser / Lighthouse CI runner (not available locally in this environment).

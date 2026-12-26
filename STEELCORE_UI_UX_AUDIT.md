# SteelCore ERP — UI/UX, Accessibility, Assets & Performance Audit

**Audit Date:** 2026-12-25 (Strictly Read-Only)  
**Source HEAD:** `main` @ `6d9f5fa`  
**Live Browser Note:** Chrome DevTools remote debugging was unavailable (`DevToolsActivePort` ENOENT), so visual inspection relied on complete source/CSS/Tailwind/asset analysis plus live HTML/header inspection via `curl`.

---

## 1. Typography, Color Contrast & Styling Bugs

### Typography
- **Web Font Not Loaded (`tailwind.config.ts:30-39`, `app/layout.tsx`):** `Inter` is declared first in `fontFamily.sans`, yet neither `next/font/google` nor any `@font-face` loads it — silently falls back to system fonts.

### WCAG 2.1 Contrast Failures (Mathematically Computed)
| Foreground / Background | Ratio | WCAG AA (4.5:1) | Affected Locations |
|---|---:|---|---|
| `steel-yellow` `#F5B82E` on `white` `#FFFFFF` | **1.78:1** | FAIL | Icons in `components/home/about-section.tsx:65,76` |
| `white` `#FFFFFF` on `#25D366` | **1.98:1** | FAIL | `components/layout/whatsapp-float.tsx:18` |
| `slate-400` `#94A3B8` on `white` `#FFFFFF` | **2.56:1** | FAIL | `components/home/why-choose-us.tsx:94` |
| `amber-600` `#D97706` on `steel-off-white` `#F5F5F0` | **2.91:1** | FAIL | Accent/label tags |
| `amber-600` `#D97706` on `white` `#FFFFFF` | **3.19:1** | FAIL (small text) | `about/page.tsx:58`, `products/[slug]/page.tsx:120`, `category-grid.tsx`, `why-choose-us.tsx:57`, `contact-section.tsx:11` |
| `white` `#FFFFFF` on `emerald-600` `#059669` | **3.77:1** | FAIL (small text) | `product-card.tsx:123`, `products/[slug]/page.tsx:188`, `quote-form.tsx:128` |
| `slate-500` `#64748B` on `steel-off-white` `#F5F5F0` | **4.35:1** | FAIL | `products/[slug]/page.tsx:161,231`, `product-card.tsx:86,92`, `contact-section.tsx`, `product-catalog-view.tsx` |

### Invalid Tailwind v3 Classes & Layout Bugs
- `components/ui/button.tsx:43` — **`h-13`** does not exist in Tailwind v3 (`size="lg"` has no height).
- `components/home/contact-section.tsx:55,78` — **`py-0.2`** does not exist.
- `app/services/page.tsx:96` — **`lg:flex-row-reverse`** applied to a CSS `grid` container (no-op).
- `components/home/category-grid.tsx:35` — `lg:grid-cols-3` for 10 items creates an **orphan 10th card** at 1024–1279px.
- `components/layout/navbar.tsx:142,145` — raw emojis (`📍`, `📞`) instead of Lucide icons.
- `components/layout/whatsapp-float.tsx:21` — label only revealed on `:hover` (unreachable on touch).
- **Duplicate `<title>` suffix (`app/layout.tsx:9`):** Verified LIVE on `/products`: `<title>Products Catalog | SteelCore Industrial Systems | SteelCore Industrial Systems</title>`. Affects `/about`, `/products`, `/products/[slug]`, `/services`, `/contact`.

---

## 2. Accessibility Findings (WCAG 2.1)

- **Invalid Interactive Nesting (`<a><button>` / `<Link><Button>`):** Dual tab stops across `about/page.tsx:148-153`, `products/[slug]/page.tsx:180-204`, `services/page.tsx:76-81,127-136,180-185`, `contact-form.tsx:71-76`, `hero.tsx:64-72`, `about-section.tsx:96-101`, `services-section.tsx:106-115`, `quotation-cta.tsx:62-75`.
- **Modal Accessibility (`components/ui/modal.tsx`):** No focus trap, no initial/return focus management, missing `aria-labelledby`/`aria-describedby`, close button lacks `type="button"`, resets `document.body.style.overflow = "unset"` unconditionally.
- **Duplicate Form DOM IDs (`components/ui/input.tsx`, `select.tsx`, `textarea.tsx`):** IDs generated from label text cause collisions when `ContactForm` and `QuoteForm` modal coexist. Missing `aria-invalid` / `aria-describedby`. Use `React.useId()`.
- **Unlabeled Search & Controls:**
  - `components/products/product-catalog-view.tsx:50-56` — search input lacks `<label>` / `aria-label`.
  - `app/admin/layout.tsx:136` — mobile drawer `<X />` close button lacks `aria-label`.
  - `app/admin/login/page.tsx:168` — password toggle uses `tabIndex={-1}` (not keyboard reachable).
  - Multiple admin `<label>`/`<select>` pairs lack `htmlFor`/`id` bindings.
- **Heading Hierarchy Skips:** `h2 -> h4` in `app/about/page.tsx:62->75` and `components/home/about-section.tsx:48->67,78`.
- **Missing Skip Link:** No skip-to-content link or `id="main-content"` in `public-shell.tsx`.
- **Non-interactive Click Target:** `app/admin/login/page.tsx:187` (`<span className="cursor-pointer">Self-service reset</span>`).

---

## 3. Admin Responsive, Print & State UX Issues

- **Broken Print Layout (`app/admin/layout.tsx` + `app/admin/billing/[id]/print/page.tsx`):** Layout only hides sidebar for `/admin/login` and lacks `print:hidden` / `print:p-0`, so the ERP sidebar and top bar print onto customer invoices! Also `print/page.tsx` always prints CGST/SGST (never IGST), hardcodes bank/UPI details, and always links Back to `/admin/billing/payments`.
- **Mobile Admin Drawer (`app/admin/layout.tsx:112-119`):** No dimmed backdrop overlay and no Escape-key dismissal.
- **Native Browser Popups:** Blocking `window.confirm()` / `alert()` used in `billing/page.tsx:167`, `inventory/products/page.tsx:110,121,165-181`, and `inventory/products/[id]/page.tsx:178` instead of `<Modal>`.
- **Loading / Empty / Error States:**
  - Unused `loading` state in `admin/page.tsx:34` and `inventory/movements/page.tsx:25`.
  - Infinite loading screen on missing product ID in `inventory/products/[id]/page.tsx:322`.
  - Most admin pages log errors to `console.error` only (no user-facing error banner or retry button).
  - Truncated table cells (`admin/page.tsx:241`, `suppliers/page.tsx:236`) hide text without `title` tooltips.
- **Form UX Bugs:**
  - `contact-form.tsx` / `quote-form.tsx`: missing `noValidate`, weak phone regex accepts `"--------"`, `"Submit Another Inquiry"` closes modal without resetting form (`quote-form.tsx:134-138`), misleading numeric placeholder `"e.g. 540 or 78/kg"`.
  - `billing/new/page.tsx`: stays editable after creation success (duplicate-submit hazard).
  - `customers/page.tsx` & `suppliers/page.tsx`: `setTimeout(1000)` modal close allows double submit after `finally { setSaving(false) }`.
- **Dead / Misleading UI:**
  - `login/page.tsx:178-189` (dead Remember checkbox & Self-service reset).
  - `storage/page.tsx:552,562,1249` (misleading backup text & hardcoded `"Verified Restorable"`).
  - `products/new/page.tsx:124` (mentions manual URL input that doesn't exist).
  - `billing/page.tsx:61` (`whatsAppNotice` never cleared when switching inspected invoice).

---

## 4. Public Asset & Image Performance Audit (`public/images/` — **42 MB Total!**)

All 15 raster files are referenced via raw `<img>` (`components/ui/industrial-image.tsx:41`, no `loading="lazy"`, no `decoding="async"`, no `srcSet`/`sizes`, no `fetchPriority="high"`). `.eslintrc.json:4` disables `@next/next/no-img-element`. **14 of 15 `.svg` files are unused.**

| File | Size | Dimensions | Verified Issue |
|---|---:|---|---|
| `products/angles.jpg` | **11 MB** | 5523×3744 | Massively oversized; Canon 5D Mk II EXIF |
| `products/pipes.jpg` | **6.1 MB** | 4032×2268 | Massively oversized; Samsung SM-G965F EXIF |
| `general/stockyard.jpg` | **5.5 MB** | 7019×5100 | Massively oversized |
| `products/flats.jpg` | **4.3 MB** | 3488×2616 | Massively oversized; Fujifilm EXIF |
| `general/services-retail.jpg` | **3.7 MB** | 3888×2592 | Massively oversized; Canon EXIF |
| `general/services-wholesale.jpg` | **2.9 MB** | 4000×3000 | **Oversized + GPS-Data & Huawei EXIF leak!** |
| `products/round-bars.jpg` | **2.8 MB** | 2736×3648 | Oversized + portrait cropped in landscape |
| `general/services-bulk.jpg` | **2.4 MB** | 4096×3072 | Oversized; vivo V60e EXIF |
| `products/window-sections.png` | **1.4 MB** | 1070×960 | Uncompressed RGBA PNG for photo |
| `products/hex-rods.jpg` | 765 KB | 1080×1920 | 9:16 portrait cropped in landscape |
| `products/square-rods.jpg` | 412 KB | 3008×1960 | Oversized for card |
| `hero/warehouse-hero.jpg` | 99 KB | **640×480** | **Too low-res** for `h-[460px]` hero on Retina |
| `products/gp-sheets.jpg` | 83 KB | **480×640** | Low-res portrait cropped in landscape |
| `products/channels.jpg` | 80 KB | 800×418 | Wide crop; Canon 2006 EXIF |
| `products/hr-cr-sheets.jpg` | 49 KB | **471×483** | Low-res square cropped in landscape |
| 14/15 `*.svg` files | 1.7–5.6 KB | SVG | Dead unused assets (`pipes.svg` referenced once as default fallback) |

**Additional Image Bugs:** `lib/actions/public-catalog.ts:77-78` references **non-existent** `/images/products/placeholder-steel.jpg`. `lib/data/products.ts` sets `fallbackImage` identical to `image` (never uses `.svg`). `storage/page.tsx:1397` falls back to external `placehold.co`.

---

## 5. Three-Way Brand Consistency Audit

- **`ForgeFlow ERP`:** `package.json`, `README.md`, `lib/config/site.ts:2,7-9,13,63`, `app/layout.tsx:24`.
- **`SteelCore Industrial Systems`:** **Live Vercel deployment**, `app/about/page.tsx:22,51`, `app/products/page.tsx:7`, `components/home/about-section.tsx:55`, `components/home/why-choose-us.tsx:61`, `components/ui/demo-notice.tsx:13`, `components/ui/industrial-image.tsx:16`, `lib/config/site.ts:41-42`, `app/admin/**`, `lib/actions/settings.ts`, `lib/backup/*`, `lib/whatsapp/client.ts`, `scratch/test_phase5_*.mjs`.
- **`Sri Jenukal Steel & Hardware` (Laggere/Peenya):** 4 root migration markdown docs, SQL comments M06–M10, M12 `WHERE` clauses, and hardcoded codes `LAG-YARD-A` / `PEE-WH-C`.

---

## 6. SEO & Core Web Vitals Readiness
- **Missing:** `robots.ts` (live 404), `sitemap.ts` (live 404), `not-found.tsx`, `error.tsx`, `loading.tsx`, `favicon.ico`, `opengraph-image.*`, `metadataBase`, JSON-LD structured data.
- **LCP / CLS Risk:** Raw 42 MB images without `width`/`height` or `fetchPriority="high"`, cross-region SSR latency (`bom1::iad1`, ~7–20s on `/products`), `PublicShell` forcing layout + static catalog into client bundle, and middleware running `supabase.auth.getUser()` on every public page.

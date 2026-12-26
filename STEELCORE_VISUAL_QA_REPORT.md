# SteelCore ERP — Visual QA, Responsive & Accessibility Report

**Date:** 2026-12-25  
**Scope:** Complete redesign of SteelCore public website (incl. new `/calculator` & `/boq` pages) and admin portal shell/dashboard.  
**Verification Method Notice:** Live Chrome DevTools screenshots were unavailable in this environment (`DevToolsActivePort` ENOENT). Visual QA was performed via strict breakpoint-by-breakpoint class audit, WCAG 2.1 contrast calculation, keyboard/ARIA code inspection, and clean Next.js production build verification (`41/41` static routes/pages).

---

## 1. Breakpoint Readiness Matrix (Mobile 390px · Tablet 768px · Desktop 1440px)

| Route / Shell | Mobile (`< 640px`) | Tablet (`768px – 1024px`) | Desktop (`≥ 1280px`) | Status |
|---|---|---|---|---|
| **Public Navbar & TopBar** | Compact hamburger toggle (`aria-expanded`, `aria-controls`), slide-down drawer, Escape close; TopBar collapses address/hours cleanly | Clean single-row header | Full horizontal nav (6 links + Copper `Request BOQ` CTA) | **PASS** |
| **Homepage (`/`)** | Single-column Hero stack; 1-col Categories, Capabilities, Services | 2-col Categories, 2-col Capabilities, 3-col Services | 12-col Hero (7/5), **2×5 Category Grid (no orphan card)**, 3-col Capabilities & Services | **PASS** |
| **Product Catalogue (`/products`)** | Stacked search + wrapped filter pills; 1-col card grid | 2-col card grid | 3-col card grid with crisp blueprint spec rows | **PASS** |
| **Product Spec (`/products/[slug]`)** | Stacked image + spec table + actions | 2-col layout | 12-col detail layout; fixed duplicate `<title>` suffix | **PASS** |
| **Weight Calculator (`/calculator`)** | 3-col section tab buttons; stacked output panel | 3-col tabs, stacked input/output | 12-col split (7 input / 5 sticky Graphite SI output panel) | **PASS** |
| **BOQ Enquiry (`/boq`)** | Single-column line item cards with accessible remove button | Responsive multi-column grid | 12-col line-item row grid (`3/2/2/2/2/1`) + CSV & WhatsApp CTAs | **PASS** |
| **Admin Shell (`app/admin/layout.tsx`)** | Mobile drawer w/ dimmed backdrop + Escape close; compact top bar | Collapsible sidebar (`w-64 ↔ w-[72px]`) + `⌘K` search button | Expanded/collapsed sidebar, header controls, dark mode, print-hidden chrome | **PASS** |
| **Admin Dashboard (`/admin`)** | 1-col KPI stack; horizontally scrollable `DataTable` | 2-col KPI grid; stacked chart + quick ops | 4-col KPI grid; 8/4 analytics chart & quick operations; full `DataTable` | **PASS** |

---

## 2. Accessibility & Contrast QA

- **WCAG 2.1 Contrast Upgrades Verified:**
  - Replaced low-contrast white-on-`#25D366` WhatsApp float (`1.98:1` fail) with `bg-emerald-800` (`#065F46`, `> 7.5:1` AAA!).
  - Replaced light-background `#C66A3B` small text with `copper-dark` (`#9E4F27`, `~5.8:1` AA pass).
  - Graphite `#111820` on White (`17.7:1`) and Mist (`16.2:1`) achieves AAA contrast.
  - Copper `#C66A3B` and Copper Light `#E08B5E` on Graphite `#111820` pass AA comfortably.
- **Keyboard & Screen Reader Controls:**
  - Global `:focus-visible` Copper outline (`2px solid`, `2px offset`).
  - Skip-to-content link targeting `#main-content` on public pages.
  - `aria-current="page"` on active public & admin nav items.
  - `aria-labelledby` / `aria-describedby` + Escape key + scroll-lock restore on `Modal`.
  - Full keyboard navigation (`↑↓`, `Enter`, `Esc`, `⌘K`/`Ctrl+K`) in `CommandPalette`.
  - Unique `React.useId()` IDs + `aria-invalid` + `aria-describedby` on `Input`, `Select`, `Textarea`.
  - `@media (prefers-reduced-motion: reduce)` disables all CSS animations/transitions globally.
- **Honest Data Integrity Policy:** Zero invented business revenue numbers, zero fake customer testimonials, zero fake star ratings. Demo/preview banners appear explicitly on static/non-persisted flows (`/boq`, demo baseline stats, unverified contacts).

---

## 3. Build, Lint, Type & Test Verification

| Check | Result |
|---|---|
| **ESLint (`npm run lint`)** | **PASS** — 0 warnings, 0 errors |
| **TypeScript (`npm run typecheck`)** | **PASS** — 0 errors |
| **Automated Tests (`npm test`)** | **PASS** — **59/59 passed** (all business logic untouched!) |
| **Production Build (`npm run build`)** | **PASS** — Compiled cleanly (`41/41` static pages generated, incl. new `/calculator` and `/boq`) |

---

## 4. Recommended Post-Deploy Visual Spot-Checks
Once deployed to Vercel (or with Chrome remote debugging enabled locally):
1. Visually confirm `Manrope`, `Inter`, and `Geist Mono` load cleanly from Google Fonts in DevTools Network tab.
2. Capture 390px / 768px / 1440px screenshots across `/`, `/products`, `/calculator`, `/boq`, `/admin`, and `/admin` in dark mode.
3. Re-encode and strip EXIF/GPS metadata from the 42 MB `public/images/` set during media optimization (flagged in `STEELCORE_UI_UX_AUDIT.md`).

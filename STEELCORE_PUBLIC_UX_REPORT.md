# SteelCore ERP — Public Homepage Redesign & UX Report

**Date:** 2026-12-26  
**Route:** `/` ([app/page.tsx](file:///Users/aryan/steel-management-system/app/page.tsx))  
**Positioning:** SteelCore ERP — Steel Distribution & Operations Platform (demonstration build, zero fabricated metrics, zero testimonials, zero live warehouse claims).

---

## 1. 13-Section Editorial Architecture

Every section uses a distinct visual composition so the homepage never reads as a repeating feature-card grid:

| # | Section | Component | Layout Composition | Assets Used |
| :-: | :--- | :--- | :--- | :--- |
| **1** | **Hero** | [hero-showcase.tsx](file:///Users/aryan/steel-management-system/components/showcase/hero-showcase.tsx) | Split `6/6` editorial masthead + stacked visual plate (zero gradients) | `warehouse-hero.jpg` (eager, priority) + real `screen-demo.jpg` capture |
| **2** | **Product Introduction** | [product-intro.tsx](file:///Users/aryan/steel-management-system/components/showcase/product-intro.tsx) | Asymmetric `5/7` prose + 5-node horizontal ruled chain | Typographic / border-ruled |
| **3** | **Operational Workflow** | [workflow-story.tsx](file:///Users/aryan/steel-management-system/components/showcase/workflow-story.tsx) | Sticky `4`-col heading + `8`-col 7-stage ordered ledger | Typographic ruled list |
| **4** | **Inventory & Warehouses** | [module-spotlights.tsx](file:///Users/aryan/steel-management-system/components/showcase/module-spotlights.tsx) | Image-left (`6/6`) + `<dl>` specification rows | `pipes.jpg` (authentic dunnage stack) |
| **5** | **Procurement & Suppliers** | [module-spotlights.tsx](file:///Users/aryan/steel-management-system/components/showcase/module-spotlights.tsx) | Inverse Ink (`#252923`) split, text-left (`5/7`) + photo-right | `services-wholesale.jpg` (coil weighment) |
| **6** | **Steel Calculations** | [module-spotlights.tsx](file:///Users/aryan/steel-management-system/components/showcase/module-spotlights.tsx) | Paper surface, text-left (`5/7`) + real calculator screenshot | `screen-calculator.jpg` (with SVG schematic) |
| **7** | **Quotations & GST Billing** | [module-spotlights.tsx](file:///Users/aryan/steel-management-system/components/showcase/module-spotlights.tsx) | Warm Mineral, real BOQ screenshot left (`7/5`) + prose | `screen-boq.jpg` |
| **8** | **Traceability & Dispatch** | [module-spotlights.tsx](file:///Users/aryan/steel-management-system/components/showcase/module-spotlights.tsx) | Dual `5/7` split pairing bar-end photo + real tracker screenshot | `square-rods.jpg` + `screen-track.jpg` |
| **9** | **Actual Product Screenshots** | [product-preview.tsx](file:///Users/aryan/steel-management-system/components/showcase/product-preview.tsx) | Interactive `role="tablist"` gallery switching 5 genuine `1280×800` captures | `screen-demo.jpg`, `screen-calculator.jpg`, `screen-boq.jpg`, `screen-track.jpg`, `screen-admin-login.jpg` |
| **10** | **Technical Architecture** | [engineering-differentiators.tsx](file:///Users/aryan/steel-management-system/components/showcase/engineering-differentiators.tsx) | Inverse Ink ruled spec index (`MIGRATIONS 001–018`, `8 ROLES · RLS`, `BIGINT PAISE`) | Typographic ruled rows |
| **11** | **Interactive Tool Previews** | [interactive-tools.tsx](file:///Users/aryan/steel-management-system/components/showcase/interactive-tools.tsx) | 4 hairline-separated link cells (`/calculator`, `/boq`, `/products`, `/demo`) | Icons + typography |
| **12** | **Final Demo Invitation** | [final-cta.tsx](file:///Users/aryan/steel-management-system/components/showcase/final-cta.tsx) | Framed Paper `8/4` action band (`Open Demo`, `Run Weight Calculator`) | Typographic + CTAs |
| **13** | **Footer** | [footer.tsx](file:///Users/aryan/steel-management-system/components/layout/footer.tsx) | Dark Ink 4-column navigation, tools, and demo access footer | Updated `#capabilities` → `/#platform` |

---

## 2. Genuine Application Screenshots Captured

Captured directly from `next start` at `1280×800` via Playwright (`capture_app_screens.mjs`):

| File | Route | Disk Size | Notes |
| :--- | :--- | :--- | :--- |
| `public/images/screenshots/screen-demo.jpg` | `/demo` | `94.7 KB` | 10-step guided tour with fictional SKUs (`DM-*`) |
| `public/images/screenshots/screen-calculator.jpg` | `/calculator` | `82.2 KB` | Includes live SHS cross-section SVG schematic |
| `public/images/screenshots/screen-boq.jpg` | `/boq` | `87.0 KB` | Structured multi-line BOQ builder |
| `public/images/screenshots/screen-track.jpg` | `/track` | `33.9 KB` | Opaque Dispatch tracker (`TRK-XXXXXXXXXX`) |
| `public/images/screenshots/screen-admin-login.jpg` | `/admin/login` | `44.8 KB` | Staff Auth login screen |

> **Intentionally excluded from homepage:** `screen-products.jpg` was captured (`137.5 KB`) but withheld from `/` because `/products` currently displays the flagged `angles.jpg` and `channels.jpg` thumbnails awaiting owner replacement.

---

## 3. Navigation, Anchors & Floating Action Hygiene

- Removed the overlapping `<WhatsAppFloat />` component from [components/layout/public-shell.tsx](file:///Users/aryan/steel-management-system/components/layout/public-shell.tsx):
  - Eliminated the `390px` mobile overlap against the hero spec row (`"Paise"`).
  - Removed the placeholder external `wa.me/919000000000` link from every public page (keeping WhatsApp drafting strictly inside `/contact` and `/boq` with explicit template disclaimers).
- Updated [components/layout/footer.tsx](file:///Users/aryan/steel-management-system/components/layout/footer.tsx) anchor `/#capabilities` → `/#platform` (verified via `grep` that zero stale `#capabilities` anchors remain anywhere).
- Every primary/secondary CTA resolves to a valid live route or anchor: `#platform`, `/demo`, `/calculator`, `/boq`, `/products`, `/track`, `/admin`, `/admin/inventory`, `/admin/inventory/purchases`, `/admin/billing`, `/admin/login`, `/portal/login`.

---

## 4. Intentional Desktop vs. Mobile Responsiveness

- **Desktop (`1280×720` / `1440px`):** `6/6` split editorial hero fits headline, copy, both CTAs, spec strip, gantry photograph, AND real `/demo` screenshot inside the initial frame with crisp hairline borders.
- **Mobile (`390×844`):** Stacked vertically (`flex-col` full-width `h-12` CTAs for thumb reachability, tighter `2.55rem` display scale, `scroll-mt-16` on `#platform` anchor for sticky header clearance, zero horizontal overflow, zero floating FAB occlusion).

---

## 5. Verification Results (`2026-12-26`)

| Gate | Result |
| :--- | :--- |
| **`npm run lint`** | **PASS** — 0 warnings, 0 errors |
| **`npm run typecheck`** | **PASS** — `tsc --noEmit` exit `0` |
| **`npm test`** | **PASS** — `95 pass / 0 fail / 2 skipped` (`318ms`) |
| **`npm run build`** | **PASS** — `54/54` static/SSG pages compiled. **`/` bundle SHRUNK from `3.97 kB` (`113 kB` First Load) → `2.72 kB` (`111 kB` First Load JS)** |
| **`npm run test:e2e`** | **PASS** — **`12/12 passed`** (`11.0s`, desktop + mobile, zero console errors, zero horizontal overflow) |
| **Visual Inspection** | Inspected refreshed `desktop-chromium-home.png` and `mobile-chromium-home.png` — sharp typography, balanced split framing, real UI screenshot visible above the fold on desktop, clean full-width stacked mobile CTAs |

> **Follow-Up Recommendations:** (1) Replace the 4 flagged product category photos (`angles.jpg`, `channels.jpg`, `gp-sheets.jpg`, `window-sections.jpg`) before promoting `/products` screenshots onto `/`; (2) install `sharp` in production builds to speed cold AVIF encoding; (3) swap `screen-demo.jpg` for a seeded authenticated `/admin` dashboard capture once staging PostgreSQL is populated.

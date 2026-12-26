# SteelCore ERP — Master Visual Transformation Report

**Date:** 2026-12-26  
**Scope:** Typography, metallic material surface system, liquid-glass navigation bar, progressive motion, public showcase, admin shell, customer portal, and targeted visual/accessibility fixes.  
**Backend / Security Boundary:** Zero changes made to database schema, SQL migrations, RLS policies, authentication/RBAC logic, steel calculations, financial math, payment processing, inventory transactions, or server actions.  
**Recovery Snapshot:** Pre-transformation UI files archived at [ui-snapshot.tar.gz](file:///Users/aryan/.gemini/antigravity/brain/56762ca2-4f5c-4c24-ad72-889ceac370cf/scratch/pre-metallic-backup/ui-snapshot.tar.gz) (`95 KB`). No `git reset`, `git clean`, commit, push, or deployment was executed.

---

## 1. Typography System (`next/font/google`, zero render-blocking `@import`)

Updated in [app/layout.tsx](file:///Users/aryan/steel-management-system/app/layout.tsx) and [tailwind.config.ts](file:///Users/aryan/steel-management-system/tailwind.config.ts):

| Role | Font Family | Weights | CSS Variable | Verified Loaded in Browser |
|---|---|---|---|---|
| Display Headings (`h1`–`h3`) | **Barlow Condensed** | `500, 600, 700` | `--font-barlow-condensed` | `__Barlow_Condensed_b3679f` |
| Body / Navigation / UI | **Source Sans 3** | `400, 500, 600, 700` | `--font-source-sans-3` | `__Source_Sans_3_41e5b4` |
| Technical Numbers / SKUs / Codes | **IBM Plex Mono** (`tabular-nums`) | `400, 500, 600` | `--font-ibm-plex-mono` | `__IBM_Plex_Mono_214d7e` |

Responsive `clamp()` heading scale verified at `1440×900`:
- `display-xl`: `clamp(3.25rem, 5.2vw, 4.75rem)` (`52–76px`) — measured `/` `h1` = **`74.88px`**.
- `display-lg`: `clamp(2.375rem, 3.6vw, 3.25rem)` (`38–52px`) — measured `/architecture` `h1` = **`51.84px`**.
- `display-md`: `clamp(1.75rem, 2.5vw, 2.25rem)` (`28–36px`) — section headings across showcase modules.
- `editorial-sm`: `clamp(1.25rem, 1.8vw, 1.625rem)` (`20–26px`) — card and workflow step headings.

Headings across [components/showcase/](file:///Users/aryan/steel-management-system/components/showcase/hero-showcase.tsx) were shifted from heavy `font-bold` (`700`) to controlled `font-semibold` (`600`).

---

## 2. Metallic Material Palette & WCAG 2.1 Contrast Verification

Defined in [app/globals.css](file:///Users/aryan/steel-management-system/app/globals.css) and mapped cleanly across all legacy aliases (`mineral`, `paper`, `basalt`, `slag`, `pine`, `forest`, `oxide`, `concrete`, `graphite`, `steelblue`, `steel-*`). A repository grep confirmed **`0` legacy warm-mineral hex values** remain in `app/` or `components/`.

### Core Swatches & Exact Mathematical Contrast Checks

| Pair | Contrast Ratio | WCAG Status | Usage Decision |
|---|---:|---|---|
| `#252D31` on `#E9EDEF` (Mist) | **11.90:1** | AAA | Primary light-surface ink |
| `#252D31` on `#F6F8F9` (Light Industrial) | **13.16:1** | AAA | Primary card/table ink |
| `#F2F4F5` on `#20282D` (Gunmetal) | **13.57:1** | AAA | Primary dark-surface ink |
| `#CBD3D7` on `#20282D` (Gunmetal) | **9.86:1** | AAA | Secondary dark-surface ink |
| `#FFFFFF` on `#485963` (Steel) | **7.28:1** | AAA | Primary buttons & active sidebar |
| `#FFFFFF` on `#37464F` (Steel hover) | **9.76:1** | AAA | Primary button hover |
| `#657078` on `#F6F8F9` | **4.76:1** | AA | Secondary text on light cards |
| `#657078` on `#E9EDEF` (Mist) | `4.30:1` | AA Large only | Tightened to **`#525D64` (`5.73:1`)** on Mist |
| `#849099` on `#E9EDEF` (Mist) | `2.77:1` | Fails small text | Restricted to dark surfaces (**`4.58:1`** on Gunmetal) & hairlines |
| `#59656D` on `#E9EDEF` (Mist) | **5.08:1** | AA | Adjusted muted label token on light surfaces |
| `#FFFFFF` on `#B96D48` (Copper) | `3.93:1` | Fails small text | `#B96D48` kept for borders, rules, dots, focus rings |
| `#20282D` on `#B96D48` (Copper) | `3.81:1` | Fails small text | Filled copper buttons use **`#9A5534` (`5.64:1` white)** |
| `#8C4B2C` on `#E9EDEF` (Mist) | **5.64:1** | AA | Inline copper labels/links on light Mist |
| `#E09C79` on `#20282D` (Gunmetal) | **6.56:1** | AA+ | Inline copper accents on dark Gunmetal |

### 5 Lightweight CSS Metallic Surface Utilities (0 KB image weight)

Implemented in [app/globals.css](file:///Users/aryan/steel-management-system/app/globals.css):
1. **`.surface-brushed-steel`** — fine horizontal metallic grain + directional sheen (`#E4E8EB`).
2. **`.surface-gunmetal`** — deep charcoal metallic `#20282D` with radial directional illumination.
3. **`.surface-satin-silver`** — soft vertical steel-grey texture (`#DDE3E7`).
4. **`.surface-industrial-light`** — high-readability working surface (`#F4F6F7`).
5. **`.surface-tech-grid` / `.surface-tech-grid-dark`** — restrained engineering drafting grid used selectively in hero and calculation sections.

---

## 3. Liquid Glass Navigation Bar & Admin Shell

- **Public Desktop Floating Pill Navbar** ([components/layout/navbar.tsx](file:///Users/aryan/steel-management-system/components/layout/navbar.tsx)):
  - Computed verified style: `backdrop-filter: blur(18px) saturate(1.5)`, `background-color: rgba(246, 248, 249, 0.72)`, `border-radius: 9999px`, inner specular highlight + outer low-opacity border, solid `#F6F8F9` fallback inside `@supports not (backdrop-filter: blur(1px))`.
  - **Animated Sliding Active-Link Indicator**: measures `offsetLeft`/`offsetWidth` via `ResizeObserver` and moves smoothly on GPU `transform` — verified live: `/` (`translateX(4px), width: 79px`) → `/calculator` (`translateX(173px), width: 92px`).
  - **Compact Scrolled State**: smoothly transitions padding/height (`58px → 52px`) and glass opacity (`0.72 → 0.84`) while keeping outer `<header>` reservation fixed (`74px`) for zero CLS.
- **Mobile Liquid-Glass Drawer** (`360px`–`1023px`):
  - Initial visual check caught a real vertical-centering bug inside the `flex items-center` sticky header. Fixed by anchoring `#mobile-primary-nav` with `absolute top-[calc(100%+2px)] left-3 right-3` and `bg-[#F6F8F9]/92`.
  - Verified live on `390×844`: bbox `{ x: 12, y: 109, width: 366, height: 372 }`, closes on `Escape` and outside click, restores trigger focus.
- **Admin Shell** ([app/admin/layout.tsx](file:///Users/aryan/steel-management-system/app/admin/layout.tsx)):
  - Solid brushed-gunmetal sidebar (`.surface-gunmetal`, NOT glass for dense operator legibility) with `bg-steel` active row and copper left accent.
  - Translucent liquid-glass top bar (`.liquid-glass-topbar`, light & dark mode variants + solid fallback).

---

## 4. Key Files Updated & Opportunistic Fixes

- **Public Homepage & Spotlights:** [hero-showcase.tsx](file:///Users/aryan/steel-management-system/components/showcase/hero-showcase.tsx), [product-intro.tsx](file:///Users/aryan/steel-management-system/components/showcase/product-intro.tsx), [workflow-story.tsx](file:///Users/aryan/steel-management-system/components/showcase/workflow-story.tsx), [module-spotlights.tsx](file:///Users/aryan/steel-management-system/components/showcase/module-spotlights.tsx), [product-preview.tsx](file:///Users/aryan/steel-management-system/components/showcase/product-preview.tsx), [engineering-differentiators.tsx](file:///Users/aryan/steel-management-system/components/showcase/engineering-differentiators.tsx), [interactive-tools.tsx](file:///Users/aryan/steel-management-system/components/showcase/interactive-tools.tsx), [final-cta.tsx](file:///Users/aryan/steel-management-system/components/showcase/final-cta.tsx), [app/page.tsx](file:///Users/aryan/steel-management-system/app/page.tsx).
- **UI Primitives & Diagrams:** [button.tsx](file:///Users/aryan/steel-management-system/components/ui/button.tsx) (`#9A5534` AA+ copper button), [scroll-reveal.tsx](file:///Users/aryan/steel-management-system/components/ui/scroll-reveal.tsx), [steel-profile-diagram.tsx](file:///Users/aryan/steel-management-system/components/tools/steel-profile-diagram.tsx) (Gunmetal/Steel/Copper SVG schematic).
- **Auth & Customer Portal:** [app/admin/login/page.tsx](file:///Users/aryan/steel-management-system/app/admin/login/page.tsx), [app/portal/login/page.tsx](file:///Users/aryan/steel-management-system/app/portal/login/page.tsx) (centered with `min-h-[calc(100vh-106px)]`), [app/portal/page.tsx](file:///Users/aryan/steel-management-system/app/portal/page.tsx), [app/portal/invoices/[id]/page.tsx](file:///Users/aryan/steel-management-system/app/portal/invoices/[id]/page.tsx).
- **Architecture Page Fix (`VIS-05`):** Replaced literal markdown backticks in [app/architecture/page.tsx](file:///Users/aryan/steel-management-system/app/architecture/page.tsx) with semantic `<code>` elements.
- **Zero Console `503` Fix (`FUN-03`):** Added `prefetch={false}` on public links pointing to `/admin/**` and `/portal/**` across `navbar.tsx`, `top-bar.tsx`, `footer.tsx`, `module-spotlights.tsx`, `product-preview.tsx`, `interactive-tools.tsx`, `contact-form.tsx`, and `capabilities-section.tsx` — reduced console errors across the 72-check matrix from **`43 → 0`**.
- **Embedded App Screenshots Refreshed:** Re-captured all 6 real `1280×800` screenshots in [public/images/screenshots/](file:///Users/aryan/steel-management-system/public/images/screenshots/) (`516 KB` total) so the homepage displays the actual new Gunmetal/Barlow Condensed/Liquid Glass UI.

---

## 5. Before / After Screenshot Artifacts

- **Before (`final-audit-screenshots/`):** [home-1440.png](file:///Users/aryan/.gemini/antigravity/brain/56762ca2-4f5c-4c24-ad72-889ceac370cf/scratch/final-audit-screenshots/home-1440.png)
- **After (`after-metallic-screenshots/`):**
  - [home-1440.png](file:///Users/aryan/.gemini/antigravity/brain/56762ca2-4f5c-4c24-ad72-889ceac370cf/scratch/after-metallic-screenshots/home-1440.png)
  - [home-1440-scrolled.png](file:///Users/aryan/.gemini/antigravity/brain/56762ca2-4f5c-4c24-ad72-889ceac370cf/scratch/after-metallic-screenshots/home-1440-scrolled.png)
  - [home-768.png](file:///Users/aryan/.gemini/antigravity/brain/56762ca2-4f5c-4c24-ad72-889ceac370cf/scratch/after-metallic-screenshots/home-768.png)
  - [home-390-drawer-fixed.png](file:///Users/aryan/.gemini/antigravity/brain/56762ca2-4f5c-4c24-ad72-889ceac370cf/scratch/after-metallic-screenshots/home-390-drawer-fixed.png)
  - [calculator-1440.png](file:///Users/aryan/.gemini/antigravity/brain/56762ca2-4f5c-4c24-ad72-889ceac370cf/scratch/after-metallic-screenshots/calculator-1440.png)
  - [demo-1440.png](file:///Users/aryan/.gemini/antigravity/brain/56762ca2-4f5c-4c24-ad72-889ceac370cf/scratch/after-metallic-screenshots/demo-1440.png)
  - [architecture-1440.png](file:///Users/aryan/.gemini/antigravity/brain/56762ca2-4f5c-4c24-ad72-889ceac370cf/scratch/after-metallic-screenshots/architecture-1440.png)
  - [admin-login-1440.png](file:///Users/aryan/.gemini/antigravity/brain/56762ca2-4f5c-4c24-ad72-889ceac370cf/scratch/after-metallic-screenshots/admin-login-1440.png)
  - [portal-login-1440-fixed.png](file:///Users/aryan/.gemini/antigravity/brain/56762ca2-4f5c-4c24-ad72-889ceac370cf/scratch/after-metallic-screenshots/portal-login-1440-fixed.png)

## 6. Known Open Items (Unchanged by Visual Transformation)

- 4 legacy product photos flagged earlier (`angles.jpg`, `channels.jpg`, `gp-sheets.jpg`, `window-sections.jpg`) still require real licensed steel photography replacement (no AI imagery fabricated).
- Live production security hotfix worktree (`hotfix/emergency-admin-auth` @ `8083968`) and staging PostgreSQL migrations `013–018` remain separate pending deployment steps.

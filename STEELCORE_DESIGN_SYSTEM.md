# SteelCore ERP — Design System Specification

**Concept:** Industrial Modernism × Swiss Editorial Precision  
**Brand Personality:** Precise · Confident · Industrial · Modern · Technically Sophisticated · Human · Restrained · Trustworthy  
**Status:** Tokens, bundled fonts, core layout & UI primitives, and legacy surface alignment implemented and verified. Business logic unchanged.

---

## 1. Design Philosophy & Scope Separation

SteelCore ERP uses one cohesive design system across two deliberately different surface densities:

| Surface | Intent | Layout & Density | Accent Usage |
| :--- | :--- | :--- | :--- |
| **Marketing & Catalogue** (`/`, `/about`, `/services`, `/products`, `/contact`, `/demo`) | Editorial storytelling, material discovery, technical clarity | Asymmetrical 12-col grids (`EditorialGrid`), generous vertical rhythm (`py-16`–`py-24`), framed technical specimens, `1px` architectural rules | Oxide (`#B85C3C` / `#8E4126`) used sparingly for index kickers, active underlines, and key display emphasis |
| **Operational ERP & Portal** (`/admin/**`, `/portal/**`) | High-throughput reading, comparison, and auditable data entry | Tighter spacing (`max-w-[1440px]`), sharp `2px` radius, hairline borders (`#DCD9D0`), `IBM Plex Mono` `tabular-nums` right-aligned figures, restrained colour | Forest (`#354B40`) for primary actions; semantic status tokens only for state; Oxide reserved for focus rings and critical callouts |

### Anti-Slop Visual Rules (Enforced)
- **No** excessive gradients, neon/purple SaaS aesthetics, or glow/blur effects.
- **No** pill-button sprawl (`rounded-full` excluded from controls; canonical radii are `0px`, `1px`, `2px`, `4px`).
- **No** bloated card shadows (`elevation-1: none`; borders carry structure instead of drop shadows).
- **No** identical repeating icon-card grids across consecutive sections.
- **No** decorative KPI counters or invented business statistics.
- **Respect** `prefers-reduced-motion: reduce` globally in [app/globals.css](file:///Users/aryan/steel-management-system/app/globals.css).

---

## 2. Typography System (3 Families, Build-Time Bundled)

Loaded exclusively via `next/font/google` in [app/layout.tsx](file:///Users/aryan/steel-management-system/app/layout.tsx) — **zero** render-blocking `@import` URLs and **zero** runtime requests to Google Fonts servers in production.

| Role | Family | License | Weights Loaded | CSS Variable | Tailwind Class | `adjustFontFallback` |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **Display Headings** (`h1`–`h3`) | **Archivo** | SIL OFL 1.1 | `500`, `600`, `700` | `--font-archivo` | `font-heading` | `true` |
| **UI, Body & Navigation** | **IBM Plex Sans** | SIL OFL 1.1 | `400`, `500`, `600`, `700` | `--font-ibm-plex-sans` | `font-sans` | `true` |
| **Codes, Measurements & Numeric Data** | **IBM Plex Mono** | SIL OFL 1.1 | `400`, `500`, `600` | `--font-ibm-plex-mono` | `font-mono` | `true` |

> **Offline / Restricted Build Note:** `next/font/google` downloads and self-hosts the WOFF2 subsets at build time into `.next/static/media/`. Builds in air-gapped environments require network access once during `next build` or vendored local WOFF2 files via `next/font/local`.

### Modular Type Scale ([tailwind.config.ts](file:///Users/aryan/steel-management-system/tailwind.config.ts))
| Token / Element | Size | Line Height | Letter Spacing | Family / Weight |
| :--- | :--- | :--- | :--- | :--- |
| `display-xl` | `4rem` (64px) | `0.96` | `-0.025em` | Archivo `700` |
| `display-lg` | `3rem` (48px) | `1.0` | `-0.02em` | Archivo `700` |
| `display-md` | `2.125rem` (34px) | `1.08` | `-0.015em` | Archivo `600`–`700` |
| `editorial-sm` | `1.25rem` (20px) | `1.25` | `-0.005em` | Archivo / IBM Plex Sans `600` |
| Body default | `0.9375rem`–`1rem` | `1.55`–`1.6` | `normal` | IBM Plex Sans `400` |
| Dense ERP table / UI | `0.8125rem`–`0.875rem` | `1.4` | `normal` | IBM Plex Sans `400`–`500` |
| Technical codes / KPIs / SKUs | `0.6875rem`–`0.75rem` | `1.2` | `0.06em` (labels) | IBM Plex Mono `500` (`tabular-nums`) |

---

## 3. Colour Tokens & Verified WCAG Contrast

Defined in [app/globals.css](file:///Users/aryan/steel-management-system/app/globals.css) and mapped in [tailwind.config.ts](file:///Users/aryan/steel-management-system/tailwind.config.ts). Legacy alias families (`basalt`, `pine`, `mist`, `copper`, `graphite`, `steelblue`, `slag`, `steel`) resolve directly to these exact Industrial Modernism hex values so existing screens stay cohesive.

### Core Palette
| Token | Hex | CSS Variable | Purpose |
| :--- | :--- | :--- | :--- |
| **Warm Mineral** | `#F2F0E9` | `--surface-page` | Primary page canvas |
| **Paper** | `#FCFBF7` | `--surface-card` | Cards, panels, tables, form inputs, light header |
| **Ink** | `#252923` | `--text-primary` / `--surface-inverse` | Primary typography, high-contrast headers, secondary buttons |
| **Forest** | `#354B40` | `--surface-primary` | Primary CTA actions, brand monogram, confirmed brand anchor |
| **Oxide** | `#B85C3C` | `--accent-oxide` / `--focus-ring` | Focus rings, large display accents, active rule highlights |
| **Oxide Dark** | `#8E4126` | `--accent-oxide-text` | AA+ inline text accent on light surfaces |
| **Concrete** | `#DCD9D0` | `--border-subtle` | Hairline structural borders and dividers |
| **Concrete Strong** | `#BCB8AD` | `--border-strong` | Input hover states, strong table separators |
| **Ink Muted / Secondary** | `#565850` / `#6B6D65` | `--text-secondary` / `--text-muted` | Supporting prose, captions, empty-state metadata |

### Semantic Status Tokens (Light & Dark)
| Semantic Role | Text (Light) | BG (Light) | Border (Light) | Dark Mode Text / BG / Border |
| :--- | :--- | :--- | :--- | :--- |
| **Success** | `#2D5A43` | `#E8F0EB` | `#BDD1C4` | `#B8DAC7` / `#1F3328` / `#3B5C49` |
| **Warning** | `#7D5110` | `#F7EFE0` | `#DFC89A` | `#EED3A1` / `#362A15` / `#634E27` |
| **Error** | `#9E2F26` | `#F8E9E7` | `#E2B9B4` | `#F0B4AE` / `#391D1A` / `#733630` |
| **Info** | `#2B4C65` | `#E7EFF5` | `#B9CDD9` | `#BBD3E2` / `#1B2B36` / `#365063` |

### Measured WCAG 2.1 Contrast Ratios
Computed programmatically from exact sRGB luminance values:

| Pair | Ratio | Rating | Usage Guidance |
| :--- | :--- | :--- | :--- |
| Ink (`#252923`) on Mineral (`#F2F0E9`) | **12.97:1** | AAA | Body text & headings |
| Ink (`#252923`) on Paper (`#FCFBF7`) | **14.28:1** | AAA | Cards, tables, forms |
| Secondary (`#565850`) on Mineral (`#F2F0E9`) | **6.33:1** | AA+ | Supporting body copy |
| Muted (`#6B6D65`) on Mineral (`#F2F0E9`) | **4.60:1** | AA | Captions & metadata |
| Muted (`#6B6D65`) on Paper (`#FCFBF7`) | **5.07:1** | AA | Table headers & hints |
| Paper (`#FCFBF7`) on Forest (`#354B40`) | **9.09:1** | AAA | Primary CTAs |
| Paper (`#FCFBF7`) on Ink (`#252923`) | **14.28:1** | AAA | Inverse banners / badges |
| **Paper (`#FCFBF7`) on Oxide (`#B85C3C`)** | **4.38:1** | **AA Large only** | Use for large display text, borders, icons, focus rings — prefer `oxide-hover` (`#9F4C2F`, **5.71:1**) or `oxide-dark` (`#8E4126`, **6.91:1**) for small button/badge text |
| Oxide Dark (`#8E4126`) on Oxide Soft (`#F5E9E4`) | **6.02:1** | AA+ | Copper badges & inline tags |
| Oxide Dark (`#8E4126`) on Mineral (`#F2F0E9`) | **6.28:1** | AA+ | Inline eyebrow kickers |
| Status Success (`#2D5A43`) on `#E8F0EB` | **6.82:1** | AA+ | Alerts & badges |
| Status Warning (`#7D5110`) on `#F7EFE0` | **6.01:1** | AA+ | Notices & alerts |
| Status Error (`#9E2F26`) on `#F8E9E7` | **6.16:1** | AA+ | Validation & errors |
| Status Info (`#2B4C65`) on `#E7EFF5` | **7.77:1** | AAA | System info alerts |
| Dark Primary (`#F2F0E9`) on `#151714` | **15.81:1** | AAA | Dark mode text |
| Dark Secondary (`#C8C6BE`) on `#1D201B` | **9.63:1** | AAA | Dark mode supporting copy |
| Dark Oxide (`#D17B5D`) on `#1D201B` | **5.26:1** | AA | Dark mode accents |

---

## 4. Layout, Spacing, Grid & Elevation

- **Page Width Presets** ([components/ui/layout.tsx](file:///Users/aryan/steel-management-system/components/ui/layout.tsx) & CSS vars in `app/globals.css`):
  - `--container-marketing`: `1280px` (`max-w-7xl`)
  - `--container-editorial`: `1120px`
  - `--container-erp`: `1440px`
  - `--container-narrow`: `760px`
- **Horizontal Page Gutter:** `--space-page-x: 1.5rem` (responsive `px-4 sm:px-6 lg:px-8`).
- **Editorial Grid:** 12-column asymmetrical compositions (`EditorialGrid` variants: `asymmetric-7-5`, `asymmetric-8-4`, `asymmetric-5-7`, `halves`).
- **Border Radius:** `none` (`0px`), `xs` (`1px`), `sm` (`2px`, default for inputs/buttons/cards), `lg` (`4px` max).
- **Elevation:** Flat-by-default (`elevation-1: none`), outline emphasis (`elevation-2: 0 0 0 1px #252923`), floating panels (`elevation-3: 0 12px 28px -12px rgba(21, 23, 20, 0.24)`).
- **Keyboard Focus:** Global `2px solid var(--focus-ring)` (`#B85C3C`) with `2px` offset + `.skip-link` to `#main-content`.

---

## 5. Component Primitive Inventory (`components/ui/`)

All 17 primitives live in `components/ui/`. Eight new reusable primitives were added to complete the system without altering business logic:

| Primitive | File | Status | Key Accessibility & Design Details |
| :--- | :--- | :--- | :--- |
| **Alert** | [alert.tsx](file:///Users/aryan/steel-management-system/components/ui/alert.tsx) | **New** | `neutral`, `info`, `success`, `warning`, `error`; `role="alert"` on error, `role="status"` otherwise; left `2px` semantic bar |
| **Breadcrumbs** | [breadcrumb.tsx](file:///Users/aryan/steel-management-system/components/ui/breadcrumb.tsx) | **New** | `aria-label="Breadcrumb"`, `aria-current="page"` on terminal item |
| **Card** | [card.tsx](file:///Users/aryan/steel-management-system/components/ui/card.tsx) | **New** | `Card`, `CardHeader`, `CardTitle`, `CardContent`, `CardFooter`; Paper surface, hairline Concrete border |
| **Drawer** | [drawer.tsx](file:///Users/aryan/steel-management-system/components/ui/drawer.tsx) | **New** | Slide-over panel with `Escape` close, body scroll lock, focus restoration |
| **Layout** | [layout.tsx](file:///Users/aryan/steel-management-system/components/ui/layout.tsx) | **New** | `PageContainer`, `EditorialGrid`, `SectionRule` |
| **Menu** | [menu.tsx](file:///Users/aryan/steel-management-system/components/ui/menu.tsx) | **New** | `role="menu"`, outside-click dismiss, `Escape` close |
| **Tabs** | [tabs.tsx](file:///Users/aryan/steel-management-system/components/ui/tabs.tsx) | **New** | `role="tablist"`, keyboard arrow / `Home` / `End` navigation |
| **Tooltip** | [tooltip.tsx](file:///Users/aryan/steel-management-system/components/ui/tooltip.tsx) | **New** | Hover + keyboard focus accessible hint |
| **Badge** | [badge.tsx](file:///Users/aryan/steel-management-system/components/ui/badge.tsx) | Existing (tokenized) | `IBM Plex Mono` `10px` uppercase, `rounded-xs`, semantic variants |
| **Button** | [button.tsx](file:///Users/aryan/steel-management-system/components/ui/button.tsx) | Existing (tokenized) | `primary` (Forest), `secondary`/`navy` (Ink), `copper` (Oxide), `outline`, `ghost`, `danger`; loading spinner + `aria-busy` |
| **DemoNotice** | [demo-notice.tsx](file:///Users/aryan/steel-management-system/components/ui/demo-notice.tsx) | **Refactored** | Now wraps `Alert variant="warning"`, removing legacy `bg-amber-50` styling globally |
| **FeedbackStates** | [feedback-states.tsx](file:///Users/aryan/steel-management-system/components/ui/feedback-states.tsx) | Existing | Empty, loading, and error states |
| **IndustrialImage** | [industrial-image.tsx](file:///Users/aryan/steel-management-system/components/ui/industrial-image.tsx) | Existing | Next.js `<Image fill />` with AVIF/WebP and explicit dimensions |
| **Input** | [input.tsx](file:///Users/aryan/steel-management-system/components/ui/input.tsx) | Existing (tokenized) | Accessible `<label>`, `aria-invalid`, `aria-describedby` |
| **Modal** | [modal.tsx](file:///Users/aryan/steel-management-system/components/ui/modal.tsx) | Existing | Dialog surface |
| **Select** | [select.tsx](file:///Users/aryan/steel-management-system/components/ui/select.tsx) | Existing | Form select control |
| **Textarea** | [textarea.tsx](file:///Users/aryan/steel-management-system/components/ui/textarea.tsx) | Existing | Multi-line form input |

---

## 6. Brand Unity & Surface Cleanups Applied

- [lib/config/site.ts](file:///Users/aryan/steel-management-system/lib/config/site.ts): Unified legacy brand strings (`ForgeFlow ERP` / `FF` / `forgeflow-erp.example.com`) to **`SteelCore ERP`** / **`SC`** / **`https://steelcore-erp-two.vercel.app`**. Verified zero remaining `forgeflow` references in `app/`, `components/`, and `lib/config/`.
- [app/about/page.tsx](file:///Users/aryan/steel-management-system/app/about/page.tsx): Replaced legacy `steel-navy` / `steel-yellow` / `amber-*` / `slate-*` classes with canonical `bg-mineral`, `bg-paper`, `bg-ink`, `text-forest`, `text-oxide-text`, `border-concrete`, `font-heading`, and `font-mono`.
- [app/admin/login/page.tsx](file:///Users/aryan/steel-management-system/app/admin/login/page.tsx): Replaced `shadow-2xl`, `amber-50`, `red-50`, `emerald-50`, `slate-*`, and `steel-yellow` with Industrial Modernism Paper/Ink/Forest/Concrete tokens and semantic `Alert` primitives. Preserved live `requestPasswordResetAction` wiring (`Reset password` button) and all authentication/validation behavior unchanged.

---

## 7. Verification Results & Visual Spot-Check

All gates executed against the updated working tree on `2026-12-26`:

| Check | Command | Result |
| :--- | :--- | :--- |
| **ESLint** | `npm run lint` | **PASS** — `No ESLint warnings or errors` |
| **TypeScript** | `npm run typecheck` | **PASS** — `tsc --noEmit` exit `0` |
| **Unit / Security / Integrity Tests** | `npm test` | **PASS** — **`95 pass / 0 fail / 2 skipped`** (97 total, 17 suites, `343ms`; 2 live DB suites intentionally skipped locally without staging credentials) |
| **Production Build** | `npm run build` | **PASS** — **`54/54`** static/SSG routes compiled, `Archivo` / `IBM Plex Sans` / `IBM Plex Mono` bundled via `next/font/google`, shared First Load JS `87.3 kB`, Middleware `87.7 kB` |
| **Playwright E2E Browser Suite** | `npm run test:e2e` | **PASS** — **`12/12 passed`** (`5.0s`, desktop `1280×720` + mobile `390×844`, zero console errors, zero horizontal overflow) |

### Visual Spot-Check of Refreshed Screenshots
Inspected generated screenshots in `tests/e2e-browser/__screenshots__/`:
- `desktop-chromium-home.png`: Clean **`SC STEELCORE`** navbar, `Archivo` display headline in Ink + Oxide, Warm Mineral canvas, Paper UI specimen card, Forest CTA, zero gradients or glow.
- `desktop-chromium-admin-login.png`: Clean flat Ink header + Forest `SC` monogram, hairline Concrete border, semantic `Alert` callouts, crisp typography.
- `desktop-chromium-products.png`: Unified palette with `IBM Plex Mono` SKU/standard strips (`SC-SHS-50X50-20`, `IS 4923`).
- `mobile-chromium-home.png`: Crisp responsive hierarchy and zero horizontal overflow.

---

## 8. Known Follow-Ups (Outside This Token/Primitive Pass)
1. **`Button variant="copper"` contrast:** Currently `bg-oxide text-mineral-surface` (`4.38:1`). Consider switching small filled `copper` buttons to `bg-oxide-hover` (`#9F4C2F`, `5.71:1`) or `bg-oxide-dark` (`#8E4126`, `6.91:1`) for strict AA small-text compliance (`>= 4.5:1`).
2. **Floating WhatsApp FAB overlap on `390px` mobile:** In `mobile-chromium-home.png`, the bottom-right WhatsApp button slightly overlaps the trailing `"Paise"` label in the hero spec row when at initial scroll position.
3. **Product photography & legacy files:** `angles.jpg` still depicts ceiling beams rather than stacked MS angles, and legacy admin/table modules still contain unmigrated `slate-*` classes mapped via CSS/alias fallbacks — address during dedicated media and admin redesign passes.
4. **Live DB / Staging Checks:** Real PostgreSQL tests (`schema-alignment.db.test.ts`, `atomic-rpcs.db.test.ts`, `pgTAP`) and production `sharp` installation remain external release prerequisites documented in the release review reports.

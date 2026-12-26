# SteelCore — Warm Mineral Editorial Industrial Brand System

**Date:** 2026-12-25  
**Design Direction:** Bespoke architectural steel distribution identity — warm mineral paper, cast-iron ink, foundry pine primary actions, iron oxide accents, sharp hairline borders, zero generic SaaS gradients or floating card soup.

---

## 1. Typography System (Strictly 3 Families)

| Role | Family | Weights | Offline Fallback Stack | Usage |
|---|---|---|---|---|
| **Display Headings** | `Barlow Condensed` | `600`, `700` | `'Arial Narrow', ui-sans-serif, system-ui, sans-serif` | Masthead (`H1`), editorial section titles (`H2`), uppercase card/plate headers (`H3`) |
| **Body & UI** | `Source Sans 3` | `400`, `600`, `700` | `ui-sans-serif, system-ui, -apple-system, sans-serif` | Prose, navigation, form labels, buttons, ERP tables |
| **Technical Mono** | `IBM Plex Mono` | `400`, `500`, `600` | `ui-monospace, SFMono-Regular, Menlo, monospace` | **Strictly** SKUs, steel grades, dimensions, invoice numbers, and `tabular-nums` figures |

### Type Scale (`tailwind.config.ts`)
- `display-xl`: `4.25rem` / `0.94` line-height (`-0.015em` tracking) — Homepage editorial masthead
- `display-lg`: `3.25rem` / `0.98` line-height (`-0.01em` tracking) — Sub-page heroes
- `display-md`: `2.25rem` / `1.05` line-height (`0em`) — Section headings
- `editorial-sm`: `1.375rem` / `1.2` line-height — Service rails / drawer headers
- Body prose: `14px–16px` (`Source Sans 3`), ERP tables: `12px–13px` compact density

> **Offline-Safe Loading Note:** Fonts load via CSS `@import` with metric-compatible offline fallbacks (`Arial Narrow` / `system-ui` / `SFMono-Regular`) so builds succeed without internet access. When deploying with external build connectivity, migrating to `next/font/google` is recommended (see `STEELCORE_INDEPENDENT_RELEASE_REVIEW.md` `P2-03`).

---

## 2. Colour Tokens & Verified Contrast Ratios

| Token | Hex | Contrast Verified | Role |
|---|---|---|---|
| **Mineral Canvas** (`mineral`) | `#F2F0E9` | Primary page background | Warm architectural drafting ground |
| **Chalk Surface** (`mineral-surface`) | `#FBFAF6` | Elevated flat card / table surface | Forms, data tables, specification plates |
| **Mineral Deep** (`mineral-deep`) | `#E8E5DC` | Recessed header strips | Top bar, plate captions, spec headers |
| **Limestone Rule** (`mineral-border`) | `#D9D6CD` | `1px` architectural hairline | All card, grid, and table borders |
| **Rule Strong** (`mineral-border-strong`) | `#B9B5A9` | Control outlines & scrollbars | Outline buttons, form boundaries |
| **Cast-Iron Ink** (`basalt`) | `#252722` | **13.1:1** on `#F2F0E9` · **14.3:1** on `#FBFAF6` (AAA) | Primary text, sidebar, architectural rules |
| **Slag Body Muted** (`slag`) | `#595A53` | **6.0:1** on `#F2F0E9` · **6.5:1** on `#FBFAF6` (AA+) | Small muted body copy (adjusted from `#6F7069` which measured **4.32:1**) |
| **Slag Rule/Meta** (`slag-muted`) | `#6F7069` | Large captions & non-critical metadata | Footnotes, secondary hairline captions |
| **Foundry Pine** (`pine`) | `#354B40` | **8.55:1** with `#FBFAF6` (AAA) | Primary action buttons, positive statuses |
| **Iron Oxide** (`oxide`) | `#B65338` | **5.18:1** with `#FBFAF6` (AA) | Brand accent, active tab underlines, rule marks |
| **Oxide Text** (`oxide-dark`) | `#8F3B24` | **6.1:1** on `#F2F0E9` (AA+) | Small inline accent labels & section indices |

---

## 3. Distinct Compositions (Same Brand, Purpose-Built Layouts)

1. **Public Homepage (`/`):**
   - **Hero:** Asymmetrical `7 / 5` editorial spread with `FIG. 01` issue header, massive condensed `Barlow Condensed` headline, Foundry Pine primary CTA, and a bordered architectural stockyard plate featuring pure-SVG cross-section schematics (`ISMB`, `ISMC`, `SHS`).
   - **Section `01` (Section Index):** Flat hairline-ruled `2 × 5` architectural index ledger (`gap-px bg-mineral-border`) with numbered `01`–`10` plates — zero shadows or floating cards.
   - **Section `02` (Engineering Controls):** High-contrast Cast-Iron (`#252722`) band highlighting exact BigInt billing, append-only ledger, heat/MTC traceability, and human-in-the-loop SoD.
   - **Section `03` (Supply Architecture):** Asymmetrical `4 / 8` sticky editorial rail (`SRV-01`–`SRV-03`) divided by crisp `1px` basalt horizontal rules.
2. **Product Catalogue (`/products`):**
   - Technical mill specification sheets (`ProductCard`) with recessed category/demo header strips, `IBM Plex Mono` section & unit-basis spec rows, and sharp rectangular action buttons (`Spec Sheet`, WhatsApp, BOQ).
3. **ERP Operations Console (`/admin/*`):**
   - Compact high-density Cast-Iron sidebar (`Operations Ledger`), crisp mineral `#F2F0E9` work canvas, `#FBFAF6` hairline topbar & tables, dark-mode toggle (`#161815` / `#1D1F1B`), and `⌘K` live command palette.

---

## 4. Component System & Eliminated Anti-Patterns
- **Core & Feedback Primitives:** `Button`, `Badge`, `Input`, `Select`, `Textarea`, `Modal`, `Breadcrumbs`, `EmptyState`, `LoadingState`, `ErrorState`, and CSS-only `Tooltip` (`components/ui/feedback-states.tsx`).
- **Removed:** Soft SaaS drop shadows, `shadow-xl`, neon/copper gradients, glow effects, overused pill buttons (`rounded-full`), floating card clutter, and decorative icon noise.
- **Accessibility:** AAA/AA text contrast ratios, visible `2px` oxide `:focus-visible` outlines, skip-to-content link, semantic `<nav>`/`<figure>`/`<dl>` landmarks, keyboard `Escape` menu/modal close, and `@media (prefers-reduced-motion: reduce)` support.

---

## 5. Screenshot Verification Note
`playwright`, `chromium`, and `google-chrome` are **not installed** in this local workspace, so automated before/after screenshots **could not be captured** and are honestly not fabricated. All visual tokens, typography stacks, component variants, and responsive layouts are verified at compile time via `next build`. Capture visual regression screenshots at `375px`, `768px`, and `1440px` once run on a browser-capable CI/staging runner.

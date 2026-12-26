# SteelCore ERP — Motion Design System Report

**Date:** 2026-12-26  
**Approach:** Zero-dependency CSS motion system (`transform` and `opacity` only) — **0 kB** added JavaScript animation libraries.  
**Accessibility:** Full global `@media (prefers-reduced-motion: reduce)` override collapses durations to `0.01ms` and disables smooth-scroll / pulses automatically.

---

## 1. Motion Tokens & Timing Scale ([app/globals.css](file:///Users/aryan/steel-management-system/app/globals.css))

Inspected [package.json](file:///Users/aryan/steel-management-system/package.json) — no animation libraries were installed (`framer-motion`, `gsap`, etc. absent). Rather than bloating the bundle, all transitions use native CSS custom properties and GPU-composited keyframes:

| Token | Value | Purpose |
| :--- | :--- | :--- |
| `--motion-fast` | **`120ms`** | Button press/hover state feedback (`Button` `duration-[120ms]`) |
| `--motion-hover` | **`160ms`** | Link/row hover states & dialog backdrop fade |
| `--motion-popover` | **`170ms`** | Menus, tooltips, notification popover |
| `--motion-dialog` | **`200ms`** | Modals & slide-over drawers |
| `--motion-page` | **`220ms`** | Staggered hero entrance, tab swaps, alerts, schematic changes |
| `--ease-industrial` | **`cubic-bezier(0.2, 0, 0, 1)`** | Crisp deceleration without bounce or overshoot |

### Keyframes & Utility Classes
- `.sc-fade-in` (`opacity: 0 → 1`, `220ms`)
- `.sc-rise-in` (`opacity: 0 → 1`, `translateY(8px → 0)`, `220ms`) + `.sc-delay-1` (`55ms`), `.sc-delay-2` (`110ms`)
- `.sc-popover-in` (`opacity: 0 → 1`, `translateY(-4px → 0) scale(0.985 → 1)`, `170ms`)
- `.sc-backdrop-in` (`opacity: 0 → 1`, `160ms`)
- `.sc-modal-in` (`opacity: 0 → 1`, `translateY(6px → 0) scale(0.985 → 1)`, `200ms`)
- `.sc-drawer-right-in` / `.sc-drawer-left-in` (`opacity: 0 → 1`, `translateX(±18px → 0)`, `200ms`)
- `.sc-skeleton` (subtle opacity pulse `0.65 ↔ 1` for loading placeholders)

---

## 2. Surfaces Wired

### Public Website
| Interaction | File | Motion Applied |
| :--- | :--- | :--- |
| Hero headline & copy stagger | [hero-showcase.tsx](file:///Users/aryan/steel-management-system/components/showcase/hero-showcase.tsx) | `.sc-rise-in` (headline `0ms`), `.sc-delay-1` (copy `55ms`) |
| Hero photo + live UI frame entrance | [hero-showcase.tsx](file:///Users/aryan/steel-management-system/components/showcase/hero-showcase.tsx) | `.sc-fade-in.sc-delay-2` (`110ms` delay, zero CLS) |
| Product screenshot gallery tabs | [product-preview.tsx](file:///Users/aryan/steel-management-system/components/showcase/product-preview.tsx) | Keyed `.sc-fade-in` cross-fade on tab switch |
| Calculator diagram profile switch | [steel-calculator-client.tsx](file:///Users/aryan/steel-management-system/components/tools/steel-calculator-client.tsx) | Keyed `.sc-fade-in` on cross-section SVG switch (**weight digits update instantaneously — never animated**) |
| Image lazy reveal | [industrial-image.tsx](file:///Users/aryan/steel-management-system/components/ui/industrial-image.tsx) | Existing `opacity` transition (`duration-200`) |

### Admin & Shared UI Primitives
| Interaction | File | Motion Applied |
| :--- | :--- | :--- |
| Buttons | [button.tsx](file:///Users/aryan/steel-management-system/components/ui/button.tsx) | `duration-[120ms]` color + subtle `0.5px` press feedback |
| Dropdown menus | [menu.tsx](file:///Users/aryan/steel-management-system/components/ui/menu.tsx) | `.sc-popover-in` (`170ms`) |
| Tooltips | [tooltip.tsx](file:///Users/aryan/steel-management-system/components/ui/tooltip.tsx) | `.sc-popover-in` (`170ms`) |
| Notification center | [notification-center.tsx](file:///Users/aryan/steel-management-system/components/admin/notification-center.tsx) | `.sc-popover-in` (`170ms`) |
| Slide-over drawers | [drawer.tsx](file:///Users/aryan/steel-management-system/components/ui/drawer.tsx) | `.sc-backdrop-in` + `.sc-drawer-right-in` / `.sc-drawer-left-in` (`200ms`) |
| Modals / dialogs | [modal.tsx](file:///Users/aryan/steel-management-system/components/ui/modal.tsx) | `.sc-backdrop-in` + `.sc-modal-in` (`200ms`) |
| Status / error / success alerts | [alert.tsx](file:///Users/aryan/steel-management-system/components/ui/alert.tsx) | `.sc-fade-in` (`220ms`) |
| Sidebar expand/collapse & row hover | [app/admin/layout.tsx](file:///Users/aryan/steel-management-system/app/admin/layout.tsx), [data-table.tsx](file:///Users/aryan/steel-management-system/components/admin/data-table.tsx) | Crisp `150ms` transition & table row hover highlight |

---

## 3. Intentional Restraints (What Was NOT Added)
- **Zero rolling/counting animations** on financial figures, invoice totals, or calculated weights.
- **Zero parallax scroll effects**, floating shapes, or ambient background animations.
- **Zero spinning decorative icons** (loading spinners appear only while real requests are pending).
- **Zero layout-shifting animations** (`height`/`width`/`margin` animation avoided on cards/content).
- **Zero scroll-triggered hidden sections** — avoids leaving content invisible if JS stalls or on fast mobile scrolling.

---

## 4. Verification Results (`2026-12-26`)

| Gate | Result |
| :--- | :--- |
| **`npm run lint`** | **PASS** — 0 warnings, 0 errors |
| **`npm run typecheck`** | **PASS** — `tsc --noEmit` exit `0` |
| **`npm test`** | **PASS** — `95 pass / 0 fail / 2 skipped` (`337ms`) |
| **`npm run build`** | **PASS** — `54/54` static/SSG routes compiled (**shared First Load JS unchanged at `87.3 kB`**; `/` delta `+0.01 kB`) |
| **`npm run test:e2e`** | **PASS** — **`12/12 passed`** (`5.5s`, desktop + mobile, zero console errors/overflow) |

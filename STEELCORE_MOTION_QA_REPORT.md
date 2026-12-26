# SteelCore ERP — Motion QA Report

**Date:** 2026-12-26  
**Animation Dependencies Added:** `0` (`0 kB` extra JS — pure CSS transitions, CSS keyframes, `ResizeObserver`, and `IntersectionObserver`).

---

## 1. Motion Timing Tokens ([app/globals.css](file:///Users/aryan/steel-management-system/app/globals.css))

| Token | Duration | Easing | Target Usage |
|---|---:|---|---|
| `--motion-control` / `--motion-fast` | `140ms` | `cubic-bezier(0.22, 1, 0.36, 1)` | Buttons, small controls, pressed micro-feedback |
| `--motion-hover` | `160ms` | `cubic-bezier(0.22, 1, 0.36, 1)` | Navbar glass compacting, link hovers, backdrop fades |
| `--motion-popover` | `180ms` | `cubic-bezier(0.22, 1, 0.36, 1)` | Dropdowns, menus, mobile liquid-glass drawer |
| `--motion-dialog` | `210ms` | `cubic-bezier(0.22, 1, 0.36, 1)` | Modals, slide-over drawers |
| `--motion-page` | `230ms` | `cubic-bezier(0.22, 1, 0.36, 1)` | Hero masthead rise, screenshot tab fades, scroll reveals |

Only GPU-composited **`transform`** and **`opacity`** (plus lightweight color/shadow transitions on interactive states) are animated. No parallax, endless floating objects, decorative spinners, or rolling financial counters were added.

---

## 2. Verified Interactive Animations

| Interaction | Mechanism | Verification Evidence |
|---|---|---|
| Desktop liquid-glass active link pill | `ResizeObserver` measures `offsetLeft`/`offsetWidth`, animates `transform: translateX(...)` + `width` over `220ms` | Playwright verified `/` (`translateX(4px), 79px`) → `/calculator` (`translateX(173px), 92px`) |
| Desktop navbar scrolled state | Scroll listener (`passive: true`, threshold `36px`) toggles `.liquid-glass-scrolled`, `58px → 52px` inside fixed `74px` outer slot | Visual check in [home-1440-scrolled.png](file:///Users/aryan/.gemini/antigravity/brain/56762ca2-4f5c-4c24-ad72-889ceac370cf/scratch/after-metallic-screenshots/home-1440-scrolled.png); **`CLS = 0`** |
| Mobile liquid-glass drawer | `.sc-popover-in` (`180ms` scale + translateY) anchored via `absolute top-[calc(100%+2px)]` | Verified bbox `{ x: 12, y: 109, width: 366, height: 372 }`, closes on `Escape` |
| Scroll section reveals | [components/ui/scroll-reveal.tsx](file:///Users/aryan/steel-management-system/components/ui/scroll-reveal.tsx) progressive enhancement (`IntersectionObserver`, only animates below-the-fold sections) | Content stays visible during SSR and when JS or motion is disabled |
| Screenshot gallery tabs | `.sc-fade-in` keyed on active screenshot | Smooth fade between all 5 real app captures |
| Modals / drawers / menus / alerts | `.sc-modal-in`, `.sc-drawer-right-in`, `.sc-drawer-left-in`, `.sc-popover-in`, `.sc-backdrop-in` | Focus trap, `Escape`, and trigger restoration intact |
| Button press feedback | `active:translate-y-[0.5px]` (`140ms`) | Disabled state resets `active:translate-y-0` |

---

## 3. Reduced Motion Support

Global guard in [app/globals.css](file:///Users/aryan/steel-management-system/app/globals.css):
- `@media (prefers-reduced-motion: reduce)` forces `animation-duration: 0.01ms !important`, `animation-iteration-count: 1 !important`, `transition-duration: 0.01ms !important`, `scroll-behavior: auto !important`, and forces `.sc-reveal-ready` to `opacity: 1 !important; transform: none !important`.
- [ScrollReveal](file:///Users/aryan/steel-management-system/components/ui/scroll-reveal.tsx) also checks `window.matchMedia("(prefers-reduced-motion: reduce)")` and skips observer hiding completely.
- Verified at `1280×720` with `reducedMotion: "reduce"` in the 72-check Playwright matrix (`0` overflows, `0` errors).

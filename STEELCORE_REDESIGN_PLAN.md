# SteelCore ERP — Non-Destructive Visual & Product Redesign Plan

**Date:** 2026-12-26  
**Principle:** **Preserve 100% of existing working engineering** (security hardening, 8-role RBAC, atomic RPCs, BigInt finance, steel calculator, migrations `013`–`018`, Playwright & pgTAP suites). Zero `git reset`, zero `git clean`, zero blind overwrites.

---

## Phase 1 — Brand Unification & Dead-Code Cleanup (Low Risk, High Impact)
- **Decide canonical brand name** (`SteelCore ERP` recommended — matches repo, live domain, and `/demo`) and update `lib/config/site.ts`, `package.json`, `app/about/page.tsx`, and any remaining `ForgeFlow`/`FF` strings.
- **Unify positioning:** Remove fake steel-supplier claims/addresses (`Plot 14`, `+91 90000 00000`, `Retailer, Wholesaler & Project Material Supplier`) from the public software-showcase chrome (`top-bar.tsx`, `footer.tsx`, `/about`, `/services`, `/contact`).
- **Delete the 8 unused legacy files** in `components/home/` (eliminates 10 gradients + 1 heavy shadow with zero functional risk).
- **Replace `angles.jpg`** with a verified close-up photograph of stacked MS equal angles.

## Phase 2 — Public Experience & Interactive Polish
- **Fix Floating WhatsApp Button:** Restyle to Foundry Pine (`#354B40`) OR move it inside `/contact` and footer; **hide on `/demo`, `/calculator`, `/admin/*`, and `/portal/*`** so it never overlaps data tables or prices.
- **Fix `/demo` Step Tabs:** Rename duplicate gerunds (`CREATING` ×2, `RECORDING` ×2) to unique domain nouns (`01 Catalog` → `10 Audit Log`).
- **Shorten Homepage Scroll Height:** Target `≤ 4,200px` desktop / `≤ 6,500px` mobile by condensing secondary sections into tabbed/interactive specimens without cutting substance.
- **Clean Dev Leaks & Dead Affordances:** Remove literal `steel-calculator.ts` filename from `product-catalog-view.tsx` notice; wire or remove dead `"Self-service reset"` span on `/admin/login`.
- **Add Real App Screenshots to `/` Product Preview** once staging Supabase is seeded with isolated demo data.

## Phase 3 — Admin Portal Design Unification & Mega-File Decomposition
- **Redesign `/admin/login` and `/portal/login`** to Warm Mineral / Basalt split editorial layout (zero `slate-*`, zero amber box, zero `shadow-2xl`).
- **Systematic Palette Migration (`1,053 slate-*` + `144` off-palette hits → Warm Mineral tokens):**
  1. `app/admin/storage/page.tsx` (133 slate, 28 off-palette) + split **1,415 lines** into `StorageOverview`, `BackupPanel`, `CleanupDrawer`, `BinsPanel`.
  2. `app/admin/billing/new/page.tsx` (91 slate) + split **1,329 lines** into `LineItemsTable`, `AllocationDrawer`, `InvoiceSummary`.
  3. `app/admin/billing/page.tsx` (78 slate) & `billing/payments/page.tsx` (59 slate) & `billing/[id]/print/page.tsx` (73 slate).
  4. `app/admin/inventory/page.tsx` (72 slate) & `products/[id]/page.tsx` (871 lines).
  5. Remaining admin sub-pages + `/about` amber banner.
- **Replace all 8 native `alert()` / `confirm()` calls** (`products/page.tsx` ×6, `billing/page.tsx` ×1, `products/[id]/page.tsx` ×1) with `components/ui/modal.tsx`.
- **Remove remaining 7 `rounded-full` pills and 7 live gradients** for strict architectural consistency.

## Phase 4 — Data, Type & Production Gates (In Exact Dependency Order)
1. **Immediate Incident Containment:** Push `hotfix/emergency-admin-auth` (`8083968` in `/Users/aryan/steel-management-system-hotfix`) → verify preview → approve production promotion.
2. **Staging Database Execution:** Apply migrations `001`–`018` sequentially on isolated staging Supabase → run `pgTAP` (`01` & `02`) → run `schema-alignment.db.test.ts` & `atomic-rpcs.db.test.ts`.
3. **Regenerate Types:** Run `supabase gen types typescript --project-id <staging-ref> > types/database.types.ts` and eliminate the remaining **60 `as any` casts**.
4. **Add Authenticated Playwright Specs + Lighthouse CI:** Cover full admin & customer portal flows against staging, configure `UPSTASH_REDIS_REST_*` + `ERROR_REPORTING_WEBHOOK_URL`, install `sharp` if self-hosted.

---

## Success Criteria Before Implementation Sign-Off
- Zero `ForgeFlow`/`SteelCore` brand split; zero placeholder phone/address in chrome.
- Zero `slate-*` legacy classes outside printable PDF fallbacks; zero native `alert()`/`confirm()`.
- Zero overlapping floating buttons across `1440px`, `768px`, and `390px`.
- Every `page.tsx` ≤ 500 lines (logic extracted cleanly into feature components).
- `lint`, `typecheck`, `test`, `test:db`, `test:e2e`, and `build` all green on CI before production release.

# SteelCore ERP — Catalogue, Product Detail, Calculator & BOQ Report

**Date:** 2026-12-26  
**Routes Covered:** `/products`, `/products/[slug]`, `/calculator`, `/boq`  
**Constraint Verified:** Zero duplicate calculation engines — all weight values reuse the existing tested `lib/inventory/steel-calculator.ts` engine.

---

## 1. Product Catalogue (`/products`)

Implemented in [components/products/product-catalog-view.tsx](file:///Users/aryan/steel-management-system/components/products/product-catalog-view.tsx) & [components/products/product-card.tsx](file:///Users/aryan/steel-management-system/components/products/product-card.tsx), backed by `getPublicCatalogProducts()` with demonstration fallback metadata in [lib/data/products.ts](file:///Users/aryan/steel-management-system/lib/data/products.ts) and [lib/data/product-specs.ts](file:///Users/aryan/steel-management-system/lib/data/product-specs.ts):

| Feature | Status | Details |
| :--- | :--- | :--- |
| Category navigation | **Verified** | 10 categories with live item counts (`All (10)` + per-category chips) |
| Product search | **Verified** | Matches name, SKU/product code, Material Grade, standard, size, category |
| Material grade, standard, finish & availability filters | **Verified** | Advanced facet panel with reset support |
| Dimensional, thickness & length filters | **Verified** | Free-text dimension match + facet selects |
| Product comparison | **Verified** | Up to 4 products side-by-side modal (`Escape` + scroll lock) |
| Specification tables & badges | **Verified** | `IBM Plex Mono` SKUs, IS standards, and theoretical weights |
| Quotation basket | **Verified** | `localStorage`-persisted multi-line basket wired to `submitPublicQuotationEnquiry()` |

---

## 2. Product Detail (`/products/[slug]`)

Implemented in [app/products/[slug]/page.tsx](file:///Users/aryan/steel-management-system/app/products/[slug]/page.tsx):

- **Database source of truth:** `getPublicProductBySlug(params.slug)` with fallback to `PRODUCTS_CATALOG` only for unconfigured demonstration builds.
- **12-cell core datasheet + additional properties + documentation:** Product Code, Category, Material Grade, Applicable Standard, Dimensional Spec, Thickness, Available Lengths, Surface Finish, Theoretical Weight / m, Theoretical Weight / pc, Unit of Measurement, Availability Class (`Illustrative — Confirm Stock`).
- **Known vs. unknown clarity:** Missing/unverified technical properties and documentation explicitly render **`Unavailable`** rather than invented values.
- **Related products enhancement (applied in this pass):** When a category has only 1 demonstration SKU (resulting in zero same-category matches), the page now falls back gracefully to 3 cross-category items labeled honestly as **`Other Reference Sections`** instead of showing an empty gap.

---

## 3. Steel Weight Calculator (`/calculator`)

Implemented in [components/tools/steel-calculator-client.tsx](file:///Users/aryan/steel-management-system/components/tools/steel-calculator-client.tsx) + new [components/tools/steel-profile-diagram.tsx](file:///Users/aryan/steel-management-system/components/tools/steel-profile-diagram.tsx):

- **Single tested engine:** Uses `lib/inventory/steel-calculator.ts` exclusively — zero duplicate formulas.
- **13 profiles:** Round Bar, Square Bar, Flat Bar, Angle (L), Channel, I-Beam (ISMB), T-Section, SHS, RHS, Circular Pipe, TMT Rebar (`d²/162.2`), Sheet / Plate, Chequered Plate.
- **Live vector schematics:** Inline SVG cross-section drawings update with entered millimetre dimensions (`CROSS-SECTION SCHEMATIC (NOT TO SCALE)`).
- **Inputs & outputs:** Material Grade density selector + custom override (`kg/m³`), dimensions (`mm`), length (`m`), quantity, theoretical unit weight, linear mass, cross-section area, total theoretical weight (`kg` + `MT`), explicit calculation assumptions, cut-list & GST estimator (`BigInt` paise), and **`Actual Weighbridge Weight` vs. `Theoretical Weight`** variance tolerance check.

---

## 4. BOQ Builder (`/boq`) — Upgraded in This Pass

Rewrote [components/forms/boq-enquiry-form.tsx](file:///Users/aryan/steel-management-system/components/forms/boq-enquiry-form.tsx) to close all remaining UX and backend-truthfulness gaps:

| Upgrade | Detail |
| :--- | :--- |
| **2-Step Build → Review → Submit flow** | Users inspect contact info, every line item, quantities, units, estimated weights, and dispatch notes on a dedicated **Review BOQ Before Submission** screen before sending. |
| **Per-line & subtotal estimated weights** | Optional `Est. Weight (kg)` input per line, auto-derived `kg`/`tonne` totals, explicit **`Unavailable`** labeling for unquantified `pc`/`bdl`/`m` rows, and direct link to `/calculator` so zero bogus formulas are invented. |
| **Real server-action submission** | Wired **`Submit Quotation Request`** to `submitPublicLeadAction()` (honeypot anti-spam, timing guard, rate limit, 15-min deduplication, real `LEAD-YYYY-XXXXXX` DB insert when Supabase is configured, honest error feedback + CSV fallback when unconfigured). |
| **Formula-injection-safe CSV export** | `safeCsvCell()` prefixes leading `=`, `+`, `-`, `@`, tab, or CR characters with `'` matching `lib/boq/parser.ts`, and adds an `Est. Weight (kg)` column. |
| **No unverified stock promises** | Explicit `Alert variant="warning"` banner: *"This builder does **not** reserve inventory or promise live stock availability."* |
| **Industrial Modernism alignment** | Restyled with Paper / Mineral / Ink / Forest / Concrete tokens and semantic `Alert` primitives. |

---

## 5. Verification Results (`2026-12-26`)

| Gate | Result |
| :--- | :--- |
| **`npm run lint`** | **PASS** — 0 warnings, 0 errors |
| **`npm run typecheck`** | **PASS** — `tsc --noEmit` exit `0` |
| **`npm test`** | **PASS** — `95 pass / 0 fail / 2 skipped` (`315ms`) |
| **`npm run build`** | **PASS** — `54/54` static/SSG routes compiled (`/boq` `6.68 kB` / `115 kB` First Load JS; `/calculator` `7.08 kB` / `106 kB`; `/products` `13.8 kB` / `127 kB`) |
| **`npm run test:e2e`** | **PASS** — **`12/12 passed`** (`4.9s`, desktop + mobile, covering `/products`, `/products/[slug]`, `/calculator`, `/boq`) |

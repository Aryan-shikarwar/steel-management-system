# SteelCore — Technical Material Catalogue Report

**Date:** 2026-12-25  
**Scope:** Transform the public product catalogue (`/products`, `/products/[slug]`) into a technical steel material catalogue powered strictly by the existing tested `lib/inventory/steel-calculator.ts` engine — with multi-facet discovery, 4-product comparison, multi-product quotation basket, complete 13-attribute spec sheets, and zero `"Demo Spec"` badge clutter.

---

## 1. Key Deliverables

| Component / File | What Was Built |
|---|---|
| [lib/data/product-specs.ts](file:///Users/aryan/steel-management-system/lib/data/product-specs.ts) | Technical enrichment adapter calling the **existing tested `steel-calculator.ts`** functions (`calcShsWeight`, `calcAngleWeight`, `calcChannelWeight`, `calcSquareBarWeight`, `calcFlatBarWeight`, `calcRoundBarWeight`, `calcSheetOrPlateWeight`) — **zero duplicate calculation engine**. Maps product codes, standards, thicknesses, finishes, availability classes, and honest `Unavailable` markers for unmodeled profiles (`hex-rods`, `window-section-f7d`) and unattached MTC documents. |
| [components/products/product-card.tsx](file:///Users/aryan/steel-management-system/components/products/product-card.tsx) | Removed `"Demo Spec"` badge from card headers; displays product code, standard, grade, thickness, theoretical `kg/m`, finish, **Compare** toggle (max 4), and **+ Quote Basket** action. |
| [components/products/product-catalog-view.tsx](file:///Users/aryan/steel-management-system/components/products/product-catalog-view.tsx) | Multi-facet discovery: search + category selector + collapsible **Advanced Filters** (material grade, dimension search, thickness, length, finish, standard spec, availability class); sticky bottom **4-product Compare bar** + side-by-side comparison modal; `localStorage`-persisted **Multi-Product Quotation Basket** with variant/dimension notes, quantities, units (`piece`, `bundle`, `meter`, `kg`, `tonne`), cutting/delivery requirements, BOQ review, and submission via existing `submitPublicQuotationEnquiry()` (honest errors when DB is unconfigured, zero fake success). |
| [app/products/[slug]/page.tsx](file:///Users/aryan/steel-management-system/app/products/%5Bslug%5D/page.tsx) | Complete technical specification sheet displaying all 13 requested items: product name, code, category, material grade, applicable standard, dimensional spec, available lengths, surface finish, theoretical weight/m, theoretical weight/pc (explicitly labeled *theoretical estimate — not actual measured weight*), unit of measurement, technical description, available documentation (honestly marked `Unavailable`), and related products. Zero `"Demo Specification"` header badges. |

---

## 2. Weight Engine Integrity & Data Accuracy
- **Single Calculation Engine:** Every displayed weight comes directly from [lib/inventory/steel-calculator.ts](file:///Users/aryan/steel-management-system/lib/inventory/steel-calculator.ts) using explicit density assumptions (`7,850 kg/m³` mild/base steel) and sharp-corner geometric notes.
- **No Fabricated Weights or Specs:** `bright-hexagonal-rod-19mm` and `steel-window-section-f7d` are not modeled in `steel-calculator.ts` and therefore honestly display **`Unavailable`** instead of inventing numbers.
- **No Actual-Weight Mislabeling:** Every weight field explicitly states *Theoretical Estimate — Not actual measured weighbridge weight*.
- **Demonstration Data Transparency:** Individual `"Demo Spec"` badges were removed from normal card/detail views; a single restrained catalogue-level notice clearly identifies illustrative reference records and unavailable documentation.

---

## 3. Verification Results
- `npm run lint`: PASS (`0` warnings, `0` errors)
- `npm run typecheck`: PASS (`0` errors)
- `npm test`: PASS (**74/74 passed** across 17 suites)
- `npm run build`: PASS (static generation confirmed in final turn summary)

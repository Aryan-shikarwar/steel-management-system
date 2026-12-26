# SteelCore ERP — Public Website Showcase Rebuild Report

**Date:** 2026-12-25  
**Positioning:** **SteelCore ERP — Steel Distribution & Operations Management Platform** (explicit software showcase & demonstration build; does **not** falsely claim to be an operating steel supplier).

---

## 1. 9-Section Homepage Architecture ([app/page.tsx](file:///Users/aryan/steel-management-system/app/page.tsx))

| Section | Component | Composition / Purpose |
|---|---|---|
| **1. Hero** | [hero-showcase.tsx](file:///Users/aryan/steel-management-system/components/showcase/hero-showcase.tsx) | Editorial `6/6` split; headline **"Control Every Tonne. Connect Every Operation."**; actions **Explore the Platform** (`#capabilities`) & **View Interactive Demo** (`/admin`); genuine industrial photo (`warehouse-hero.jpg`, `loading="eager"`, `fetchPriority="high"`) paired with a live-coded UI specimen card & clear demonstration status caption. |
| **2. Product Introduction** | [product-intro.tsx](file:///Users/aryan/steel-management-system/components/showcase/product-intro.tsx) | Explains fragmented-spreadsheet problem & renders connected pipeline: **Procurement → Inventory → Sales → Billing → Dispatch**. |
| **3. Platform Capabilities** | [capabilities-section.tsx](file:///Users/aryan/steel-management-system/components/showcase/capabilities-section.tsx) | All 10 capabilities across **3 distinct layouts** (NOT 10 identical icon cards): asymmetrical `7/5` hero plates (Inventory Control, Multi-Warehouse), ruled editorial ledger list (Weight Calc, Procurement, Quotations/BOQ, GST Billing), and compact 4-col basalt strip (Customers, Batch Traceability, Dispatch, Financial Reporting). |
| **4. Product Preview** | [product-preview.tsx](file:///Users/aryan/steel-management-system/components/showcase/product-preview.tsx) | Interactive 6-tab specimen switcher (**Executive Dashboard**, **Inventory Ledger**, **Quotation Management**, **Steel Calculator**, **Batch Traceability**, **Dispatch Management**) with direct live route links. |
| **5. Workflow Story** | [workflow-story.tsx](file:///Users/aryan/steel-management-system/components/showcase/workflow-story.tsx) | Sticky `4/8` editorial narrative tracing 7 stages: PO received → Material inspected → Stock recorded → Customer quotation generated → Order approved → Material dispatched → Invoice generated. |
| **6. Engineering Differentiators** | [engineering-differentiators.tsx](file:///Users/aryan/steel-management-system/components/showcase/engineering-differentiators.tsx) | Cast-Iron (`#252722`) technical band covering strictly verified capabilities: PostgreSQL transaction architecture (`001`–`016` staged), 8-role RBAC & RLS, append-only ledger triggers, exact BigInt integer-paise arithmetic, and 13 steel section formulas. |
| **7. Interactive Tools** | [interactive-tools.tsx](file:///Users/aryan/steel-management-system/components/showcase/interactive-tools.tsx) | Direct frames linking **Steel Weight Calculator** (`/calculator`), **BOQ Builder** (`/boq`), **Product Catalogue** (`/products`), and **Demo Workspace** (`/admin`), plus `/track` & `/portal/login`. |
| **8. Final CTA** | [final-cta.tsx](file:///Users/aryan/steel-management-system/components/showcase/final-cta.tsx) | Restrained mineral invitation to open the Demo Workspace or launch the Weight Calculator with explicit demo disclaimer. |
| **9. Footer** | [footer.tsx](file:///Users/aryan/steel-management-system/components/layout/footer.tsx) | Reframed around SteelCore ERP software positioning: Navigation, Tools & Documentation, and Demo Access (`/admin`, `/portal/login`, `/admin/login`). Zero fictional steel depot claims. |

---

## 2. Honesty & Brand Integrity Guarantees
- **Zero invented entities:** No fake customers, testimonials, certifications, facilities, operational statistics, or fabricated business claims.
- **Explicit demonstration status:** Clearly stated in Hero, Product Preview caption, Final CTA, and Footer.
- **Design System Adherence:** Built strictly with the **Warm Mineral Editorial Industrial** palette (`#F2F0E9`, `#FBFAF6`, `#252722`, `#595A53`, `#D9D6CD`, `#354B40`, `#B65338`) and 3-family typography (`Barlow Condensed`, `Source Sans 3`, `IBM Plex Mono`).
- **Screenshot Honesty Note:** `playwright`, `chromium`, and `google-chrome` are not installed locally, so **real browser PNG screenshots could not be captured** — the Product Preview uses genuine, interactive live-coded UI specimen tables clearly labeled as `Interactive UI Specimen · Demo Mode`, not fake screenshots.

---

## 3. Verification Results
- `npm run lint`: PASS (`0` warnings, `0` errors)
- `npm run typecheck`: PASS (`0` errors)
- `npm test`: PASS (**74/74 passed** across 17 suites)
- `npm run build`: PASS (static generation confirmed in final turn summary)

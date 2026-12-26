# SteelCore ERP — Content Style Guide

**Brand Positioning:** SteelCore ERP is a software platform for steel distribution, inventory management, procurement, GST billing, and dispatch operations. It is a demonstrable software product — **never** framed as an operating steel warehouse, stockholder, or transport carrier.

---

## 1. Voice & Writing Principles

Write like an experienced industrial software team speaking to stockholders, operations managers, accounts staff, and technical reviewers:

- **Direct:** Lead with the action, object, or rule (`"Record stock inward..."`, `"Enter cross-section dimensions in millimetres..."`).
- **Specific:** Name actual units (`pc`, `bdl`, `m`, `kg`, `MT`), standards (`IS 2062`, `IS 808`, `IS 1239`, `IS 4923`), and modules rather than abstract value propositions.
- **Natural & Varied:** Do not repeat the same eyebrow + title + 3-line template on every section or card. Use tables, index rows, ruled lists, and prose where each fits best.
- **Honest:** Clearly label illustrative demonstration data, placeholder contact fields, and pending staging steps.

### Phrases to Avoid (Zero-Tolerance List)
Do **not** use these or swap them for equivalent hype:
- *"Revolutionize your business"* / *"Transform your workflow"* / *"Experience the future of"*
- *"Unlock the power of"* / *"Take your business to the next level"*
- *"Seamlessly streamline"* / *"Seamless"* / *"Effortless"*
- *"All-in-one revolutionary solution"* / *"One-stop"* / *"End-to-end solution"*
- *"Cutting-edge"* / *"Next-generation"* / *"State-of-the-art"* / *"Best-in-class"* / *"World-class"*
- *"Empower"* / *"Supercharge"* / *"Game-changer"* / *"Holistic"* / *"Synergy"*
- False operational claims: *"We stock"*, *"Our central yard"*, *"Call our retail counter"*, *"Trusted by..."*

---

## 2. Canonical Domain Glossary

Use these exact terms consistently across public pages, admin screens, API errors, and documentation:

| Canonical Term | Correct Usage in SteelCore ERP |
| :--- | :--- |
| **Goods Receipt Note** (GRN) | Record of inward material received against a purchase order before or alongside stock posting. |
| **Stock Movement** | Immutable ledger entry (`inward`, `sale`, `transfer`, `adjustment`, `return`, `scrap`) modifying stock balances. |
| **Stock Reservation** | Quantity committed to a quote/order, deducted from **available** stock while remaining in **physical** stock. |
| **Theoretical Weight** | Calculated mass derived from section geometry, length, and explicit material density (`kg/m³`). |
| **Actual Weighbridge Weight** | Measured physical scale weight; never overwrite or confuse with Theoretical Weight. |
| **Landed Cost** | Base material cost plus allocated freight, loading, and inward charges used for weighted-average costing. |
| **Material Grade** | Standard steel designation (e.g., `IS 2062 E250A`, `Fe 330`, `SS304`, `IS 277 120 GSM`). |
| **Heat Number** | Mill melt/cast identifier linking inward stock batches and outward dispatches to source material. |
| **Mill Test Certificate** (MTC) | Mill-issued chemical/mechanical quality document associated with a Heat Number. |
| **Dispatch** | Outward consignment manifest tied to a vehicle payload limit and append-only delivery milestones. |
| **Outstanding Balance** | Remaining unpaid invoice amount after allocated partial payments and issued credit notes. |

---

## 3. Honesty & Demonstration Data Rules

Never fabricate or imply:
- Company founding dates, warehouse locations, or phone numbers belonging to SteelCore.
- Customer testimonials, partner logos, customer counts, or transaction volumes.
- Business performance percentages, SLA uptime promises, or ISO/quality certifications.

When showing example data:
- Use explicit tags: `Software Demo Build`, `Demonstration specification record`, `Configurable placeholder`, `Advisory Only`.
- Explain empty states truthfully (why no rows appear and which action creates the first record).
- Note when database checks or deployments are pending (e.g., `"MIGRATIONS 001–018 — staging PostgreSQL apply pending"`).

---

## 4. Before → After Copy Standards (Applied in Codebase)

| Surface | Before (Legacy / Off-Positioning) | After (SteelCore Standard) |
| :--- | :--- | :--- |
| **Top Bar** | `Plot 14, Industrial Estate, Sector 4 \| Monday – Saturday: 8:30 AM – 8:00 PM \| +91 90000 00000` | `Software Demo Build \| Steel distribution & inventory ERP — illustrative sample data only` |
| **Navbar Subtitle** | `Steel Supply & ERP` | `Distribution ERP` |
| **Navigation** | `Home · Catalogue · Calculator · BOQ Enquiry · Services · Contact` | `Overview · Catalogue · Calculator · BOQ Enquiry · Workflows · Contact` |
| **About** | `"Dependable Steel Procurement for Modern Construction... Direct Yard Dispatch"` | `"One ledger from supplier mill receipt to settled GST invoice... Theoretical vs. Actual Weight"` |
| **Services → Workflows** | `"Call Retail Counter"`, `"Convenient drive-in yard collection at central depot"` | `"Piece-Level Counter Sales"`, `"Tiered Pricing & Bundle Dispatch"`, `"BOQ Intake & Phased Project Fulfillment"` |
| **Contact** | `"Reach Our Central Yard"`, `"Physical Yard Address"`, `"Sales Desk Telephone"` | `"Lead Intake Demonstration"`, `"Depot Address Field"`, `"Telephone Field"`, `"Configurable Template Contact Details"` |
| **Product Categories** | `"High-integrity"`, `"Heavy-duty... superior load-bearing"`, `"immense bending strength"`, `"exceptional formability"` | Factual IS-code, cross-section, and application descriptions ending with `"Demonstration specification record."` |
| **Calculator** | `"Actual 120 kg vs Theo 118 kg"` | `"Actual Weighbridge 120 kg vs Theoretical 118 kg"` + explicit density/assumptions list |
| **BOQ Form** | `"Send BOQ via WhatsApp"` / `"delivery notes"` | `"Draft WhatsApp Message"` / `"Dispatch Notes / Cut-Length & MTC Requirements"` |
| **Analytics Admin** | `"Business Analytics, Profitability & Reorder AI"` | `"Stock Valuation, Margins & Reorder Recommendations"` + `"Review Landed Cost, gross profit, Outstanding Balance aging buckets..."` |
| **BOQ Admin** | `"Quotation conversion is now unlocked."` | `"Draft quotation conversion is now enabled."` |
| **Dashboard Empty State** | `"post opening stock or a purchase receipt"` | `"post opening stock or a Goods Receipt Note"` |
| **Contact Confirmation** | `"Thank you... queued for our authorized sales desk. We will follow up"` | `"Recorded for [Name]... saved to the leads table and queued for authorized staff review."` |

---

## 5. Microcopy Rules by UI Pattern

- **Buttons:** Verb + exact object (`"Open Weight Calculator"`, `"Export BOQ CSV"`, `"Record First Stock Movement"`, `"Draft WhatsApp Message"`). Avoid vague labels like `"Submit"`, `"Go"`, or `"Get Started"`.
- **Form Labels & Help Text:** State expected units and rules inline (`"Enter cross-section dimensions in millimetres"`, `"format TRK-XXXXXXXXXX"`).
- **Error States:** State what failed and the exact next step (`"Every BOQ line item must include a section name and positive quantity."`). Never blame the user or show raw stack traces.
- **Empty States:** Explain *why* no records exist and provide one clear action (`"No warehouse stock balances recorded yet. Add a product and post opening stock or a Goods Receipt Note."`).
- **Tooltips & Notifications:** Keep concise, factual, and free of exclamation marks. Distinguish read-only advisories from state-changing actions.

---

## 6. Files Updated in This Copy Pass

1. [lib/config/site.ts](file:///Users/aryan/steel-management-system/lib/config/site.ts) — Software positioning, placeholder labels, `Overview`/`Workflows`/`Billing & Payments` nav labels.
2. [components/layout/top-bar.tsx](file:///Users/aryan/steel-management-system/components/layout/top-bar.tsx) — Replaced yard address/phone strip with `Software Demo Build` strip.
3. [components/layout/navbar.tsx](file:///Users/aryan/steel-management-system/components/layout/navbar.tsx) — Updated brand subtitle to `Distribution ERP`.
4. [components/showcase/hero-showcase.tsx](file:///Users/aryan/steel-management-system/components/showcase/hero-showcase.tsx) — Tightened reference-frame labels.
5. [components/showcase/product-intro.tsx](file:///Users/aryan/steel-management-system/components/showcase/product-intro.tsx) — Aligned exact glossary terms in the 5-stage pipeline.
6. [components/showcase/capabilities-section.tsx](file:///Users/aryan/steel-management-system/components/showcase/capabilities-section.tsx) — Updated GRN, Landed Cost, Weighbridge, Heat Number, MTC, and Outstanding Balance wording.
7. [components/showcase/engineering-differentiators.tsx](file:///Users/aryan/steel-management-system/components/showcase/engineering-differentiators.tsx) — Updated `MIGRATIONS 001–018` and exact weighbridge terms.
8. [app/about/page.tsx](file:///Users/aryan/steel-management-system/app/about/page.tsx) — Rewrote as software platform overview.
9. [app/services/page.tsx](file:///Users/aryan/steel-management-system/app/services/page.tsx) — Rewrote as supported ERP distribution workflows.
10. [app/contact/page.tsx](file:///Users/aryan/steel-management-system/app/contact/page.tsx) — Rewrote as lead-intake demonstration with explicit placeholder labels.
11. [components/forms/contact-form.tsx](file:///Users/aryan/steel-management-system/components/forms/contact-form.tsx) — Neutral, accurate confirmation copy.
12. [app/calculator/page.tsx](file:///Users/aryan/steel-management-system/app/calculator/page.tsx) & [components/tools/steel-calculator-client.tsx](file:///Users/aryan/steel-management-system/components/tools/steel-calculator-client.tsx) — Explicit Theoretical vs. Actual Weighbridge Weight wording.
13. [app/boq/page.tsx](file:///Users/aryan/steel-management-system/app/boq/page.tsx) & [components/forms/boq-enquiry-form.tsx](file:///Users/aryan/steel-management-system/components/forms/boq-enquiry-form.tsx) — Clear BOQ instructions, MTC note, and `Draft WhatsApp Message` button (`variant="primary"` for `9.09:1` contrast).
14. [app/track/page.tsx](file:///Users/aryan/steel-management-system/app/track/page.tsx) — Clear opaque Dispatch code instructions.
15. [lib/data/products.ts](file:///Users/aryan/steel-management-system/lib/data/products.ts) — Rewrote all 10 product category descriptions with factual IS standards and demonstration disclaimers.
16. [app/admin/page.tsx](file:///Users/aryan/steel-management-system/app/admin/page.tsx), [app/admin/analytics/page.tsx](file:///Users/aryan/steel-management-system/app/admin/analytics/page.tsx), [app/admin/boq/page.tsx](file:///Users/aryan/steel-management-system/app/admin/boq/page.tsx), [app/admin/traceability/page.tsx](file:///Users/aryan/steel-management-system/app/admin/traceability/page.tsx), [app/admin/logistics/page.tsx](file:///Users/aryan/steel-management-system/app/admin/logistics/page.tsx), [app/admin/settings/page.tsx](file:///Users/aryan/steel-management-system/app/admin/settings/page.tsx), [app/admin/storage/page.tsx](file:///Users/aryan/steel-management-system/app/admin/storage/page.tsx) — Aligned admin descriptions, empty states, and feedback copy.

---

## 7. Verification Results (`2026-12-26`)

| Check | Result |
| :--- | :--- |
| **Buzzword & Supplier-Claim Grep** | **0** marketing buzzwords in active `app/`, `components/`, `lib/config/`, `lib/data/` (remaining 2 hits: AES-256 `"unlocks the archive"` in `app/admin/storage/page.tsx` and unused legacy `components/home/about-section.tsx`) |
| **`npm run lint`** | **PASS** — 0 warnings, 0 errors |
| **`npm run typecheck`** | **PASS** — `tsc --noEmit` exit `0` |
| **`npm test`** | **PASS** — `95 pass / 0 fail / 2 skipped` (`350ms`; 2 live DB suites require staging creds) |
| **`npm run build`** | **PASS** — `54/54` static/SSG pages compiled cleanly (shared First Load JS `87.3 kB`, Middleware `87.7 kB`) |

> **Follow-up Note:** Individual `PRODUCTS_CATALOG` item prose in `lib/data/products.ts` and the unused legacy files under `components/home/` can be cleaned in a subsequent catalogue/cleanup pass without changing application behavior.

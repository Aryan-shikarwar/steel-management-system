# SteelCore ERP — Feature Gap, Technical Debt & Workflow Report

**Date:** 2026-12-26  
**Code Changes:** **Zero** (strictly read-only phase).

---

## 1. Module Completeness & Gap Matrix

| Module | Route(s) | Current Status | Verified Gap / Risk |
|---|---|---|---|
| **Public Showcase** | `/` | **Live (Visual Verified)** | Height excessive on mobile (`12,066px`); brand split (`ForgeFlow` vs `SteelCore`). |
| **About / Services / Contact** | `/about`, `/services`, `/contact` | **Live** | Conflicting steel-supplier vs ERP-software positioning; unverified Google Maps pin. |
| **Technical Catalogue** | `/products`, `/products/[slug]` | **Live** | Uses fallback `PRODUCTS_CATALOG` when DB unconfigured; `angles.jpg` photo mismatch; `hex-rods` / `window-section-f7d` lack dimensions. |
| **Steel Weight Calculator** | `/calculator` | **Live** | Works cleanly (13 profiles, SI metric). Save-to-DB requires authenticated staff session. |
| **BOQ Enquiry & Extraction** | `/boq`, `/admin/boq` | **Live / Code-Ready** | Extraction supports CSV/TSV/text; PDF/Excel OCR parsing not implemented. |
| **Tracking** | `/track` | **Live** | Returns empty/not-found without live DB; opaque `TRK-` code design is sound. |
| **Guided Demo** | `/demo` | **Live** | Duplicate step tab labels (`CREATING` ×2, `RECORDING` ×2); floating WhatsApp overlaps table values. |
| **Admin Auth** | `/admin/login` | **Fail-Closed** | `Self-service reset` span is dead (no reset flow). Legacy `slate` styling. |
| **Customer Portal** | `/portal/login`, `/portal`, `/portal/invoices/[id]` | **Fail-Closed / Code-Ready** | No online payment gateway webhook implementation (honestly documented as NEFT/UPI manual reference). |
| **Admin Dashboard & Core ERP** | `/admin`, `/admin/{inventory,quotations,customers,billing,suppliers,settings,storage}` | **Fail-Closed / Code-Ready** | Mega-files (`storage/page.tsx`: 1,415 lines; `billing/new/page.tsx`: 1,329 lines; `products/[id]/page.tsx`: 871 lines; `payments/page.tsx`: 785 lines; `billing/page.tsx`: 719 lines). Native `alert()`/`confirm()` in 3 pages. |
| **Advanced Distribution** | `/admin/{traceability,pricing,approvals,analytics,logistics}` | **Code-Ready** | Remaining `as any` casts in `logistics.ts` (8), `pricing-approvals.ts` (7), `leads.ts` (3), `quotations.ts` (3), `storage.ts` (7), `billing.ts` (6), `auth.ts` (5), `products.ts` (5), `inventory.ts` (2), `credit-notes.ts` (1), `payments.ts` (1). |
| **Operations Suite (A–F)** | `/admin/operations` | **Code-Ready** | **12 `as any` casts** in `lib/actions/operations.ts` (pending `supabase gen types` after staging migration `018` apply). |

---

## 2. Duplicate / Dead Code & Fallback Inventory
1. **8 Dead Components (`components/home/`):** `about-section.tsx`, `category-grid.tsx`, `contact-section.tsx`, `featured-products.tsx`, `hero.tsx`, `quotation-cta.tsx`, `services-section.tsx`, `why-choose-us.tsx` — zero imports anywhere.
2. **Legacy Mock/Fallback Data References in `lib/actions/`:** `products.ts` (28), `inventory.ts` (23), `billing.ts` (12), `payments.ts` (8), `customers.ts` (5), `public-catalog.ts` (5), `whatsapp.ts` (1). Keep `public-catalog.ts` fallback only for clearly labelled showcase mode; eliminate silent fallbacks from authenticated ERP mutations (verify fail-closed behavior in staging).
3. **Database Type Regeneration Gap:** `types/database.types.ts` was manually aligned for P0-01/P0-03; **60 `as any` casts** remain across 12 `lib/actions/*.ts` files until `supabase gen types typescript` runs against staging after applying migrations `001`–`018`.

---

## 3. Infrastructure & Runtime Gaps (Outside Source Code)
1. **Staging PostgreSQL / Supabase Execution:** `013`–`018` migrations, pgTAP suites (`01` & `02`), `schema-alignment.db.test.ts`, and `atomic-rpcs.db.test.ts` have **not yet executed against live PostgreSQL**.
2. **Live Production Drift:** `https://steelcore-erp-two.vercel.app/` still runs commit `d0162b9` (unauthenticated `/admin` `HTTP 200`, publicly cached). Emergency hotfix branch `hotfix/emergency-admin-auth` (`8083968`) is ready locally in `/Users/aryan/steel-management-system-hotfix` awaiting push + preview deploy.
3. **Shared Rate Limiting:** Upstash Redis REST adapter is implemented in `lib/security/rate-limit.ts` but requires `UPSTASH_REDIS_REST_URL` & `UPSTASH_REDIS_REST_TOKEN` env vars in Production.
4. **Error Telemetry & Lighthouse:** Optional `ERROR_REPORTING_WEBHOOK_URL` hook exists; real Lighthouse CI on staging URL is still pending.

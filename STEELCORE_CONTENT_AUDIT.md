# SteelCore ERP — Read-Only Content, Positioning & Copy Audit

**Date:** 2026-12-26  
**Code Changes:** **Zero** (strictly read-only phase).

---

## 1. Core Positioning Conflict (Software Showcase vs. Operating Steel Supplier)
The application currently tells **two conflicting stories** simultaneously:

| Page | Current Positioning | Problem |
|---|---|---|
| `/` (`app/page.tsx` + `components/showcase/*`) | **"SteelCore ERP — Steel Distribution & Operations Management Platform"** (explicitly states *"not an operating steel supplier"*) | Accurate software positioning — **keep this!** |
| Top bar & Footer (`lib/config/site.ts`) | **`Plot 14, Industrial Estate, Sector 4, Metro Logistics Zone 400001`**, **`+91 90000 00000`**, **`Monday – Saturday: 8:30 AM – 8:00 PM`** | Reads like a fake physical steel yard with placeholder contact info! |
| `/about` (`app/about/page.tsx`) | *"About **ForgeFlow ERP**... Retailer, Wholesaler & Project Material Supplier"* + banner saying *"**SteelCore Industrial Systems** is designed as a configurable platform"* | Mixes **both** brand names **and** claims to be a physical steel trader! |
| `/services` (`app/services/page.tsx`) | Retail/wholesale/bulk steel supply services with yard photography | Contradicts homepage disclaimer *"not an operating steel supplier"*. |
| `/contact` (`app/contact/page.tsx`) | Embeds generic Google Maps pin (`Industrial Area, Steel Market`) + placeholder hotline | Confusing for technical reviewers/recruiters vs prospective SaaS buyers. |
| `lib/config/site.ts` | `name: "ForgeFlow ERP"`, `url: "https://forgeflow-erp.example.com"`, `email: "info@steelcore-erp.com"` | Split brand + `.example.com` domain shipped in production metadata! |

---

## 2. Specific Content & Copy Issues Found

| File | Current Issue | Impact | Recommended Copy Fix |
|---|---|---|---|
| `lib/config/site.ts` | 5 `ForgeFlow`/`FF` references vs 46 `SteelCore` references across 26 files | Inconsistent brand everywhere | Standardize on ONE brand name, domain (`NEXT_PUBLIC_SITE_URL`), initials, and contact email. |
| `components/products/product-catalog-view.tsx:253` | Exposes raw filename `steel-calculator.ts` in user-facing UI notice | Implementation leak sounds like dev debug text | Rewrite cleanly: *"Theoretical weights computed by the platform's engineering mass engine — not measured weighbridge weights."* |
| `app/admin/login/page.tsx` | `"Self-service reset"` rendered as a plain `<span>` with `cursor-pointer` | Looks clickable, does nothing (dead affordance) | Either wire to a real Supabase password-reset flow OR replace with truthful text: *"Contact your administrator for credential resets."* |
| `app/demo/page.tsx` | Auto-generated step tab verbs (`04 CREATING`, `06 CREATING`, `03 RECORDING`, `07 RECORDING`, `10 EXAMINING`) | Duplicate/vague tab labels | Use concise, unique domain labels (e.g. `04 Quote`, `06 Invoice`). |
| `app/admin/storage/page.tsx` | 1,415-line page with dense technical jargon and mixed `slate-*` styling | Hard for operations managers to scan | Split storage health, backup status, and cleanup into concise plain-language sections. |
| `app/admin/billing/[id]/print/page.tsx`, `app/admin/settings/page.tsx`, `app/admin/suppliers/page.tsx` | Residual template/placeholder values (`90000 00000`, `Plot 14`) | Can appear on printed invoices if settings aren't populated | Replace missing business profile fields on printable invoices with clear *"[Configure in Settings]"* guard rather than fake defaults. |
| `components/layout/navbar.tsx` | Labels top button **`REQUEST BOQ`** while homepage positions product as ERP **software** | Confuses visitor intent | For software showcase positioning, clarify **`TRY BOQ TOOL`** or **`EXPLORE DEMO`** (keeping BOQ enquiry accessible inside Catalogue). |
| `app/page.tsx` (`components/showcase/*`) | Solid anti-slop voice, explicit `"not an operating steel supplier"` honesty | Good! | Keep crisp, concrete technical copy; trim repeated disclaimers slightly for faster scanning. |

---

## 3. Generic / AI-Style Patterns Remaining
1. **7 `rounded-full` status pills** (`storage/page.tsx`, `products/new/page.tsx`, `notification-center.tsx`).
2. **17 Tailwind gradients** (10 inside dead `components/home/*`; 7 remaining in `billing/new`, `products/new`, `contact`, `capabilities-section.tsx`).
3. **Floating green WhatsApp button** — classic Indian SMB template trope; clashes with editorial enterprise ERP aesthetic.
4. **Placeholder address/phone (`Plot 14`, `+91 90000 00000`)** visible on every page header.

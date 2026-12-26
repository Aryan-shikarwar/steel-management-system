# SteelCore ERP — Complete Route, API & Component Inventory

**Audit Date:** 2026-12-25 (Strictly Read-Only)  
**Source HEAD:** `main` @ `6d9f5fa`  
**Live Probe Target:** `https://steelcore-erp-two.vercel.app`

---

## 1. Live Production HTTP Probe Results (Read-Only `curl`)

| Path | Live HTTP Status | Cache / Path Header | Size (bytes) | Forensic Note |
|---|---:|---|---:|---|
| `/` | `200` | `HIT` (`age: 672965`) | 197,366 | Serves older `SteelCore` build; contains 13× `Demo`, 1× `simulated`, 10× `placeholder` |
| `/about` | `200` | `HIT` (`age: 1648`) | 44,677 | Static cached |
| `/products` | `200` (slow ~7s) | `MISS` (`bom1::iad1`) | chunked | `private, no-cache, no-store`; live DB read; duplicate title suffix; 2× `placeholder` |
| `/products/angles` | `404` | `MISS` (`bom1::iad1`) | 8,113 | Seeded slugs use full names (e.g., `/products/ms-equal-angle-50x50x6`) |
| `/services` | `200` | cached | 53,760 | Static cached |
| `/contact` | `200` | cached | 44,425 | Static cached |
| `/robots.txt` | `404` | — | 25,223 | Missing `app/robots.ts` |
| `/sitemap.xml` | `404` | — | 25,223 | Missing `app/sitemap.ts` |
| `/admin` | **`200`** | **`HIT` (`age: 672964`)** | 33,432 | **CRITICAL: Unauthenticated access serves full ERP shell** |
| `/admin/login` | `200` | `HIT` (`age: 1513`) | 9,889 | Public login form |
| `/admin/customers` | **`200`** | cached | 23,452 | **CRITICAL: Unauthenticated** |
| `/admin/quotations` | **`200`** | cached | 32,538 | **CRITICAL: Unauthenticated; serves hardcoded `QTN-2026-001..003`** |
| `/admin/suppliers` | **`200`** | cached | 24,503 | **CRITICAL: Unauthenticated** |
| `/admin/storage` | **`200`** | cached | 32,843 | **CRITICAL: Unauthenticated** |
| `/admin/settings` | **`200`** | cached | 20,945 | **CRITICAL: Unauthenticated** |
| `/admin/inventory/products` | **`200`** | cached | 27,249 | **CRITICAL: Unauthenticated** |
| `/admin/inventory/movements` | **`200`** | cached | 34,930 | **CRITICAL: Unauthenticated** |
| `/admin/inventory/purchases` | **`200`** | cached | 27,869 | **CRITICAL: Unauthenticated** |
| `/admin/inventory/reports` | **`200`** | cached | 31,519 | **CRITICAL: Unauthenticated** |
| `/admin/inventory/low-stock` | **`200`** | cached | 25,866 | **CRITICAL: Unauthenticated** |
| `/admin/inventory/adjust` | **`200`** | cached | 21,734 | **CRITICAL: Unauthenticated** |
| `/admin/billing` | **`200`** | **`HIT` (`age: 1554`)** | 25,761 | **CRITICAL: Unauthenticated** |
| `/admin/billing/new` | **`200`** | cached | 21,704 | **CRITICAL: Unauthenticated** |
| `/admin/billing/payments` | **`200`** | cached | 26,182 | **CRITICAL: Unauthenticated** |
| `/api/cron/backup` | **TIMEOUT (>15s)** | — | 0 | Hangs unauthenticated (no `CRON_SECRET` rejection observed) |

---

## 2. Public Page Routes (6 Routes)

| Route | File | Type / Rendering | Data Source | Interactive Controls & Modals | Key Findings |
|---|---|---|---|---|---|
| `/` | `app/page.tsx` | Server Component (dynamic if Supabase configured due to middleware `getUser()`) | Static `PRODUCTS_CATALOG.slice(0, 6)` + `PRODUCT_CATEGORIES` (`lib/data/products.ts`), `siteConfig` | Hero Quote Modal, QuotationCTA Quote Modal, Navbar Quote Modal, 6× ProductCard Quote Modals, ContactForm, WhatsAppFloat | Does not query live Supabase; shows `Demo Specification` badges |
| `/about` | `app/about/page.tsx` | Server Component | Static `siteConfig` + hardcoded copy | Link to `/contact` | Brand mismatch (`ForgeFlow` h1 vs `SteelCore` metadata/DemoNotice); `h2 -> h4` skip; duplicate title suffix |
| `/products` | `app/products/page.tsx` | Async Server Component (**SSR**) | `getPublicCatalogProducts()` (Supabase w/ static fallback) | `ProductCatalogView` (search, category pills, reset) + `ProductCard` modals | Hardcoded `PRODUCTS_CATALOG.length` counts diverge from DB; search lacks `aria-label`; duplicate title suffix |
| `/products/[slug]` | `app/products/[slug]/page.tsx` | Async Server Component (**SSG** via `generateStaticParams`, no `revalidate`) | `getPublicProductBySlug()` + `getPublicCatalogProducts()` | WhatsApp link, `tel:` link, related `ProductCard` modals | 3× full table scans per render; unconditionally shows `"Demo Specification"` badge; hardcoded depot text; duplicate title suffix |
| `/services` | `app/services/page.tsx` | Server Component | Static `siteConfig` + hardcoded copy | `#retail`, `#wholesale`, `#bulk` anchors, `tel:`, WhatsApp, `/contact` | Invalid `lg:flex-row-reverse` on CSS grid; `<a><button>` nesting |
| `/contact` | `app/contact/page.tsx` | Server Component | Static `siteConfig` | `ContactForm` (simulated), Google Maps `<iframe>`, `tel:`, `mailto:`, WhatsApp | Form never persists; iframe omits `referrerPolicy` & `sandbox`; placeholder contact details |

---

## 3. Admin Portal Routes (22 Files — ALL `"use client"`, Zero Server Auth Guards)

| Route | File | Data Source / Actions Called | Modals / Forms / Controls | Status / Verified Defects |
|---|---|---|---|---|
| Layout | `app/admin/layout.tsx` | `supabase.auth.getUser()`, `onAuthStateChange` | Mobile drawer toggle, 10 sidebar links, Sign Out, Public Site, Staff Login | Bypasses only `/admin/login` (not `/print`); no `print:hidden`; no mobile backdrop/Escape; exact-match active state; close button lacks `aria-label`; sidebar claims RLS-protected |
| `/admin/login` | `app/admin/login/page.tsx` | `isSupabaseConfigured()`, `signInWithPassword()` | Email/password form, show/hide password, "Remember this terminal", "Self-service reset" | Remember checkbox **DEAD**; Self-service reset `<span>` **DEAD**; password toggle `tabIndex={-1}` |
| `/admin` | `app/admin/page.tsx` | `getInventoryDashboardStats()` | 4 fast-action links, low-stock card, ledger link | Unused `loading` state; no error state; mislabels `/adjust` as `"Stock Adjustment / Transfer"`; static `"ENFORCED"` badge |
| `/admin/billing` | `app/admin/billing/page.tsx` | `getInvoices`, `getInvoiceById`, `getInvoiceInternalDispatch`, `finalizeDraftInvoiceAction`, `cancelInvoiceAction`, `dispatchWhatsAppInvoice` | Status pills, search, Inspect modal, WhatsApp, Print (`_blank`), Finalize, Cancel (`window.confirm`) | Missing `partially_paid` pill; KPIs sum filtered array only; `issuedCount` omits `partially_paid`; `whatsAppNotice` leaks across inspections |
| `/admin/billing/new` | `app/admin/billing/new/page.tsx` | `getCustomers`, `getInventoryProducts`, `calculateAllocationAction`, `getVariantWarehouseStockAction`, `createInvoice`, `dispatchWhatsAppInvoice` | Customer select, dates, IGST toggle, dynamic line items, negotiation/Match/Use, allocation overrides, discount, Save Draft / Issue & Deduct, confirm modal | Ignores `?quoteRef=&rate=`; dead `notes` & `negotiationNotes` state; uses `cost * 1.15` instead of `sellingPrice`; hardcoded 18% GST; no round-off line; form stays editable after success |
| `/admin/billing/payments` | `app/admin/billing/payments/page.tsx` | `getOutstandingInvoices`, `recordPayment`, `getInvoicePayments`, `dispatchWhatsAppPaymentReminder` | 3 KPIs, 5 tabs, Record Pay modal, History modal, WhatsApp Reminder, Print link | Auto-close `setTimeout(1500)` not cleaned on unmount |
| `/admin/billing/[id]/print` | `app/admin/billing/[id]/print/page.tsx` | `getInvoiceById`, `getInvoicePayments`, `getBusinessSettings`, `getInvoiceInternalDispatch`, `dispatchWhatsAppInvoice` | Back link, Tax Invoice / Dispatch Slip toggle, WhatsApp, Print | Admin sidebar prints with invoice; **never shows IGST** (always CGST+SGST); hardcoded bank/UPI details; fallback pre-tax total bug; Back link hardcoded to `/payments` |
| `/admin/customers` | `app/admin/customers/page.tsx` | `getCustomers`, `createCustomer` | Search, Add Customer modal, Create Bill link | No edit/view/delete UI; `isConfigured` state unused; duplicate-submit window during `setTimeout` close |
| `/admin/inventory` | `app/admin/inventory/page.tsx` | `getInventoryDashboardStats`, `getInventoryProducts` | Fast actions, 6 KPIs, warehouse breakdown, Sync, search, status/category pills | Category pills use static `BASELINE_CATEGORIES`; `"View Credentials Setup"` points to `/admin/settings` (wrong target) |
| `/admin/inventory/adjust` | `app/admin/inventory/adjust/page.tsx` | `getInventoryProducts` (static fallback), `recordStockMovement` | Reads `?sku=`, product select, `+`/`-` toggle, projected balance, qty/reason, submit | Hardcodes `locationId` to `BASELINE_LOCATIONS[0].id` — **no warehouse selector or transfer** |
| `/admin/inventory/low-stock` | `app/admin/inventory/low-stock/page.tsx` | **NONE** (`BASELINE_PRODUCTS`) | Table, Create PO link, Procure link (`?sku=`) | **100% static mock**; `?sku=` ignored by target |
| `/admin/inventory/movements` | `app/admin/inventory/movements/page.tsx` | **NONE** (`BASELINE_MOVEMENTS`) | Search, type filter, CSV export, Record Movement link | **100% static mock**; unused `loading` state; `customer_return`/`supplier_return`/`damaged_scrap` have no UI forms |
| `/admin/inventory/products` | `app/admin/inventory/products/page.tsx` | `getProductsMaster`, `getProductCategories`, `createCategory`, `deleteCategory`, `archiveProduct` | Manage Categories modal, search, status tabs, category pills, archive/reactivate | Uses native `alert()`/`window.confirm()`; KPIs & counts reflect filtered subset |
| `/admin/inventory/products/new` | `app/admin/inventory/products/new/page.tsx` | `getProductCategories`, `createCategory`, `createProductMaster`, `uploadProductImage` | Product + initial variant form, auto-slug, quick category modal, image upload, optional opening stock | Error msg references "manual URL" input that doesn't exist; hardcoded `BASELINE_LOCATIONS` |
| `/admin/inventory/products/[id]` | `app/admin/inventory/products/[id]/page.tsx` | `getProductDetails`, `updateProductMaster`, `archiveProduct`, `createProductVariant`, `recordOpeningStockForVariant`, `getProductCategories` | View public link, Edit Specs modal, Archive (`window.confirm`), Add Variant modal, Opening Stock modal | Infinite loading screen when `product` is `null`; missing image upload/URL input in Edit modal; hardcoded `BASELINE_LOCATIONS`; unused `router` |
| `/admin/inventory/purchases` | `app/admin/inventory/purchases/page.tsx` | **NONE** (`samplePurchases`) | Search, Record New Inward link | **100% hardcoded mock (3 rows)**; newly created purchases never appear |
| `/admin/inventory/purchases/new` | `app/admin/inventory/purchases/new/page.tsx` | `getSuppliers`, `createSupplier`, `getInventoryProducts`, `createPurchaseReceipt` | Existing/New supplier toggle (GSTIN regex), invoice/date/location/notes, dynamic items, confirm modal | Ignores `?sku=` & `?supplierId=`; dead `supplierSearch` state; hardcoded `BASELINE_LOCATIONS` |
| `/admin/inventory/reports` | `app/admin/inventory/reports/page.tsx` | **NONE** (`BASELINE_*`) | 2 report pills (`valuation`/`location`), Print | **100% static mock**; hardcoded `"100% Balanced"` & `"68% Nominal"`; unused `"category"` type |
| `/admin/quotations` | `app/admin/quotations/page.tsx` | **NONE** (local `useState` array of 3) | Negotiate modal, Bill link (`?quoteRef=&rate=`), Direct Invoice link | **100% hardcoded mock**; edits lost on reload; no CRUD/search/filter/WhatsApp/approval |
| `/admin/settings` | `app/admin/settings/page.tsx` | `getBusinessSettings`, `updateBusinessSettings`, `checkWhatsAppStatus` | Business/tax/address/GST/prefix form, WhatsApp status cards | Missing Supabase setup UI (broken expectation from `/inventory`); missing bank/UPI fields |
| `/admin/storage` | `app/admin/storage/page.tsx` | `getStorageOverview`, `getFullySettledInvoices`, `getRemainingInvoices`, `scanStorageFiles`, `cleanUnreferencedFiles`, `triggerManualBackup`, `triggerRestoreTest`, `getBackupDashboardSummary` | 3 KPIs, 4 tabs, search/date filter, cleanup/preview modals, Backup Now, Restore Test | Hardcoded `"Verified Restorable"` (L1249), fallback `"Daily Encrypted Archive"`/`"Daily Vault Sync"` (L552,562), external `placehold.co` fallback (L1397) |
| `/admin/suppliers` | `app/admin/suppliers/page.tsx` | `getSuppliers`, `createSupplier` | Search, Record Purchase link, Add Supplier modal, Inward link | Lacks client GSTIN regex; no edit/delete/detail; `isConfigured` unused; `?supplierId=` ignored by target |

---

## 4. API & Auth Routes (3 Routes + Middleware)

| Route / File | Methods | Purpose | Key Defect |
|---|---|---|---|
| `middleware.ts` + `lib/supabase/middleware.ts` | All non-asset paths | Session refresh & intended `/admin/*` guard | **Admin redirect commented out (L71-78)**; bypassed when unconfigured; runs `getUser()` on every public request |
| `app/api/cron/backup/route.ts` | `GET`, `POST` | Daily backup trigger (`maxDuration = 300`) | **Auth bypassed if `CRON_SECRET` unset**; non-timing-safe `!==`; **no `vercel.json` cron**; live endpoint times out >15s |
| `app/auth/callback/route.ts` | `GET` | OAuth/PKCE code exchange | **Open redirect** on `next` query param |
| `app/auth/signout/route.ts` | `POST`, `GET` | Session logout | **`GET` handler enables CSRF logout** |

---

## 5. Broken Links, Query-Param Mismatches & Navigation Gaps

| Source | Target | Defect |
|---|---|---|
| `lib/config/site.ts:78` | `/admin/orders` | **Dead route (404)** — actual route is `/admin/billing` |
| `components/home/services-section.tsx:106` | `/services` | Ignores `svc.href` (`/services#retail`, `#wholesale`, `#bulk`) |
| `app/admin/quotations/page.tsx:267` | `/admin/billing/new?quoteRef=...&rate=...` | Target ignores `quoteRef` and `rate` |
| `app/admin/inventory/low-stock/page.tsx:173` | `/admin/inventory/purchases/new?sku=...` | Target ignores `sku` |
| `app/admin/suppliers/page.tsx:241` | `/admin/inventory/purchases/new?supplierId=...` | Target ignores `supplierId` |
| `app/admin/inventory/page.tsx:194` | `/admin/settings` (`"View Credentials Setup"`) | Wrong destination content (no Supabase setup UI) |
| `app/admin/page.tsx:297` | `/admin/inventory/adjust` (`"Stock Adjustment / Transfer"`) | Target has no transfer feature |
| `app/admin/billing/[id]/print/page.tsx:144` | `/admin/billing/payments` | Hardcoded Back link regardless of entry page |
| `app/admin/layout.tsx:200` | Breadcrumb | Exact-match `=== pathname` shows static `Module: Administration` on nested sub-routes |
| `components/layout/navbar.tsx:49,109` | Active nav | Exact-match fails to highlight `Products` on `/products/[slug]` |

**Unreachable/Unlinked in Sidebar:** `/admin/inventory/purchases`, `/movements`, `/low-stock`, `/reports`, `/adjust`, and `/admin/billing/new` have no direct sidebar link (only accessible via in-page links).  
**Missing Next.js Special Routes:** `app/loading.tsx`, `app/error.tsx`, `app/global-error.tsx`, `app/not-found.tsx`, `app/sitemap.ts`, `app/robots.ts`, `app/manifest.ts`, `app/favicon.ico`.

---

## 6. Shared Components Inventory (25 Files)

| Directory | Component | Directive | Used By | Notable Issues |
|---|---|---|---|---|
| `components/layout/` | `public-shell.tsx` | `"use client"` | `app/layout.tsx` | Forces layout & static catalog into client bundle |
| `components/layout/` | `top-bar.tsx` | Bundled client | `PublicShell` | Hardcoded hours (ignores `siteConfig`) |
| `components/layout/` | `navbar.tsx` | `"use client"` | `PublicShell` | Weird import `@/lib/../components/ui/button`; exact-match active; missing ARIA attrs; raw emojis |
| `components/layout/` | `footer.tsx` | Bundled client | `PublicShell` | Hardcoded `2026` & `"View All 10 Categories →"`; lists only 7/10 categories |
| `components/layout/` | `whatsapp-float.tsx` | `"use client"` | `PublicShell` | Contrast 1.98:1 (`white` on `#25D366`); hover-only label |
| `components/home/` | `hero.tsx` | `"use client"` | `app/page.tsx` | Low-res 640×480 hero JPG; `<a><button>` nesting; unused imports |
| `components/home/` | `about-section.tsx` | Server | `app/page.tsx` | `SteelCore` text; `h2 -> h4` skip; `#F5B82E` on white (1.78:1) |
| `components/home/` | `category-grid.tsx` | Server | `app/page.tsx` | Orphan 10th card on `lg:grid-cols-3`; amber contrast fail |
| `components/home/` | `featured-products.tsx` | Server | `app/page.tsx` | Static `PRODUCTS_CATALOG.slice(0,6)` instead of DB |
| `components/home/` | `why-choose-us.tsx` | Server | `app/page.tsx` | `SteelCore` text; `slate-400` on white (2.56:1) |
| `components/home/` | `services-section.tsx` | Server | `app/page.tsx` | Ignores `svc.href` anchor links |
| `components/home/` | `quotation-cta.tsx` | `"use client"` | `app/page.tsx` | Decorative overlay missing `pointer-events-none` |
| `components/home/` | `contact-section.tsx` | Server | `app/page.tsx` | Invalid `py-0.2`; iframe lacks `sandbox` |
| `components/products/` | `product-card.tsx` | `"use client"` | `/`, `/products`, `/products/[slug]` | Emerald button contrast 3.77:1; expects `weightEst`/`standardLength` omitted by `public-catalog.ts` |
| `components/products/` | `product-catalog-view.tsx` | `"use client"` | `/products` | Hardcoded `PRODUCTS_CATALOG.length`; stale `useState(initialCategory)`; search lacks `aria-label` |
| `components/forms/` | `contact-form.tsx` | `"use client"` | `/`, `/contact` | **100% simulated (`setTimeout 800`)**; weak phone regex; missing `noValidate` |
| `components/forms/` | `quote-form.tsx` | `"use client"` | Navbar, Hero, CTA, ProductCard | **100% simulated (`setTimeout 800`)**; `window.open` missing `noopener,noreferrer`; reset closes modal; dead error state |
| `components/ui/` | `button.tsx` | Server/Shared | Many | Invalid Tailwind `h-13` on `size="lg"` |
| `components/ui/` | `input.tsx` | Server/Shared | Forms | Non-unique label-derived `id`; missing `aria-invalid`/`aria-describedby` |
| `components/ui/` | `select.tsx` | Server/Shared | Forms | Same ID & ARIA gaps |
| `components/ui/` | `textarea.tsx` | Server/Shared | Forms | Same ID & ARIA gaps |
| `components/ui/` | `badge.tsx` | Server/Shared | **Unused** | Dead import only in `app/products/[slug]/page.tsx:19` |
| `components/ui/` | `demo-notice.tsx` | Server/Shared | Public pages | Default message says `SteelCore Industrial ERP` |
| `components/ui/` | `industrial-image.tsx` | `"use client"` | Many | Raw `<img>`; no `loading="lazy"`/`decoding="async"`; default alt `SteelCore`; doesn't reset state on `src` change |
| `components/ui/` | `modal.tsx` | `"use client"` | Public & Admin | No focus trap, no focus restore, missing `aria-labelledby`, close lacks `type="button"`, resets `overflow: "unset"` |

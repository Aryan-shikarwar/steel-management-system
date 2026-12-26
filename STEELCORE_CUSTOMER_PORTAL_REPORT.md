# SteelCore ERP — Customer Self-Service Portal & Public Lead Pipeline Report

**Date:** 2026-12-25  
**Scope:** Complete tenant-isolated Customer Self-Service Portal (`/portal`, `/portal/login`, `/portal/invoices/[id]`), strict PostgreSQL multi-tenant RLS (`migration 016`), real database-backed Public Enquiry Lead Pipeline replacing the simulated contact form, spam/abuse defenses, honest payment-gateway gating, and automated verification.

---

## 1. Customer Self-Service Portal Features

| Feature | Implementation | Isolation / Security Guarantee |
|---|---|---|
| **Secure Login** | [app/portal/login/page.tsx](file:///Users/aryan/steel-management-system/app/portal/login/page.tsx), `customerLoginAction` / `customerLogoutAction` (`lib/actions/customer-portal.ts`) | IP + email sliding-window rate limit, generic anti-enumeration error, active `customer_accounts` mapping check, hardened cookie flags, global sign-out, `/portal/*` middleware redirect w/ `Cache-Control: private, no-store` |
| **Product Catalogue** | `getPortalAuthorizedCatalog()` + `/portal` Catalog tab | Shows only active published products & variants (`is_active = true`) |
| **Authorized Stock Availability** | `toAuthorizedStockLabel()` (`lib/auth/customer-session.ts`) | Exposes coarse status only (`In Stock`, `Limited Stock`, `Confirm Lead Time`) — never leaks internal yard balances, margins, or supplier lots |
| **Quotation Requests** | `submitPortalQuotationRequest()` | Strictly bound to server-resolved `session.customerId` (`source: "customer_portal"`) |
| **Quotation History** | `getCustomerPortalDashboard()` + RLS `portal_quotations_own_select` | Strictly filtered by `customer_id = public.current_customer_id()` |
| **Order Placement** | `placeCustomerPortalOrder()` (`customer_orders`, `customer_order_items`) | Server-side authoritative catalog pricing & exact BigInt GST calculation (`calculateExactInvoice`) — never trusts client prices/totals; verifies address ownership |
| **Order Tracking** | `/portal` Orders tab + `dispatches` RLS (`portal_dispatches_own_select`) | Shows caller's own orders and opaque `TRK-XXXXXXXXXX` tracking codes |
| **Invoice Downloads** | [app/portal/invoices/[id]/page.tsx](file:///Users/aryan/steel-management-system/app/portal/invoices/%5Bid%5D/page.tsx), `getPortalInvoiceById()` | Strict IDOR protection (`eq("customer_id", session.customerId)` + `status <> 'draft'`); RLS `portal_invoices_own_select` & `portal_invoice_items_own_select` |
| **Payment History** | `getCustomerPortalDashboard()` + RLS `portal_payments_own_select` | Scoped through `invoices!inner(customer_id)` join |
| **Outstanding Balance** | Exact BigInt paise sum over caller's non-draft, non-cancelled invoices | Zero floating-point drift |
| **Support Requests** | `createCustomerSupportTicket()` (`customer_support_tickets`) | Strict `customer_id` RLS for insert/select; staff-only response updates |
| **Delivery Addresses** | `addCustomerAddress()`, `removeCustomerAddress()` (`customer_addresses`) | Indian 6-digit pincode & phone validation; soft-deactivate scoped to `session.customerId` |

---

## 2. Public Enquiry / Real Lead Pipeline

Replaced the simulated `Phase 1 Demonstration Mode` timeout in [components/forms/contact-form.tsx](file:///Users/aryan/steel-management-system/components/forms/contact-form.tsx) with [lib/actions/leads.ts](file:///Users/aryan/steel-management-system/lib/actions/leads.ts) (`submitPublicLeadAction`):

1. **Validation:** Name (2–120 chars), 10-digit Indian phone, optional valid email, message (5–2000 chars).
2. **Real Database Lead:** Inserts into `public.public_leads` (zero anonymous `SELECT` policy — only sales/management staff can read leads).
3. **Unique Reference Number:** Generates `LEAD-YYYY-XXXXXX` via CSPRNG.
4. **Sales Staff Notification:** Enqueues an internal `in_app` record in `public.notification_queue` plus audit log entry.
5. **Genuine Confirmation:** Returns the real persisted reference number — or an honest error message if the database is unconfigured (never fakes success).
6. **Duplicate Prevention:** Deterministic SHA-256 15-minute `idempotency_key` (`phone | normalized_message | 15m_bucket`) suppresses accidental double-submissions while preserving the original reference number.
7. **Spam & Abuse Defense:** Hidden honeypot field (`website`), minimum elapsed submit time check (`>= 1500ms`), and sliding-window IP + phone rate limiting (`RATE_LIMIT_POLICIES.PUBLIC_LEAD`).

---

## 3. Payment Gateway Security Policy

Implemented `getPaymentGatewayStatus()` in [lib/auth/customer-session.ts](file:///Users/aryan/steel-management-system/lib/auth/customer-session.ts):
- Online checkout is **intentionally disabled** unless all three server credentials exist (`RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, and `RAZORPAY_WEBHOOK_SECRET`).
- In unconfigured environments, `/portal` honestly displays NEFT / RTGS / UPI offline settlement guidance with UTR submission via support ticket.
- Zero client-side payment success redirects are trusted.

---

## 4. Database Migration, Rollback & Backup Sync

- **Migration:** [20261225000016_customer_portal_and_leads.sql](file:///Users/aryan/steel-management-system/supabase/migrations/20261225000016_customer_portal_and_leads.sql) — 6 additive tables (`customer_accounts`, `customer_addresses`, `customer_orders`, `customer_order_items`, `customer_support_tickets`, `public_leads`), `public.current_customer_id()` security-definer helper, and tenant-isolated RLS policies.
- **Rollback:** [20261225000016_rollback.sql](file:///Users/aryan/steel-management-system/supabase/migrations/rollback/20261225000016_rollback.sql).
- **Backup Engine Sync:** Added all 6 tables to `CORE_BUSINESS_TABLES` in [lib/backup/engine.ts](file:///Users/aryan/steel-management-system/lib/backup/engine.ts) (**46** tables total).

---

## 5. Verification Results

- **New Test Suite:** [tests/portal/customer-portal-and-leads.test.ts](file:///Users/aryan/steel-management-system/tests/portal/customer-portal-and-leads.test.ts) (4 tests verifying migration 016 tenant RLS, backup sync, middleware protection, real lead pipeline/anti-spam, server-side tenant binding, authoritative order pricing, coarse stock visibility, and webhook-gated payment checks).
- **`npm run lint`:** PASS (0 warnings, 0 errors)
- **`npm run typecheck`:** PASS (0 errors)
- **`npm test`:** PASS (**74/74 passed** across 17 suites)
- **`npm run build`:** PASS — compiled successfully, **50/50 static pages generated** (including `/portal`, `/portal/login`, `/portal/invoices/[id]`, and updated `/contact`).

---

## 6. Operational Prerequisites
1. Back up the database and apply migrations `013`, `014`, `015`, and `016` sequentially on Supabase PostgreSQL.
2. Provision customer portal user accounts by creating a Supabase Auth user and inserting its mapping into `public.customer_accounts`.
3. Only enable online checkout once payment gateway credentials **and** server-side HMAC webhook verification routes are configured and tested in staging.
4. For multi-region serverless deployments, replace the in-memory rate limiter backend in `lib/security/rate-limit.ts` with a distributed store (e.g., Upstash Redis / Vercel KV).

# SteelCore Industrial Systems — Full-Stack Steel Management & Multi-Warehouse ERP

**Live demo:** [SteelCore demo](https://steelcore-erp-two.vercel.app/)

A full-stack **Steel Trading, Inventory Ledger & Multi-Warehouse Distribution ERP** built with **Next.js 14 (App Router)**, **TypeScript**, **Tailwind CSS**, **Supabase PostgreSQL**, and **Supabase Auth / Storage**.

Designed to support any steel & hardware distribution business—from counter retail sales and contractor fabricators to multi-warehouse bulk project consignments.

---

## Core Architecture & Modules

### 1. Public Storefront & Product Catalog
- **Dynamic Product Directory (`/products`, `/products/[slug]`):** Filterable catalog across structural steel sections (CR/HR hollow pipes, MS angles, ISMC channels, flats, round/square/hex bars, and sheets) with technical specifications.
- **Quotation Request Portal:** Public enquiry modal with optional customer expected price per unit (`expected_price_per_unit`) and direct WhatsApp commercial routing.

### 2. Multi-Warehouse Inventory & Immutable Stock Ledger (`/admin/inventory`)
- **Append-Only Stock Ledger (`stock_movements`):** Every inward purchase receipt, opening stock entry, manual adjustment, sales deduction, and cancellation return is recorded as an immutable signed ledger entry.
- **Automatic Multi-Warehouse Allocation (`lib/inventory/allocation.ts`):**
  - Eliminates manual warehouse selection during normal billing.
  - Prioritizes single-warehouse fulfillment when possible to minimize split dispatches; deterministically splits across active warehouses when needed.
  - Reserves stock on `draft` invoices without mutating physical stock (`invoice_item_allocations`), deducts inventory once on finalization (`issued`) with idempotency protection, and reverses allocations cleanly upon cancellation.
  - Supports authorized manual warehouse overrides validated against real-time available stock.
- **Product, Variant & Category Management (`/admin/inventory/products`):** Multi-variant SKUs across pieces, kilograms, metres, bundles, and metric tonnes with Supabase Storage image handling.
- **Procurement & Supplier Resolution (`/admin/inventory/purchases/new`, `/admin/suppliers`):** Search/create suppliers with GSTIN validation and atomic purchase receipt posting.

### 3. Billing, Price Negotiation & Payments (`/admin/billing`, `/admin/billing/payments`)
- **Line-Item & Invoice-Level Negotiation:** Track standard price, customer expected price, counter-offer, final agreed rate, and invoice-level discounts with automatic GST recalculation (CGST/SGST intra-state or IGST inter-state).
- **Partial Payments & Overdue Tracking:** Record multi-installment settlements (Cash, UPI, Bank Transfer, Cheque), automatically compute outstanding balances, and flag invoices overdue past 30 days.
- **Dual Print Documents (`/admin/billing/[id]/print`):** Switch seamlessly between clean **Customer Tax Invoices** and **Internal Warehouse Dispatch Slips** showing yard-wise loading breakdowns.
- **Meta WhatsApp Cloud API Integration (`lib/whatsapp/client.ts`):** Server-side dispatch of approved `invoice_generated` and `payment_reminder` transactional templates with delivery audit logs.

### 4. Storage Governance & Encrypted Disaster Recovery (`/admin/storage`, `/api/cron/backup`)
- **Usage Monitoring & Safe File Cleanup:** Separate PostgreSQL and Supabase Storage usage tracking with threshold alerts and server-verified cleanup of unreferenced assets while strictly preserving finalized invoices and accounting records.
- **Automated AES-256-GCM Backups (`lib/backup/`):** Scheduled backup pipeline compressing and encrypting core relational tables and storage manifests with SHA-256 integrity verification and Cloudflare R2 target support.

---

## Tech Stack

- **Frontend:** Next.js 14 (App Router), React 18, TypeScript, Tailwind CSS, Lucide Icons
- **Backend & Database:** Next.js Server Actions, Supabase PostgreSQL, Row Level Security (RLS), Supabase Auth & Storage
- **Security & Integrity:** Server-side role authorization, append-only inventory movements, idempotent invoice finalization, and encrypted backup envelopes (`AES-256-GCM` + `SHA-256`)

---

## Local Setup

Requirements: Node.js 20+ and npm.

```bash
git clone https://github.com/Aryan-shikarwar/steel-management-system.git
cd steel-management-system
npm ci
cp .env.example .env.local
npm run dev
```

Configure the Supabase URL and anon key for the application. The service-role key, backup encryption key, cron secret, Cloudflare R2 credentials, and WhatsApp access token are server-only secrets; keep them in the deployment secret manager and never commit them.

Apply database migrations only after reviewing the SQL and confirming the target Supabase project. The backup endpoint intentionally fails closed when `CRON_SECRET` is absent, and backup encryption requires `BACKUP_ENCRYPTION_KEY`. Changing or losing the encryption key can make existing archives undecryptable.

## Validation

```bash
npm run lint
npm run build
```

The repository CI workflow runs lint and a production build on pull requests. These checks do not replace end-to-end verification against a disposable Supabase project, especially for invoice finalization, concurrent stock movements, payment reconciliation, RLS policies, and backup restoration.

## Production-readiness notes

- Inventory and billing actions require server-derived staff sessions and role permissions; database RLS remains a second enforcement layer.
- The immutable stock ledger and multi-warehouse allocation logic must be validated with real concurrent database transactions before production claims are made.
- Local baseline data is intended for development/preview use, not as a substitute for a configured production database.
- Backup encryption and remote storage require explicit secret configuration and a successful restore drill.


1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Configure environment variables:**
   Copy `.env.example` to `.env.local` and supply your Supabase project keys (plus optional WhatsApp Cloud API and Cloudflare R2 backup credentials).

3. **Apply SQL migrations:**
   Run the sequential migrations in `supabase/migrations/` (`001` through `012`) in your Supabase PostgreSQL instance.

4. **Start the development server:**
   ```bash
   npm run dev
   ```
   Open [http://localhost:3000](http://localhost:3000) for the public storefront or [http://localhost:3000/admin](http://localhost:3000/admin) for the ERP dashboard.


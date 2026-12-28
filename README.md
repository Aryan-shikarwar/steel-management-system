# ForgeFlow — Steel & Hardware Distribution ERP

ForgeFlow is a full-stack ERP application for steel and hardware distributors. It brings product catalogues, warehouse inventory, purchasing, supplier records, quotations, invoicing, payments, and operational reporting into one workflow.

**Live demonstration:** [ForgeFlow demo](https://steelcore-erp-two.vercel.app/)  
**Source code:** [Aryan-shikarwar/steel-management-system](https://github.com/Aryan-shikarwar/steel-management-system)

> **Demonstration status:** The deployed site is a product demonstration, not a verified production ERP. Do not use it for real customer records, inventory accounting, or payments until the production-readiness gates below have been completed.

## Product workflows

### Catalogue and inventory
- Product, category, SKU, and variant management.
- Multiple warehouse/location support.
- Stock movement history for receipts, adjustments, sales, and returns.
- Stock allocation for invoice fulfilment, including split allocation across warehouses.

### Purchasing and suppliers
- Supplier records and supplier lookup.
- Purchase entry and goods-receipt workflows.
- Inventory updates associated with purchase receipts.

### Quotations, billing, and payments
- Customer quotation enquiries.
- Invoice drafting and finalisation.
- Negotiated line-item pricing, discounts, and GST calculations.
- Partial payment recording and outstanding-balance tracking.
- Printable customer tax invoices and dispatch documents.

### Operations
- Administrative and customer workflows.
- Storage and asset-cleanup tools.
- Scheduled backup support, including encrypted archives and optional Cloudflare R2 storage.
- Optional WhatsApp Cloud API notifications.

## Technology

- **Application:** Next.js App Router, React, TypeScript
- **UI:** Tailwind CSS and Lucide icons
- **Server:** Next.js Server Actions
- **Database and authentication:** Supabase PostgreSQL, Supabase Auth, and Row Level Security
- **File storage:** Supabase Storage
- **Backup target:** Cloudflare R2 when configured

Installed versions and scripts are defined in `package.json` and `package-lock.json`.

## Local development

Requirements: Node.js and npm.

```bash
git clone https://github.com/Aryan-shikarwar/steel-management-system.git
cd steel-management-system
npm ci
cp .env.example .env.local
npm run dev
```

Configure the public Supabase URL and anonymous key in `.env.local`. Keep service-role keys, cron credentials, backup encryption keys, R2 credentials, and messaging tokens in server-side secret storage only. Never place them in a `NEXT_PUBLIC_` variable or commit them.

Apply SQL migrations only after reviewing their order and confirming the target Supabase project. Test schema changes against a disposable staging project before any production database.

## Engineering checks

```bash
npm run lint
npm run typecheck
npm test
npm run build
```

Database and browser suites, where configured:

```bash
npm run test:db
npm run test:e2e
```

A successful static build does not establish that Supabase RLS, server-action authorization, concurrent inventory updates, financial reconciliation, scheduled jobs, or backup restoration are correct in a deployed environment.

## Security and production-readiness

The repository contains historical security and release audit reports. They are point-in-time records, not proof of the current state. Some previously reported controls are now present in the source (including fail-closed middleware on protected routes, fail-closed cron backup authentication, required backup encryption configuration, normalized auth callback redirects, POST-only signout, and baseline HTTP security headers).

The remaining production gate is broader than those individual fixes. Before treating ForgeFlow as production-ready, complete and record all of the following against the current commit:

1. Review every Server Action and privileged Supabase client use. Require an active server-derived staff session and role permission for every sensitive read/write; do not bypass RLS after an authorization or query error.
2. Apply every migration from a clean staging database and run pgTAP/RLS tests for anonymous, unauthenticated, inactive, and each staff role.
3. Verify invoice finalisation, cancellation, payment posting, stock allocation, and stock movement under concurrent transactions with rollback and reconciliation checks.
4. Verify cron-secret configuration, encrypted backup creation, remote storage, and a successful restore drill. Preserve encryption-key continuity for existing archives.
5. Run lint, TypeScript, unit/integration, database, browser, and production build checks on the exact release commit.
6. Deploy to staging, run authenticated and unauthenticated route probes, inspect response headers and logs, and approve the release only after all gates pass.

Until those results are recorded, describe ForgeFlow as a substantial ERP project and deployed demonstration—not as a production-verified financial or inventory system.

## Repository structure

- `supabase/migrations/` — ordered database migrations.
- `tests/` — unit, integration, security, integrity, and browser tests.
- `docs/` and `STEELCORE_*_REPORT.md` — design, audit, and verification notes.
- `.env.example` — environment variable names and configuration guidance.

## Licensing

No repository-level license is currently declared. Confirm the redistribution rights for inherited source code and third-party assets before adding a license or redistributing the project. Preserve applicable upstream notices.

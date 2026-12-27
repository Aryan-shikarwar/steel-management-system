# SteelCore ERP (ForgeFlow) — Steel Distribution Management

ForgeFlow is a web-based ERP project for steel and hardware distributors. It is designed around the work involved in maintaining product and warehouse stock, purchasing from suppliers, preparing quotations, issuing invoices, and recording customer payments.

**Live application:** [steelcore-erp-two.vercel.app](https://steelcore-erp-two.vercel.app/)

## What the system covers

### Product catalogue

- Public product listings and individual product pages.
- Product categories and variants for common steel and hardware items.
- Technical and commercial product information.
- Customer quotation enquiries, including expected-price details.

### Inventory and warehouses

- Product and variant management.
- Stock movement history for receipts, adjustments, sales, and returns.
- Multiple warehouse support.
- Stock allocation for invoice fulfilment, including split allocation when one warehouse cannot fulfil the full quantity.
- Draft invoice reservations and stock updates during invoice finalisation.

### Purchasing and suppliers

- Supplier records and supplier lookup.
- Purchase entry and goods receipt workflows.
- GSTIN-aware supplier information.
- Inventory updates associated with purchase receipts.

### Billing and payments

- Invoice creation and finalisation.
- Negotiated line-item pricing and discounts.
- GST calculation for applicable intra-state and inter-state transactions.
- Partial payment recording and outstanding-balance tracking.
- Customer tax invoices and warehouse dispatch documents.

### Operations and maintenance

- Customer and administrative workflows.
- Storage usage and asset-cleanup tooling.
- Scheduled backup support, including encrypted backup data and Cloudflare R2 integration.
- WhatsApp Cloud API support for configured invoice and payment notifications.

## Stack

- **Application:** Next.js 14 App Router, React 18, TypeScript
- **UI:** Tailwind CSS and Lucide icons
- **Backend:** Next.js Server Actions
- **Database and authentication:** Supabase PostgreSQL, Supabase Auth, and Row Level Security
- **File storage:** Supabase Storage
- **Backup target:** Cloudflare R2 (when configured)

## Run locally

### Requirements

- Node.js compatible with the installed Next.js version
- npm
- A Supabase project for database-backed workflows

### Install dependencies

```bash
git clone https://github.com/Aryan-shikarwar/steel-management-system.git
cd steel-management-system
npm install
```

### Configure the environment

Copy the example file:

```bash
cp .env.example .env.local
```

Fill in the Supabase values and any optional integration credentials required for the features you want to run. Use the variable names documented in the example file. Keep real credentials out of Git.

### Apply database migrations

Apply the SQL files in supabase/migrations/ to your Supabase project in their intended order. Review the migration notes and verify the target database before applying changes to a production environment.

### Start the application

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). The public catalogue is available from the root navigation; administrative routes require the appropriate authenticated role.

## Deployment and verification status

The deployed site is a demonstration of the product workflows, not a statement that a live steel distributor can safely run production transactions on the current deployment.

The repository's dated independent release and security reviews (December 25–26, 2026) recorded unresolved schema/runtime alignment, migration-safety, atomic transaction integration, and production deployment-verification issues. The project should **not be treated as production-ready** until those findings are re-checked and closed against a staging Supabase database, the deployed Vercel build, and verified backup/restore procedures.

The audit reports in the repository are historical snapshots. Use the latest source, migrations, and staging verification results when assessing current readiness; a report or local test pass is not a substitute for a live database and deployment check.

## Checks

The repository includes scripts for static checks, application tests, database tests, and browser tests:

```bash
npm run lint
npm run typecheck
npm test
npm run build
```

Where the required local services and credentials are available, the database and browser suites can also be run:

```bash
npm run test:db
npm run test:e2e
```

A successful local build does not by itself confirm that production database migrations, authentication policies, scheduled jobs, or third-party integrations are configured correctly.

## Repository notes

- SQL migrations are in [supabase/migrations/](./supabase/migrations/).
- Automated tests are in [tests/](./tests/).
- The example environment file is [.env.example](./.env.example).

## License

A license file is not currently included in this repository. Confirm the rights to the inherited source code and assets before redistribution, and add the applicable license and third-party notices when those rights are established.

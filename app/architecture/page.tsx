import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, ShieldCheck, Database, Calculator, Layers, CheckCircle2 } from "lucide-react";
import { RECRUITER_ARCHITECTURE } from "@/lib/demo/dataset";
import { Alert } from "@/components/ui/alert";

export const metadata: Metadata = {
  title: "Engineering Architecture",
  description:
    "Verified architecture documentation for SteelCore ERP: Next.js App Router, PostgreSQL migrations 001–018, RBAC/RLS, atomic RPCs, BigInt paise finance, steel weight engine, and testing methodology.",
};

const STACK_LAYERS: Array<{ layer: string; details: React.ReactNode }> = [
  {
    layer: "Presentation",
    details: (
      <>
        Next.js 14.2 App Router, TypeScript strict mode, Tailwind CSS editorial design tokens, and build-time bundled Newsreader / Work Sans / JetBrains Mono typography.
      </>
    ),
  },
  {
    layer: "Application / Domain",
    details: (
      <>
        Server Actions (<code className="font-mono text-[11px] bg-mist px-1 py-0.5 rounded-xs">lib/actions/*</code>) backed by pure, unit-tested engines (
        <code className="font-mono text-[11px] bg-mist px-1 py-0.5 rounded-xs">lib/finance/decimal.ts</code>,{" "}
        <code className="font-mono text-[11px] bg-mist px-1 py-0.5 rounded-xs">lib/inventory/steel-calculator.ts</code>,{" "}
        <code className="font-mono text-[11px] bg-mist px-1 py-0.5 rounded-xs">lib/operations/*</code>,{" "}
        <code className="font-mono text-[11px] bg-mist px-1 py-0.5 rounded-xs">lib/auth/roles.ts</code>).
      </>
    ),
  },
  {
    layer: "Authentication & RBAC",
    details: (
      <>
        Supabase Auth validated via <code className="font-mono text-[11px] bg-mist px-1 py-0.5 rounded-xs">getUser()</code> server-side, deterministic multi-role precedence resolution, 8 canonical roles, active-profile checks, and fail-closed middleware (
        <code className="font-mono text-[11px] bg-mist px-1 py-0.5 rounded-xs">503</code> +{" "}
        <code className="font-mono text-[11px] bg-mist px-1 py-0.5 rounded-xs">private, no-store</code> when unconfigured).
      </>
    ),
  },
  {
    layer: "Database & Transactions",
    details: (
      <>
        Supabase PostgreSQL migrations <code className="font-mono text-[11px] bg-mist px-1 py-0.5 rounded-xs">001–018</code> with rollback scripts for pending{" "}
        <code className="font-mono text-[11px] bg-mist px-1 py-0.5 rounded-xs">013–018</code>, RLS isolation policies, append-only ledger/audit triggers, and atomic RPCs (
        <code className="font-mono text-[11px] bg-mist px-1 py-0.5 rounded-xs">rpc_record_stock_movement</code>,{" "}
        <code className="font-mono text-[11px] bg-mist px-1 py-0.5 rounded-xs">rpc_transfer_stock</code>,{" "}
        <code className="font-mono text-[11px] bg-mist px-1 py-0.5 rounded-xs">rpc_record_payment_atomic</code>,{" "}
        <code className="font-mono text-[11px] bg-mist px-1 py-0.5 rounded-xs">rpc_issue_credit_note_atomic</code>).
      </>
    ),
  },
];

const TEST_MATRIX: Array<{ suite: React.ReactNode; status: "Verified locally" | "Staging required"; detail: React.ReactNode }> = [
  {
    suite: (
      <>
        Unit / Integrity / Security / Operations (<code className="font-mono text-[11px]">npm test</code>)
      </>
    ),
    status: "Verified locally",
    detail:
      "124 passing assertions covering BigInt GST math, 13-profile weight calculator, cutting optimization, weighbridge 3-way reconciliation, RFQ landed cost, quality control magic bytes, fulfilment FSM, inventory aging, and RBAC matrix.",
  },
  {
    suite: (
      <>
        Playwright Browser E2E (<code className="font-mono text-[11px]">npm run test:e2e</code>)
      </>
    ),
    status: "Verified locally",
    detail: (
      <>
        12 passing tests across desktop (<code className="font-mono text-[11px]">1280×720</code>) and mobile (
        <code className="font-mono text-[11px]">390×844</code>) covering public routes, catalogue filtering, calculator, login accessibility, and fail-closed admin protection.
      </>
    ),
  },
  {
    suite: (
      <>
        PostgreSQL Integration &amp; pgTAP (<code className="font-mono text-[11px]">npm run test:db</code>)
      </>
    ),
    status: "Staging required",
    detail: (
      <>
        SQL suites (<code className="font-mono text-[11px]">01_rbac_and_rls.pgtap.sql</code>,{" "}
        <code className="font-mono text-[11px]">02_transactions_and_integrity.pgtap.sql</code>) and Node DB suites (
        <code className="font-mono text-[11px]">schema-alignment.db.test.ts</code>,{" "}
        <code className="font-mono text-[11px]">atomic-rpcs.db.test.ts</code>) are written and skip cleanly locally until staging PostgreSQL credentials are provided.
      </>
    ),
  },
];

export default function ArchitecturePage() {
  return (
    <div className="surface-brushed-steel min-h-screen py-12">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
        <div className="border-b border-gunmetal pb-6 flex flex-col lg:flex-row lg:items-end justify-between gap-4">
          <div className="space-y-2 max-w-3xl">
            <p className="text-sm font-medium text-copper-dark">
              Engineering documentation · Verified implementation
            </p>
            <h1 className="font-heading text-display-lg font-normal text-gunmetal leading-tight">
              SteelCore ERP <em className="italic">architecture</em>
            </h1>
            <p className="text-sm sm:text-base text-ink-muted leading-relaxed">
              Every claim on this page corresponds directly to code and SQL migrations in this repository. Pending staging checks are labeled explicitly.
            </p>
          </div>
          <Link
            href="/demo"
            className="inline-flex items-center justify-center gap-2 h-10 px-5 bg-steel text-white hover:bg-steel-hover rounded-full text-xs font-semibold uppercase tracking-[0.06em] transition-colors flex-shrink-0"
          >
            <span>Open Guided Demo</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        <Alert variant="info" title="Demo Security Boundary">
          SteelCore ERP does <strong>not</strong> include an anonymous super-admin account or disable authorization in demo mode. The interactive sandbox at <code className="font-mono">/demo</code> runs strictly against isolated in-memory fictional data with zero database writes.
        </Alert>

        {/* Stack Layers Table */}
        <section className="space-y-4">
          <h2 className="font-heading text-display-md font-normal text-gunmetal flex items-center gap-2.5">
            <Layers className="w-5 h-5 text-steel" /> Stack &amp; layer responsibilities
          </h2>
          <div className="bg-white border border-silver rounded-2xl overflow-x-auto shadow-elevation-1">
            <table className="w-full text-xs">
              <thead className="surface-satin-silver border-b border-silver font-mono text-[10px] uppercase tracking-wider text-ink-muted text-left">
                <tr>
                  <th className="p-4 w-56">Layer</th>
                  <th className="p-4">Verified Implementation</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-mist-border">
                {STACK_LAYERS.map((row) => (
                  <tr key={row.layer}>
                    <td className="p-4 font-mono font-semibold text-ink">{row.layer}</td>
                    <td className="p-4 text-ink-muted leading-relaxed">{row.details}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* Subsystem Highlights */}
        <section className="space-y-4">
          <h2 className="font-heading text-display-md font-normal text-gunmetal flex items-center gap-2.5">
            <Database className="w-5 h-5 text-steel" /> Core engineering modules
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {RECRUITER_ARCHITECTURE.map((item) => (
              <div key={item.title} className="bg-white rounded-xl border border-silver p-5 space-y-2 shadow-elevation-1">
                <h3 className="font-heading text-editorial-sm font-medium text-gunmetal">{item.title}</h3>
                <p className="text-sm text-ink-muted leading-relaxed">{item.summary}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Testing Methodology */}
        <section className="space-y-4">
          <h2 className="font-heading text-display-md font-normal text-gunmetal flex items-center gap-2.5">
            <ShieldCheck className="w-5 h-5 text-steel" /> Testing methodology &amp; honest status
          </h2>
          <div className="bg-white border border-silver rounded-2xl divide-y divide-silver-light shadow-elevation-1 overflow-hidden">
            {TEST_MATRIX.map((t, i) => (
              <div key={i} className="p-5 grid grid-cols-1 lg:grid-cols-12 gap-3 items-start text-xs">
                <div className="lg:col-span-4 font-mono font-semibold text-ink">{t.suite}</div>
                <div className="lg:col-span-2">
                  <span
                    className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-xs font-mono text-[10px] uppercase border ${
                      t.status === "Verified locally"
                        ? "bg-status-success-bg border-status-success-border text-status-success"
                        : "bg-status-warning-bg border-status-warning-border text-status-warning"
                    }`}
                  >
                    {t.status === "Verified locally" && <CheckCircle2 className="w-3 h-3" />}
                    {t.status}
                  </span>
                </div>
                <p className="lg:col-span-6 text-ink-muted leading-relaxed">{t.detail}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Quick Links */}
        <div className="flex flex-wrap gap-3 pt-2 border-t border-silver">
          <Link href="/demo" className="inline-flex items-center gap-2 h-10 px-5 bg-steel text-white hover:bg-steel-hover rounded-full text-xs font-semibold uppercase tracking-[0.06em]">
            <span>Explore Guided Demo</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
          <Link href="/calculator" className="inline-flex items-center gap-2 h-10 px-5 bg-mist-soft text-ink hover:bg-mist-deep border border-mist-border-strong rounded-full text-xs font-semibold uppercase tracking-[0.06em]">
            <Calculator className="w-3.5 h-3.5 text-copper-dark" />
            <span>Steel Weight Calculator</span>
          </Link>
        </div>
      </div>
    </div>
  );
}

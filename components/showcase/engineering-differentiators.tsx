import React from "react";

const DIFFERENTIATORS = [
  {
    code: "01",
    title: "PostgreSQL transaction architecture",
    spec: "Migrations 001–018",
    detail: "Normalized relational schema with locked RPCs, SELECT ... FOR UPDATE payment locking, foreign keys, and idempotency keys defined in SQL migrations (staging PostgreSQL apply pending).",
  },
  {
    code: "02",
    title: "Role-based access & tenant isolation",
    spec: "8 roles · RLS",
    detail: "Eight canonical staff roles with Separation of Duties CHECK constraints, audit logs with secret redaction, and customer_id RLS policies isolating the self-service portal.",
  },
  {
    code: "03",
    title: "Append-only stock ledger",
    spec: "Immutable triggers",
    detail: "Database triggers block UPDATE and DELETE on stock_movements, audit_logs, issued credit_notes, and dispatch_events so historical balances remain traceable.",
  },
  {
    code: "04",
    title: "Exact financial precision",
    spec: "BigInt paise",
    detail: "Monetary totals, GST splits, discounts, round-off, landed costs, and credit notes compute using scaled integer BigInt arithmetic instead of IEEE 754 floating-point numbers.",
  },
  {
    code: "05",
    title: "Steel-specific calculations",
    spec: "13 section profiles",
    detail: "Explicit material densities (mild steel, SS304, SS316, aluminium), IS 1786 TMT rebar formula, surface area, cut-list wastage estimates, and actual weighbridge vs. theoretical checks.",
  },
];

export function EngineeringDifferentiators() {
  return (
    <section className="py-20 lg:py-24 surface-gunmetal text-[#CBD5E1] border-b border-white/10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-end pb-6 border-b border-white/15">
          <div className="lg:col-span-8 space-y-2">
            <p className="text-sm font-medium text-copper-light">Technical architecture</p>
            <h2 className="font-heading text-display-md font-normal text-[#F8F9FC]">
              Engineered for auditability, <em className="italic text-copper-light">not vanity dashboards.</em>
            </h2>
          </div>
          <p className="lg:col-span-4 text-sm text-[#94A3B8] lg:text-right">
            Every listed item corresponds to verified code or staged SQL migrations in this repository.
          </p>
        </div>

        <div className="divide-y divide-white/10 border-b border-white/10">
          {DIFFERENTIATORS.map((d) => (
            <div key={d.code} className="py-6 grid grid-cols-1 md:grid-cols-12 gap-4 items-baseline">
              <div className="md:col-span-1 font-mono text-xs text-copper-light">{d.code}</div>
              <div className="md:col-span-5">
                <h3 className="font-heading text-editorial-sm font-medium text-[#F8F9FC]">{d.title}</h3>
                <p className="text-xs text-[#94A3B8] mt-1">{d.spec}</p>
              </div>
              <p className="md:col-span-6 text-sm text-[#CBD5E1] leading-relaxed">{d.detail}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

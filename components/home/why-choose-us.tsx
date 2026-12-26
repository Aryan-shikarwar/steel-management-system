import React from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";

const STANDARDS = [
  {
    code: "STD-01",
    title: "Exact Decimal Billing",
    metric: "BIGINT PAISE",
    body: "Invoice totals, CGST/SGST/IGST splits, discounts, credit notes, and outstanding balances are computed using integer paise arithmetic — zero floating-point rounding drift.",
  },
  {
    code: "STD-02",
    title: "Append-Only Stock Ledger",
    metric: "5 UNITS",
    body: "Pieces, bundles, running metres, kilograms, and metric tonnes post as immutable ledger movements with idempotency keys and warehouse-level reconciliation.",
  },
  {
    code: "STD-03",
    title: "Heat & MTC Traceability",
    metric: "BATCH LINK",
    body: "Track mill heat numbers, chemical/mechanical certificates, theoretical vs. weighbridge weight variance, and dispatch manifests from mill receipt to customer site.",
  },
  {
    code: "STD-04",
    title: "Human-Controlled Workflows",
    metric: "8 ROLES · SOD",
    body: "Separation of Duties blocks self-approval on discounts and stock overrides. BOQ extraction and reorder intelligence always require explicit human verification.",
  },
];

export function WhyChooseUs() {
  return (
    <section className="py-16 lg:py-20 bg-basalt text-mineral border-b border-basalt-700">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-end pb-6 border-b border-basalt-600">
          <div className="lg:col-span-8 space-y-2">
            <p className="font-mono text-[11px] font-medium uppercase tracking-[0.14em] text-oxide-light">
              02 / Engineering Controls
            </p>
            <h2 className="font-heading text-3xl sm:text-4xl font-bold uppercase text-mineral-surface leading-none">
              Built for accountable steel operations.
            </h2>
          </div>
          <div className="lg:col-span-4 lg:text-right">
            <Link
              href="/calculator"
              className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.08em] text-mineral hover:text-oxide-light border-b border-basalt-600 hover:border-oxide-light pb-0.5 transition-colors"
            >
              <span>Inspect Weight Formulas</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-px bg-basalt-700 border border-basalt-700">
          {STANDARDS.map((item) => (
            <div key={item.code} className="bg-basalt-900 p-6 flex flex-col justify-between gap-6">
              <div className="space-y-3">
                <div className="flex items-center justify-between font-mono text-[10px] uppercase tracking-[0.1em]">
                  <span className="text-oxide-light">{item.code}</span>
                  <span className="text-mineral/60">{item.metric}</span>
                </div>
                <h3 className="font-heading text-xl font-bold uppercase text-mineral-surface leading-tight">
                  {item.title}
                </h3>
                <p className="text-xs text-mineral/75 leading-relaxed">
                  {item.body}
                </p>
              </div>
              <div className="h-0.5 w-8 bg-oxide" aria-hidden="true" />
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

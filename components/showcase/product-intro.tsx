import React from "react";
import { ArrowRight } from "lucide-react";

const PIPELINE = [
  { step: "1", label: "Procurement", detail: "Purchase orders, goods receipt notes, and landed cost." },
  { step: "2", label: "Inventory", detail: "Stock movements and reservations across five units." },
  { step: "3", label: "Sales", detail: "Quotations, BOQ review, and margin floor checks." },
  { step: "4", label: "Billing", detail: "GST invoices, credit notes, and outstanding balances." },
  { step: "5", label: "Dispatch", detail: "Payload limits, heat numbers, and delivery tracking." },
];

export function ProductIntro() {
  return (
    <section className="py-20 lg:py-24 surface-industrial-light border-b border-silver">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-14">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-5 space-y-3">
            <p className="text-sm font-medium text-copper-dark">
              The operational problem
            </p>
            <h2 className="font-heading text-display-lg font-normal text-gunmetal">
              Replace disconnected spreadsheets with <em className="italic">one system</em> of record.
            </h2>
          </div>
          <div className="lg:col-span-7 space-y-4 text-base text-ink-muted leading-[1.72] max-w-2xl">
            <p>
              Steel distribution breaks down when piece counts live in one notebook, weighbridge tonnage in another, customer pricing in chat threads, and GST invoices in separate billing software. Rounding drift, oversold yards, unverified BOQs, and missing heat certificates follow immediately.
            </p>
            <p>
              SteelCore ERP brings those stages onto a single relational schema with explicit material densities, decimal-safe financial math, role-based approval controls, and human verification before any commercial commitment.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          {PIPELINE.map((node, idx) => (
            <div
              key={node.step}
              className="rounded-xl bg-mist border border-silver p-5 flex flex-col justify-between gap-4 shadow-elevation-1"
            >
              <div className="flex items-center justify-between text-xs font-medium">
                <span className="w-6 h-6 rounded-full bg-copper-subtle text-copper-dark inline-flex items-center justify-center font-mono text-[11px]">
                  {node.step}
                </span>
                {idx < PIPELINE.length - 1 && (
                  <ArrowRight className="w-3.5 h-3.5 text-ink-subtle hidden lg:block" aria-hidden="true" />
                )}
              </div>
              <div>
                <h3 className="font-heading text-editorial-sm font-medium text-gunmetal">
                  {node.label}
                </h3>
                <p className="text-sm text-ink-muted leading-relaxed mt-1.5">{node.detail}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

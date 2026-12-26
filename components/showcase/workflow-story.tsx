import React from "react";

const STEPS = [
  { num: "01", title: "Purchase order received", actor: "Procurement", detail: "Supplier order logged with ordered quantity, unit basis, mill reference, and GST rate." },
  { num: "02", title: "Material inspected", actor: "Quality & Yard", detail: "Heat number registered, Mill Test Certificate uploaded for review, and actual vs. theoretical weight checked." },
  { num: "03", title: "Stock recorded", actor: "Inventory Ledger", detail: "Goods receipt posts an immutable positive movement to the destination warehouse and storage bin." },
  { num: "04", title: "Customer quotation generated", actor: "Sales Desk", detail: "Quote built from catalogue or human-verified BOQ with customer pricing tiers and role discount checks." },
  { num: "05", title: "Order approved", actor: "Manager / SoD", detail: "Any discount or margin floor exception routes to an independent approver (requester cannot self-approve)." },
  { num: "06", title: "Material dispatched", actor: "Logistics", detail: "Dispatch manifest validated against vehicle payload limit, with append-only delivery milestones and tracking code." },
  { num: "07", title: "Invoice generated", actor: "Accounts", detail: "Exact BigInt GST invoice issued; partial payments, allocations, and credit notes reconcile against the invoice ledger." },
];

export function WorkflowStory() {
  return (
    <section className="py-20 lg:py-24 surface-brushed-steel border-b border-silver">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-start">
          <div className="lg:col-span-4 space-y-3 lg:sticky lg:top-28">
            <p className="text-sm font-medium text-copper-dark">
              Operational workflow
            </p>
            <h2 className="font-heading text-display-md font-normal text-gunmetal">
              From mill receipt to settled <em className="italic">GST invoice.</em>
            </h2>
            <p className="text-[15px] text-ink-muted leading-relaxed">
              An illustrative seven-stage operating sequence showing how every department writes to the same auditable transaction chain.
            </p>
          </div>

          <ol className="lg:col-span-8 rounded-2xl bg-white border border-silver divide-y divide-silver-light shadow-elevation-2 overflow-hidden">
            {STEPS.map((step) => (
              <li key={step.num} className="px-6 py-5 grid grid-cols-1 sm:grid-cols-12 gap-2.5 sm:gap-5 items-baseline">
                <span className="sm:col-span-1 font-mono text-xs font-medium text-copper-dark">
                  {step.num}
                </span>
                <div className="sm:col-span-4">
                  <h3 className="font-heading text-lg font-medium text-gunmetal leading-snug">
                    {step.title}
                  </h3>
                  <span className="text-xs font-medium text-steel">
                    {step.actor}
                  </span>
                </div>
                <p className="sm:col-span-7 text-sm text-ink-muted leading-relaxed">
                  {step.detail}
                </p>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}

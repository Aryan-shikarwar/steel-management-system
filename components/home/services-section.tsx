import React from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";

const SERVICES = [
  {
    id: "retail",
    href: "/services#retail",
    code: "SRV-01",
    title: "Fabricator & Retail Supply",
    description:
      "Small-lot structural sections, cut lengths, and workshop dispatch quantities with explicit unit conversion across pieces, metres, and kilograms.",
    specs: ["Piece & running-metre billing", "Dimensional variant lookup", "Walk-in quotation desk"],
  },
  {
    id: "wholesale",
    href: "/services#wholesale",
    code: "SRV-02",
    title: "Dealer & Wholesale Distribution",
    description:
      "Bundle and metric-tonne allocation across multiple warehouses with customer-specific pricing rules and GST-compliant tax invoicing.",
    specs: ["Multi-warehouse allocation", "Dynamic contract pricing", "Account balance ledger"],
  },
  {
    id: "bulk",
    href: "/services#bulk",
    code: "SRV-03",
    title: "Project & Bulk BOQ Dispatch",
    description:
      "Structured Bill of Quantities intake with mandatory human review, heat/batch traceability, and theoretical vs. weighbridge weight reconciliation.",
    specs: ["Human-verified BOQ intake", "Weighment variance checks", "Heat & MTC dispatch records"],
  },
];

export function ServicesSection() {
  return (
    <section className="py-16 lg:py-20 bg-mineral border-b border-mineral-border">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Asymmetrical 4 / 8 editorial rail — distinct from Section 01 index grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
          <div className="lg:col-span-4 space-y-4 lg:sticky lg:top-24">
            <p className="font-mono text-[11px] font-medium uppercase tracking-[0.14em] text-oxide-dark">
              03 / Supply Architecture
            </p>
            <h2 className="font-heading text-3xl sm:text-4xl font-bold uppercase text-basalt leading-[0.98]">
              Three commercial fulfillment modes.
            </h2>
            <p className="text-sm text-slag leading-relaxed">
              Whether supplying a single fabrication shop or staging multi-truck structural tonnage for an industrial site, every movement posts to one auditable ledger.
            </p>
            <div className="pt-2">
              <Link
                href="/services"
                className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.08em] text-pine hover:text-oxide-dark border-b border-pine hover:border-oxide-dark pb-0.5 transition-colors"
              >
                <span>View Service Specifications</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>

          <div className="lg:col-span-8 divide-y divide-basalt border-t border-b border-basalt">
            {SERVICES.map((svc) => (
              <div key={svc.id} className="py-7 grid grid-cols-1 sm:grid-cols-12 gap-6 items-start">
                <div className="sm:col-span-2 font-mono text-xs font-semibold text-oxide-dark tracking-wider">
                  {svc.code}
                </div>
                <div className="sm:col-span-10 space-y-3">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <h3 className="font-heading text-2xl font-bold uppercase text-basalt leading-tight">
                      {svc.title}
                    </h3>
                    <Link
                      href={svc.href}
                      className="inline-flex items-center gap-1 font-mono text-[11px] uppercase tracking-wider text-pine hover:text-oxide-dark transition-colors"
                    >
                      <span>Details</span>
                      <ArrowRight className="w-3 h-3" />
                    </Link>
                  </div>
                  <p className="text-sm text-slag leading-relaxed max-w-2xl">
                    {svc.description}
                  </p>
                  <div className="flex flex-wrap gap-x-6 gap-y-1 pt-1 font-mono text-[11px] text-basalt">
                    {svc.specs.map((spec) => (
                      <span key={spec} className="before:content-['—_'] before:text-oxide">
                        {spec}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

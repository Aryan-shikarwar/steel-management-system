import React from "react";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";

const LEDGER_CAPABILITIES = [
  {
    code: "CAP-03",
    title: "Steel Weight Calculations",
    href: "/calculator",
    detail: "13 geometric profiles including ISMB I-beams, channels, SHS/RHS, TMT rebar (d²/162.2), and chequered plates with explicit material densities and Actual Weighbridge Weight vs. Theoretical Weight variance.",
  },
  {
    code: "CAP-04",
    title: "Procurement",
    href: "/admin/inventory/purchases",
    detail: "Supplier records, purchase orders, Goods Receipt Notes, purchase returns, and weighted-average Landed Cost calculation.",
  },
  {
    code: "CAP-05",
    title: "Quotations & BOQ Intake",
    href: "/admin/boq",
    detail: "Multi-line enquiries, negotiated pricing, discount-limit enforcement, CSV/TSV/text BOQ extraction with mandatory human verification before quote conversion.",
  },
  {
    code: "CAP-06",
    title: "GST Billing & Credit Notes",
    href: "/admin/billing",
    detail: "Draft-to-issued tax invoices, exact BigInt CGST/SGST/IGST splits, round-off tracking, partial payment allocations, and immutable issued credit notes.",
  },
];

const COMPACT_CAPABILITIES = [
  { code: "CAP-07", title: "Customer Management", desc: "Accounts, GSTIN validation, credit limits, contract price lists, and tenant-isolated self-service portal.", href: "/admin/customers" },
  { code: "CAP-08", title: "Batch Traceability", desc: "Heat Numbers, Mill Test Certificate review workflows, barcode tags, and QR payload lookup.", href: "/admin/traceability" },
  { code: "CAP-09", title: "Dispatch & Fleet", desc: "Vehicle registry, payload overload blocking, append-only delivery milestones, and opaque public tracking.", href: "/admin/logistics" },
  { code: "CAP-10", title: "Financial Reporting", desc: "Review stock valuation, Outstanding Balances, gross margins, and advisory reorder suggestions in one report.", href: "/admin/analytics" },
];

export function CapabilitiesSection() {
  return (
    <section id="capabilities" className="py-16 lg:py-20 bg-mineral border-b border-mineral-border">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-end pb-6 border-b border-basalt">
          <div className="lg:col-span-8 space-y-2">
            <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-oxide-dark font-medium">
              03 / Platform Capabilities
            </p>
            <h2 className="font-heading text-3xl sm:text-4xl font-bold uppercase text-basalt leading-none">
              Ten connected operational modules.
            </h2>
          </div>
          <p className="lg:col-span-4 text-xs text-slag leading-relaxed lg:text-right">
            Organized across three distinct views: core stock architecture, commercial ledger workflows, and governance controls.
          </p>
        </div>

        {/* Layout A: Two asymmetrical hero feature plates (CAP-01 & CAP-02) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 border border-basalt bg-mineral-surface p-6 sm:p-8 flex flex-col justify-between gap-6">
            <div className="space-y-3">
              <div className="flex items-center justify-between font-mono text-[10px] uppercase tracking-[0.1em]">
                <span className="text-oxide-dark font-semibold">CAP-01 · Core Ledger</span>
                <span className="text-slag">PC · BDL · M · KG · MT</span>
              </div>
              <h3 className="font-heading text-3xl font-bold uppercase text-basalt leading-tight">
                Inventory Control
              </h3>
              <p className="text-sm text-slag leading-relaxed max-w-xl">
                Every opening balance, inward receipt, sales deduction, scrap entry, and adjustment writes as an append-only ledger movement with idempotency protection and role-gated negative-stock overrides.
              </p>
            </div>
            <div className="pt-4 border-t border-mineral-border flex flex-wrap items-center justify-between gap-3">
              <span className="font-mono text-[11px] text-basalt">Reorder thresholds · Movement audit log</span>
              <Link href="/admin/inventory" prefetch={false} className="inline-flex items-center gap-1 font-mono text-[11px] uppercase tracking-wider text-pine hover:text-oxide-dark">
                <span>Inspect</span><ArrowUpRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>

          <div className="lg:col-span-5 border border-mineral-border-strong bg-pine text-mineral-surface p-6 sm:p-8 flex flex-col justify-between gap-6">
            <div className="space-y-3">
              <p className="font-mono text-[10px] uppercase tracking-[0.1em] text-[#CFE0D6]">
                CAP-02 · Spatial Stock
              </p>
              <h3 className="font-heading text-3xl font-bold uppercase text-mineral-surface leading-tight">
                Multi-Warehouse Operations
              </h3>
              <p className="text-sm text-mineral/85 leading-relaxed">
                Track balances across multiple yards, sheds, bays, and rack bins. Run allocation plans and paired inter-warehouse transfers (source deduction + destination receipt).
              </p>
            </div>
            <div className="pt-4 border-t border-mineral/20 flex items-center justify-between">
              <span className="font-mono text-[11px] text-mineral/80">Bins · Allocation · Transfers</span>
              <Link href="/admin/inventory/adjust" prefetch={false} className="inline-flex items-center gap-1 font-mono text-[11px] uppercase tracking-wider text-mineral-surface hover:text-oxide-light">
                <span>Open</span><ArrowUpRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>
        </div>

        {/* Layout B: Ruled editorial index rows (CAP-03 to CAP-06) */}
        <div className="border-t border-b border-basalt divide-y divide-mineral-border bg-mineral-surface">
          {LEDGER_CAPABILITIES.map((item) => (
            <div key={item.code} className="px-5 py-5 grid grid-cols-1 md:grid-cols-12 gap-4 items-baseline">
              <span className="md:col-span-2 font-mono text-[11px] font-medium text-oxide-dark">{item.code}</span>
              <h3 className="md:col-span-3 font-heading text-xl font-bold uppercase text-basalt">{item.title}</h3>
              <p className="md:col-span-6 text-xs sm:text-sm text-slag leading-relaxed">{item.detail}</p>
              <div className="md:col-span-1 md:text-right">
                <Link href={item.href} aria-label={`Explore ${item.title}`} className="inline-flex items-center gap-1 font-mono text-[10px] uppercase text-pine hover:text-oxide-dark">
                  View <ArrowUpRight className="w-3 h-3" />
                </Link>
              </div>
            </div>
          ))}
        </div>

        {/* Layout C: Compact 4-column basalt specification strip (CAP-07 to CAP-10) */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-px bg-basalt-700 border border-basalt-700">
          {COMPACT_CAPABILITIES.map((item) => (
            <Link key={item.code} href={item.href} className="group bg-basalt p-5 flex flex-col justify-between gap-4 hover:bg-basalt-700 transition-colors">
              <div className="space-y-2">
                <span className="font-mono text-[10px] text-oxide-light tracking-wider">{item.code}</span>
                <h3 className="font-heading text-lg font-bold uppercase text-mineral-surface leading-tight">
                  {item.title}
                </h3>
                <p className="text-xs text-mineral/75 leading-relaxed">{item.desc}</p>
              </div>
              <span className="font-mono text-[10px] uppercase text-mineral/60 group-hover:text-oxide-light inline-flex items-center gap-1">
                Open Module <ArrowUpRight className="w-3 h-3" />
              </span>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}

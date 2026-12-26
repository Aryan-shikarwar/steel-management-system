import React from "react";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { IndustrialImage } from "@/components/ui/industrial-image";

export function InventorySpotlight() {
  return (
    <section id="platform" className="py-20 lg:py-24 surface-satin-silver border-b border-silver scroll-mt-24">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-center">
        <div className="lg:col-span-6">
          <figure className="rounded-2xl overflow-hidden bg-white border border-silver shadow-elevation-2">
            <div className="aspect-[16/10] w-full bg-gunmetal">
              <IndustrialImage
                src="/images/products/pipes.jpg"
                fallbackSrc="/images/products/pipes.svg"
                alt="Stacked large-diameter steel pipes stored on timber dunnage"
                sizes="(max-width: 1024px) 100vw, 50vw"
              />
            </div>
            <figcaption className="px-5 py-3 text-xs text-ink-subtle flex justify-between gap-2">
              <span>Hollow sections stored on timber dunnage</span>
              <span className="font-mono text-[11px]">pc · bdl · m · kg · mt</span>
            </figcaption>
          </figure>
        </div>

        <div className="lg:col-span-6 space-y-6">
          <div className="space-y-3">
            <p className="text-sm font-medium text-copper-dark">Inventory &amp; warehouses</p>
            <h2 className="font-heading text-display-md font-normal text-gunmetal">
              Track physical stock and <em className="italic">reservations</em> separately.
            </h2>
            <p className="text-base text-ink-muted leading-[1.7]">
              Record opening balances, inward receipts, sales deductions, and paired inter-warehouse transfers against an append-only ledger. Database triggers prevent historical stock movements from being edited or deleted silently.
            </p>
          </div>

          <dl className="rounded-xl bg-white/80 border border-silver divide-y divide-silver-light px-5 text-sm">
            <div className="py-3.5 grid grid-cols-12 gap-3">
              <dt className="col-span-5 font-medium text-gunmetal">Multi-unit stock</dt>
              <dd className="col-span-7 text-ink-muted">Pieces, bundles, running metres, kilograms, and metric tonnes.</dd>
            </div>
            <div className="py-3.5 grid grid-cols-12 gap-3">
              <dt className="col-span-5 font-medium text-gunmetal">Warehouse bins</dt>
              <dd className="col-span-7 text-ink-muted">Yard, shed, bay, and rack locations with allocation priority rules.</dd>
            </div>
            <div className="py-3.5 grid grid-cols-12 gap-3">
              <dt className="col-span-5 font-medium text-gunmetal">Transfer integrity</dt>
              <dd className="col-span-7 text-ink-muted">Source deduction and destination receipt execute inside one atomic RPC.</dd>
            </div>
          </dl>

          <Link
            href="/admin/inventory"
            prefetch={false}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-steel hover:text-copper-dark transition-colors"
          >
            <span>Open inventory module</span>
            <ArrowUpRight className="w-4 h-4" />
          </Link>
        </div>
      </div>
    </section>
  );
}

export function ProcurementSpotlight() {
  return (
    <section className="py-20 lg:py-24 surface-gunmetal text-[#F8F9FC] border-b border-white/10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-center">
        <div className="lg:col-span-5 space-y-5 order-2 lg:order-1">
          <p className="text-sm font-medium text-copper-light">Procurement &amp; suppliers</p>
          <h2 className="font-heading text-display-md font-normal text-[#F8F9FC]">
            Capture landed cost at every <em className="italic text-copper-light">goods receipt.</em>
          </h2>
          <p className="text-base text-[#CBD5E1] leading-[1.7]">
            Compare supplier quotations before placing purchase orders, track partial versus complete receipts, and roll freight and loading charges into weighted-average landed cost instead of relying on base steel rate alone.
          </p>
          <ul className="space-y-2.5 pt-3 border-t border-white/15 text-sm text-[#E2E8F0]">
            <li>• Supplier profiles, GSTIN records &amp; purchase history</li>
            <li>• Goods receipt notes tied to ordered vs. received quantity</li>
            <li>• Purchase returns and supplier payment tracking</li>
          </ul>
          <Link
            href="/admin/inventory/purchases"
            prefetch={false}
            className="inline-flex items-center gap-1.5 pt-2 text-sm font-medium text-copper-light hover:text-white transition-colors"
          >
            <span>Inspect procurement queue</span>
            <ArrowUpRight className="w-4 h-4" />
          </Link>
        </div>

        <div className="lg:col-span-7 order-1 lg:order-2">
          <figure className="rounded-2xl overflow-hidden border border-white/15 bg-[#101B33] shadow-elevation-3">
            <div className="aspect-[16/10] w-full bg-[#0B1324]">
              <IndustrialImage
                src="/images/general/services-wholesale.jpg"
                fallbackSrc="/images/general/services-wholesale.svg"
                alt="Strapped metal coil loaded on flatbed truck marked with gross and net weighment"
                sizes="(max-width: 1024px) 100vw, 55vw"
              />
            </div>
            <figcaption className="px-5 py-3 text-xs text-[#94A3B8] flex justify-between">
              <span>Coil gross and net weighment at loading</span>
              <span>GRN · Landed cost</span>
            </figcaption>
          </figure>
        </div>
      </div>
    </section>
  );
}

export function CalculationsSpotlight() {
  return (
    <section className="py-20 lg:py-24 surface-industrial-light surface-tech-grid border-b border-silver">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-center">
        <div className="lg:col-span-5 space-y-5">
          <p className="text-sm font-medium text-copper-dark">Steel calculations</p>
          <h2 className="font-heading text-display-md font-normal text-gunmetal">
            Separate theoretical weight from <em className="italic">weighbridge</em> weight.
          </h2>
          <p className="text-base text-ink-muted leading-[1.7]">
            Thirteen geometric section calculators run from one shared SI-unit engine with explicit material densities (mild steel, galvanized, SS304, SS316, aluminium) and live cross-section dimension diagrams.
          </p>
          <div className="grid grid-cols-2 gap-3 pt-1">
            <div className="p-4 rounded-xl bg-mist border border-silver">
              <span className="text-sm font-semibold text-gunmetal block">13 profiles</span>
              <span className="text-xs text-ink-muted mt-1 block">Bars, angles, channels, ISMB, SHS/RHS, pipes, plates, rebar</span>
            </div>
            <div className="p-4 rounded-xl bg-mist border border-silver">
              <span className="text-sm font-semibold text-steel block">Tolerance check</span>
              <span className="text-xs text-ink-muted mt-1 block">Flags weighbridge variance % before posting inward stock</span>
            </div>
          </div>
          <Link
            href="/calculator"
            className="inline-flex items-center gap-2 h-11 px-5 bg-steel text-white hover:bg-steel-hover rounded-full text-sm font-medium shadow-elevation-1 transition-colors"
          >
            <span>Open weight calculator</span>
            <ArrowUpRight className="w-4 h-4" />
          </Link>
        </div>

        <div className="lg:col-span-7">
          <figure className="rounded-2xl overflow-hidden border border-silver bg-white shadow-elevation-2">
            <div className="px-5 py-2.5 bg-mist border-b border-silver text-xs text-ink-subtle flex justify-between">
              <span>Live app screenshot · /calculator</span>
              <span className="font-mono text-[11px]">SI Metric</span>
            </div>
            <div className="aspect-[16/10] w-full bg-white">
              <IndustrialImage
                src="/images/screenshots/screen-calculator.jpg"
                alt="Screenshot of SteelCore steel weight calculator with SHS cross-section diagram"
                sizes="(max-width: 1024px) 100vw, 55vw"
              />
            </div>
          </figure>
        </div>
      </div>
    </section>
  );
}

export function CommercialSpotlight() {
  return (
    <section className="py-20 lg:py-24 surface-brushed-steel border-b border-silver">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-center">
        <div className="lg:col-span-7">
          <figure className="rounded-2xl overflow-hidden border border-silver bg-white shadow-elevation-2">
            <div className="px-5 py-2.5 bg-mist border-b border-silver text-xs text-ink-subtle flex justify-between">
              <span>Live app screenshot · /boq</span>
              <span className="text-copper-dark font-medium">Verification required</span>
            </div>
            <div className="aspect-[16/10] w-full bg-white">
              <IndustrialImage
                src="/images/screenshots/screen-boq.jpg"
                alt="Screenshot of the SteelCore Bill of Quantities builder interface"
                sizes="(max-width: 1024px) 100vw, 55vw"
              />
            </div>
          </figure>
        </div>

        <div className="lg:col-span-5 space-y-5">
          <p className="text-sm font-medium text-copper-dark">Quotations &amp; GST billing</p>
          <h2 className="font-heading text-display-md font-normal text-gunmetal">
            Human-reviewed BOQs through settled <em className="italic">tax invoices.</em>
          </h2>
          <p className="text-base text-ink-muted leading-[1.7]">
            Parsed BOQ rows wait in <code className="font-mono text-xs bg-white px-1.5 py-0.5 rounded border border-silver">awaiting_verification</code> until a reviewer confirms grade, section, and quantity. Approved quotes convert to GST invoices computed in exact BigInt paise with split CGST/SGST/IGST, partial payments, and immutable issued credit notes.
          </p>
          <div className="flex flex-wrap gap-5 pt-2 text-sm font-medium">
            <Link href="/boq" className="text-steel hover:text-copper-dark border-b border-steel/40 hover:border-copper-dark transition-colors">
              Try BOQ builder
            </Link>
            <Link href="/admin/billing" prefetch={false} className="text-steel hover:text-copper-dark border-b border-steel/40 hover:border-copper-dark transition-colors">
              Billing module
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}

export function TraceabilitySpotlight() {
  return (
    <section className="py-20 lg:py-24 surface-industrial-light border-b border-silver">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-end pb-6 border-b border-silver">
          <div className="lg:col-span-7 space-y-2">
            <p className="text-sm font-medium text-copper-dark">Traceability &amp; dispatch</p>
            <h2 className="font-heading text-display-md font-normal text-gunmetal">
              Heat numbers, mill certificates, and <em className="italic">opaque delivery links.</em>
            </h2>
          </div>
          <p className="lg:col-span-5 text-sm text-ink-muted lg:text-right leading-relaxed">
            Tag inward batches with heat numbers, verify Mill Test Certificates before release, block overloaded vehicles, and share tracking URLs that expose zero customer pricing.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          <figure className="lg:col-span-5 rounded-2xl overflow-hidden border border-silver bg-mist flex flex-col shadow-elevation-1">
            <div className="aspect-[4/3] w-full bg-gunmetal">
              <IndustrialImage
                src="/images/products/square-rods.jpg"
                fallbackSrc="/images/products/square-rods.svg"
                alt="Machined solid square and round steel bar ends prepared for batch identification"
                sizes="(max-width: 1024px) 100vw, 40vw"
              />
            </div>
            <figcaption className="p-5 text-sm text-ink-muted space-y-1.5 mt-auto">
              <p className="font-medium text-gunmetal">Batch &amp; barcode lookup</p>
              <p>Code-39 SVG labels and structured <code className="font-mono text-xs bg-white px-1 py-0.5 rounded border border-silver">SC1|SKU=...|HEAT=...</code> QR payloads resolve directly in the traceability scanner.</p>
            </figcaption>
          </figure>

          <figure className="lg:col-span-7 rounded-2xl overflow-hidden border border-silver bg-white flex flex-col shadow-elevation-2">
            <div className="px-5 py-2.5 bg-mist border-b border-silver text-xs text-ink-subtle flex justify-between">
              <span>Live app screenshot · /track</span>
              <span className="font-medium text-status-success">Zero customer PII</span>
            </div>
            <div className="aspect-[16/10] w-full bg-white flex-1">
              <IndustrialImage
                src="/images/screenshots/screen-track.jpg"
                alt="Screenshot of SteelCore public dispatch tracking page"
                sizes="(max-width: 1024px) 100vw, 55vw"
              />
            </div>
            <div className="px-5 py-3 border-t border-silver flex flex-wrap justify-between items-center gap-2 text-xs">
              <span className="font-mono text-[11px] text-ink-subtle">Code format: TRK-XXXXXXXXXX</span>
              <Link href="/track" className="font-medium text-steel hover:text-copper-dark inline-flex items-center gap-1 transition-colors">
                <span>Open public tracker</span>
                <ArrowUpRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </figure>
        </div>
      </div>
    </section>
  );
}

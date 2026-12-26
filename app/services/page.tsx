import React from "react";
import Link from "next/link";
import { Metadata } from "next";
import {
  ShoppingCart,
  Truck,
  Building,
  CheckCircle2,
  ArrowRight,
  Calculator,
  FileSpreadsheet,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { DemoNotice } from "@/components/ui/demo-notice";
import { IndustrialImage } from "@/components/ui/industrial-image";

export const metadata: Metadata = {
  title: "Supported Workflows",
  description:
    "How SteelCore ERP supports retail counter orders, wholesale tiered pricing, and bulk BOQ project dispatch.",
};

export default function ServicesPage() {
  return (
    <div className="bg-mineral text-ink">
      {/* Banner */}
      <div className="bg-ink py-16 text-paper border-b border-concrete">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-3">
          <span className="font-mono text-xs font-medium uppercase tracking-widest text-oxide-light">
            Fulfillment Modes Supported by SteelCore
          </span>
          <h1 className="font-heading text-4xl sm:text-5xl font-bold tracking-tight text-paper">
            Distribution Workflows
          </h1>
          <p className="text-concrete text-base max-w-2xl leading-relaxed">
            SteelCore ERP configures around how steel stockholders actually sell: single-piece counter sales, bundle wholesale trade, and staged project consignments.
          </p>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 space-y-16">
        <DemoNotice
          title="Software Capability Guide"
          message="These workflows describe what steel distributors run inside SteelCore ERP. SteelCore does not directly stock, sell, or transport steel."
        />

        {/* Workflow 1: Counter & Small-Lot Orders */}
        <div id="retail" className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center scroll-mt-24">
          <div className="lg:col-span-6 space-y-4">
            <span className="font-mono text-[11px] font-medium uppercase tracking-widest text-oxide-text inline-flex items-center gap-2">
              <ShoppingCart className="w-3.5 h-3.5" />
              <span>Workflow 01 · Counter &amp; Small Lots</span>
            </span>
            <h2 className="font-heading text-3xl font-bold text-ink">
              Piece-Level Counter Sales
            </h2>
            <p className="text-sm sm:text-base text-muted leading-relaxed">
              Handle single lengths and small fabrication lots with piece-to-kilogram conversion, immediate Stock Reservations, and GST invoice issuance without separate cashbook entries.
            </p>

            <ul className="space-y-2.5 text-xs sm:text-sm text-ink/85 pt-2">
              <li className="flex items-start gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-forest flex-shrink-0 mt-0.5" />
                <span>Track single-piece balances alongside standard 6 m and 12 m lengths.</span>
              </li>
              <li className="flex items-start gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-forest flex-shrink-0 mt-0.5" />
                <span>Record Stock Movements against the exact yard, bay, or rack bin.</span>
              </li>
              <li className="flex items-start gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-forest flex-shrink-0 mt-0.5" />
                <span>Issue GST invoices with partial or full payment allocations and Outstanding Balance tracking.</span>
              </li>
            </ul>

            <div className="pt-2">
              <Link href="/calculator">
                <Button variant="secondary" size="md">
                  <Calculator className="w-4 h-4 mr-2" />
                  <span>Open Weight Calculator</span>
                </Button>
              </Link>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="rounded-sm overflow-hidden border border-concrete h-80 bg-ink">
              <IndustrialImage
                src="/images/general/services-retail.jpg"
                fallbackSrc="/images/general/services-retail.svg"
                alt="Reference photo of stacked steel sections for small-lot dispatch"
              />
            </div>
          </div>
        </div>

        {/* Workflow 2: Wholesale & Tiered Distribution */}
        <div id="wholesale" className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center scroll-mt-24 pt-12 border-t border-concrete">
          <div className="lg:col-span-6 lg:order-2 space-y-4">
            <span className="font-mono text-[11px] font-medium uppercase tracking-widest text-oxide-text inline-flex items-center gap-2">
              <Truck className="w-3.5 h-3.5" />
              <span>Workflow 02 · Wholesale Accounts</span>
            </span>
            <h2 className="font-heading text-3xl font-bold text-ink">
              Tiered Pricing &amp; Bundle Dispatch
            </h2>
            <p className="text-sm sm:text-base text-muted leading-relaxed">
              Manage regional stockists and repeat workshop accounts with customer-specific price lists, credit limits, discount approval thresholds, and multi-warehouse allocation.
            </p>

            <ul className="space-y-2.5 text-xs sm:text-sm text-ink/85 pt-2">
              <li className="flex items-start gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-forest flex-shrink-0 mt-0.5" />
                <span>Select eligible contract rate tiers automatically while enforcing margin floors.</span>
              </li>
              <li className="flex items-start gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-forest flex-shrink-0 mt-0.5" />
                <span>Monitor reorder thresholds and receive advisory replenishment suggestions from actual Stock Movements.</span>
              </li>
              <li className="flex items-start gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-forest flex-shrink-0 mt-0.5" />
                <span>Reconcile Actual Weighbridge Weight against Theoretical Weight before releasing Dispatch manifests.</span>
              </li>
            </ul>

            <div className="pt-2">
              <Link href="/demo">
                <Button variant="primary" size="md">
                  <span>Inspect in Guided Demo</span>
                  <ArrowRight className="w-4 h-4 ml-2" />
                </Button>
              </Link>
            </div>
          </div>

          <div className="lg:col-span-6 lg:order-1">
            <div className="rounded-sm overflow-hidden border border-concrete h-80 bg-ink">
              <IndustrialImage
                src="/images/general/services-wholesale.jpg"
                fallbackSrc="/images/general/services-wholesale.svg"
                alt="Reference photo of bundled structural steel ready for dispatch"
              />
            </div>
          </div>
        </div>

        {/* Workflow 3: Project BOQ & Heat Traceability */}
        <div id="bulk" className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center scroll-mt-24 pt-12 border-t border-concrete">
          <div className="lg:col-span-6 space-y-4">
            <span className="font-mono text-[11px] font-medium uppercase tracking-widest text-oxide-text inline-flex items-center gap-2">
              <Building className="w-3.5 h-3.5" />
              <span>Workflow 03 · High Tonnage &amp; BOQ</span>
            </span>
            <h2 className="font-heading text-3xl font-bold text-ink">
              BOQ Intake &amp; Phased Project Fulfillment
            </h2>
            <p className="text-sm sm:text-base text-muted leading-relaxed">
              Parse CSV/TSV or pasted structural Bills of Quantities into reviewable line items, require human verification before quotation conversion, and link outward consignments to verified Heat Numbers.
            </p>

            <ul className="space-y-2.5 text-xs sm:text-sm text-ink/85 pt-2">
              <li className="flex items-start gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-forest flex-shrink-0 mt-0.5" />
                <span>Mandatory human verification blocks unreviewed BOQ rows from turning into quotations.</span>
              </li>
              <li className="flex items-start gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-forest flex-shrink-0 mt-0.5" />
                <span>Associate inward Goods Receipt Notes with Material Grades, Heat Numbers, and Mill Test Certificates.</span>
              </li>
              <li className="flex items-start gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-forest flex-shrink-0 mt-0.5" />
                <span>Track staged Dispatch milestones using opaque public tracking codes without exposing customer pricing.</span>
              </li>
            </ul>

            <div className="pt-2">
              <Link href="/boq">
                <Button variant="secondary" size="md">
                  <FileSpreadsheet className="w-4 h-4 mr-2" />
                  <span>Open BOQ Builder</span>
                </Button>
              </Link>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="rounded-sm overflow-hidden border border-concrete h-80 bg-ink">
              <IndustrialImage
                src="/images/general/services-bulk.jpg"
                fallbackSrc="/images/general/services-bulk.svg"
                alt="Reference photo of heavy structural steel staging for project delivery"
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}


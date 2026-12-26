import React from "react";
import Link from "next/link";
import { Metadata } from "next";
import {
  CheckCircle2,
  ArrowRight,
  Truck,
  Scale,
  FileCheck,
} from "lucide-react";
import { siteConfig } from "@/lib/config/site";
import { Button } from "@/components/ui/button";
import { DemoNotice } from "@/components/ui/demo-notice";

export const metadata: Metadata = {
  title: "About SteelCore ERP",
  description:
    "Overview of SteelCore ERP — software for steel distribution, multi-warehouse inventory ledgers, Goods Receipt Notes, GST billing, and dispatch tracking.",
};

export default function AboutPage() {
  return (
    <div className="bg-mineral text-ink">
      {/* Subpage Header Banner */}
      <div className="bg-ink py-16 lg:py-20 text-paper relative overflow-hidden border-b border-concrete">
        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-3xl space-y-3">
            <span className="font-mono text-xs font-medium uppercase tracking-widest text-oxide-light">
              Software Overview
            </span>
            <h1 className="font-heading text-4xl sm:text-5xl font-bold tracking-tight text-paper">
              About {siteConfig.name}
            </h1>
            <p className="text-concrete text-base sm:text-lg leading-relaxed">
              Operational software built specifically for steel distributors, stockholders, and fabrication material suppliers.
            </p>
          </div>
        </div>
      </div>

      {/* Main Content Area */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 space-y-16">
        <DemoNotice
          title="Software Demonstration Platform"
          message="SteelCore ERP is a software product, not an operating steel warehouse. All catalogue entries, sample stock balances, and contact placeholders shown in this build are illustrative demonstration records."
        />

        {/* Narrative & System Facts */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
          <div className="lg:col-span-7 space-y-6">
            <div className="space-y-2">
              <span className="font-mono text-xs font-medium uppercase tracking-widest text-oxide-text">
                What SteelCore Does
              </span>
              <h2 className="font-heading text-3xl font-bold text-ink">
                One ledger from supplier mill receipt to settled GST invoice.
              </h2>
            </div>

            <p className="text-ink/85 leading-relaxed text-sm sm:text-base">
              <strong>{siteConfig.name}</strong> models the day-to-day reality of steel distribution: stock held simultaneously in pieces, bundles, running metres, kilograms, and metric tonnes; Material Grades tied to Heat Numbers and Mill Test Certificates; and pricing that depends on customer tiers and Landed Cost.
            </p>

            <p className="text-ink/85 leading-relaxed text-sm sm:text-base">
              Each operator deployment connects its own warehouses, storage bins, staff roles, GST configuration, and customer accounts on PostgreSQL. This public build demonstrates the interface, calculation engines, and workflow rules without live customer data.
            </p>

            <div className="pt-2 grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="p-4 bg-paper rounded-sm border border-concrete">
                <h4 className="font-semibold text-sm text-ink flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-forest" />
                  <span>Theoretical vs. Actual Weight</span>
                </h4>
                <p className="text-xs text-muted mt-1">
                  Compare SI-unit Theoretical Weight against Actual Weighbridge Weight before accepting inward stock or posting Dispatch manifests.
                </p>
              </div>

              <div className="p-4 bg-paper rounded-sm border border-concrete">
                <h4 className="font-semibold text-sm text-ink flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-forest" />
                  <span>Auditable Stock Movements</span>
                </h4>
                <p className="text-xs text-muted mt-1">
                  Record Goods Receipt Notes, Stock Reservations, inter-warehouse transfers, and sales deductions against an append-only inventory ledger.
                </p>
              </div>
            </div>
          </div>

          <div className="lg:col-span-5">
            <div className="rounded-sm overflow-hidden border border-ink/20 bg-ink text-paper p-6 space-y-6">
              <h3 className="font-heading text-lg font-semibold text-paper border-b border-paper/15 pb-3">
                Platform Specification
              </h3>

              <div className="space-y-4 text-xs">
                <div>
                  <span className="font-mono text-paper/60 block uppercase tracking-wider text-[10px]">
                    Product
                  </span>
                  <span className="font-semibold text-paper text-sm">
                    {siteConfig.name}
                  </span>
                </div>

                <div>
                  <span className="font-mono text-paper/60 block uppercase tracking-wider text-[10px]">
                    Deployment Model
                  </span>
                  <span className="text-paper/85">
                    Configurable web ERP (Next.js App Router + Supabase PostgreSQL)
                  </span>
                </div>

                <div>
                  <span className="font-mono text-paper/60 block uppercase tracking-wider text-[10px]">
                    Supported Units
                  </span>
                  <span className="text-paper/85">
                    Pieces (pc), Bundles (bdl), Running Metres (m), Kilograms (kg), Metric Tonnes (MT)
                  </span>
                </div>

                <div>
                  <span className="font-mono text-paper/60 block uppercase tracking-wider text-[10px]">
                    Reference Material Families
                  </span>
                  <span className="text-paper/85">
                    CR/HR Hollow Sections, MS Angles, ISMC Channels, Square/Round/Hex Bars, Flats, HR/CR &amp; Galvanized Sheets
                  </span>
                </div>

                <div>
                  <span className="font-mono text-paper/60 block uppercase tracking-wider text-[10px]">
                    Build Status
                  </span>
                  <span className="text-paper/85">
                    Software demonstration build — staging database verification required before production rollout
                  </span>
                </div>
              </div>

              <div className="pt-2">
                <Link href="/demo">
                  <Button variant="primary" size="md" className="w-full justify-center">
                    <span>Open Guided Demo</span>
                    <ArrowRight className="w-4 h-4 ml-1.5" />
                  </Button>
                </Link>
              </div>
            </div>
          </div>
        </div>

        {/* Operating Standards Supported by the Software */}
        <div className="space-y-8 pt-8 border-t border-concrete">
          <div className="max-w-2xl space-y-2">
            <h2 className="font-heading text-2xl sm:text-3xl font-bold text-ink">
              Operational Controls Built Into the Schema
            </h2>
            <p className="text-xs sm:text-sm text-muted">
              Rules enforced in application code and staged PostgreSQL migrations — independent of any specific distributor deployment.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="p-6 bg-paper rounded-sm border border-concrete space-y-3">
              <Scale className="w-7 h-7 text-forest stroke-[1.5]" />
              <h3 className="font-semibold text-base text-ink">Weighment Discipline</h3>
              <p className="text-xs text-muted leading-relaxed">
                Theoretical Weight formulas stay strictly separate from Actual Weighbridge Weight readings, with explicit variance tolerances for inward and outward checks.
              </p>
            </div>

            <div className="p-6 bg-paper rounded-sm border border-concrete space-y-3">
              <Truck className="w-7 h-7 text-forest stroke-[1.5]" />
              <h3 className="font-semibold text-base text-ink">Dispatch Verification</h3>
              <p className="text-xs text-muted leading-relaxed">
                Vehicle records include payload limits so Dispatch manifests reject overloaded consignments before generating opaque public tracking links.
              </p>
            </div>

            <div className="p-6 bg-paper rounded-sm border border-concrete space-y-3">
              <FileCheck className="w-7 h-7 text-forest stroke-[1.5]" />
              <h3 className="font-semibold text-base text-ink">Exact Commercial Billing</h3>
              <p className="text-xs text-muted leading-relaxed">
                GST tax splits, discounts, partial payment allocations, credit notes, and Outstanding Balances compute with integer BigInt paise arithmetic.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}


import React from "react";
import Link from "next/link";
import { ArrowRight, Calculator } from "lucide-react";

export function FinalCta() {
  return (
    <section className="py-20 lg:py-24 surface-brushed-steel">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="rounded-2xl border border-silver bg-white p-8 sm:p-12 lg:p-14 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center shadow-elevation-2">
          <div className="lg:col-span-8 space-y-3">
            <p className="text-sm font-medium text-copper-dark">Demo invitation</p>
            <h2 className="font-heading text-display-lg font-normal text-gunmetal">
              Inspect SteelCore ERP <em className="italic">in action.</em>
            </h2>
            <p className="text-base text-ink-muted leading-relaxed max-w-2xl">
              Review the interactive operations workspace, test exact SI weight calculations, or explore the tenant-isolated customer portal. This site is a software demonstration — no real steel orders or payments are processed without live configuration.
            </p>
          </div>
          <div className="lg:col-span-4 flex flex-col sm:flex-row lg:flex-col gap-3">
            <Link
              href="/demo"
              className="inline-flex items-center justify-center gap-2 h-12 px-6 bg-steel text-white hover:bg-steel-hover rounded-full text-sm font-medium shadow-elevation-1 transition-colors"
            >
              <span>Open demo</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
            <Link
              href="/calculator"
              className="inline-flex items-center justify-center gap-2 h-12 px-6 bg-mist text-gunmetal hover:bg-mist-deep border border-mist-border-strong rounded-full text-sm font-medium transition-colors"
            >
              <Calculator className="w-4 h-4 text-copper-dark" />
              <span>Run weight calculator</span>
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}

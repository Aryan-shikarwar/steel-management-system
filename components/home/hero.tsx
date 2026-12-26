"use client";

import React from "react";
import { ArrowRight, Calculator, ClipboardList } from "lucide-react";
import Link from "next/link";
import { IndustrialImage } from "@/components/ui/industrial-image";

/** Subtle architectural steel cross-section drafting plate (pure vector geometry) */
function SectionSchematicStrip() {
  return (
    <div className="grid grid-cols-3 border-t border-mineral-border bg-mineral-surface divide-x divide-mineral-border">
      {[
        {
          code: "ISMB",
          label: "I-Beam",
          svg: (
            <svg viewBox="0 0 40 40" className="w-7 h-7 stroke-basalt fill-none" strokeWidth="1.5" aria-hidden="true">
              <path d="M9 6h22v5h-8.5v18H31v5H9v-5h8.5V11H9V6z" />
              <line x1="4" y1="6" x2="4" y2="34" stroke="#B65338" strokeWidth="1" strokeDasharray="2 2" />
            </svg>
          ),
        },
        {
          code: "ISMC",
          label: "Channel",
          svg: (
            <svg viewBox="0 0 40 40" className="w-7 h-7 stroke-basalt fill-none" strokeWidth="1.5" aria-hidden="true">
              <path d="M12 6h18v5H17v18h13v5H12V6z" />
              <line x1="7" y1="6" x2="7" y2="34" stroke="#B65338" strokeWidth="1" strokeDasharray="2 2" />
            </svg>
          ),
        },
        {
          code: "SHS",
          label: "Hollow",
          svg: (
            <svg viewBox="0 0 40 40" className="w-7 h-7 stroke-basalt fill-none" strokeWidth="1.5" aria-hidden="true">
              <rect x="8" y="8" width="24" height="24" />
              <rect x="13" y="13" width="14" height="14" />
              <line x1="8" y1="36" x2="32" y2="36" stroke="#B65338" strokeWidth="1" strokeDasharray="2 2" />
            </svg>
          ),
        },
      ].map((p) => (
        <div key={p.code} className="px-3 py-2.5 flex items-center gap-2.5">
          {p.svg}
          <div className="leading-none">
            <p className="font-mono text-[10px] font-semibold text-basalt tracking-wider">{p.code}</p>
            <p className="text-[11px] text-slag mt-1">{p.label}</p>
          </div>
        </div>
      ))}
    </div>
  );
}

export function Hero() {
  return (
    <section className="relative bg-mineral border-b border-mineral-border">
      {/* Crisp mineral top datum rule */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-10 pb-14 lg:pt-16 lg:pb-20">
        {/* Editorial issue bar */}
        <div className="flex flex-wrap items-center justify-between gap-2 pb-4 mb-8 border-b border-basalt text-[11px] font-mono uppercase tracking-[0.12em] text-slag">
          <span>FIG. 01 — Structural Steel Supply &amp; Inventory Ledger</span>
          <span className="text-oxide-dark font-medium">IS 2062 · IS 4923 · IS 1786</span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
          {/* Asymmetrical left masthead */}
          <div className="lg:col-span-7 space-y-7">
            <h1 className="font-heading font-bold uppercase text-[2.9rem] sm:text-[3.75rem] lg:text-display-xl text-basalt leading-[0.94]">
              Steel sections
              <br />
              delivered with
              <br />
              <span className="text-oxide">exact accounting.</span>
            </h1>

            <p className="text-base sm:text-lg text-slag leading-relaxed max-w-xl font-normal">
              Browse standard structural profiles, verify theoretical section weights across 13 mill shapes, issue structured BOQ enquiries, and run multi-warehouse stock and GST billing from one auditable ledger.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Link
                href="/products"
                className="inline-flex items-center gap-2 h-12 px-6 bg-pine text-mineral-surface hover:bg-pine-hover border border-pine rounded-sm font-semibold text-xs uppercase tracking-[0.08em] transition-colors"
              >
                <span>Open Catalogue</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                href="/calculator"
                className="inline-flex items-center gap-2 h-12 px-5 bg-mineral-surface text-basalt hover:bg-mineral-deep border border-mineral-border-strong rounded-sm font-semibold text-xs uppercase tracking-[0.06em] transition-colors"
              >
                <Calculator className="w-4 h-4 text-oxide-dark" />
                <span>Weight Calculator</span>
              </Link>
              <Link
                href="/boq"
                className="inline-flex items-center gap-2 h-12 px-5 bg-transparent text-basalt hover:text-oxide-dark border-b-2 border-basalt hover:border-oxide font-semibold text-xs uppercase tracking-[0.06em] transition-colors"
              >
                <ClipboardList className="w-4 h-4" />
                <span>Submit BOQ</span>
              </Link>
            </div>

            {/* Disciplined datum row */}
            <dl className="grid grid-cols-3 border-t border-mineral-border pt-6 max-w-lg gap-6">
              <div>
                <dt className="font-mono text-[10px] uppercase tracking-[0.1em] text-slag">Categories</dt>
                <dd className="font-mono text-2xl font-semibold text-basalt tabular-nums mt-1">10</dd>
              </div>
              <div className="border-l border-mineral-border pl-6">
                <dt className="font-mono text-[10px] uppercase tracking-[0.1em] text-slag">Section Formulas</dt>
                <dd className="font-mono text-2xl font-semibold text-basalt tabular-nums mt-1">13</dd>
              </div>
              <div className="border-l border-mineral-border pl-6">
                <dt className="font-mono text-[10px] uppercase tracking-[0.1em] text-slag">Ledger Units</dt>
                <dd className="font-mono text-2xl font-semibold text-basalt tabular-nums mt-1">05</dd>
              </div>
            </dl>
          </div>

          {/* Asymmetrical right drafting plate */}
          <div className="lg:col-span-5">
            <figure className="border border-basalt bg-mineral-surface">
              <div className="px-3.5 py-2 border-b border-mineral-border flex items-center justify-between font-mono text-[10px] uppercase tracking-[0.1em] text-slag bg-mineral-deep">
                <span>Plate 01 — Stockyard</span>
                <span className="text-oxide-dark">7,850 kg/m³</span>
              </div>
              <div className="aspect-[4/3] relative bg-basalt">
                <IndustrialImage
                  src="/images/hero/warehouse-hero.jpg"
                  fallbackSrc="/images/hero/warehouse-hero.svg"
                  alt="Structural steel warehouse stockyard with stacked sections"
                  loading="eager"
                  fetchPriority="high"
                />
              </div>
              <SectionSchematicStrip />
              <figcaption className="px-3.5 py-2 border-t border-mineral-border flex items-center justify-between font-mono text-[10px] text-slag-muted">
                <span>PC · BDL · M · KG · MT</span>
                <span>REF: SC-YARD-A</span>
              </figcaption>
            </figure>
          </div>
        </div>
      </div>
    </section>
  );
}

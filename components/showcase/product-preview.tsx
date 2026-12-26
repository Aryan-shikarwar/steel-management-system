"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { IndustrialImage } from "@/components/ui/industrial-image";
import { cn } from "@/lib/utils";

type ScreenKey = "demo" | "calculator" | "boq" | "track" | "login";

const SCREENS: Array<{
  key: ScreenKey;
  label: string;
  route: string;
  image: string;
  alt: string;
  caption: string;
}> = [
  {
    key: "demo",
    label: "Guided demo",
    route: "/demo",
    image: "/images/screenshots/screen-demo.jpg",
    alt: "Screenshot of SteelCore ERP 10-step guided demo console",
    caption: "Ten-step walkthrough with fictional SKU balances, purchase orders, quotations, GST invoices, payments, dispatches, and live RBAC permission explorer.",
  },
  {
    key: "calculator",
    label: "Weight calculator",
    route: "/calculator",
    image: "/images/screenshots/screen-calculator.jpg",
    alt: "Screenshot of SteelCore steel weight calculator with SHS cross-section schematic",
    caption: "13-profile SI theoretical weight calculator featuring live SVG cross-section dimension callouts, material densities, and actual weighbridge weight variance checking.",
  },
  {
    key: "boq",
    label: "BOQ builder",
    route: "/boq",
    image: "/images/screenshots/screen-boq.jpg",
    alt: "Screenshot of SteelCore BOQ builder form",
    caption: "Structured multi-line Bill of Quantities builder with unit selection, material grade fields, Mill Test Certificate notes, and CSV export.",
  },
  {
    key: "track",
    label: "Dispatch tracker",
    route: "/track",
    image: "/images/screenshots/screen-track.jpg",
    alt: "Screenshot of SteelCore public dispatch tracker",
    caption: "Opaque dispatch milestone lookup (TRK-XXXXXXXXXX) that shares verified delivery events without revealing customer pricing or personal contact data.",
  },
  {
    key: "login",
    label: "Staff auth",
    route: "/admin/login",
    image: "/images/screenshots/screen-admin-login.jpg",
    alt: "Screenshot of SteelCore ERP staff authentication screen",
    caption: "Server-validated Supabase Auth login with fail-closed middleware protection, explicit configuration warnings, and password reset flow.",
  },
];

export function ProductPreview() {
  const [activeKey, setActiveKey] = useState<ScreenKey>("demo");
  const active = SCREENS.find((s) => s.key === activeKey)!;

  return (
    <section className="py-20 lg:py-24 surface-satin-silver border-b border-silver">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="space-y-2">
            <p className="text-sm font-medium text-copper-dark">Actual application screenshots</p>
            <h2 className="font-heading text-display-md font-normal text-gunmetal">
              Captured directly from this <em className="italic">running build.</em>
            </h2>
          </div>
          <span className="text-xs font-medium px-3 py-1.5 rounded-full border border-silver bg-white text-ink-subtle">
            Playwright captures · 1280 × 800
          </span>
        </div>

        <div role="tablist" aria-label="Application screenshot selector" className="flex flex-wrap gap-2">
          {SCREENS.map((s) => (
            <button
              key={s.key}
              role="tab"
              type="button"
              aria-selected={activeKey === s.key}
              onClick={() => setActiveKey(s.key)}
              className={cn(
                "px-4 py-2 text-sm font-medium border rounded-full transition-[background-color,border-color,color,box-shadow] duration-[150ms]",
                activeKey === s.key
                  ? "bg-gunmetal text-[#F8F9FC] border-gunmetal shadow-elevation-1"
                  : "bg-white text-ink-muted border-silver hover:border-gunmetal/40 hover:text-gunmetal"
              )}
            >
              {s.label}
            </button>
          ))}
        </div>

        <figure key={active.key} className="sc-fade-in rounded-2xl overflow-hidden border border-silver bg-white shadow-elevation-2">
          <div className="px-5 py-3 bg-mist border-b border-silver flex flex-wrap items-center justify-between gap-2 text-xs text-ink-subtle">
            <span className="font-medium text-gunmetal">{active.label}</span>
            <span className="font-mono text-[11px] text-copper-dark">{active.route}</span>
          </div>
          <div className="aspect-[16/10] w-full bg-white border-b border-silver">
            <IndustrialImage
              src={active.image}
              alt={active.alt}
              sizes="(max-width: 1280px) 100vw, 1200px"
            />
          </div>
          <figcaption className="px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <p className="text-sm text-ink-muted leading-relaxed max-w-3xl">
              {active.caption}
            </p>
            <Link
              href={active.route}
              prefetch={active.route.startsWith("/admin") ? false : undefined}
              className="inline-flex items-center justify-center gap-2 h-10 px-5 bg-steel text-white hover:bg-steel-hover rounded-full text-sm font-medium transition-colors flex-shrink-0"
            >
              <span>Open route</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </figcaption>
        </figure>
      </div>
    </section>
  );
}

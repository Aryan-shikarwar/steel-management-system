"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Shield,
  CheckCircle2,
  ChevronRight,
  Layers,
  MapPin,
  Clock,
  Warehouse,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import { QuoteForm } from "@/components/forms/quote-form";
import { IndustrialImage } from "@/components/ui/industrial-image";
import { siteConfig } from "@/lib/config/site";

export function Hero() {
  const [quoteModalOpen, setQuoteModalOpen] = useState(false);

  return (
    <section className="relative bg-steel-navy overflow-hidden border-b border-steel-graphite">
      {/* Background Architectural Blueprint Grid Texture */}
      <div className="absolute inset-0 z-0 bg-grid-pattern-dark opacity-20 pointer-events-none" />

      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 lg:py-24">
        {/* Sophisticated Two-Column Grid Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          {/* Left Column: Eyebrow, Confident Headline, Description, CTAs, Key Pillars */}
          <div className="lg:col-span-7 space-y-6 text-left">
            {/* Eyebrow Label — Restored exactly without leading dot */}
            <div className="inline-block px-3 py-1.5 rounded-sm bg-steel-graphite border border-steel-yellow/40 text-steel-yellow text-xs font-bold tracking-wider">
              MULTI-WAREHOUSE STEEL &amp; HARDWARE MANAGEMENT ERP
            </div>

            {/* Confident Heading */}
            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-black tracking-tight text-white leading-[1.12] font-sans">
              Steel That Builds{" "}
              <span className="text-steel-yellow">
                Stronger Foundations.
              </span>
            </h1>

            {/* Supporting Text */}
            <p className="text-base sm:text-lg text-slate-200 font-normal leading-relaxed max-w-2xl">
              Your complete platform for structural steel supply, inventory tracking, and hardware distribution. Supporting commercial builders, fabricators, and engineering projects with ready stock and coordinated dispatch.
            </p>

            {/* CTAs */}
            <div className="pt-2 flex flex-col sm:flex-row gap-3.5 sm:items-center">
              <Button
                variant="primary"
                size="lg"
                onClick={() => setQuoteModalOpen(true)}
                className="text-sm sm:text-base px-7 py-3.5 justify-center"
              >
                <span>Request a Quote</span>
                <ArrowRight className="w-4 h-4 ml-2" />
              </Button>

              <Link href="/products" className="w-full sm:w-auto">
                <Button
                  variant="outline"
                  size="lg"
                  className="w-full sm:w-auto border-slate-300 text-white hover:bg-white hover:text-steel-navy px-7 py-3.5 justify-center"
                >
                  <span>Explore Products</span>
                  <ChevronRight className="w-4 h-4 ml-1" />
                </Button>
              </Link>
            </div>

            {/* Trust & Capability Badges */}
            <div className="pt-6 grid grid-cols-2 sm:grid-cols-3 gap-4 border-t border-steel-graphite/70">
              <div className="space-y-1">
                <div className="flex items-center gap-1.5 text-steel-yellow font-extrabold text-sm">
                  <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
                  <span>Retail &amp; Wholesale</span>
                </div>
                <p className="text-xs text-slate-300">
                  Single piece to multi-tonne project dispatch
                </p>
              </div>

              <div className="space-y-1">
                <div className="flex items-center gap-1.5 text-steel-yellow font-extrabold text-sm">
                  <Layers className="w-4 h-4 flex-shrink-0" />
                  <span>10 Core Categories</span>
                </div>
                <p className="text-xs text-slate-300">
                  Pipes, angles, channels, flats &amp; sheets
                </p>
              </div>

              <div className="col-span-2 sm:col-span-1 space-y-1">
                <div className="flex items-center gap-1.5 text-steel-yellow font-extrabold text-sm">
                  <MapPin className="w-4 h-4 flex-shrink-0" />
                  <span>Multi-Yard Dispatch</span>
                </div>
                <p className="text-xs text-slate-300">
                  Prompt vehicle loading &amp; automated allocation
                </p>
              </div>
            </div>
          </div>

          {/* Right Column: Large Cinematic Industrial Steel Warehouse Image */}
          <div className="lg:col-span-5 relative">
            <div className="relative rounded-sm overflow-hidden border border-steel-graphite shadow-xl bg-steel-navy-dark">
              {/* Primary Industrial Warehouse Visual */}
              <div className="h-[360px] sm:h-[420px] lg:h-[460px] w-full">
                <IndustrialImage
                  src="/images/hero/warehouse-hero.jpg"
                  fallbackSrc="/images/hero/warehouse-hero.jpg"
                  alt="Structural steel and hardware warehouse stockyard"
                  overlay={true}
                  className="transition-transform duration-500"
                />
              </div>

              {/* Top Depot Location Label */}
              <div className="absolute top-4 left-4 z-20 pointer-events-none">
                <div className="px-3 py-1 rounded-sm bg-steel-navy/90 border border-steel-graphite text-white text-xs font-semibold">
                  Central Stockyard • Logistics Hub
                </div>
              </div>

              {/* Clean Grounded Technical Specs Ribbon at Bottom */}
              <div className="absolute bottom-4 left-4 right-4 p-3.5 rounded-sm bg-steel-navy/95 border border-steel-graphite text-white z-20 flex items-center justify-between">
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-steel-yellow block">
                    Structural Standards
                  </span>
                  <p className="text-xs font-semibold text-slate-200 mt-0.5">
                    IS 2062 • IS 1239 • IS 4923
                  </p>
                </div>
                <div className="text-right">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                    Availability
                  </span>
                  <span className="text-xs font-bold text-white">
                    Commercial Ready Stock
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Global Quote Request Modal */}
      <Modal
        isOpen={quoteModalOpen}
        onClose={() => setQuoteModalOpen(false)}
        title="Request Material Quotation"
        subtitle="Submit itemized sizes, section specifications, or tonnage requirements."
      >
        <QuoteForm onSuccess={() => setQuoteModalOpen(false)} />
      </Modal>
    </section>
  );
}

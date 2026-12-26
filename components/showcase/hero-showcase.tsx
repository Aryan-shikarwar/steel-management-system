import React from "react";
import Link from "next/link";
import { ArrowRight, Layers, Play } from "lucide-react";
import { IndustrialImage } from "@/components/ui/industrial-image";

export function HeroShowcase() {
  return (
    <section className="surface-gunmetal surface-tech-grid-dark text-[#F8F9FC] border-b border-white/10 -mt-[76px] pt-[76px]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-10 pb-16 sm:pt-14 sm:pb-20 lg:pt-16 lg:pb-24">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-center">
          {/* Left human editorial masthead */}
          <div className="lg:col-span-6 space-y-6">
            <p className="sc-rise-in inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/[0.08] border border-white/15 text-xs font-medium text-[#E2E8F0]">
              <span className="w-1.5 h-1.5 rounded-full bg-copper-light" aria-hidden="true" />
              Steel distribution &amp; operations platform
            </p>

            <h1 className="sc-rise-in font-heading font-normal text-display-xl text-[#F8F9FC]">
              Control every tonne.
              <br />
              Connect <em className="italic text-copper-light font-normal">every operation.</em>
            </h1>

            <p className="sc-rise-in sc-delay-1 text-base sm:text-[17px] text-[#CBD5E1] leading-[1.68] max-w-xl">
              Software crafted for steel distributors and stockholders. Record goods receipt notes, track stock movements across warehouses, calculate theoretical weight, review quotations, issue GST invoices, and monitor dispatch manifests from a single PostgreSQL ledger.
            </p>

            <div className="sc-rise-in sc-delay-2 flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-3 pt-2">
              <a
                href="#platform"
                className="inline-flex items-center justify-center gap-2 h-12 px-6 bg-[#9A5B00] text-white hover:bg-[#824C00] rounded-full text-sm font-medium shadow-elevation-2 transition-colors duration-[140ms]"
              >
                <Layers className="w-4 h-4" />
                <span>Explore the platform</span>
                <ArrowRight className="w-4 h-4" />
              </a>
              <Link
                href="/demo"
                className="inline-flex items-center justify-center gap-2 h-12 px-6 liquid-glass-dark text-[#F8F9FC] hover:bg-white/15 rounded-full text-sm font-medium transition-colors duration-[140ms]"
              >
                <Play className="w-3.5 h-3.5 text-copper-light" />
                <span>Open interactive demo</span>
              </Link>
            </div>

            <div className="pt-6 border-t border-white/15 grid grid-cols-2 sm:grid-cols-3 gap-6">
              <div>
                <p className="text-xs text-[#94A3B8]">Foundation</p>
                <p className="text-sm font-medium text-[#F8F9FC] mt-0.5">Next.js &amp; PostgreSQL</p>
              </div>
              <div>
                <p className="text-xs text-[#94A3B8]">Financial math</p>
                <p className="text-sm font-medium text-[#F8F9FC] mt-0.5">Exact BigInt paise</p>
              </div>
              <div className="col-span-2 sm:col-span-1">
                <p className="text-xs text-[#94A3B8]">Access mode</p>
                <p className="text-sm font-medium text-copper-light mt-0.5">Guided demo build</p>
              </div>
            </div>
          </div>

          {/* Right visual composition with soft editorial framing */}
          <div className="lg:col-span-6">
            <figure className="sc-fade-in sc-delay-2 rounded-2xl border border-white/15 bg-[#101B33] shadow-elevation-3 overflow-hidden">
              <div className="relative aspect-[16/10] w-full bg-[#0B1324]">
                <IndustrialImage
                  src="/images/hero/warehouse-hero.jpg"
                  fallbackSrc="/images/hero/warehouse-hero.svg"
                  alt="Outdoor steel stockyard with gantry crane and stacked structural sections"
                  loading="eager"
                  priority
                  sizes="(max-width: 1024px) 100vw, 50vw"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-12 border-t border-white/10 bg-[#14213D]">
                <div className="sm:col-span-7 aspect-[16/10] border-b sm:border-b-0 sm:border-r border-white/10 bg-[#0B1324]">
                  <IndustrialImage
                    src="/images/screenshots/screen-demo.jpg"
                    alt="Screenshot of the SteelCore ERP guided demo workspace"
                    loading="eager"
                    sizes="(max-width: 640px) 100vw, 35vw"
                  />
                </div>
                <div className="sm:col-span-5 p-4 sm:p-5 flex flex-col justify-between gap-3">
                  <div className="space-y-1">
                    <p className="text-xs font-medium text-copper-light">Live preview · /demo</p>
                    <p className="text-sm text-[#CBD5E1] leading-snug">
                      Walk through ten workflows with fictional SKUs and role permissions.
                    </p>
                  </div>
                  <Link
                    href="/demo"
                    className="text-xs font-medium text-[#F8F9FC] hover:text-copper-light inline-flex items-center gap-1 transition-colors"
                  >
                    <span>Inspect guided tour</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </div>

              <figcaption className="px-5 py-2.5 bg-[#0B1324] text-xs text-[#94A3B8] flex flex-wrap justify-between gap-2">
                <span>Demonstration software only — SteelCore does not operate a steel yard.</span>
              </figcaption>
            </figure>
          </div>
        </div>
      </div>
    </section>
  );
}

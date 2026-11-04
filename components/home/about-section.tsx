import React from "react";
import Link from "next/link";
import { ArrowRight, CheckCircle2, Building, Wrench } from "lucide-react";
import { Button } from "@/components/ui/button";
import { IndustrialImage } from "@/components/ui/industrial-image";

export function AboutSection() {
  return (
    <section className="py-20 bg-steel-off-white text-steel-navy relative border-b border-slate-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          {/* Left Column: Image / Visual showcase */}
          <div className="lg:col-span-5 relative">
            <div className="relative rounded-sm overflow-hidden shadow-card border-4 border-white bg-steel-navy h-[400px]">
              <IndustrialImage
                src="/images/general/stockyard.jpg"
                fallbackSrc="/images/general/stockyard.jpg"
                alt="Sri Jenukal Steel yard stock storage in Laggere Bengaluru"
                overlay={true}
              />
              <div className="absolute inset-0 bg-gradient-to-t from-steel-navy/90 via-transparent to-transparent pointer-events-none" />
              <div className="absolute bottom-5 left-5 right-5 text-white z-10">
                <span className="text-[11px] font-bold uppercase tracking-widest text-steel-yellow">
                  Material Stockyard
                </span>
                <p className="text-sm font-semibold mt-1">
                  Ready structural steel stock located in Laggere, Bengaluru
                </p>
              </div>
            </div>

            {/* Industrial Accent Block */}
            <div className="hidden sm:block absolute -bottom-6 -right-6 bg-steel-navy text-white p-5 rounded-sm shadow-xl border-t-2 border-steel-yellow max-w-xs z-20">
              <p className="text-xs font-bold uppercase tracking-wider text-steel-yellow">
                Direct Yard Supply
              </p>
              <p className="text-xs text-slate-300 mt-1">
                Serving construction contractors, local fabricators, and manufacturing workshops.
              </p>
            </div>
          </div>

          {/* Right Column: About Content */}
          <div className="lg:col-span-7 space-y-6">
            <div className="space-y-2">
              <span className="text-xs font-extrabold uppercase tracking-widest text-amber-700">
                About Our Enterprise
              </span>
              <h2 className="text-3xl sm:text-4xl font-extrabold text-steel-navy tracking-tight">
                Reliable Steel Supply & Hardware Distribution in Bengaluru
              </h2>
            </div>

            <p className="text-base text-slate-700 leading-relaxed">
              <strong>Sri Jenukal Steel and Hardware</strong> is an established steel and hardware supply merchant situated in Laggere, Bengaluru. We supply an extensive inventory of structural steel, hot-rolled and cold-rolled pipes, MS angles, channels, solid bars, and sheet metal to fabricators, infrastructure contractors, and retail builders.
            </p>

            <p className="text-sm text-slate-600 leading-relaxed">
              Whether you need customized cut lengths for residential gates or multi-tonne structural consignments for commercial sheds, our team delivers consistent dimensional accuracy and dependable trade terms.
            </p>

            {/* Core Capability Badges */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
              <div className="flex items-start space-x-3 p-3 bg-white rounded border border-slate-200">
                <Building className="w-5 h-5 text-steel-yellow flex-shrink-0 mt-0.5" />
                <div>
                  <h4 className="font-bold text-xs uppercase tracking-wider text-steel-navy">
                    Retail & Bulk Procurement
                  </h4>
                  <p className="text-xs text-slate-600 mt-0.5">
                    Flexible lot sizes for small projects or full truckloads.
                  </p>
                </div>
              </div>

              <div className="flex items-start space-x-3 p-3 bg-white rounded border border-slate-200">
                <Wrench className="w-5 h-5 text-steel-yellow flex-shrink-0 mt-0.5" />
                <div>
                  <h4 className="font-bold text-xs uppercase tracking-wider text-steel-navy">
                    Standard & Custom Sections
                  </h4>
                  <p className="text-xs text-slate-600 mt-0.5">
                    Comprehensive profiles from angles and channels to rods.
                  </p>
                </div>
              </div>
            </div>

            {/* Client Verification Placeholder Note */}
            <div className="p-3 bg-slate-100 rounded border-l-4 border-steel-navy text-xs text-slate-600">
              <p>
                <strong>Client Verification Notice:</strong> Specific corporate establishment year, manufacturer brand affiliations (e.g., Tata, JSW, Jindal, SAIL), and formal ISO certifications will be updated upon official client confirmation.
              </p>
            </div>

            <div className="pt-2">
              <Link href="/about">
                <Button variant="navy" size="md">
                  <span>Learn More About Us</span>
                  <ArrowRight className="w-4 h-4 ml-2" />
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}


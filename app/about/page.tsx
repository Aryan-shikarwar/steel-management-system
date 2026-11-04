import React from "react";
import Link from "next/link";
import { Metadata } from "next";
import {
  Building2,
  MapPin,
  ShieldCheck,
  CheckCircle2,
  ArrowRight,
  Truck,
  Wrench,
  Scale,
  FileCheck,
} from "lucide-react";
import { siteConfig } from "@/lib/config/site";
import { Button } from "@/components/ui/button";
import { DemoNotice } from "@/components/ui/demo-notice";

export const metadata: Metadata = {
  title: "About Us | Sri Jenukal Steel & Hardware",
  description:
    "Learn about Sri Jenukal Steel and Hardware, a leading structural steel and industrial hardware supplier in Laggere, Bengaluru, Karnataka.",
};

export default function AboutPage() {
  return (
    <div className="bg-white text-steel-navy">
      {/* Subpage Header Banner */}
      <div className="bg-steel-navy py-16 lg:py-20 text-white relative overflow-hidden border-b-4 border-steel-yellow">
        <div className="absolute inset-0 bg-grid-pattern-dark opacity-20 pointer-events-none" />
        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-3xl space-y-3">
            <span className="text-xs font-bold uppercase tracking-widest text-steel-yellow">
              Enterprise Profile
            </span>
            <h1 className="text-4xl sm:text-5xl font-black tracking-tight text-white">
              About Sri Jenukal Steel & Hardware
            </h1>
            <p className="text-slate-300 text-base sm:text-lg leading-relaxed">
              Serving the construction, fabrication, and engineering community of Bengaluru from our depot in Laggere.
            </p>
          </div>
        </div>
      </div>

      {/* Main Content Area */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 space-y-16">
        {/* Transparency Banner */}
        <DemoNotice
          title="Profile Verification Status"
          message="Sri Jenukal Steel & Hardware is actively establishing this digital platform. Exact founding year, formal ISO certifications, and verified manufacturer dealership letters will be updated upon client presentation of documentation."
        />

        {/* Narrative & Operations Section */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          <div className="lg:col-span-7 space-y-6">
            <div className="space-y-2">
              <span className="text-xs font-extrabold uppercase tracking-widest text-amber-600">
                Who We Are
              </span>
              <h2 className="text-3xl font-extrabold text-steel-navy">
                Dependable Steel Procurement for Modern Construction
              </h2>
            </div>

            <p className="text-slate-700 leading-relaxed text-sm sm:text-base">
              <strong>Sri Jenukal Steel & Hardware</strong> operates out of Laggere, Bengaluru, strategically positioned near the Outer Ring Road to facilitate swift material supply across north and west Bengaluru, Peenya industrial corridors, and neighboring regions.
            </p>

            <p className="text-slate-700 leading-relaxed text-sm sm:text-base">
              Our business focuses on stocking and supplying structural steel shapes, hot and cold rolled hollow sections, mild steel angles, channels, solid rods, and industrial sheets. We cater to individual fabricators building grills and railings, as well as contractors erecting heavy industrial factory sheds and residential complexes.
            </p>

            <div className="pt-2 grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="p-4 bg-steel-off-white rounded border border-slate-200">
                <h4 className="font-bold text-sm text-steel-navy flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-amber-600" />
                  <span>Fair Trade & Standard Weights</span>
                </h4>
                <p className="text-xs text-slate-600 mt-1">
                  We maintain strict adherence to standardized linear weight calculations and transparent commercial bills.
                </p>
              </div>

              <div className="p-4 bg-steel-off-white rounded border border-slate-200">
                <h4 className="font-bold text-sm text-steel-navy flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-amber-600" />
                  <span>Direct Yard Dispatch</span>
                </h4>
                <p className="text-xs text-slate-600 mt-1">
                  Prompt vehicle loading for utility pick-ups, light commercial vehicles, and heavy multi-axle trucks.
                </p>
              </div>
            </div>
          </div>

          <div className="lg:col-span-5">
            <div className="rounded overflow-hidden shadow-card border border-slate-200 bg-steel-navy text-white p-6 space-y-6">
              <h3 className="text-lg font-bold text-steel-yellow border-b border-steel-graphite pb-3">
                Quick Business Facts
              </h3>

              <div className="space-y-4 text-xs">
                <div>
                  <span className="text-slate-400 block uppercase tracking-wider text-[10px]">
                    Enterprise Name
                  </span>
                  <span className="font-bold text-white text-sm">
                    {siteConfig.name}
                  </span>
                </div>

                <div>
                  <span className="text-slate-400 block uppercase tracking-wider text-[10px]">
                    Registered Operations
                  </span>
                  <span className="text-slate-200">
                    Laggere, Outer Ring Road, Bengaluru, Karnataka 560058
                  </span>
                </div>

                <div>
                  <span className="text-slate-400 block uppercase tracking-wider text-[10px]">
                    Nature of Trade
                  </span>
                  <span className="text-slate-200">
                    Retailer, Wholesaler & Project Material Supplier
                  </span>
                </div>

                <div>
                  <span className="text-slate-400 block uppercase tracking-wider text-[10px]">
                    Core Categories
                  </span>
                  <span className="text-slate-200">
                    Pipes (CR/HR), MS Angles, ISMC Channels, Square/Round Bars, Flat Strips, HR/CR & Galvanized Sheets
                  </span>
                </div>

                <div>
                  <span className="text-slate-400 block uppercase tracking-wider text-[10px]">
                    Supply Coverage
                  </span>
                  <span className="text-slate-200">
                    Laggere, Outer Ring Road, Peenya &amp; Greater Bengaluru
                  </span>
                </div>
              </div>

              <div className="pt-2">
                <Link href="/contact">
                  <Button variant="primary" size="md" className="w-full justify-center">
                    <span>Contact Our Sales Desk</span>
                    <ArrowRight className="w-4 h-4 ml-1.5" />
                  </Button>
                </Link>
              </div>
            </div>
          </div>
        </div>

        {/* Operating Pillars */}
        <div className="space-y-8 pt-8 border-t border-slate-200">
          <div className="text-center max-w-2xl mx-auto space-y-2">
            <h2 className="text-2xl sm:text-3xl font-extrabold text-steel-navy">
              Our Operating Standards
            </h2>
            <p className="text-xs sm:text-sm text-slate-600">
              The fundamental guidelines that drive our inventory handling and customer transactions.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="p-6 bg-steel-off-white rounded border border-slate-200 space-y-3">
              <Scale className="w-8 h-8 text-steel-navy" />
              <h3 className="font-bold text-base text-steel-navy">Accurate Weighment</h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                Clear weighing protocols ensure that customers pay precisely for certified metric tonnage and linear meter specifications.
              </p>
            </div>

            <div className="p-6 bg-steel-off-white rounded border border-slate-200 space-y-3">
              <Truck className="w-8 h-8 text-steel-navy" />
              <h3 className="font-bold text-base text-steel-navy">Dependable Logistics</h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                Direct coordination with local transport carriers to ensure on-time delivery at job sites without holding up construction crews.
              </p>
            </div>

            <div className="p-6 bg-steel-off-white rounded border border-slate-200 space-y-3">
              <FileCheck className="w-8 h-8 text-steel-navy" />
              <h3 className="font-bold text-base text-steel-navy">Transparent Quotations</h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                Written quotes with transparent breakdown of base price, loading charges, cutting tolerances, and applicable GST.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}


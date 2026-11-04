import React from "react";
import Link from "next/link";
import { Metadata } from "next";
import {
  ShoppingCart,
  Truck,
  Building,
  CheckCircle2,
  ArrowRight,
  PhoneCall,
  Clock,
  Layers,
  FileSpreadsheet,
} from "lucide-react";
import { siteConfig } from "@/lib/config/site";
import { Button } from "@/components/ui/button";
import { IndustrialImage } from "@/components/ui/industrial-image";

export const metadata: Metadata = {
  title: "Supply Services | Sri Jenukal Steel & Hardware",
  description:
    "Explore our retail steel supply, wholesale trade distribution, and bulk project consignment services in Bengaluru.",
};

export default function ServicesPage() {
  return (
    <div className="bg-white text-steel-navy">
      {/* Banner */}
      <div className="bg-steel-navy py-16 text-white relative overflow-hidden border-b-4 border-steel-yellow">
        <div className="absolute inset-0 bg-grid-pattern-dark opacity-20 pointer-events-none" />
        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-3">
          <span className="text-xs font-bold uppercase tracking-widest text-steel-yellow">
            Trade & Distribution Scope
          </span>
          <h1 className="text-4xl sm:text-5xl font-black tracking-tight text-white">
            Steel Supply & Hardware Services
          </h1>
          <p className="text-slate-300 text-base max-w-2xl">
            Reliable supply channels built for individual fabricators, regional hardware stockists, and infrastructure construction firms.
          </p>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 space-y-20">
        {/* Service 1: Retail Supply */}
        <div id="retail" className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center scroll-mt-24">
          <div className="lg:col-span-6 space-y-4">
            <div className="inline-flex items-center gap-2 px-3 py-1 bg-amber-100 text-amber-900 rounded text-xs font-bold uppercase tracking-wider">
              <ShoppingCart className="w-3.5 h-3.5" />
              <span>Service 01 • Counter & Small Lots</span>
            </div>
            <h2 className="text-3xl font-extrabold text-steel-navy">
              Retail Steel & Hardware Supply
            </h2>
            <p className="text-sm sm:text-base text-slate-700 leading-relaxed">
              For local gate fabricators, railing builders, residential interior contractors, and maintenance engineers who need single lengths or small batches without restrictive minimum purchase requirements.
            </p>

            <ul className="space-y-2.5 text-xs sm:text-sm text-slate-700 pt-2">
              <li className="flex items-start gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0 mt-0.5" />
                <span>Single-piece purchase availability across standard 6-meter sections.</span>
              </li>
              <li className="flex items-start gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0 mt-0.5" />
                <span>Convenient drive-in yard collection at Laggere depot with crane & forklift assistance.</span>
              </li>
              <li className="flex items-start gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0 mt-0.5" />
                <span>Immediate transparent counter invoicing with multiple digital payment modes.</span>
              </li>
            </ul>

            <div className="pt-2">
              <a href={siteConfig.contact.phone.link}>
                <Button variant="navy" size="md">
                  <PhoneCall className="w-4 h-4 mr-2 text-steel-yellow" />
                  <span>Call Retail Counter</span>
                </Button>
              </a>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="rounded-sm overflow-hidden shadow-card border border-slate-200 h-80 bg-steel-navy">
              <IndustrialImage
                src="/images/general/services-retail.jpg"
                fallbackSrc="/images/general/services-retail.jpg"
                alt="Retail steel supply yard"
              />
            </div>
          </div>
        </div>

        {/* Service 2: Wholesale Distribution */}
        <div id="wholesale" className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center scroll-mt-24 lg:flex-row-reverse">
          <div className="lg:col-span-6 lg:order-2 space-y-4">
            <div className="inline-flex items-center gap-2 px-3 py-1 bg-amber-100 text-amber-900 rounded text-xs font-bold uppercase tracking-wider">
              <Truck className="w-3.5 h-3.5" />
              <span>Service 02 • Commercial Distribution</span>
            </div>
            <h2 className="text-3xl font-extrabold text-steel-navy">
              Wholesale Steel Distribution
            </h2>
            <p className="text-sm sm:text-base text-slate-700 leading-relaxed">
              Competitive tiered pricing for regional hardware stores, industrial workshops, and secondary distributors seeking steady product availability, bundle rates, and scheduled truck dispatches.
            </p>

            <ul className="space-y-2.5 text-xs sm:text-sm text-slate-700 pt-2">
              <li className="flex items-start gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0 mt-0.5" />
                <span>Tiered price discounts for full-bundle and mixed-consignment orders.</span>
              </li>
              <li className="flex items-start gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0 mt-0.5" />
                <span>Reliable stock replenishment for high-turnover pipes, angles, and flats.</span>
              </li>
              <li className="flex items-start gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0 mt-0.5" />
                <span>Comprehensive GST tax invoicing and weight bridge printouts.</span>
              </li>
            </ul>

            <div className="pt-2">
              <a
                href={siteConfig.contact.whatsapp.link}
                target="_blank"
                rel="noopener noreferrer"
              >
                <Button variant="primary" size="md">
                  <span>Inquire for Wholesale Rates</span>
                  <ArrowRight className="w-4 h-4 ml-2" />
                </Button>
              </a>
            </div>
          </div>

          <div className="lg:col-span-6 lg:order-1">
            <div className="rounded-sm overflow-hidden shadow-card border border-slate-200 h-80 bg-steel-navy">
              <IndustrialImage
                src="/images/general/services-wholesale.jpg"
                fallbackSrc="/images/general/services-wholesale.jpg"
                alt="Wholesale steel bundles"
              />
            </div>
          </div>
        </div>

        {/* Service 3: Bulk Project Procurement */}
        <div id="bulk" className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center scroll-mt-24">
          <div className="lg:col-span-6 space-y-4">
            <div className="inline-flex items-center gap-2 px-3 py-1 bg-amber-100 text-amber-900 rounded text-xs font-bold uppercase tracking-wider">
              <Building className="w-3.5 h-3.5" />
              <span>Service 03 • Projects & High Tonnage</span>
            </div>
            <h2 className="text-3xl font-extrabold text-steel-navy">
              Bulk Project Enquiries & BOQ Supply
            </h2>
            <p className="text-sm sm:text-base text-slate-700 leading-relaxed">
              Dedicated commercial handling for factory sheds, warehouse framing, civil bridge contractors, and institutional infrastructure projects requiring multi-tonne consignments and staggered site deliveries.
            </p>

            <ul className="space-y-2.5 text-xs sm:text-sm text-slate-700 pt-2">
              <li className="flex items-start gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0 mt-0.5" />
                <span>Direct analysis of structural engineer drawings and Bill of Quantities.</span>
              </li>
              <li className="flex items-start gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0 mt-0.5" />
                <span>Direct mill liaison for custom section rolling and heavy ISMC beams.</span>
              </li>
              <li className="flex items-start gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0 mt-0.5" />
                <span>Phased dispatch logistics aligned with project concrete casting schedules.</span>
              </li>
            </ul>

            <div className="pt-2">
              <Link href="/contact">
                <Button variant="navy" size="md">
                  <FileSpreadsheet className="w-4 h-4 mr-2 text-steel-yellow" />
                  <span>Submit BOQ for Bulk Quote</span>
                </Button>
              </Link>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="rounded-sm overflow-hidden shadow-card border border-slate-200 h-80 bg-steel-navy">
              <IndustrialImage
                src="/images/general/services-bulk.jpg"
                fallbackSrc="/images/general/services-bulk.jpg"
                alt="Bulk steel project delivery"
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}


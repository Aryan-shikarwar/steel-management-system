import React from "react";
import Link from "next/link";
import { ShoppingCart, Truck, Factory, ArrowRight, CheckCircle } from "lucide-react";
import { Button } from "@/components/ui/button";

export function ServicesSection() {
  const services = [
    {
      icon: ShoppingCart,
      title: "Retail Steel Supply",
      badge: "Direct Counter Sales",
      description:
        "Flexible piece-rate purchasing for individual homeowners, local gate fabricators, electricians, and interior metalworkers.",
      features: [
        "Single-piece to small bundle availability",
        "Direct vehicle loading at Laggere yard",
        "Standard length selection (6m)",
        "Counter quote and immediate bill settlement",
      ],
      href: "/services#retail",
    },
    {
      icon: Truck,
      title: "Wholesale Steel Distribution",
      badge: "Commercial Trade",
      description:
        "Competitive wholesale rates for hardware stockists, regional retailers, and sub-dealers across Bengaluru and surrounding districts.",
      features: [
        "Tiered wholesale quantity pricing",
        "Assorted bundle consignments",
        "Regular scheduled deliveries",
        "Verified weights & GST compliant invoices",
      ],
      href: "/services#wholesale",
    },
    {
      icon: Factory,
      title: "Bulk Project Enquiries",
      badge: "Turnkey Contracting",
      description:
        "End-to-end material planning and phased delivery for industrial sheds, warehouse builders, and commercial developers.",
      features: [
        "Consolidated BOQ quotation assistance",
        "Direct mill coordination for high tonnage",
        "Site delivery scheduling via flatbed trucks",
        "Dedicated corporate inquiry handling",
      ],
      href: "/services#bulk",
    },
  ];

  return (
    <section className="py-20 bg-steel-navy text-white relative">
      <div className="absolute inset-0 bg-grid-pattern-dark opacity-20 pointer-events-none" />

      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-2xl mx-auto mb-16 space-y-3">
          <span className="text-xs font-extrabold uppercase tracking-widest text-steel-yellow">
            Supply Capabilities
          </span>
          <h2 className="text-3xl sm:text-4xl font-extrabold text-white tracking-tight">
            Comprehensive Supply & Distribution Services
          </h2>
          <p className="text-sm sm:text-base text-slate-300">
            Tailored supply modes designed for individual tradesmen, mid-sized fabrication shops, and large-scale industrial builders.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {services.map((svc, i) => {
            const Icon = svc.icon;
            return (
              <div
                key={i}
                className="bg-steel-navy-light/90 border border-steel-graphite rounded-sm p-8 flex flex-col justify-between hover:border-steel-yellow transition-all duration-200 hover:-translate-y-1 shadow-lg"
              >
                <div className="space-y-5">
                  <div className="flex items-center justify-between">
                    <div className="w-12 h-12 rounded bg-steel-graphite flex items-center justify-center text-steel-yellow">
                      <Icon className="w-6 h-6" />
                    </div>
                    <span className="text-[11px] font-bold uppercase tracking-wider text-steel-yellow bg-steel-graphite/60 px-2.5 py-1 rounded">
                      {svc.badge}
                    </span>
                  </div>

                  <div className="space-y-2">
                    <h3 className="text-xl font-bold text-white">{svc.title}</h3>
                    <p className="text-xs text-slate-300 leading-relaxed">
                      {svc.description}
                    </p>
                  </div>

                  <div className="pt-2 border-t border-steel-graphite/80 space-y-2">
                    <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
                      Scope Includes:
                    </p>
                    <ul className="space-y-1.5 text-xs text-slate-300">
                      {svc.features.map((feat, fIdx) => (
                        <li key={fIdx} className="flex items-start gap-2">
                          <CheckCircle className="w-3.5 h-3.5 text-steel-yellow flex-shrink-0 mt-0.5" />
                          <span>{feat}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>

                <div className="pt-6">
                  <Link href="/services">
                    <Button
                      variant="outline"
                      size="sm"
                      className="w-full justify-center border-slate-600 text-white hover:bg-steel-yellow hover:text-steel-navy hover:border-steel-yellow text-xs"
                    >
                      <span>Explore Service Details</span>
                      <ArrowRight className="w-3.5 h-3.5 ml-1.5" />
                    </Button>
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}


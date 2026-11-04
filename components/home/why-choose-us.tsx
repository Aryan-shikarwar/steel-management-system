import React from "react";
import {
  PackageCheck,
  Scale,
  Headphones,
  Award,
  Truck,
  Layers,
  MapPin,
  Clock,
} from "lucide-react";

export function WhyChooseUs() {
  const points = [
    {
      icon: Layers,
      title: "Extensive Steel Range",
      description:
        "From hollow pipes and structural C-channels to solid rounds and galvanized sheets, we stock multiple dimensional grades under one roof.",
    },
    {
      icon: Scale,
      title: "Retail & Wholesale Availability",
      description:
        "Whether you require a single standard piece for a residential repair or several bundles for an ongoing site build, we cater to both scale levels.",
    },
    {
      icon: Truck,
      title: "Bulk Order Coordination",
      description:
        "Direct procurement logistics for civil contractors and fabrication workshops requiring steady tonnage schedules in Bengaluru.",
    },
    {
      icon: Award,
      title: "Standard Compliant Material",
      description:
        "Procurement aligned with recognized national standards (such as IS 2062, IS 4923, IS 1239) ensuring reliable strength and weld integrity.",
    },
    {
      icon: Headphones,
      title: "Direct Merchant Assistance",
      description:
        "Prompt telephonic and WhatsApp quote responses with clear clarity on section weights, piece lengths, and dispatch readiness.",
    },
    {
      icon: MapPin,
      title: "Convenient Laggere Location",
      description:
        "Centrally positioned near Outer Ring Road for rapid vehicle loading, Peenya industrial access, and quick transit across the city.",
    },
  ];

  return (
    <section className="py-20 bg-white text-steel-navy relative">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-2xl mx-auto mb-16 space-y-3">
          <span className="text-xs font-extrabold uppercase tracking-widest text-amber-600">
            Reliable Business Capabilities
          </span>
          <h2 className="text-3xl sm:text-4xl font-extrabold text-steel-navy tracking-tight">
            Why Contractors & Fabricators Rely on Sri Jenukal
          </h2>
          <p className="text-sm sm:text-base text-slate-600">
            A consistent material partner for building robust civil foundations and industrial equipment across Karnataka.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {points.map((point, index) => {
            const Icon = point.icon;
            return (
              <div
                key={index}
                className="p-6 bg-steel-off-white/60 border border-slate-200/90 rounded-sm hover:border-steel-navy hover:shadow-card transition-all duration-200"
              >
                <div className="w-12 h-12 rounded bg-steel-navy text-steel-yellow flex items-center justify-center mb-4">
                  <Icon className="w-6 h-6" />
                </div>
                <h3 className="text-lg font-bold text-steel-navy mb-2">
                  {point.title}
                </h3>
                <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                  {point.description}
                </p>
              </div>
            );
          })}
        </div>

        {/* Client Transparency Note */}
        <div className="mt-12 text-center">
          <p className="text-xs text-slate-400 italic">
            * Business strengths and operational scopes are configurable based on client inventory capacity and delivery radius.
          </p>
        </div>
      </div>
    </section>
  );
}


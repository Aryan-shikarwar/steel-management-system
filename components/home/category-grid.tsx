import React from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { PRODUCT_CATEGORIES } from "@/lib/data/products";
import { IndustrialImage } from "@/components/ui/industrial-image";

export function CategoryGrid() {
  return (
    <section className="py-20 bg-white text-steel-navy relative border-b border-slate-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Section Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between mb-12 gap-4">
          <div className="space-y-2 max-w-2xl text-left">
            <span className="text-xs font-extrabold uppercase tracking-widest text-amber-600">
              Inventory Range
            </span>
            <h2 className="text-3xl sm:text-4xl font-extrabold text-steel-navy tracking-tight">
              Primary Steel Categories
            </h2>
            <p className="text-sm sm:text-base text-slate-600">
              Browse standard structural shapes, hollow pipes, solid rods, and flat metal sheets available for retail and wholesale supply at our Laggere depot.
            </p>
          </div>

          <Link
            href="/products"
            className="inline-flex items-center text-sm font-bold text-steel-navy hover:text-amber-600 group transition-colors pb-1 border-b-2 border-steel-navy hover:border-amber-600 whitespace-nowrap self-start md:self-auto"
          >
            <span>View All Categories</span>
            <ArrowRight className="w-4 h-4 ml-2 group-hover:translate-x-1 transition-transform" />
          </Link>
        </div>

        {/* 10 Categories Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-6">
          {PRODUCT_CATEGORIES.map((cat) => (
            <Link
              key={cat.id}
              href={`/products?category=${cat.slug}`}
              className="group h-full flex flex-col justify-between bg-steel-off-white border border-slate-200 rounded-sm overflow-hidden hover:shadow-card-hover transition-all duration-200 hover:-translate-y-1 text-left"
            >
              <div>
                {/* Image Preview with Industrial Fallback */}
                <div className="relative h-44 w-full overflow-hidden bg-steel-navy">
                  <IndustrialImage
                    src={cat.image}
                    fallbackSrc={cat.fallbackImage}
                    alt={cat.name}
                    className="group-hover:scale-105 transition-transform duration-300"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-steel-navy/80 via-transparent to-transparent pointer-events-none" />
                  <span className="absolute bottom-2.5 left-3 text-[11px] font-bold text-steel-yellow tracking-wider uppercase z-10 pointer-events-none">
                    {cat.commonGrades[0] || "Standard Grade"}
                  </span>
                </div>

                {/* Text Body */}
                <div className="p-4 space-y-2">
                  <h3 className="font-bold text-base text-steel-navy group-hover:text-amber-700 transition-colors line-clamp-1">
                    {cat.name}
                  </h3>
                  <p className="text-xs text-slate-600 line-clamp-2 leading-relaxed">
                    {cat.shortDescription}
                  </p>
                </div>
              </div>

              {/* Bottom Action Indicator */}
              <div className="p-4 pt-0 mt-auto">
                <div className="pt-2 border-t border-slate-200/80 flex items-center justify-between text-xs font-semibold text-steel-navy group-hover:text-amber-700">
                  <span>Explore Specs</span>
                  <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform text-amber-600" />
                </div>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}

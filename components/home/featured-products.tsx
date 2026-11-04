import React from "react";
import Link from "next/link";
import { ArrowRight, Sparkles } from "lucide-react";
import { PRODUCTS_CATALOG } from "@/lib/data/products";
import { ProductCard } from "@/components/products/product-card";

export function FeaturedProducts() {
  // Select 6 prime items representing diverse categories (pipes, angles, channels, flats, sheets, rods)
  const featured = PRODUCTS_CATALOG.slice(0, 6);

  return (
    <section className="py-20 bg-steel-off-white text-steel-navy relative border-y border-slate-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Section Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between mb-12 gap-4">
          <div className="space-y-2 max-w-2xl">
            <span className="text-xs font-extrabold uppercase tracking-widest text-amber-700">
              Demand Profiles
            </span>
            <h2 className="text-3xl sm:text-4xl font-extrabold text-steel-navy tracking-tight">
              Featured Steel Specifications
            </h2>
            <p className="text-sm sm:text-base text-slate-600">
              High-frequency structural profiles and fabrication materials stocked at our Laggere depot. Specifications shown below are demonstrative prototypes.
            </p>
          </div>

          <Link
            href="/products"
            className="inline-flex items-center text-sm font-bold text-steel-navy hover:text-amber-700 transition-colors pb-1 border-b-2 border-steel-navy whitespace-nowrap"
          >
            <span>Browse Full Product Directory</span>
            <ArrowRight className="w-4 h-4 ml-2" />
          </Link>
        </div>

        {/* Product Cards Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {featured.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      </div>
    </section>
  );
}


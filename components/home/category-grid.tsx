import React from "react";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { PRODUCT_CATEGORIES } from "@/lib/data/products";
import { IndustrialImage } from "@/components/ui/industrial-image";

export function CategoryGrid() {
  return (
    <section className="py-16 lg:py-20 bg-mineral-surface border-b border-mineral-border">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-end pb-6 border-b border-basalt">
          <div className="lg:col-span-8 space-y-2">
            <p className="font-mono text-[11px] font-medium uppercase tracking-[0.14em] text-oxide-dark">
              01 / Section Index
            </p>
            <h2 className="font-heading text-3xl sm:text-4xl font-bold uppercase text-basalt leading-none">
              Structural Steel &amp; Section Taxonomy
            </h2>
          </div>
          <div className="lg:col-span-4 lg:text-right">
            <Link
              href="/products"
              className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.08em] text-pine hover:text-oxide-dark border-b border-pine hover:border-oxide-dark pb-0.5 transition-colors"
            >
              <span>Complete Catalogue</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>

        {/* Tight hairline-ruled 2 × 5 architectural index (no floating cards, no shadows) */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-px bg-mineral-border border border-mineral-border">
          {PRODUCT_CATEGORIES.map((category, idx) => (
            <Link
              key={category.id}
              href={`/products?category=${category.slug}`}
              className="group bg-mineral-surface hover:bg-mineral flex flex-col transition-colors duration-150"
            >
              <div className="aspect-[16/10] relative bg-basalt overflow-hidden border-b border-mineral-border">
                <IndustrialImage
                  src={category.image}
                  fallbackSrc={category.fallbackImage}
                  alt={category.name}
                />
                <span className="font-mono text-[10px] font-medium bg-mineral-surface text-basalt px-1.5 py-0.5 border-r border-b border-mineral-border absolute top-0 left-0">
                  {String(idx + 1).padStart(2, "0")}
                </span>
              </div>
              <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                <div>
                  <h3 className="font-heading text-lg font-bold uppercase leading-tight text-basalt group-hover:text-oxide-dark transition-colors">
                    {category.name}
                  </h3>
                  <p className="text-xs text-slag line-clamp-2 mt-1.5 leading-relaxed">
                    {category.shortDescription}
                  </p>
                </div>
                <div className="pt-2.5 border-t border-mineral-border flex items-center justify-between font-mono text-[10px] text-pine">
                  <span className="truncate">{category.commonGrades[0]}</span>
                  <ArrowUpRight className="w-3.5 h-3.5 flex-shrink-0 text-slag group-hover:text-oxide-dark" />
                </div>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}

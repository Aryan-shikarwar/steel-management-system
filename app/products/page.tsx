import React from "react";
import { Metadata } from "next";
import { ProductCatalogView } from "@/components/products/product-catalog-view";
import { getPublicCatalogProducts } from "@/lib/actions/public-catalog";

export const metadata: Metadata = {
  title: "Products Catalog | Sri Jenukal Steel & Hardware",
  description:
    "Explore our complete catalog of CR/HR Pipes, MS Angles, Steel Channels, Square Rods, Flats, Hexagon Rods, Round Bars, Window Sections, and Sheets in Bengaluru.",
};

interface ProductsPageProps {
  searchParams: {
    category?: string;
  };
}

export default async function ProductsPage({ searchParams }: ProductsPageProps) {
  const products = await getPublicCatalogProducts();

  return (
    <div className="bg-steel-off-white min-h-screen py-12">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        {/* Header Breadcrumb & Title */}
        <div className="space-y-2">
          <span className="text-xs font-bold uppercase tracking-widest text-amber-700">
            Steel & Hardware Directory
          </span>
          <h1 className="text-3xl sm:text-4xl font-black tracking-tight text-steel-navy">
            Product Catalog & Specifications
          </h1>
          <p className="text-sm text-slate-600 max-w-3xl">
            Search, filter, and inspect structural steel grades, available units, and dimensional specifications. Submit instant quotation requests or connect directly via WhatsApp.
          </p>
        </div>

        {/* Dynamic Catalog Component */}
        <ProductCatalogView
          initialProducts={products}
          initialCategory={searchParams.category}
        />
      </div>
    </div>
  );
}


import React from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Metadata } from "next";
import {
  ArrowLeft,
  MessageSquare,
  FileText,
  CheckCircle,
  Shield,
  Layers,
  Truck,
  Building,
  Info,
} from "lucide-react";
import { PRODUCTS_CATALOG, ProductItem } from "@/lib/data/products";
import { siteConfig } from "@/lib/config/site";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { DemoNotice } from "@/components/ui/demo-notice";
import { ProductCard } from "@/components/products/product-card";
import { IndustrialImage } from "@/components/ui/industrial-image";
import { formatWhatsAppMessage } from "@/lib/utils";
import { getPublicProductBySlug, getPublicCatalogProducts } from "@/lib/actions/public-catalog";

interface ProductPageProps {
  params: {
    slug: string;
  };
}

export async function generateStaticParams() {
  const products = await getPublicCatalogProducts();
  return products.map((p) => ({
    slug: p.slug,
  }));
}

export async function generateMetadata({ params }: ProductPageProps): Promise<Metadata> {
  const product = (await getPublicProductBySlug(params.slug)) || PRODUCTS_CATALOG.find((p) => p.slug === params.slug);
  if (!product) {
    return { title: `Product Not Found | ${siteConfig.name}` };
  }
  return {
    title: `${product.name} | ${siteConfig.name}`,
    description: product.description,
  };
}

export default async function ProductDetailPage({ params }: ProductPageProps) {
  const product = (await getPublicProductBySlug(params.slug)) || PRODUCTS_CATALOG.find((p) => p.slug === params.slug);

  if (!product) {
    notFound();
  }

  const allProducts = await getPublicCatalogProducts();
  const relatedProducts = allProducts
    .filter((p) => p.categorySlug === product.categorySlug && p.id !== product.id)
    .slice(0, 3);

  const whatsappUrl = `https://wa.me/${siteConfig.contact.whatsapp.number}?text=${formatWhatsAppMessage(
    product.name,
    product.category
  )}`;

  return (
    <div className="bg-steel-off-white min-h-screen py-10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        {/* Navigation Breadcrumb */}
        <div className="flex items-center space-x-2 text-xs font-semibold text-slate-500">
          <Link href="/products" className="hover:text-steel-navy flex items-center gap-1">
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Products</span>
          </Link>
          <span>/</span>
          <Link
            href={`/products?category=${product.categorySlug}`}
            className="hover:text-steel-navy"
          >
            {product.category}
          </Link>
          <span>/</span>
          <span className="text-steel-navy font-bold truncate max-w-xs">
            {product.name}
          </span>
        </div>

        {/* Product Overview Hero Card */}
        <div className="bg-white rounded-sm border border-slate-200 overflow-hidden shadow-sm grid grid-cols-1 lg:grid-cols-12 gap-8 p-6 lg:p-10">
          {/* Left Column: Image showcase */}
          <div className="lg:col-span-6 space-y-4">
            <div className="relative h-80 sm:h-96 w-full rounded overflow-hidden bg-steel-navy">
              <IndustrialImage
                src={product.image}
                fallbackSrc={product.fallbackImage}
                alt={product.name}
              />
              <div className="absolute top-3 left-3 flex gap-2 z-10">
                <span className="bg-steel-navy text-white text-xs font-bold uppercase tracking-wider px-2.5 py-1 rounded">
                  {product.category}
                </span>
                {product.isDemonstration && (
                  <span className="bg-steel-yellow text-steel-navy text-xs font-black uppercase tracking-wider px-2 py-1 rounded">
                    Demo Specification
                  </span>
                )}
              </div>
            </div>

            <DemoNotice
              title="Demonstration Spec Note"
              message="Weight figures, standard length dimensions, and steel grades shown represent typical mill specifications. Live stock counts and daily fluctuating prices are confirmed on quotation."
            />
          </div>

          {/* Right Column: Specification Details & Commercial CTA */}
          <div className="lg:col-span-6 space-y-6 flex flex-col justify-between">
            <div className="space-y-4">
              <div>
                <span className="text-xs font-bold uppercase tracking-widest text-amber-600">
                  Grade: {product.grade}
                </span>
                <h1 className="text-2xl sm:text-3xl font-extrabold text-steel-navy mt-1">
                  {product.name}
                </h1>
              </div>

              <p className="text-slate-700 text-sm leading-relaxed">
                {product.description}
              </p>

              {/* Core Parameters Table */}
              <div className="border border-slate-200 rounded-sm overflow-hidden text-xs">
                <div className="grid grid-cols-2 p-2.5 bg-slate-50 border-b border-slate-200">
                  <span className="text-slate-500 font-medium">Standard Dimensions:</span>
                  <span className="font-bold text-steel-navy">{product.size}</span>
                </div>
                <div className="grid grid-cols-2 p-2.5 bg-white border-b border-slate-200">
                  <span className="text-slate-500 font-medium">Supply Units:</span>
                  <span className="font-bold text-steel-navy">{product.availableUnits}</span>
                </div>
                {product.weightEst && (
                  <div className="grid grid-cols-2 p-2.5 bg-slate-50 border-b border-slate-200">
                    <span className="text-slate-500 font-medium">Nominal Weight:</span>
                    <span className="font-bold text-steel-navy">{product.weightEst}</span>
                  </div>
                )}
                {product.standardLength && (
                  <div className="grid grid-cols-2 p-2.5 bg-white border-b border-slate-200">
                    <span className="text-slate-500 font-medium">Stock Length:</span>
                    <span className="font-bold text-steel-navy">{product.standardLength}</span>
                  </div>
                )}
                <div className="grid grid-cols-2 p-2.5 bg-slate-50">
                  <span className="text-slate-500 font-medium">Depot Location:</span>
                  <span className="font-bold text-steel-navy">Central Yard &amp; Regional Warehouses</span>
                </div>
              </div>

              {/* Applications Chips */}
              <div className="space-y-2">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-500 block">
                  Typical Industrial Applications:
                </span>
                <div className="flex flex-wrap gap-2">
                  {product.applications.map((app, i) => (
                    <span
                      key={i}
                      className="px-2.5 py-1 bg-slate-100 rounded text-slate-700 text-xs font-medium border border-slate-200"
                    >
                      {app}
                    </span>
                  ))}
                </div>
              </div>
            </div>

            {/* Actions */}
            <div className="pt-6 border-t border-slate-200 space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full"
                >
                  <Button
                    type="button"
                    variant="primary"
                    size="lg"
                    className="w-full justify-center bg-emerald-600 hover:bg-emerald-700 text-white border-none"
                  >
                    <MessageSquare className="w-4 h-4 mr-2" />
                    <span>Enquire on WhatsApp</span>
                  </Button>
                </a>

                <a href={siteConfig.contact.phone.link} className="w-full">
                  <Button
                    type="button"
                    variant="navy"
                    size="lg"
                    className="w-full justify-center"
                  >
                    <span>Call Sales Desk</span>
                  </Button>
                </a>
              </div>

              <div className="text-[11px] text-slate-500 flex items-center justify-center gap-2 pt-1">
                <span>📍 Ready for inspection &amp; loading across active depots</span>
                <span>•</span>
                <span>GST Invoicing</span>
              </div>
            </div>
          </div>
        </div>

        {/* Technical Specification Matrix */}
        <div className="bg-white rounded-sm border border-slate-200 p-6 lg:p-8 space-y-4 shadow-sm">
          <h2 className="text-lg font-bold text-steel-navy border-b border-slate-200 pb-2">
            Technical Specification Matrix
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {Object.entries(product.specifications).map(([key, value]) => (
              <div
                key={key}
                className="p-3 bg-steel-off-white rounded border border-slate-200 space-y-0.5"
              >
                <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider block">
                  {key}
                </span>
                <span className="font-bold text-sm text-steel-navy block">
                  {value}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Related Products in the Same Category */}
        {relatedProducts.length > 0 && (
          <div className="space-y-4 pt-6">
            <h2 className="text-xl font-bold text-steel-navy">
              More in {product.category}
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {relatedProducts.map((rel) => (
                <ProductCard key={rel.id} product={rel} />
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}


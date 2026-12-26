import React from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Metadata } from "next";
import { ArrowLeft, Calculator, ClipboardList, FileText, Info } from "lucide-react";
import { PRODUCTS_CATALOG } from "@/lib/data/products";
import { getTechnicalProfile } from "@/lib/data/product-specs";
import { ProductCard } from "@/components/products/product-card";
import { IndustrialImage } from "@/components/ui/industrial-image";
import { Breadcrumbs } from "@/components/ui/feedback-states";
import { getPublicProductBySlug, getPublicCatalogProducts } from "@/lib/actions/public-catalog";

interface ProductPageProps {
  params: { slug: string };
}

export async function generateStaticParams() {
  const products = await getPublicCatalogProducts();
  return products.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: ProductPageProps): Promise<Metadata> {
  const product =
    (await getPublicProductBySlug(params.slug)) ||
    PRODUCTS_CATALOG.find((p) => p.slug === params.slug);
  if (!product) return { title: "Product Not Found" };
  return { title: product.name, description: product.description };
}

export default async function ProductDetailPage({ params }: ProductPageProps) {
  const product =
    (await getPublicProductBySlug(params.slug)) ||
    PRODUCTS_CATALOG.find((p) => p.slug === params.slug);

  if (!product) notFound();

  const tech = getTechnicalProfile(product);
  const allProducts = await getPublicCatalogProducts();
  const sameCategory = allProducts
    .filter((p) => p.categorySlug === product.categorySlug && p.id !== product.id)
    .slice(0, 3);
  const relatedProducts =
    sameCategory.length > 0
      ? sameCategory
      : allProducts.filter((p) => p.id !== product.id).slice(0, 3);
  const isCrossCategoryFallback = sameCategory.length === 0 && relatedProducts.length > 0;

  return (
    <div className="bg-mineral min-h-screen py-10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <Breadcrumbs
            items={[
              { label: "Catalogue", href: "/products" },
              { label: product.category, href: `/products?category=${product.categorySlug}` },
              { label: product.name },
            ]}
          />
          <Link
            href="/products"
            className="inline-flex items-center gap-1 font-mono text-[11px] uppercase tracking-wider text-slag hover:text-basalt"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> Back to Catalogue
          </Link>
        </div>

        {/* Technical Material Overview Sheet */}
        <div className="bg-mineral-surface border border-basalt grid grid-cols-1 lg:grid-cols-12">
          <div className="lg:col-span-5 border-b lg:border-b-0 lg:border-r border-mineral-border flex flex-col">
            <div className="px-4 py-2 bg-mineral-deep border-b border-mineral-border flex justify-between font-mono text-[10px] uppercase tracking-[0.08em]">
              <span className="text-basalt font-semibold">{tech.productCode}</span>
              <span className="text-slag">{tech.standardSpec}</span>
            </div>
            <div className="relative aspect-[4/3] bg-mineral-deep flex-1">
              <IndustrialImage
                src={product.image}
                fallbackSrc={product.fallbackImage}
                alt={product.name}
                loading="eager"
              />
            </div>
          </div>

          <div className="lg:col-span-7 p-6 lg:p-8 flex flex-col justify-between gap-6">
            <div className="space-y-4">
              <div>
                <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-oxide-dark">
                  {product.category} · {tech.materialGrade}
                </p>
                <h1 className="font-heading text-display-md font-normal text-gunmetal leading-tight mt-1">
                  {product.name}
                </h1>
              </div>

              <p className="text-sm text-slag leading-relaxed">{product.description}</p>

              {/* Core 13-attribute technical datasheet */}
              <dl className="grid grid-cols-1 sm:grid-cols-2 border-t border-l border-mineral-border text-xs">
                {[
                  { label: "Product Code", value: tech.productCode },
                  { label: "Category", value: product.category },
                  { label: "Material Grade", value: tech.materialGrade },
                  { label: "Applicable Standard", value: tech.standardSpec },
                  { label: "Dimensional Spec", value: product.size },
                  { label: "Thickness", value: tech.thicknessLabel },
                  { label: "Available Lengths", value: tech.lengthLabel },
                  { label: "Surface Finish", value: tech.finishLabel },
                  {
                    label: "Theoretical Weight / m",
                    value:
                      tech.theoreticalWeightPerMeterKg !== null
                        ? `${tech.theoreticalWeightPerMeterKg.toFixed(4)} kg/m`
                        : "Unavailable",
                  },
                  {
                    label: "Theoretical Weight / pc",
                    value:
                      tech.theoreticalWeightPerPieceKg !== null
                        ? `${tech.theoreticalWeightPerPieceKg.toFixed(3)} kg`
                        : "Unavailable",
                  },
                  { label: "Unit of Measurement", value: product.availableUnits },
                  { label: "Availability Class", value: tech.availabilityClass },
                ].map((row) => (
                  <div key={row.label} className="p-3 border-r border-b border-mineral-border">
                    <dt className="font-mono text-[9px] uppercase tracking-[0.08em] text-slag-muted">
                      {row.label}
                    </dt>
                    <dd className="font-mono font-medium text-basalt mt-0.5 tabular-nums">
                      {row.value}
                    </dd>
                  </div>
                ))}
              </dl>

              <div className="p-3 bg-mineral border border-mineral-border text-[11px] text-slag flex items-start gap-2">
                <Info className="w-3.5 h-3.5 text-oxide-dark flex-shrink-0 mt-0.5" />
                <span>
                  <strong className="text-basalt">Weight Basis:</strong> {tech.weightBasisNote} Illustrative demonstration record — confirm live availability and mill certificates before ordering.
                </span>
              </div>
            </div>

            <div className="flex flex-wrap gap-3 pt-4 border-t border-mineral-border">
              <Link
                href={`/boq?item=${encodeURIComponent(product.name)}`}
                className="inline-flex items-center gap-2 h-11 px-5 bg-pine text-mineral-surface hover:bg-pine-hover rounded-sm text-xs font-semibold uppercase tracking-[0.06em] transition-colors"
              >
                <ClipboardList className="w-4 h-4" />
                <span>Add to BOQ Enquiry</span>
              </Link>
              <Link
                href="/calculator"
                className="inline-flex items-center gap-2 h-11 px-5 bg-mineral text-basalt hover:bg-mineral-deep border border-mineral-border-strong rounded-sm text-xs font-semibold uppercase tracking-[0.06em] transition-colors"
              >
                <Calculator className="w-4 h-4 text-oxide-dark" />
                <span>Verify in Calculator</span>
              </Link>
            </div>
          </div>
        </div>

        {/* Additional Mill Specifications & Documentation */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 bg-mineral-surface border border-mineral-border p-6 space-y-4">
            <h2 className="font-heading text-xl font-medium text-gunmetal border-b border-silver pb-2">
              Additional Properties
            </h2>
            <dl className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              {Object.entries(product.specifications).map(([key, value]) => (
                <div key={key} className="p-3 bg-mineral border border-mineral-border">
                  <dt className="font-mono text-[10px] uppercase tracking-wider text-slag-muted">
                    {key}
                  </dt>
                  <dd className="font-mono font-medium text-basalt mt-0.5">{value}</dd>
                </div>
              ))}
            </dl>
          </div>

          <div className="lg:col-span-5 bg-mineral-surface border border-mineral-border p-6 space-y-4">
            <h2 className="font-heading text-xl font-medium text-gunmetal border-b border-silver pb-2">
              Available Documentation
            </h2>
            <ul className="divide-y divide-mineral-border text-xs">
              {tech.documentation.map((doc) => (
                <li key={doc.label} className="py-3 flex items-center justify-between gap-2">
                  <span className="flex items-center gap-2 text-basalt">
                    <FileText className="w-3.5 h-3.5 text-slag" />
                    <span>{doc.label}</span>
                  </span>
                  <span className="font-mono text-[10px] uppercase px-2 py-0.5 border border-mineral-border bg-mineral-deep text-slag">
                    {doc.status}
                  </span>
                </li>
              ))}
            </ul>
            <p className="text-[11px] text-slag leading-relaxed">
              Mill Test Certificates and batch-specific composition sheets are attached to verified inbound lots inside the ERP Traceability module.
            </p>
          </div>
        </div>

        {/* Related Products */}
        {relatedProducts.length > 0 && (
          <div className="space-y-4 pt-4">
            <h2 className="font-heading text-2xl font-medium text-gunmetal">
              {isCrossCategoryFallback ? "Other Reference Sections" : `Related in ${product.category}`}
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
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

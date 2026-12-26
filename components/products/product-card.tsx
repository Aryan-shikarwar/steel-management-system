import React from "react";
import Link from "next/link";
import { ArrowRight, Plus, Scale } from "lucide-react";
import { ProductItem } from "@/lib/data/products";
import { getTechnicalProfile } from "@/lib/data/product-specs";
import { IndustrialImage } from "@/components/ui/industrial-image";
import { cn } from "@/lib/utils";

interface ProductCardProps {
  product: ProductItem;
  isCompared?: boolean;
  onToggleCompare?: (product: ProductItem) => void;
  onAddToBasket?: (product: ProductItem) => void;
  compareDisabled?: boolean;
}

export function ProductCard({
  product,
  isCompared = false,
  onToggleCompare,
  onAddToBasket,
  compareDisabled = false,
}: ProductCardProps) {
  const tech = getTechnicalProfile(product);

  return (
    <article
      className={cn(
        "group bg-mineral-surface border flex flex-col transition-colors duration-150",
        isCompared ? "border-oxide" : "border-mineral-border hover:border-basalt"
      )}
    >
      {/* Clean specification header — NO "Demo Spec" badge clutter */}
      <div className="px-3.5 py-2 border-b border-mineral-border bg-mineral-deep flex items-center justify-between gap-2 font-mono text-[10px] uppercase tracking-[0.06em]">
        <span className="text-basalt font-semibold truncate">{tech.productCode}</span>
        <span className="text-slag truncate">{tech.standardSpec}</span>
      </div>

      <Link
        href={`/products/${product.slug}`}
        className="relative aspect-[16/10] bg-mineral-deep overflow-hidden block border-b border-mineral-border"
      >
        <IndustrialImage
          src={product.image}
          fallbackSrc={product.fallbackImage}
          alt={product.name}
        />
      </Link>

      <div className="p-4 flex-1 flex flex-col justify-between gap-4">
        <div className="space-y-3">
          <div>
            <p className="font-mono text-[10px] font-medium uppercase tracking-[0.08em] text-oxide-dark">
              {product.category} · {tech.materialGrade}
            </p>
            <Link href={`/products/${product.slug}`}>
              <h3 className="font-heading text-xl font-bold uppercase leading-tight text-basalt group-hover:text-oxide-dark transition-colors mt-1">
                {product.name}
              </h3>
            </Link>
          </div>

          <dl className="grid grid-cols-2 border-t border-b border-mineral-border divide-x divide-mineral-border text-[11px]">
            <div className="py-2 pr-2">
              <dt className="font-mono text-[9px] uppercase tracking-[0.08em] text-slag-muted">
                Thickness
              </dt>
              <dd className="font-mono font-medium text-basalt truncate mt-0.5 tabular-nums">
                {tech.thicknessLabel}
              </dd>
            </div>
            <div className="py-2 pl-2.5">
              <dt className="font-mono text-[9px] uppercase tracking-[0.08em] text-slag-muted">
                Est. Wt / m
              </dt>
              <dd className="font-mono font-medium text-basalt truncate mt-0.5 tabular-nums">
                {tech.theoreticalWeightPerMeterKg !== null
                  ? `${tech.theoreticalWeightPerMeterKg.toFixed(3)} kg/m`
                  : "Unavailable"}
              </dd>
            </div>
          </dl>

          <p className="font-mono text-[10px] text-slag truncate">
            Finish: {tech.finishLabel}
          </p>
        </div>

        <div className="space-y-2">
          <Link
            href={`/products/${product.slug}`}
            className="w-full inline-flex items-center justify-center gap-1.5 h-9 px-3 bg-pine text-mineral-surface hover:bg-pine-hover rounded-sm text-xs font-semibold uppercase tracking-[0.05em] transition-colors"
          >
            <span>Technical Sheet</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>

          {(onToggleCompare || onAddToBasket) && (
            <div className="grid grid-cols-2 gap-1.5">
              {onToggleCompare && (
                <button
                  type="button"
                  disabled={!isCompared && compareDisabled}
                  onClick={() => onToggleCompare(product)}
                  className={cn(
                    "h-8 px-2 border rounded-sm font-mono text-[10px] uppercase tracking-[0.05em] inline-flex items-center justify-center gap-1 transition-colors disabled:opacity-40 disabled:cursor-not-allowed",
                    isCompared
                      ? "bg-oxide text-mineral-surface border-oxide"
                      : "bg-mineral text-basalt border-mineral-border-strong hover:border-basalt"
                  )}
                >
                  <Scale className="w-3 h-3" />
                  <span>{isCompared ? "Comparing" : "Compare"}</span>
                </button>
              )}
              {onAddToBasket && (
                <button
                  type="button"
                  onClick={() => onAddToBasket(product)}
                  className="h-8 px-2 border border-mineral-border-strong bg-mineral-surface hover:border-pine hover:bg-pine-soft text-basalt rounded-sm font-mono text-[10px] uppercase tracking-[0.05em] inline-flex items-center justify-center gap-1 transition-colors"
                >
                  <Plus className="w-3 h-3 text-pine" />
                  <span>Quote Basket</span>
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </article>
  );
}

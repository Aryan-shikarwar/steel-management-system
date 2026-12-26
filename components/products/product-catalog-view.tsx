"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  Search,
  SlidersHorizontal,
  X,
  Scale,
  ClipboardList,
  Trash2,
  AlertCircle,
  CheckCircle2,
  RefreshCw,
} from "lucide-react";
import { PRODUCTS_CATALOG, PRODUCT_CATEGORIES, type ProductItem } from "@/lib/data/products";
import { getTechnicalProfile } from "@/lib/data/product-specs";
import { ProductCard } from "@/components/products/product-card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { submitPublicQuotationEnquiry } from "@/lib/actions/quotations";
import type { MeasurementUnit } from "@/types/database.types";

interface BasketItem {
  id: string;
  productCode: string;
  name: string;
  dimensionNotes: string;
  quantity: string;
  unit: MeasurementUnit;
}

interface ProductCatalogViewProps {
  initialCategory?: string;
  initialProducts?: ProductItem[];
}

export function ProductCatalogView({
  initialCategory,
  initialProducts,
}: ProductCatalogViewProps) {
  const catalogList = initialProducts || PRODUCTS_CATALOG;

  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string>(initialCategory || "all");
  const [showAdvanced, setShowAdvanced] = useState(false);

  // Advanced technical facet filters
  const [gradeFilter, setGradeFilter] = useState("all");
  const [dimensionFilter, setDimensionFilter] = useState("");
  const [thicknessFilter, setThicknessFilter] = useState("all");
  const [lengthFilter, setLengthFilter] = useState("all");
  const [finishFilter, setFinishFilter] = useState("all");
  const [standardFilter, setStandardFilter] = useState("all");
  const [availabilityFilter, setAvailabilityFilter] = useState("all");

  // Compare (max 4 products)
  const [compareIds, setCompareIds] = useState<string[]>([]);
  const [compareOpen, setCompareOpen] = useState(false);

  // Multi-product quotation basket
  const [basket, setBasket] = useState<BasketItem[]>([]);
  const [basketOpen, setBasketOpen] = useState(false);
  const [cuttingNotes, setCuttingNotes] = useState("");
  const [deliveryLocation, setDeliveryLocation] = useState("");
  const [prospectName, setProspectName] = useState("");
  const [prospectPhone, setProspectPhone] = useState("");
  const [prospectEmail, setProspectEmail] = useState("");
  const [submitState, setSubmitState] = useState<{ tone: "ok" | "err"; text: string } | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    setSelectedCategory(initialCategory || "all");
  }, [initialCategory]);

  useEffect(() => {
    if (!compareOpen && !basketOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setCompareOpen(false);
        setBasketOpen(false);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKey);
    };
  }, [compareOpen, basketOpen]);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem("steelcore-quote-basket");
      if (saved) setBasket(JSON.parse(saved) as BasketItem[]);
    } catch {
      // ignore storage errors
    }
  }, []);

  useEffect(() => {
    try {
      window.localStorage.setItem("steelcore-quote-basket", JSON.stringify(basket));
    } catch {
      // ignore storage errors
    }
  }, [basket]);

  const enriched = useMemo(
    () => catalogList.map((product) => ({ product, tech: getTechnicalProfile(product) })),
    [catalogList]
  );

  const uniqueOptions = (picker: (x: (typeof enriched)[number]) => string) => {
    const set = new Set<string>();
    for (const item of enriched) set.add(picker(item));
    return Array.from(set).sort();
  };

  const gradeOpts = useMemo(() => uniqueOptions((x) => x.tech.materialGrade), [enriched]); // eslint-disable-line react-hooks/exhaustive-deps
  const thicknessOpts = useMemo(() => uniqueOptions((x) => x.tech.thicknessLabel), [enriched]); // eslint-disable-line react-hooks/exhaustive-deps
  const lengthOpts = useMemo(() => uniqueOptions((x) => x.tech.lengthLabel), [enriched]); // eslint-disable-line react-hooks/exhaustive-deps
  const finishOpts = useMemo(() => uniqueOptions((x) => x.tech.finishLabel), [enriched]); // eslint-disable-line react-hooks/exhaustive-deps
  const standardOpts = useMemo(() => uniqueOptions((x) => x.tech.standardSpec), [enriched]); // eslint-disable-line react-hooks/exhaustive-deps
  const availabilityOpts = useMemo(() => uniqueOptions((x) => x.tech.availabilityClass), [enriched]); // eslint-disable-line react-hooks/exhaustive-deps

  const filtered = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    const dim = dimensionFilter.toLowerCase().trim();
    return enriched.filter(({ product, tech }) => {
      if (selectedCategory !== "all" && product.categorySlug !== selectedCategory) return false;
      if (gradeFilter !== "all" && tech.materialGrade !== gradeFilter) return false;
      if (thicknessFilter !== "all" && tech.thicknessLabel !== thicknessFilter) return false;
      if (lengthFilter !== "all" && tech.lengthLabel !== lengthFilter) return false;
      if (finishFilter !== "all" && tech.finishLabel !== finishFilter) return false;
      if (standardFilter !== "all" && tech.standardSpec !== standardFilter) return false;
      if (availabilityFilter !== "all" && tech.availabilityClass !== availabilityFilter) return false;
      if (dim && !`${product.size} ${tech.thicknessLabel}`.toLowerCase().includes(dim)) return false;
      if (q) {
        const hay = `${product.name} ${tech.productCode} ${tech.materialGrade} ${tech.standardSpec} ${product.size} ${product.category}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [
    enriched,
    searchQuery,
    selectedCategory,
    gradeFilter,
    dimensionFilter,
    thicknessFilter,
    lengthFilter,
    finishFilter,
    standardFilter,
    availabilityFilter,
  ]);

  const toggleCompare = (product: ProductItem) => {
    setCompareIds((prev) => {
      if (prev.includes(product.id)) return prev.filter((id) => id !== product.id);
      if (prev.length >= 4) return prev;
      return [...prev, product.id];
    });
  };

  const addToBasket = (product: ProductItem) => {
    const tech = getTechnicalProfile(product);
    setBasket((prev) => {
      if (prev.some((b) => b.id === product.id)) return prev;
      return [
        ...prev,
        {
          id: product.id,
          productCode: tech.productCode,
          name: product.name,
          dimensionNotes: product.size,
          quantity: "1",
          unit: "piece",
        },
      ];
    });
    setBasketOpen(true);
  };

  const resetFilters = () => {
    setSearchQuery("");
    setSelectedCategory("all");
    setGradeFilter("all");
    setDimensionFilter("");
    setThicknessFilter("all");
    setLengthFilter("all");
    setFinishFilter("all");
    setStandardFilter("all");
    setAvailabilityFilter("all");
  };

  const comparedItems = enriched.filter((x) => compareIds.includes(x.product.id));

  const handleSubmitBasket = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitState(null);
    if (basket.length === 0) {
      setSubmitState({ tone: "err", text: "Add at least one material before submitting." });
      return;
    }
    setSubmitting(true);
    try {
      const res = await submitPublicQuotationEnquiry({
        name: prospectName,
        phone: prospectPhone,
        email: prospectEmail || undefined,
        deliveryLocation: deliveryLocation || undefined,
        productName:
          basket.length === 1
            ? `${basket[0].productCode} — ${basket[0].name}`
            : `Multi-Product BOQ (${basket.length} items)`,
        quantity: basket.map((b) => `${b.quantity} ${b.unit}`).join(", "),
        notes: `Catalogue BOQ Basket:\n${basket
          .map((b) => `- ${b.productCode} | ${b.name} (${b.dimensionNotes}) × ${b.quantity} ${b.unit}`)
          .join("\n")}\n\nCutting/Delivery Notes: ${cuttingNotes || "None"}`,
      });
      if (!res.success) {
        setSubmitState({ tone: "err", text: res.error || "Unable to submit quotation request." });
        return;
      }
      setSubmitState({
        tone: "ok",
        text: `Quotation request submitted (Ref: ${res.reference || "recorded"}).`,
      });
      setBasket([]);
      setCuttingNotes("");
    } catch (err) {
      setSubmitState({
        tone: "err",
        text: err instanceof Error ? err.message : "Failed to submit quotation request.",
      });
    } finally {
      setSubmitting(false);
    }
  };

  const activeCategoryObj =
    selectedCategory === "all"
      ? null
      : PRODUCT_CATEGORIES.find((c) => c.slug === selectedCategory) || null;

  return (
    <div className="space-y-6">
      {/* Restrained single catalogue-level accuracy note */}
      <div className="border-l-2 border-oxide bg-mineral-surface border border-mineral-border px-4 py-3 text-xs text-slag leading-relaxed">
        <strong className="text-basalt">Demonstration Data Notice:</strong> Material entries below are illustrative reference records. Unknown technical properties are marked <code className="font-mono text-[11px] text-basalt">Unavailable</code>. Displayed weights are theoretical estimates computed via <code className="font-mono text-[11px]">steel-calculator.ts</code> — never actual measured weighbridge weights.
      </div>

      {/* Discovery & Filter Toolbar */}
      <div className="bg-mineral-surface border border-mineral-border p-5 space-y-5">
        <div className="flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between">
          <div className="relative flex-1 md:max-w-lg">
            <Search className="w-4 h-4 text-slag absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search code (SC-SHS), name, grade (IS 2062), standard, or size..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              aria-label="Search technical material catalogue"
              className="w-full h-10 pl-9 pr-9 bg-mineral border border-mineral-border-strong rounded-sm text-basalt placeholder:text-slag-light text-sm focus:outline-none focus:border-basalt"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                aria-label="Clear search"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slag hover:text-basalt"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="font-mono text-[11px] text-slag mr-1">
              <strong className="text-basalt">{filtered.length}</strong> / {catalogList.length} items
            </span>
            <Button
              type="button"
              size="sm"
              variant={showAdvanced ? "secondary" : "outline"}
              onClick={() => setShowAdvanced((v) => !v)}
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              <span>{showAdvanced ? "Hide Filters" : "Advanced Filters"}</span>
            </Button>
            <Button
              type="button"
              size="sm"
              variant="primary"
              onClick={() => setBasketOpen(true)}
            >
              <ClipboardList className="w-3.5 h-3.5" />
              <span>Quote Basket ({basket.length})</span>
            </Button>
          </div>
        </div>

        {/* Category selector */}
        <div className="flex flex-wrap gap-1.5 border-t border-mineral-border pt-4">
          <button
            type="button"
            onClick={() => setSelectedCategory("all")}
            className={`px-3 py-1.5 text-[11px] font-semibold uppercase tracking-[0.04em] border rounded-sm transition-colors ${
              selectedCategory === "all"
                ? "bg-basalt text-mineral-surface border-basalt"
                : "bg-mineral text-slag border-mineral-border hover:border-basalt hover:text-basalt"
            }`}
          >
            All ({catalogList.length})
          </button>
          {PRODUCT_CATEGORIES.map((cat) => {
            const count = catalogList.filter((p) => p.categorySlug === cat.slug).length;
            const active = selectedCategory === cat.slug;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => setSelectedCategory(cat.slug)}
                className={`px-3 py-1.5 text-[11px] font-semibold uppercase tracking-[0.04em] border rounded-sm transition-colors ${
                  active
                    ? "bg-basalt text-mineral-surface border-basalt"
                    : "bg-mineral text-slag border-mineral-border hover:border-basalt hover:text-basalt"
                }`}
              >
                {cat.name} {count > 0 ? `(${count})` : ""}
              </button>
            );
          })}
        </div>

        {/* Collapsible Advanced Technical Filters */}
        {showAdvanced && (
          <div className="border-t border-mineral-border pt-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <Select
              label="Material Grade"
              value={gradeFilter}
              onChange={(e) => setGradeFilter(e.target.value)}
              options={[{ label: "All Grades", value: "all" }, ...gradeOpts.map((v) => ({ label: v, value: v }))]}
            />
            <Input
              label="Dimension Search"
              placeholder="e.g., 50x50, 1250"
              value={dimensionFilter}
              onChange={(e) => setDimensionFilter(e.target.value)}
            />
            <Select
              label="Thickness"
              value={thicknessFilter}
              onChange={(e) => setThicknessFilter(e.target.value)}
              options={[{ label: "All Thicknesses", value: "all" }, ...thicknessOpts.map((v) => ({ label: v, value: v }))]}
            />
            <Select
              label="Length"
              value={lengthFilter}
              onChange={(e) => setLengthFilter(e.target.value)}
              options={[{ label: "All Lengths", value: "all" }, ...lengthOpts.map((v) => ({ label: v, value: v }))]}
            />
            <Select
              label="Finish"
              value={finishFilter}
              onChange={(e) => setFinishFilter(e.target.value)}
              options={[{ label: "All Finishes", value: "all" }, ...finishOpts.map((v) => ({ label: v, value: v }))]}
            />
            <Select
              label="Standard Spec"
              value={standardFilter}
              onChange={(e) => setStandardFilter(e.target.value)}
              options={[{ label: "All Standards", value: "all" }, ...standardOpts.map((v) => ({ label: v, value: v }))]}
            />
            <Select
              label="Availability Class"
              value={availabilityFilter}
              onChange={(e) => setAvailabilityFilter(e.target.value)}
              options={[{ label: "All Classes", value: "all" }, ...availabilityOpts.map((v) => ({ label: v, value: v }))]}
            />
            <div className="flex items-end">
              <Button type="button" variant="outline" size="md" onClick={resetFilters} className="w-full justify-center">
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Reset All</span>
              </Button>
            </div>
          </div>
        )}

        {activeCategoryObj && (
          <div className="border-t border-mineral-border pt-3 text-xs text-slag">
            <strong className="text-basalt">{activeCategoryObj.name}:</strong>{" "}
            {activeCategoryObj.detailedDescription}
          </div>
        )}
      </div>

      {/* Results Grid */}
      {filtered.length > 0 ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {filtered.map(({ product }) => (
            <ProductCard
              key={product.id}
              product={product}
              isCompared={compareIds.includes(product.id)}
              compareDisabled={compareIds.length >= 4}
              onToggleCompare={toggleCompare}
              onAddToBasket={addToBasket}
            />
          ))}
        </div>
      ) : (
        <div className="bg-mineral-surface border border-mineral-border p-12 text-center space-y-3">
          <h3 className="font-heading text-2xl font-bold uppercase text-basalt">
            No matching materials found
          </h3>
          <p className="text-xs text-slag max-w-md mx-auto">
            No catalogue entries match your current search or technical filter combination.
          </p>
          <Button variant="outline" size="sm" onClick={resetFilters}>
            <RefreshCw className="w-3.5 h-3.5" /> Reset All Filters
          </Button>
        </div>
      )}

      {/* Sticky Compare Bar */}
      {compareIds.length > 0 && (
        <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-30 bg-basalt text-mineral-surface border border-basalt-600 px-5 py-3 flex items-center gap-4">
          <span className="font-mono text-xs uppercase tracking-wider">
            <Scale className="w-3.5 h-3.5 inline mr-1.5 text-oxide-light" />
            {compareIds.length} / 4 selected
          </span>
          <Button size="sm" variant="copper" onClick={() => setCompareOpen(true)}>
            Compare Side-by-Side
          </Button>
          <button
            type="button"
            onClick={() => setCompareIds([])}
            className="font-mono text-[10px] uppercase text-mineral/70 hover:text-mineral-surface"
          >
            Clear
          </button>
        </div>
      )}

      {/* Product Comparison Modal */}
      {compareOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-basalt/70">
          <div role="dialog" aria-modal="true" aria-label="Product technical comparison" className="bg-mineral-surface border border-basalt w-full max-w-5xl max-h-[85vh] overflow-auto p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-mineral-border pb-3">
              <h2 className="font-heading text-2xl font-bold uppercase text-basalt">
                Technical Material Comparison ({comparedItems.length})
              </h2>
              <button type="button" onClick={() => setCompareOpen(false)} aria-label="Close comparison" className="p-1.5 border border-mineral-border">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-xs border border-mineral-border border-collapse">
                <thead className="bg-mineral-deep">
                  <tr>
                    <th className="p-3 border border-mineral-border text-left font-mono text-[10px] uppercase text-slag">Property</th>
                    {comparedItems.map(({ product, tech }) => (
                      <th key={product.id} className="p-3 border border-mineral-border text-left font-heading text-sm uppercase text-basalt min-w-[180px]">
                        <div className="font-mono text-[10px] text-oxide-dark">{tech.productCode}</div>
                        {product.name}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="font-mono">
                  {[
                    { label: "Category", fn: (x: (typeof comparedItems)[number]) => x.product.category },
                    { label: "Material Grade", fn: (x: (typeof comparedItems)[number]) => x.tech.materialGrade },
                    { label: "Standard", fn: (x: (typeof comparedItems)[number]) => x.tech.standardSpec },
                    { label: "Dimensions", fn: (x: (typeof comparedItems)[number]) => x.product.size },
                    { label: "Thickness", fn: (x: (typeof comparedItems)[number]) => x.tech.thicknessLabel },
                    { label: "Lengths", fn: (x: (typeof comparedItems)[number]) => x.tech.lengthLabel },
                    { label: "Finish", fn: (x: (typeof comparedItems)[number]) => x.tech.finishLabel },
                    { label: "Est. Wt / m (Theo.)", fn: (x: (typeof comparedItems)[number]) => (x.tech.theoreticalWeightPerMeterKg !== null ? `${x.tech.theoreticalWeightPerMeterKg.toFixed(3)} kg/m` : "Unavailable") },
                    { label: "Est. Wt / pc (Theo.)", fn: (x: (typeof comparedItems)[number]) => (x.tech.theoreticalWeightPerPieceKg !== null ? `${x.tech.theoreticalWeightPerPieceKg.toFixed(3)} kg` : "Unavailable") },
                    { label: "Supply Units", fn: (x: (typeof comparedItems)[number]) => x.product.availableUnits },
                  ].map((row) => (
                    <tr key={row.label}>
                      <td className="p-3 border border-mineral-border font-semibold bg-mineral-deep/60 text-basalt">{row.label}</td>
                      {comparedItems.map((item) => (
                        <td key={item.product.id} className="p-3 border border-mineral-border text-slag">{row.fn(item)}</td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="font-mono text-[10px] text-slag-muted">
              Weights computed via steel-calculator.ts (theoretical estimates only — not actual measured weighbridge weights).
            </p>
          </div>
        </div>
      )}

      {/* Multi-Product Quotation Basket Modal */}
      {basketOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-basalt/70">
          <div role="dialog" aria-modal="true" aria-label="Quotation basket" className="bg-mineral-surface border border-basalt w-full max-w-2xl max-h-[90vh] overflow-auto p-6 space-y-5">
            <div className="flex items-center justify-between border-b border-mineral-border pb-3">
              <h2 className="font-heading text-2xl font-bold uppercase text-basalt">
                Quotation Basket ({basket.length})
              </h2>
              <button type="button" onClick={() => setBasketOpen(false)} aria-label="Close quote basket" className="p-1.5 border border-mineral-border">
                <X className="w-4 h-4" />
              </button>
            </div>

            {submitState && (
              <div className={`px-4 py-3 border text-xs flex items-start gap-2 ${submitState.tone === "ok" ? "bg-pine-soft border-pine/40 text-pine-dark" : "bg-[#F7E6E4] border-[#C98A84] text-[#7D241C]"}`}>
                {submitState.tone === "ok" ? <CheckCircle2 className="w-4 h-4 flex-shrink-0 mt-0.5" /> : <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />}
                <span>{submitState.text}</span>
              </div>
            )}

            {basket.length === 0 ? (
              <p className="text-xs text-slag py-6 text-center">
                Your quotation basket is empty. Click <strong>+ Quote Basket</strong> on any product card to assemble a multi-line BOQ request.
              </p>
            ) : (
              <form onSubmit={handleSubmitBasket} className="space-y-4">
                <div className="space-y-2.5 max-h-60 overflow-y-auto pr-1">
                  {basket.map((item) => (
                    <div key={item.id} className="border border-mineral-border bg-mineral p-3 space-y-2">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="font-mono text-[10px] text-oxide-dark">{item.productCode}</p>
                          <p className="text-xs font-bold text-basalt">{item.name}</p>
                        </div>
                        <button
                          type="button"
                          aria-label={`Remove ${item.name}`}
                          onClick={() => setBasket((prev) => prev.filter((b) => b.id !== item.id))}
                          className="text-slag hover:text-[#7D241C] p-1"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                        <Input
                          label="Variant / Dimensions"
                          value={item.dimensionNotes}
                          onChange={(e) =>
                            setBasket((prev) =>
                              prev.map((b) => (b.id === item.id ? { ...b, dimensionNotes: e.target.value } : b))
                            )
                          }
                        />
                        <Input
                          label="Quantity"
                          type="number"
                          min="0.01"
                          step="0.01"
                          value={item.quantity}
                          onChange={(e) =>
                            setBasket((prev) =>
                              prev.map((b) => (b.id === item.id ? { ...b, quantity: e.target.value } : b))
                            )
                          }
                        />
                        <Select
                          label="Unit"
                          value={item.unit}
                          onChange={(e) =>
                            setBasket((prev) =>
                              prev.map((b) => (b.id === item.id ? { ...b, unit: e.target.value as MeasurementUnit } : b))
                            )
                          }
                          options={[
                            { label: "Pieces", value: "piece" },
                            { label: "Bundles", value: "bundle" },
                            { label: "Metres", value: "meter" },
                            { label: "Kilograms", value: "kg" },
                            { label: "Tonnes (MT)", value: "tonne" },
                          ]}
                        />
                      </div>
                    </div>
                  ))}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-mineral-border">
                  <Input label="Contact Name" required value={prospectName} onChange={(e) => setProspectName(e.target.value)} />
                  <Input label="Phone Number" required value={prospectPhone} onChange={(e) => setProspectPhone(e.target.value)} />
                  <Input label="Email (Optional)" type="email" value={prospectEmail} onChange={(e) => setProspectEmail(e.target.value)} />
                  <Input label="Delivery Location" value={deliveryLocation} onChange={(e) => setDeliveryLocation(e.target.value)} />
                </div>

                <Textarea
                  label="Cutting / Tolerance / Delivery Requirements"
                  rows={2}
                  value={cuttingNotes}
                  onChange={(e) => setCuttingNotes(e.target.value)}
                  placeholder="e.g., Cut to 3.0m lengths, crane unloading required"
                />

                <Button type="submit" variant="primary" size="lg" isLoading={submitting} className="w-full justify-center">
                  Submit Quotation Request
                </Button>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

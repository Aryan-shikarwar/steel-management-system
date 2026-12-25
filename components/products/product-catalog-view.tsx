"use client";

import React, { useEffect, useState, useMemo } from "react";
import { Search, Filter, X, SlidersHorizontal, Package, RefreshCw } from "lucide-react";
import { PRODUCTS_CATALOG, PRODUCT_CATEGORIES, ProductItem } from "@/lib/data/products";
import { ProductCard } from "@/components/products/product-card";
import { Button } from "@/components/ui/button";

interface ProductCatalogViewProps {
  initialCategory?: string;
  initialProducts?: ProductItem[];
}

export function ProductCatalogView({ initialCategory, initialProducts }: ProductCatalogViewProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string>(initialCategory || "all");
  const catalogList = initialProducts || PRODUCTS_CATALOG;

  useEffect(() => {
    setSelectedCategory(initialCategory || "all");
  }, [initialCategory]);

  const filteredProducts = useMemo(() => {
    return catalogList.filter((item) => {
      const matchesCategory =
        selectedCategory === "all" || item.categorySlug === selectedCategory;

      const query = searchQuery.toLowerCase().trim();
      const matchesSearch =
        !query ||
        item.name.toLowerCase().includes(query) ||
        item.category.toLowerCase().includes(query) ||
        item.shortDescription.toLowerCase().includes(query) ||
        item.grade.toLowerCase().includes(query) ||
        item.size.toLowerCase().includes(query);

      return matchesCategory && matchesSearch;
    });
  }, [catalogList, searchQuery, selectedCategory]);

  const activeCategoryObject = useMemo(() => {
    if (selectedCategory === "all") return null;
    return PRODUCT_CATEGORIES.find((c) => c.slug === selectedCategory);
  }, [selectedCategory]);

  return (
    <div className="space-y-8">
      {/* Search & Category Filter Controls */}
      <div className="bg-white p-6 rounded-sm border border-slate-200 shadow-sm space-y-6">
        <div className="flex flex-col md:flex-row gap-4 items-center justify-between">
          {/* Search Box */}
          <div className="relative w-full md:max-w-md">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search products by name, grade (IS 2062), or dimension..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-10 py-2.5 bg-slate-50 border border-slate-300 rounded-sm text-steel-navy placeholder:text-slate-400 text-sm focus:outline-none focus:ring-2 focus:ring-steel-yellow focus:bg-white transition-all"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery("")}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                aria-label="Clear search"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          {/* Quick Counter */}
          <div className="text-xs text-slate-500 font-medium whitespace-nowrap self-start md:self-center">
            Showing <strong className="text-steel-navy">{filteredProducts.length}</strong> of {catalogList.length} items
          </div>
        </div>

        {/* Category Filter Pills */}
        <div className="space-y-2">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-500">
            <SlidersHorizontal className="w-3.5 h-3.5" />
            <span>Filter by Category:</span>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              onClick={() => setSelectedCategory("all")}
              className={`px-3 py-1.5 rounded-sm text-xs font-semibold tracking-wide transition-all ${
                selectedCategory === "all"
                  ? "bg-steel-navy text-steel-yellow shadow"
                  : "bg-slate-100 text-slate-700 hover:bg-slate-200"
              }`}
            >
              All Products ({catalogList.length})
            </button>

            {PRODUCT_CATEGORIES.map((cat) => {
              const count = catalogList.filter(
                (p) => p.categorySlug === cat.slug
              ).length;
              const isSelected = selectedCategory === cat.slug;

              return (
                <button
                  key={cat.id}
                  onClick={() => setSelectedCategory(cat.slug)}
                  className={`px-3 py-1.5 rounded-sm text-xs font-semibold tracking-wide transition-all ${
                    isSelected
                      ? "bg-steel-navy text-steel-yellow shadow"
                      : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                  }`}
                >
                  {cat.name} {count > 0 && `(${count})`}
                </button>
              );
            })}
          </div>
        </div>

        {/* Selected Category Details Banner */}
        {activeCategoryObject && (
          <div className="p-4 bg-steel-off-white rounded border-l-4 border-steel-yellow space-y-1">
            <h3 className="text-sm font-bold text-steel-navy">
              Category: {activeCategoryObject.name}
            </h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              {activeCategoryObject.detailedDescription}
            </p>
            <div className="pt-1 flex flex-wrap gap-2 text-[11px] text-slate-500">
              <span className="font-semibold text-steel-navy">Common Grades:</span>
              {activeCategoryObject.commonGrades.join(" • ")}
            </div>
          </div>
        )}
      </div>

      {/* Product Results Grid */}
      {filteredProducts.length > 0 ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredProducts.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      ) : (
        /* Empty State */
        <div className="bg-white border border-slate-200 rounded-sm p-12 text-center space-y-4">
          <div className="w-16 h-16 rounded-full bg-slate-100 text-slate-400 mx-auto flex items-center justify-center">
            <Package className="w-8 h-8" />
          </div>
          <div className="space-y-1 max-w-sm mx-auto">
            <h3 className="text-lg font-bold text-steel-navy">
              No matching products found
            </h3>
            <p className="text-xs text-slate-500">
              We couldn&apos;t find items matching &quot;{searchQuery}&quot; in the selected category.
            </p>
          </div>
          <div className="pt-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                setSearchQuery("");
                setSelectedCategory("all");
              }}
            >
              <RefreshCw className="w-3.5 h-3.5 mr-1.5" />
              <span>Reset All Filters</span>
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}

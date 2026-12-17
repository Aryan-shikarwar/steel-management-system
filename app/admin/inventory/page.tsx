"use client";

import React, { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import {
  Package,
  Plus,
  Search,
  Filter,
  Download,
  AlertTriangle,
  Layers,
  ArrowRight,
  TrendingUp,
  Truck,
  History,
  FileSpreadsheet,
  AlertCircle,
  ExternalLink,
  ChevronRight,
  CheckCircle2,
  RefreshCw,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  getInventoryDashboardStats,
  getInventoryProducts,
  InventoryStats,
} from "@/lib/actions/inventory";
import { BASELINE_CATEGORIES } from "@/lib/data/inventory-baseline";

export default function AdminInventoryPage() {
  const [stats, setStats] = useState<InventoryStats | null>(null);
  const [products, setProducts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [statusFilter, setStatusFilter] = useState<"all" | "in_stock" | "low_stock" | "out_of_stock">("all");

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [statsData, prodsData] = await Promise.all([
        getInventoryDashboardStats(),
        getInventoryProducts(selectedCategory, search),
      ]);
      setStats(statsData);
      setProducts(prodsData.products);
    } catch (err) {
      console.error("Failed to load inventory data:", err);
    } finally {
      setLoading(false);
    }
  }, [selectedCategory, search]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    loadData();
  };

  // Flatten products into variant rows for precise yard balance tracking
  const allRows: any[] = [];
  products.forEach((prod) => {
    if (!prod.variants || prod.variants.length === 0) {
      allRows.push({
        productId: prod.id,
        productName: prod.name,
        categoryName: prod.categoryName,
        categorySlug: prod.categorySlug,
        grade: prod.grade,
        variantId: null,
        sku: "N/A",
        variantName: "Standard",
        dimensionText: "Standard",
        primaryUnit: "piece",
        currentStock: 0,
        minReorderLevel: 0,
        stockStatus: "OUT_OF_STOCK",
        isActive: prod.is_active,
      });
    } else {
      prod.variants.forEach((v: any) => {
        let status = "IN_STOCK";
        if (v.current_stock <= 0) {
          status = "OUT_OF_STOCK";
        } else if (v.current_stock <= v.min_reorder_level) {
          status = "LOW_STOCK";
        }

        allRows.push({
          productId: prod.id,
          productName: prod.name,
          categoryName: prod.categoryName,
          categorySlug: prod.categorySlug,
          grade: prod.grade,
          variantId: v.id,
          sku: v.sku,
          variantName: v.variant_name,
          dimensionText: v.dimension_text,
          primaryUnit: v.primary_unit,
          currentStock: v.current_stock,
          minReorderLevel: v.min_reorder_level,
          stockStatus: status,
          isActive: prod.is_active && v.is_active,
        });
      });
    }
  });

  const filteredRows = allRows.filter((row) => {
    if (statusFilter === "in_stock" && row.stockStatus !== "IN_STOCK") return false;
    if (statusFilter === "low_stock" && row.stockStatus !== "LOW_STOCK") return false;
    if (statusFilter === "out_of_stock" && row.stockStatus !== "OUT_OF_STOCK") return false;
    if (search.trim()) {
      const q = search.toLowerCase().trim();
      return (
        row.productName.toLowerCase().includes(q) ||
        row.sku.toLowerCase().includes(q) ||
        row.dimensionText.toLowerCase().includes(q) ||
        row.grade.toLowerCase().includes(q)
      );
    }
    return true;
  });

  return (
    <div className="space-y-6 max-w-7xl mx-auto font-sans">
      {/* Top Header & Fast Actions */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-2 border-b border-slate-200">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-[11px] font-bold uppercase tracking-widest text-amber-800 bg-amber-50 px-2 py-0.5 rounded border border-amber-200">
              SteelCore Inventory ERP
            </span>
            <span className="text-[11px] font-medium text-slate-500">
              Yard Inventory &amp; Stock Ledger
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-steel-navy mt-1">
            Central Inventory &amp; Stock Management
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link href="/admin/inventory/products">
            <Button variant="outline" size="sm" className="bg-white border-slate-300 hover:bg-slate-50 font-bold text-steel-navy">
              <Package className="w-3.5 h-3.5 mr-1.5 text-steel-yellow" />
              <span>Products &amp; Items Catalog</span>
            </Button>
          </Link>

          <Link href="/admin/inventory/purchases/new">
            <Button variant="outline" size="sm" className="bg-white border-slate-300 hover:bg-slate-50">
              <Truck className="w-3.5 h-3.5 mr-1.5 text-steel-navy" />
              <span>Inward Purchase</span>
            </Button>
          </Link>

          <Link href="/admin/inventory/adjust">
            <Button variant="outline" size="sm" className="bg-white border-slate-300 hover:bg-slate-50">
              <Layers className="w-3.5 h-3.5 mr-1.5 text-amber-700" />
              <span>Adjust Stock</span>
            </Button>
          </Link>

          <Link href="/admin/inventory/products/new">
            <Button variant="primary" size="sm" className="bg-steel-yellow hover:bg-amber-400 text-steel-navy font-black shadow-sm">
              <Plus className="w-3.5 h-3.5 mr-1 stroke-[3]" />
              <span>Add New Item</span>
            </Button>
          </Link>
        </div>
      </div>

      {/* Backend Status Notice */}
      {stats && !stats.isConfigured && (
        <div className="p-4 bg-amber-50/90 rounded border border-amber-300 text-xs text-amber-950 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
          <div className="flex items-start gap-2.5">
            <AlertCircle className="w-4 h-4 text-amber-700 flex-shrink-0 mt-0.5" />
            <div>
              <strong className="block font-bold">Supabase Database Notice:</strong>
              <span className="text-slate-700 text-[11px]">
                Showing verified local baseline inventory. Configure{" "}
                <code className="font-mono bg-white px-1 py-0.5 rounded border border-amber-200">.env.local</code> to record live transactions to PostgreSQL.
              </span>
            </div>
          </div>
          <Link href="/admin/settings" className="text-xs font-bold text-amber-900 underline hover:text-steel-navy flex-shrink-0">
            View Credentials Setup
          </Link>
        </div>
      )}

      {/* KPI Stat Cards — Multi-Warehouse & Ledger Integrity */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        <div className="bg-white p-4 rounded-sm border border-slate-200 shadow-sm">
          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
            Total Physical Stock
          </span>
          <div className="text-xl sm:text-2xl font-black text-steel-navy mt-1">
            {stats ? stats.totalStockQuantity.toLocaleString("en-IN") : "--"}
          </div>
          <span className="text-[10px] text-slate-500 mt-1 block">Across All Warehouses</span>
        </div>

        <div className="bg-white p-4 rounded-sm border border-emerald-200 shadow-sm">
          <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-800 block">
            Available Stock
          </span>
          <div className="text-xl sm:text-2xl font-black text-emerald-800 mt-1">
            {stats ? (stats.totalAvailableQuantity ?? stats.totalStockQuantity).toLocaleString("en-IN") : "--"}
          </div>
          <span className="text-[10px] text-emerald-700 mt-1 block">Unreserved &amp; Sellable</span>
        </div>

        <div className="bg-white p-4 rounded-sm border border-blue-200 shadow-sm">
          <span className="text-[10px] font-bold uppercase tracking-wider text-blue-800 block">
            Reserved Stock
          </span>
          <div className="text-xl sm:text-2xl font-black text-blue-900 mt-1">
            {stats ? (stats.totalReservedQuantity ?? 0).toLocaleString("en-IN") : "0"}
          </div>
          <span className="text-[10px] text-blue-700 mt-1 block">Draft Invoices Allocation</span>
        </div>

        <div className="bg-white p-4 rounded-sm border border-slate-200 shadow-sm">
          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
            Sales Dispatched
          </span>
          <div className="text-xl sm:text-2xl font-black text-slate-800 mt-1">
            {stats ? (stats.totalSalesDeductedQuantity ?? 0).toLocaleString("en-IN") : "--"}
          </div>
          <span className="text-[10px] text-slate-500 mt-1 block">Finalized Invoices</span>
        </div>

        <Link
          href="/admin/inventory/low-stock"
          className="bg-white p-4 rounded-sm border border-amber-200 hover:border-amber-400 shadow-sm transition-colors group cursor-pointer"
        >
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold uppercase tracking-wider text-amber-800">
              Low Stock Alerts
            </span>
            <AlertTriangle className="w-3.5 h-3.5 text-amber-600 group-hover:scale-110 transition-transform" />
          </div>
          <div className="text-xl sm:text-2xl font-black text-amber-800 mt-1">
            {stats ? stats.lowStockCount : "--"}
          </div>
          <span className="text-[10px] text-amber-700 mt-1 block group-hover:underline">
            Below Reorder &rarr;
          </span>
        </Link>

        <div className="bg-white p-4 rounded-sm border border-red-200 shadow-sm">
          <span className="text-[10px] font-bold uppercase tracking-wider text-red-800 block">
            Out of Stock
          </span>
          <div className="text-xl sm:text-2xl font-black text-red-700 mt-1">
            {stats ? stats.outOfStockCount : "--"}
          </div>
          <span className="text-[10px] text-red-600 mt-1 block">0 Qty on Hand</span>
        </div>
      </div>

      {/* Warehouse-Wise Stock Breakdown Panel */}
      {stats?.warehouseBreakdown && stats.warehouseBreakdown.length > 0 && (
        <div className="bg-white p-4 rounded border border-slate-200 shadow-sm space-y-3">
          <div className="flex items-center justify-between border-b border-slate-100 pb-2">
            <div className="flex items-center gap-2">
              <Layers className="w-4 h-4 text-steel-navy" />
              <h3 className="text-xs font-bold uppercase tracking-wider text-steel-navy">
                Multi-Warehouse Stock Distribution (Real-Time Ledger)
              </h3>
            </div>
            <span className="text-[11px] text-slate-500 font-mono">
              {stats.warehouseBreakdown.length} active storage locations
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
            {stats.warehouseBreakdown.map((wh) => (
              <div key={wh.locationId} className="p-3 bg-slate-50 rounded border border-slate-200 space-y-2">
                <div className="flex justify-between items-start">
                  <div>
                    <strong className="text-steel-navy text-sm block">{wh.locationName}</strong>
                    <span className="text-[10px] font-mono text-slate-500">{wh.locationCode}</span>
                  </div>
                  <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase bg-emerald-50 text-emerald-800 border border-emerald-300">
                    Active
                  </span>
                </div>

                <div className="space-y-1 text-[11px] border-t border-slate-200 pt-2">
                  <div className="flex justify-between">
                    <span className="text-slate-500">Physical Stock:</span>
                    <strong className="font-mono text-steel-navy">{wh.physicalStock.toLocaleString("en-IN")}</strong>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Draft Reserved:</span>
                    <span className="font-mono text-blue-700 font-semibold">{wh.reservedStock.toLocaleString("en-IN")}</span>
                  </div>
                  <div className="flex justify-between border-t border-slate-200 pt-1 font-bold">
                    <span className="text-emerald-900">Available to Sell:</span>
                    <span className="font-mono text-emerald-800">{wh.availableStock.toLocaleString("en-IN")}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Sub-Navigation & Module Links */}
      <div className="bg-steel-navy p-3 rounded-sm flex flex-wrap items-center justify-between gap-3 text-white text-xs">
        <div className="flex flex-wrap items-center gap-1.5 sm:gap-4 font-semibold text-slate-200">
          <span className="px-3 py-1.5 bg-steel-yellow text-steel-navy rounded-sm font-bold shadow-sm">
            Stock Balances
          </span>
          <Link href="/admin/inventory/purchases" className="px-3 py-1.5 hover:text-white hover:bg-steel-graphite rounded-sm transition-colors">
            Purchase Receipts
          </Link>
          <Link href="/admin/inventory/movements" className="px-3 py-1.5 hover:text-white hover:bg-steel-graphite rounded-sm transition-colors">
            Audit Ledger
          </Link>
          <Link href="/admin/inventory/low-stock" className="px-3 py-1.5 hover:text-white hover:bg-steel-graphite rounded-sm transition-colors">
            Reorder Tracker
          </Link>
          <Link href="/admin/inventory/reports" className="px-3 py-1.5 hover:text-white hover:bg-steel-graphite rounded-sm transition-colors">
            Valuation Reports
          </Link>
        </div>

        <div className="flex items-center gap-2 text-xs">
          <button
            onClick={loadData}
            className="inline-flex items-center gap-1 px-2.5 py-1 text-slate-300 hover:text-white hover:bg-steel-graphite rounded transition-colors"
            title="Refresh database records"
          >
            <RefreshCw className={loading ? "w-3 h-3 animate-spin" : "w-3 h-3"} />
            <span className="text-[11px]">Sync</span>
          </button>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white p-4 rounded-sm border border-slate-200 shadow-sm space-y-3">
        <div className="flex flex-col md:flex-row gap-3 items-center justify-between">
          {/* Search Form */}
          <form onSubmit={handleSearchSubmit} className="relative w-full md:w-96">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search by SKU, Product Name, Dimension, Grade..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-300 rounded text-xs focus:outline-none focus:ring-1 focus:ring-steel-navy"
            />
          </form>

          {/* Status Pills */}
          <div className="flex flex-wrap items-center gap-1.5 w-full md:w-auto text-xs">
            <span className="text-slate-400 font-medium mr-1 text-[11px]">Stock Status:</span>
            <button
              onClick={() => setStatusFilter("all")}
              className={`px-2.5 py-1 rounded text-xs font-semibold transition-colors ${
                statusFilter === "all"
                  ? "bg-steel-navy text-white"
                  : "bg-slate-100 text-slate-700 hover:bg-slate-200"
              }`}
            >
              All ({allRows.length})
            </button>
            <button
              onClick={() => setStatusFilter("in_stock")}
              className={`px-2.5 py-1 rounded text-xs font-semibold transition-colors ${
                statusFilter === "in_stock"
                  ? "bg-emerald-700 text-white"
                  : "bg-slate-100 text-slate-700 hover:bg-slate-200"
              }`}
            >
              In Stock
            </button>
            <button
              onClick={() => setStatusFilter("low_stock")}
              className={`px-2.5 py-1 rounded text-xs font-semibold transition-colors ${
                statusFilter === "low_stock"
                  ? "bg-amber-700 text-white"
                  : "bg-slate-100 text-slate-700 hover:bg-slate-200"
              }`}
            >
              Low Stock
            </button>
            <button
              onClick={() => setStatusFilter("out_of_stock")}
              className={`px-2.5 py-1 rounded text-xs font-semibold transition-colors ${
                statusFilter === "out_of_stock"
                  ? "bg-red-700 text-white"
                  : "bg-slate-100 text-slate-700 hover:bg-slate-200"
              }`}
            >
              Out of Stock
            </button>
          </div>
        </div>

        {/* Category Filter Horizontal Scroll */}
        <div className="pt-2 border-t border-slate-100 flex items-center gap-1.5 overflow-x-auto text-xs pb-1">
          <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider flex-shrink-0 mr-1">
            Category:
          </span>
          <button
            onClick={() => setSelectedCategory("all")}
            className={`px-2.5 py-1 rounded-sm text-xs font-medium whitespace-nowrap transition-colors ${
              selectedCategory === "all"
                ? "bg-steel-graphite text-steel-yellow font-bold"
                : "bg-slate-100 text-slate-600 hover:bg-slate-200"
            }`}
          >
            All Categories
          </button>
          {BASELINE_CATEGORIES.map((cat) => (
            <button
              key={cat.id}
              onClick={() => setSelectedCategory(cat.slug)}
              className={`px-2.5 py-1 rounded-sm text-xs font-medium whitespace-nowrap transition-colors ${
                selectedCategory === cat.slug
                  ? "bg-steel-graphite text-steel-yellow font-bold"
                  : "bg-slate-100 text-slate-600 hover:bg-slate-200"
              }`}
            >
              {cat.name}
            </button>
          ))}
        </div>
      </div>

      {/* Main Stock Table */}
      <div className="bg-white rounded-sm border border-slate-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-steel-navy text-white font-semibold uppercase tracking-wider text-[11px]">
                <th className="py-3 px-4">SKU / Variant Profile</th>
                <th className="py-3 px-4">Product Name &amp; Category</th>
                <th className="py-3 px-4">Standard / Grade</th>
                <th className="py-3 px-4 text-right">Physical Stock</th>
                <th className="py-3 px-4">Min. Threshold</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-center">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 text-slate-700">
              {loading ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-slate-400">
                    <RefreshCw className="w-5 h-5 animate-spin mx-auto mb-2 text-steel-navy" />
                    <span>Loading yard inventory balances...</span>
                  </td>
                </tr>
              ) : filteredRows.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-slate-500 space-y-2">
                    <Package className="w-8 h-8 mx-auto text-slate-400 opacity-60" />
                    <p className="font-bold text-sm text-steel-navy">No products match your search or filters.</p>
                    <p className="text-xs text-slate-400">
                      Try resetting your category or search query, or add a new SKU.
                    </p>
                  </td>
                </tr>
              ) : (
                filteredRows.map((row) => (
                  <tr key={`${row.productId}-${row.sku}`} className="hover:bg-slate-50/80 transition-colors">
                    {/* SKU & Profile */}
                    <td className="py-3 px-4">
                      <span className="font-mono font-bold text-steel-navy text-xs block">
                        {row.sku}
                      </span>
                      <span className="text-[11px] text-slate-500 block">{row.dimensionText}</span>
                    </td>

                    {/* Product Name */}
                    <td className="py-3 px-4">
                      <span className="font-semibold text-steel-navy text-xs block">
                        {row.productName}
                      </span>
                      <span className="text-[10px] text-slate-500 uppercase tracking-wider block">
                        {row.categoryName}
                      </span>
                    </td>

                    {/* Grade */}
                    <td className="py-3 px-4">
                      <span className="px-2 py-0.5 rounded bg-slate-100 font-medium text-slate-800 text-[11px]">
                        {row.grade}
                      </span>
                    </td>

                    {/* Physical Stock */}
                    <td className="py-3 px-4 text-right">
                      <span className="font-mono font-black text-sm text-steel-navy">
                        {row.currentStock.toLocaleString("en-IN")}
                      </span>
                      <span className="text-[11px] text-slate-500 ml-1">{row.primaryUnit}</span>
                    </td>

                    {/* Min Threshold */}
                    <td className="py-3 px-4 font-mono text-slate-500 text-xs">
                      {row.minReorderLevel} {row.primaryUnit}
                    </td>

                    {/* Status Pill */}
                    <td className="py-3 px-4">
                      {row.stockStatus === "IN_STOCK" && (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded text-[11px] font-bold bg-emerald-100 text-emerald-800">
                          <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                          <span>In Stock</span>
                        </span>
                      )}
                      {row.stockStatus === "LOW_STOCK" && (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded text-[11px] font-bold bg-amber-100 text-amber-900 border border-amber-300">
                          <AlertTriangle className="w-3 h-3 text-amber-700" />
                          <span>Low Stock</span>
                        </span>
                      )}
                      {row.stockStatus === "OUT_OF_STOCK" && (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded text-[11px] font-bold bg-red-100 text-red-800">
                          <AlertCircle className="w-3 h-3 text-red-600" />
                          <span>Out of Stock</span>
                        </span>
                      )}
                    </td>

                    {/* Actions */}
                    <td className="py-3 px-4 text-center">
                      <div className="flex items-center justify-center gap-1.5">
                        <Link
                          href={`/admin/inventory/products/${row.productId}`}
                          className="px-2 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 text-[11px] font-semibold rounded transition-colors"
                        >
                          Details
                        </Link>
                        <Link
                          href={`/admin/inventory/adjust?sku=${row.sku}`}
                          className="px-2 py-1 bg-amber-50 hover:bg-amber-100 text-amber-900 text-[11px] font-semibold rounded border border-amber-200 transition-colors"
                        >
                          Adjust
                        </Link>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Footer Summary */}
        <div className="p-3 bg-slate-50 border-t border-slate-200 flex flex-col sm:flex-row items-center justify-between text-xs text-slate-500 gap-2">
          <span>
            Showing <strong>{filteredRows.length}</strong> of <strong>{allRows.length}</strong> tracked inventory items
          </span>
          <div className="flex items-center gap-4">
            <Link href="/admin/inventory/reports" className="text-amber-800 hover:underline font-bold flex items-center gap-1">
              <FileSpreadsheet className="w-3.5 h-3.5" />
              <span>Full Inventory Valuation Report</span>
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

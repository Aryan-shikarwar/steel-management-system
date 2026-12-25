"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import {
  Package,
  Layers,
  FileText,
  Users,
  Receipt,
  Truck,
  TrendingUp,
  AlertTriangle,
  CheckCircle2,
  ArrowRight,
  ShieldAlert,
  ArrowUpRight,
  ArrowDownRight,
  History,
  FileSpreadsheet,
  AlertCircle,
  Plus,
  RefreshCw,
  ChevronRight,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  getInventoryDashboardStats,
  InventoryStats,
} from "@/lib/actions/inventory";

export default function AdminDashboardPage() {
  const [stats, setStats] = useState<InventoryStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const loadStats = async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const data = await getInventoryDashboardStats();
      setStats(data);
    } catch (err) {
      console.error("Dashboard error:", err);
      setLoadError(
        err instanceof Error ? err.message : "Failed to load dashboard statistics."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadStats();
  }, []);

  return (
    <div className="space-y-8 max-w-7xl mx-auto font-sans">
      {/* Top Welcome / Header */}
      <div className="bg-white p-6 sm:p-8 rounded-sm border border-slate-200 shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="text-[11px] font-bold uppercase tracking-widest text-amber-800 bg-amber-50 px-2 py-0.5 rounded border border-amber-200">
                Central Commercial Depot
              </span>
              <span className="text-[11px] font-medium text-slate-500">
                ERP Management Engine
              </span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-black text-steel-navy mt-1">
              Operations &amp; Inventory Overview
            </h1>
            <p className="text-xs sm:text-sm text-slate-600 mt-1 max-w-2xl">
              Live executive view of physical steel stock balances, procurement receipts, and commercial activity.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Link href="/admin/inventory/purchases/new">
              <Button variant="outline" size="sm" className="bg-white">
                <Truck className="w-3.5 h-3.5 mr-1.5 text-steel-navy" />
                <span>Receive Inward</span>
              </Button>
            </Link>

            <Link href="/admin/inventory">
              <Button variant="primary" size="sm">
                <span>Manage Stock Ledger</span>
                <ArrowRight className="w-3.5 h-3.5 ml-1.5" />
              </Button>
            </Link>
          </div>
        </div>

        {/* Loading / Error State */}
        {loading && !stats && (
          <div className="p-3 bg-slate-50 rounded border border-slate-200 text-xs text-slate-500">
            Loading live operational metrics...
          </div>
        )}
        {loadError && (
          <div className="p-3 bg-red-50 rounded border border-red-200 text-xs text-red-800 flex items-center justify-between gap-2">
            <span>{loadError}</span>
            <button
              type="button"
              onClick={loadStats}
              className="font-semibold underline hover:text-red-950"
            >
              Retry
            </button>
          </div>
        )}

        {/* Backend Status Notice */}
        {stats && !stats.isConfigured && (
          <div className="p-3.5 bg-amber-50/90 rounded border border-amber-300 text-xs text-amber-950 flex items-start gap-2.5">
            <AlertCircle className="w-4 h-4 text-amber-700 flex-shrink-0 mt-0.5" />
            <div>
              <strong className="font-bold">Supabase Backend Configuration Notice:</strong>
              <p className="text-slate-700 text-[11px] mt-0.5">
                Displaying verified baseline inventory. To connect to live PostgreSQL tables, set{" "}
                <code className="font-mono bg-white px-1 py-0.5 rounded border border-amber-200">
                  NEXT_PUBLIC_SUPABASE_URL
                </code>{" "}
                in <code className="font-mono">.env.local</code>.
              </p>
            </div>
          </div>
        )}
      </div>

      {/* Primary KPI Metrics Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        <div className="bg-white p-4 rounded-sm border border-slate-200 shadow-sm">
          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
            Active Products
          </span>
          <div className="text-xl sm:text-2xl font-black text-steel-navy mt-1">
            {stats ? stats.totalActiveProducts : "--"}
          </div>
          <span className="text-[10px] text-slate-500 mt-1 block">In Catalog Master</span>
        </div>

        <div className="bg-white p-4 rounded-sm border border-slate-200 shadow-sm">
          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
            Tracked Variants
          </span>
          <div className="text-xl sm:text-2xl font-black text-steel-navy mt-1">
            {stats ? stats.totalVariants : "--"}
          </div>
          <span className="text-[10px] text-slate-500 mt-1 block">Unique SKUs</span>
        </div>

        <div className="bg-white p-4 rounded-sm border border-slate-200 shadow-sm">
          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
            Total Stock Quantity
          </span>
          <div className="text-xl sm:text-2xl font-black text-steel-navy mt-1">
            {stats ? stats.totalStockQuantity.toLocaleString("en-IN") : "--"}
          </div>
          <span className="text-[10px] text-slate-500 mt-1 block">Pcs / Bundles / Kg</span>
        </div>

        <div className="bg-white p-4 rounded-sm border border-slate-200 shadow-sm">
          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
            Stock Valuation
          </span>
          <div className="text-xl sm:text-2xl font-black text-steel-navy mt-1">
            ₹{stats ? (stats.totalValuationInr / 100000).toFixed(2) + " L" : "--"}
          </div>
          <span className="text-[10px] text-slate-500 mt-1 block">Recorded Mill Cost</span>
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
            Requires Reorder &rarr;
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

      {/* Main Split: Recent Ledger Movements & Quick Operations */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Recent Ledger Movements Table */}
        <div className="lg:col-span-8 bg-white rounded-sm border border-slate-200 shadow-sm overflow-hidden">
          <div className="p-4 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <History className="w-4 h-4 text-steel-yellow" />
              <h2 className="text-xs font-bold uppercase tracking-wider text-steel-navy">
                Recent Physical Stock Ledger Movements
              </h2>
            </div>

            <Link
              href="/admin/inventory/movements"
              className="text-xs font-bold text-amber-800 hover:underline flex items-center gap-1"
            >
              <span>View Full Ledger</span>
              <ChevronRight className="w-3 h-3" />
            </Link>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-steel-navy text-white font-semibold uppercase tracking-wider text-[10px]">
                  <th className="py-2.5 px-3">Type</th>
                  <th className="py-2.5 px-3">SKU / Item</th>
                  <th className="py-2.5 px-3">Reason</th>
                  <th className="py-2.5 px-3 text-right">Quantity</th>
                  <th className="py-2.5 px-3">Location</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-slate-700">
                {stats && stats.recentMovements.length > 0 ? (
                  stats.recentMovements.map((m) => {
                    const isInward = ["opening_stock", "purchase_receipt", "customer_return"].includes(m.movement_type);
                    return (
                      <tr key={m.id} className="hover:bg-slate-50">
                        <td className="py-2.5 px-3 whitespace-nowrap">
                          {m.movement_type === "opening_stock" && (
                            <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-slate-100 text-slate-700">
                              Opening
                            </span>
                          )}
                          {m.movement_type === "purchase_receipt" && (
                            <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-emerald-100 text-emerald-800">
                              +Receipt
                            </span>
                          )}
                          {m.movement_type === "sales_deduction" && (
                            <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-blue-100 text-blue-800">
                              -Sale
                            </span>
                          )}
                          {m.movement_type === "inventory_adjustment" && (
                            <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-amber-100 text-amber-900">
                              Adjust
                            </span>
                          )}
                        </td>

                        <td className="py-2.5 px-3 font-mono font-bold text-steel-navy">
                          {m.sku}
                        </td>

                        <td className="py-2.5 px-3 text-slate-600 truncate max-w-[180px]">
                          {m.reason}
                        </td>

                        <td className="py-2.5 px-3 text-right whitespace-nowrap">
                          <span className={`font-mono font-bold ${isInward ? "text-emerald-700" : "text-red-700"}`}>
                            {isInward ? `+${m.quantity}` : m.quantity}
                          </span>{" "}
                          <span className="text-[10px] text-slate-500">{m.unit}</span>
                        </td>

                        <td className="py-2.5 px-3 text-slate-600 whitespace-nowrap text-[11px]">
                          {m.location_name}
                        </td>
                      </tr>
                    );
                  })
                ) : (
                  <tr>
                    <td colSpan={5} className="py-8 text-center text-slate-400">
                      No stock movements recorded yet.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Quick Operations & Module Navigator */}
        <div className="lg:col-span-4 space-y-4">
          <div className="bg-white p-5 rounded-sm border border-slate-200 shadow-sm space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-steel-navy">
              Fast Inventory Actions
            </h3>

            <div className="space-y-2">
              <Link
                href="/admin/inventory/purchases/new"
                className="p-3 border border-slate-200 rounded hover:border-steel-navy hover:bg-slate-50 transition-colors flex items-center justify-between block group"
              >
                <div className="flex items-center gap-2.5">
                  <div className="w-7 h-7 rounded bg-emerald-50 text-emerald-800 flex items-center justify-center font-bold text-xs">
                    <Truck className="w-4 h-4" />
                  </div>
                  <div>
                    <h4 className="text-xs font-bold text-steel-navy group-hover:underline">
                      Record Inward Purchase
                    </h4>
                    <span className="text-[11px] text-slate-500">Add mill delivery to stock</span>
                  </div>
                </div>
                <ArrowRight className="w-3.5 h-3.5 text-slate-400 group-hover:text-steel-navy" />
              </Link>

              <Link
                href="/admin/inventory/adjust"
                className="p-3 border border-slate-200 rounded hover:border-steel-navy hover:bg-slate-50 transition-colors flex items-center justify-between block group"
              >
                <div className="flex items-center gap-2.5">
                  <div className="w-7 h-7 rounded bg-amber-50 text-amber-800 flex items-center justify-center font-bold text-xs">
                    <Layers className="w-4 h-4" />
                  </div>
                  <div>
                    <h4 className="text-xs font-bold text-steel-navy group-hover:underline">
                      Stock Adjustment / Transfer
                    </h4>
                    <span className="text-[11px] text-slate-500">Audit corrections &amp; scrap</span>
                  </div>
                </div>
                <ArrowRight className="w-3.5 h-3.5 text-slate-400 group-hover:text-steel-navy" />
              </Link>

              <Link
                href="/admin/inventory/products/new"
                className="p-3 border border-slate-200 rounded hover:border-steel-navy hover:bg-slate-50 transition-colors flex items-center justify-between block group"
              >
                <div className="flex items-center gap-2.5">
                  <div className="w-7 h-7 rounded bg-blue-50 text-blue-800 flex items-center justify-center font-bold text-xs">
                    <Plus className="w-4 h-4" />
                  </div>
                  <div>
                    <h4 className="text-xs font-bold text-steel-navy group-hover:underline">
                      Add New Product &amp; SKU
                    </h4>
                    <span className="text-[11px] text-slate-500">Catalog master registration</span>
                  </div>
                </div>
                <ArrowRight className="w-3.5 h-3.5 text-slate-400 group-hover:text-steel-navy" />
              </Link>

              <Link
                href="/admin/billing/new"
                className="p-3 border border-slate-200 rounded hover:border-steel-navy hover:bg-slate-50 transition-colors flex items-center justify-between block group"
              >
                <div className="flex items-center gap-2.5">
                  <div className="w-7 h-7 rounded bg-purple-50 text-purple-800 flex items-center justify-center font-bold text-xs">
                    <Receipt className="w-4 h-4" />
                  </div>
                  <div>
                    <h4 className="text-xs font-bold text-steel-navy group-hover:underline">
                      Generate Tax Invoice
                    </h4>
                    <span className="text-[11px] text-slate-500">Commercial billing &amp; discounts</span>
                  </div>
                </div>
                <ArrowRight className="w-3.5 h-3.5 text-slate-400 group-hover:text-steel-navy" />
              </Link>
            </div>
          </div>

          {/* Module Links */}
          <div className="bg-steel-navy p-5 rounded-sm text-white space-y-3">
            <span className="text-[10px] font-bold uppercase tracking-widest text-steel-yellow block">
              Phase 3 Live Architecture
            </span>
            <p className="text-xs text-slate-300 leading-relaxed">
              Inventory balances are mathematically linked to the PostgreSQL <code className="font-mono text-steel-yellow">stock_movements</code> ledger. No balances can be updated without creating an auditable transaction.
            </p>
            <div className="pt-2 border-t border-steel-graphite flex justify-between items-center text-xs">
              <span className="text-slate-400">Ledger Immutability:</span>
              <strong className="text-emerald-400 font-mono">ENFORCED</strong>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

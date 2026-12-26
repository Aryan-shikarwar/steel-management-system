"use client";

import React, { useEffect, useState } from "react";
import { Printer, RefreshCw, BarChart3, AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  getInventoryDashboardStats,
  type InventoryStats,
} from "@/lib/actions/inventory";

export default function InventoryReportsPage() {
  const [stats, setStats] = useState<InventoryStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [tab, setTab] = useState<"valuation" | "location">("valuation");

  const loadData = async () => {
    setLoading(true);
    setError("");
    try {
      const data = await getInventoryDashboardStats();
      setStats(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load inventory report.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-mist-border dark:border-graphite-700 pb-5">
        <div>
          <h2 className="font-heading text-2xl font-extrabold text-graphite dark:text-white flex items-center gap-2">
            <BarChart3 className="w-6 h-6 text-copper-dark dark:text-copper-light" />
            <span>Live Inventory Reports</span>
          </h2>
          <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">
            Generated directly from `getInventoryDashboardStats()` — zero hardcoded capacity percentages.
          </p>
        </div>

        <div className="flex gap-2 print:hidden">
          <Button variant="outline" size="sm" onClick={loadData} isLoading={loading}>
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Refresh</span>
          </Button>
          <Button variant="secondary" size="sm" onClick={() => window.print()}>
            <Printer className="w-3.5 h-3.5" />
            <span>Print Report</span>
          </Button>
        </div>
      </div>

      {stats && !stats.isConfigured && (
        <div className="p-4 bg-amber-50 border border-amber-300 rounded-sm text-xs text-amber-950 flex items-center gap-2">
          <AlertCircle className="w-4 h-4 text-amber-700 flex-shrink-0" />
          <span>Showing offline baseline preview. Connect Supabase for live reconciled reporting.</span>
        </div>
      )}

      {error && (
        <div className="p-3 bg-red-50 border border-red-200 text-red-800 rounded-sm text-xs">{error}</div>
      )}

      <div className="flex gap-2 print:hidden">
        <Button variant={tab === "valuation" ? "secondary" : "outline"} size="sm" onClick={() => setTab("valuation")}>
          Summary Valuation
        </Button>
        <Button variant={tab === "location" ? "secondary" : "outline"} size="sm" onClick={() => setTab("location")}>
          Warehouse Breakdown
        </Button>
      </div>

      {tab === "valuation" ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white dark:bg-graphite-900 border border-mist-border dark:border-graphite-700 p-5 rounded-sm">
            <p className="font-mono text-[10px] uppercase tracking-wider text-slate-500">Active Products</p>
            <p className="font-mono text-2xl font-bold mt-1">{loading ? "—" : stats?.totalActiveProducts ?? 0}</p>
          </div>
          <div className="bg-white dark:bg-graphite-900 border border-mist-border dark:border-graphite-700 p-5 rounded-sm">
            <p className="font-mono text-[10px] uppercase tracking-wider text-slate-500">Total Variants</p>
            <p className="font-mono text-2xl font-bold mt-1">{loading ? "—" : stats?.totalVariants ?? 0}</p>
          </div>
          <div className="bg-white dark:bg-graphite-900 border border-mist-border dark:border-graphite-700 p-5 rounded-sm">
            <p className="font-mono text-[10px] uppercase tracking-wider text-slate-500">Net Stock Qty</p>
            <p className="font-mono text-2xl font-bold mt-1">{loading ? "—" : (stats?.totalStockQuantity ?? 0).toLocaleString("en-IN")}</p>
          </div>
          <div className="bg-white dark:bg-graphite-900 border border-mist-border dark:border-graphite-700 p-5 rounded-sm">
            <p className="font-mono text-[10px] uppercase tracking-wider text-slate-500">Estimated Valuation</p>
            <p className="font-mono text-2xl font-bold mt-1">
              {loading ? "—" : `₹${Math.round(stats?.totalValuationInr ?? 0).toLocaleString("en-IN")}`}
            </p>
          </div>
        </div>
      ) : (
        <div className="bg-white dark:bg-graphite-900 border border-mist-border dark:border-graphite-700 rounded-sm overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-mist-soft dark:bg-graphite-950 border-b border-mist-border dark:border-graphite-700 text-[10px] font-bold uppercase tracking-wider text-steelblue dark:text-slate-400">
                <th className="px-4 py-3">Depot Code</th>
                <th className="px-4 py-3">Warehouse Name</th>
                <th className="px-4 py-3 text-right">Physical</th>
                <th className="px-4 py-3 text-right">Reserved</th>
                <th className="px-4 py-3 text-right">Available</th>
                <th className="px-4 py-3">Data Source</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-mist-border dark:divide-graphite-800">
              {loading ? (
                <tr><td colSpan={6} className="px-4 py-8 text-center text-slate-500">Loading breakdown...</td></tr>
              ) : !stats || stats.warehouseBreakdown.length === 0 ? (
                <tr><td colSpan={6} className="px-4 py-8 text-center text-slate-500">No warehouse balances recorded.</td></tr>
              ) : (
                stats.warehouseBreakdown.map((w) => (
                  <tr key={w.locationId}>
                    <td className="px-4 py-3 font-mono font-bold">{w.locationCode}</td>
                    <td className="px-4 py-3">{w.locationName}</td>
                    <td className="px-4 py-3 text-right font-mono tabular-nums">{w.physicalStock.toLocaleString("en-IN")}</td>
                    <td className="px-4 py-3 text-right font-mono tabular-nums">{w.reservedStock.toLocaleString("en-IN")}</td>
                    <td className="px-4 py-3 text-right font-mono font-bold tabular-nums">{w.availableStock.toLocaleString("en-IN")}</td>
                    <td className="px-4 py-3">
                      <Badge variant={stats.isConfigured ? "success" : "copper"}>
                        {stats.isConfigured ? "Live" : "Baseline"}
                      </Badge>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Download, Plus, RefreshCw, Search, AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { getStockMovements } from "@/lib/actions/inventory";
import type { BaselineMovement } from "@/lib/data/inventory-baseline";

export default function StockMovementsPage() {
  const [movements, setMovements] = useState<BaselineMovement[]>([]);
  const [isConfigured, setIsConfigured] = useState(true);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState("all");

  const loadData = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await getStockMovements({ movementType: typeFilter, search });
      setMovements(res.movements);
      setIsConfigured(res.isConfigured);
      if (res.error) setError(res.error);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load ledger movements.");
    } finally {
      setLoading(false);
    }
  }, [typeFilter, search]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleExportCsv = () => {
    const escapeCsv = (val: unknown) => {
      const s = String(val ?? "");
      const guarded = /^[=+\-@\t\r]/.test(s) ? `'${s}` : s;
      return `"${guarded.replace(/"/g, '""')}"`;
    };
    const header = ["Date", "SKU", "Item", "Warehouse", "Type", "Quantity", "Unit", "Reason"];
    const rows = movements.map((m) =>
      [m.created_at, m.sku, m.product_name, m.location_name, m.movement_type, m.quantity, m.unit, m.reason]
        .map(escapeCsv)
        .join(",")
    );
    const blob = new Blob([[header.join(","), ...rows].join("\n")], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `steelcore-stock-ledger-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-mist-border dark:border-graphite-700 pb-5">
        <div>
          <h2 className="font-heading text-2xl font-extrabold text-graphite dark:text-white">
            Immutable Stock Movement Ledger
          </h2>
          <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">
            Live append-only audit trail from PostgreSQL `stock_movements`.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Button variant="outline" size="sm" onClick={loadData} isLoading={loading}>
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Refresh</span>
          </Button>
          <Button variant="outline" size="sm" onClick={handleExportCsv} disabled={movements.length === 0}>
            <Download className="w-3.5 h-3.5" />
            <span>Export CSV</span>
          </Button>
          <Link href="/admin/inventory/adjust">
            <Button variant="copper" size="sm">
              <Plus className="w-3.5 h-3.5" />
              <span>Record Movement</span>
            </Button>
          </Link>
        </div>
      </div>

      {!isConfigured && (
        <div className="p-4 bg-amber-50 border border-amber-300 rounded-sm text-xs text-amber-950 flex items-center gap-2">
          <AlertCircle className="w-4 h-4 text-amber-700 flex-shrink-0" />
          <span>Supabase is not configured. Live movement history requires a database connection.</span>
        </div>
      )}

      {error && (
        <div className="p-3 bg-red-50 border border-red-200 text-red-800 rounded-sm text-xs">{error}</div>
      )}

      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1 max-w-sm">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            aria-label="Search stock movements"
            placeholder="Search SKU, item, warehouse, reason..."
            className="w-full h-10 pl-9 pr-3 bg-white dark:bg-graphite-900 border border-mist-border dark:border-graphite-700 rounded-sm text-xs"
          />
        </div>
        <select
          aria-label="Filter movement type"
          value={typeFilter}
          onChange={(e) => setTypeFilter(e.target.value)}
          className="h-10 px-3 bg-white dark:bg-graphite-900 border border-mist-border dark:border-graphite-700 rounded-sm text-xs"
        >
          <option value="all">All Types</option>
          <option value="opening_stock">Opening Stock</option>
          <option value="purchase_receipt">Purchase Receipt</option>
          <option value="sales_deduction">Sales Deduction</option>
          <option value="customer_return">Customer Return</option>
          <option value="supplier_return">Supplier Return</option>
          <option value="damaged_scrap">Damaged / Scrap</option>
          <option value="inventory_adjustment">Adjustment / Transfer</option>
        </select>
      </div>

      <div className="bg-white dark:bg-graphite-900 border border-mist-border dark:border-graphite-700 rounded-sm overflow-x-auto">
        <table className="w-full text-left border-collapse text-xs">
          <thead>
            <tr className="bg-mist-soft dark:bg-graphite-950 border-b border-mist-border dark:border-graphite-700 text-[10px] font-bold uppercase tracking-wider text-steelblue dark:text-slate-400">
              <th className="px-4 py-3">Timestamp</th>
              <th className="px-4 py-3">SKU</th>
              <th className="px-4 py-3">Item</th>
              <th className="px-4 py-3">Warehouse</th>
              <th className="px-4 py-3">Type</th>
              <th className="px-4 py-3 text-right">Qty</th>
              <th className="px-4 py-3">Reason</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-mist-border dark:divide-graphite-800">
            {loading ? (
              <tr><td colSpan={7} className="px-4 py-10 text-center text-slate-500">Loading ledger...</td></tr>
            ) : movements.length === 0 ? (
              <tr><td colSpan={7} className="px-4 py-10 text-center text-slate-500">No stock movements recorded yet.</td></tr>
            ) : (
              movements.map((m) => (
                <tr key={m.id} className="hover:bg-mist-soft/60 dark:hover:bg-graphite-800/50">
                  <td className="px-4 py-3 font-mono text-[11px] text-slate-500 whitespace-nowrap">
                    {new Date(m.created_at).toLocaleString("en-IN")}
                  </td>
                  <td className="px-4 py-3 font-mono font-bold">{m.sku}</td>
                  <td className="px-4 py-3">{m.product_name}</td>
                  <td className="px-4 py-3">{m.location_name}</td>
                  <td className="px-4 py-3">
                    <Badge variant={m.quantity > 0 ? "success" : "copper"}>
                      {m.movement_type.replace(/_/g, " ")}
                    </Badge>
                  </td>
                  <td className={`px-4 py-3 text-right font-mono font-bold tabular-nums ${m.quantity > 0 ? "text-emerald-700" : "text-copper-dark"}`}>
                    {m.quantity > 0 ? "+" : ""}{m.quantity} {m.unit}
                  </td>
                  <td className="px-4 py-3 text-slate-600 dark:text-slate-400 max-w-[240px] truncate" title={m.reason}>
                    {m.reason}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

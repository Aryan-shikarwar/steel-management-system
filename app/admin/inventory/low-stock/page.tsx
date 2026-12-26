"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { AlertTriangle, RefreshCw, AlertCircle, ShoppingCart } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { getLowStockVariants } from "@/lib/actions/inventory";

export default function LowStockPage() {
  const [items, setItems] = useState<any[]>([]);
  const [isConfigured, setIsConfigured] = useState(true);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadData = async () => {
    setLoading(true);
    setError("");
    try {
      const res = await getLowStockVariants();
      setItems(res.items);
      setIsConfigured(res.isConfigured);
      if (res.error) setError(res.error);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load reorder alerts.");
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
            <AlertTriangle className="w-6 h-6 text-amber-600" />
            <span>Low-Stock &amp; Reorder Alerts</span>
          </h2>
          <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">
            Live SKUs at or below reorder threshold from PostgreSQL `v_inventory_stock_balances`.
          </p>
        </div>

        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={loadData} isLoading={loading}>
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Refresh</span>
          </Button>
          <Link href="/admin/inventory/purchases/new">
            <Button variant="copper" size="sm">
              <ShoppingCart className="w-3.5 h-3.5" />
              <span>Create Purchase Receipt</span>
            </Button>
          </Link>
        </div>
      </div>

      {!isConfigured && (
        <div className="p-4 bg-amber-50 border border-amber-300 rounded-sm text-xs text-amber-950 flex items-center gap-2">
          <AlertCircle className="w-4 h-4 text-amber-700 flex-shrink-0" />
          <span>Supabase is not configured. Reorder alerts require live database connectivity.</span>
        </div>
      )}

      {error && (
        <div className="p-3 bg-red-50 border border-red-200 text-red-800 rounded-sm text-xs">{error}</div>
      )}

      <div className="bg-white dark:bg-graphite-900 border border-mist-border dark:border-graphite-700 rounded-sm overflow-x-auto">
        <table className="w-full text-left border-collapse text-xs">
          <thead>
            <tr className="bg-mist-soft dark:bg-graphite-950 border-b border-mist-border dark:border-graphite-700 text-[10px] font-bold uppercase tracking-wider text-steelblue dark:text-slate-400">
              <th className="px-4 py-3">SKU</th>
              <th className="px-4 py-3">Product</th>
              <th className="px-4 py-3">Warehouse</th>
              <th className="px-4 py-3 text-right">On Hand</th>
              <th className="px-4 py-3 text-right">Reorder Level</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-mist-border dark:divide-graphite-800">
            {loading ? (
              <tr><td colSpan={7} className="px-4 py-10 text-center text-slate-500">Checking live stock levels...</td></tr>
            ) : items.length === 0 ? (
              <tr><td colSpan={7} className="px-4 py-10 text-center text-slate-500">No low-stock or out-of-stock SKUs reported.</td></tr>
            ) : (
              items.map((item, idx) => {
                const stock = Number(item.current_stock || 0);
                const reorder = Number(item.min_reorder_level || 0);
                return (
                  <tr key={`${item.variant_id}-${item.location_id}-${idx}`}>
                    <td className="px-4 py-3 font-mono font-bold">{item.sku}</td>
                    <td className="px-4 py-3">{item.product_name || item.variant_name}</td>
                    <td className="px-4 py-3">{item.location_name || item.location_code}</td>
                    <td className="px-4 py-3 text-right font-mono font-bold tabular-nums">{stock}</td>
                    <td className="px-4 py-3 text-right font-mono tabular-nums">{reorder}</td>
                    <td className="px-4 py-3">
                      <Badge variant={stock <= 0 ? "danger" : "warning"}>
                        {stock <= 0 ? "Out of Stock" : "Low Stock"}
                      </Badge>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <Link
                        href={`/admin/inventory/purchases/new?sku=${encodeURIComponent(item.sku || "")}`}
                        className="text-xs font-semibold text-copper-dark hover:underline"
                      >
                        Procure →
                      </Link>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Truck, Plus, Search, RefreshCw, AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { getPurchases } from "@/lib/actions/inventory";

export default function PurchasesPage() {
  const [purchases, setPurchases] = useState<any[]>([]);
  const [isConfigured, setIsConfigured] = useState(true);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");

  const loadData = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await getPurchases(search);
      setPurchases(res.purchases);
      setIsConfigured(res.isConfigured);
      if (res.error) setError(res.error);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load purchase receipts.");
    } finally {
      setLoading(false);
    }
  }, [search]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-mist-border dark:border-graphite-700 pb-5">
        <div>
          <h2 className="font-heading text-2xl font-extrabold text-graphite dark:text-white flex items-center gap-2">
            <Truck className="w-6 h-6 text-copper-dark dark:text-copper-light" />
            <span>Purchase Receipts &amp; GRN</span>
          </h2>
          <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">
            Live supplier bills and inward stock consignments recorded in PostgreSQL.
          </p>
        </div>

        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={loadData} isLoading={loading}>
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Refresh</span>
          </Button>
          <Link href="/admin/inventory/purchases/new">
            <Button variant="copper" size="sm">
              <Plus className="w-3.5 h-3.5" />
              <span>Record Inward Delivery</span>
            </Button>
          </Link>
        </div>
      </div>

      {!isConfigured && (
        <div className="p-4 bg-amber-50 border border-amber-300 rounded-sm text-xs text-amber-950 flex items-center gap-2">
          <AlertCircle className="w-4 h-4 text-amber-700 flex-shrink-0" />
          <span>Supabase is not configured. Live purchase history requires a database connection.</span>
        </div>
      )}

      {error && (
        <div className="p-3 bg-red-50 border border-red-200 text-red-800 rounded-sm text-xs">{error}</div>
      )}

      <div className="relative max-w-sm">
        <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          aria-label="Search purchase receipts"
          placeholder="Search invoice # or supplier..."
          className="w-full h-10 pl-9 pr-3 bg-white dark:bg-graphite-900 border border-mist-border dark:border-graphite-700 rounded-sm text-xs"
        />
      </div>

      <div className="bg-white dark:bg-graphite-900 border border-mist-border dark:border-graphite-700 rounded-sm overflow-x-auto">
        <table className="w-full text-left border-collapse text-xs">
          <thead>
            <tr className="bg-mist-soft dark:bg-graphite-950 border-b border-mist-border dark:border-graphite-700 text-[10px] font-bold uppercase tracking-wider text-steelblue dark:text-slate-400">
              <th className="px-4 py-3">Bill / PO #</th>
              <th className="px-4 py-3">Supplier</th>
              <th className="px-4 py-3">Date</th>
              <th className="px-4 py-3">Items</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3 text-right">Total Amount</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-mist-border dark:divide-graphite-800">
            {loading ? (
              <tr><td colSpan={6} className="px-4 py-10 text-center text-slate-500">Loading purchase history...</td></tr>
            ) : purchases.length === 0 ? (
              <tr><td colSpan={6} className="px-4 py-10 text-center text-slate-500">No purchase receipts recorded yet.</td></tr>
            ) : (
              purchases.map((p) => (
                <tr key={p.id} className="hover:bg-mist-soft/60 dark:hover:bg-graphite-800/50">
                  <td className="px-4 py-3 font-mono font-bold text-graphite dark:text-white">{p.purchase_number}</td>
                  <td className="px-4 py-3 font-medium">{p.suppliers?.name || "—"}</td>
                  <td className="px-4 py-3 font-mono text-slate-600 dark:text-slate-400">{p.invoice_date}</td>
                  <td className="px-4 py-3 font-mono">{Array.isArray(p.purchase_items) ? p.purchase_items.length : 0}</td>
                  <td className="px-4 py-3"><Badge variant="success">{p.status}</Badge></td>
                  <td className="px-4 py-3 text-right font-mono font-bold tabular-nums">
                    ₹{Number(p.total_amount || 0).toLocaleString("en-IN", { minimumFractionDigits: 2 })}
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

"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import {
  History,
  ArrowLeft,
  Filter,
  Download,
  Search,
  Layers,
  Truck,
  ArrowUpRight,
  ArrowDownRight,
  RefreshCw,
  FileSpreadsheet,
  AlertCircle,
  Calendar,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { BASELINE_MOVEMENTS, BaselineMovement } from "@/lib/data/inventory-baseline";

export default function StockMovementsPage() {
  const [movements, setMovements] = useState<BaselineMovement[]>(BASELINE_MOVEMENTS);
  const [loading, setLoading] = useState(false);
  const [filterType, setFilterType] = useState("all");
  const [search, setSearch] = useState("");

  const filteredMovements = movements.filter((m) => {
    if (filterType !== "all" && m.movement_type !== filterType) return false;
    if (search.trim()) {
      const q = search.toLowerCase().trim();
      return (
        m.sku.toLowerCase().includes(q) ||
        m.variant_name.toLowerCase().includes(q) ||
        m.product_name.toLowerCase().includes(q) ||
        m.reason.toLowerCase().includes(q) ||
        m.reference_doc_type.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const exportCSV = () => {
    const headers = ["Timestamp", "SKU", "Product", "Variant", "Movement Type", "Quantity", "Unit", "Location", "Reference", "Reason"];
    const rows = filteredMovements.map((m) => [
      m.created_at,
      m.sku,
      `"${m.product_name}"`,
      `"${m.variant_name}"`,
      m.movement_type,
      m.quantity,
      m.unit,
      `"${m.location_name}"`,
      m.reference_doc_type,
      `"${m.reason}"`,
    ]);

    const csvContent = "data:text/csv;charset=utf-8," + [headers.join(","), ...rows.map((e) => e.join(","))].join("\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `steelcore_stock_ledger_${new Date().toISOString().split("T")[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="max-w-7xl mx-auto space-y-6 font-sans">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-slate-200">
        <div>
          <div className="flex items-center gap-2">
            <Link
              href="/admin/inventory"
              className="text-xs font-semibold text-slate-500 hover:text-steel-navy flex items-center gap-1 transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Inventory Overview</span>
            </Link>
            <span className="text-slate-300">•</span>
            <span className="text-[11px] font-bold uppercase tracking-wider text-amber-800 bg-amber-50 px-2 py-0.5 rounded border border-amber-200">
              Immutable Ledger
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-steel-navy mt-1">
            Stock Movement &amp; Audit Ledger
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Cryptographically sealed chronological log of all inward, outward, and yard adjustment transactions.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={exportCSV}>
            <Download className="w-3.5 h-3.5 mr-1.5 text-steel-navy" />
            <span>Export Ledger CSV</span>
          </Button>

          <Link href="/admin/inventory/adjust">
            <Button variant="primary" size="sm">
              <Layers className="w-3.5 h-3.5 mr-1.5" />
              <span>Record Stock Movement</span>
            </Button>
          </Link>
        </div>
      </div>

      {/* Filter and Search Toolbar */}
      <div className="bg-white p-4 rounded-sm border border-slate-200 shadow-sm flex flex-col md:flex-row gap-3 items-center justify-between">
        <div className="relative w-full md:w-96">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search by SKU, Product, Reference, or Reason..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-300 rounded text-xs focus:ring-1 focus:ring-steel-navy focus:outline-none"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2 w-full md:w-auto text-xs">
          <span className="text-slate-400 font-medium text-[11px]">Movement Type:</span>
          <select
            value={filterType}
            onChange={(e) => setFilterType(e.target.value)}
            className="py-1.5 px-3 bg-white border border-slate-300 rounded text-xs focus:ring-1 focus:ring-steel-navy focus:outline-none"
          >
            <option value="all">All Movements ({movements.length})</option>
            <option value="opening_stock">Opening Stock</option>
            <option value="purchase_receipt">Purchase Receipt (+)</option>
            <option value="sales_deduction">Sales Deduction (-)</option>
            <option value="customer_return">Customer Return (+)</option>
            <option value="supplier_return">Supplier Return (-)</option>
            <option value="damaged_scrap">Damaged / Scrap (-)</option>
            <option value="inventory_adjustment">Yard Adjustment</option>
          </select>
        </div>
      </div>

      {/* Ledger Table */}
      <div className="bg-white rounded-sm border border-slate-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-steel-navy text-white font-semibold uppercase tracking-wider text-[11px]">
                <th className="py-3 px-4">Date &amp; Time (UTC)</th>
                <th className="py-3 px-4">Movement Type</th>
                <th className="py-3 px-4">Product &amp; SKU</th>
                <th className="py-3 px-4">Location</th>
                <th className="py-3 px-4 text-right">Quantity Transacted</th>
                <th className="py-3 px-4">Reference Doc</th>
                <th className="py-3 px-4">Operational Reason</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 text-slate-700 font-sans">
              {filteredMovements.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-slate-500">
                    <History className="w-8 h-8 mx-auto text-slate-400 opacity-60 mb-2" />
                    <p className="font-bold text-sm text-steel-navy">No stock movements found matching filter.</p>
                  </td>
                </tr>
              ) : (
                filteredMovements.map((m) => {
                  const isInward = ["opening_stock", "purchase_receipt", "customer_return"].includes(m.movement_type);
                  return (
                    <tr key={m.id} className="hover:bg-slate-50 transition-colors">
                      {/* Timestamp */}
                      <td className="py-3 px-4 font-mono text-[11px] text-slate-500 whitespace-nowrap">
                        {new Date(m.created_at).toLocaleString("en-IN", {
                          dateStyle: "medium",
                          timeStyle: "short",
                        })}
                      </td>

                      {/* Movement Type Pill */}
                      <td className="py-3 px-4 whitespace-nowrap">
                        {m.movement_type === "opening_stock" && (
                          <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-slate-100 text-slate-800 border border-slate-300">
                            Opening Stock
                          </span>
                        )}
                        {m.movement_type === "purchase_receipt" && (
                          <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-300 flex items-center gap-1 w-fit">
                            <ArrowUpRight className="w-3 h-3 text-emerald-600" />
                            <span>Purchase Receipt</span>
                          </span>
                        )}
                        {m.movement_type === "sales_deduction" && (
                          <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-blue-100 text-blue-800 border border-blue-300 flex items-center gap-1 w-fit">
                            <ArrowDownRight className="w-3 h-3 text-blue-600" />
                            <span>Sales Deduction</span>
                          </span>
                        )}
                        {m.movement_type === "inventory_adjustment" && (
                          <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-amber-100 text-amber-900 border border-amber-300">
                            Yard Adjustment
                          </span>
                        )}
                        {m.movement_type === "damaged_scrap" && (
                          <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-red-100 text-red-800 border border-red-300">
                            Damaged Scrap
                          </span>
                        )}
                      </td>

                      {/* Product & SKU */}
                      <td className="py-3 px-4">
                        <span className="font-mono font-bold text-steel-navy block text-xs">
                          {m.sku}
                        </span>
                        <span className="text-[11px] text-slate-500 block truncate max-w-xs">
                          {m.product_name} • {m.variant_name}
                        </span>
                      </td>

                      {/* Location */}
                      <td className="py-3 px-4 text-xs font-medium text-slate-700 whitespace-nowrap">
                        {m.location_name}
                      </td>

                      {/* Quantity */}
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <span
                          className={`font-mono font-black text-sm ${
                            isInward ? "text-emerald-700" : "text-red-700"
                          }`}
                        >
                          {isInward ? `+${m.quantity.toLocaleString("en-IN")}` : m.quantity.toLocaleString("en-IN")}
                        </span>
                        <span className="text-[11px] text-slate-500 ml-1">{m.unit}</span>
                      </td>

                      {/* Reference Doc */}
                      <td className="py-3 px-4 font-mono text-xs text-slate-600 whitespace-nowrap">
                        {m.reference_doc_type}
                      </td>

                      {/* Reason */}
                      <td className="py-3 px-4 text-xs text-slate-600 max-w-sm truncate" title={m.reason}>
                        {m.reason}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Footer */}
        <div className="p-3 bg-slate-50 border-t border-slate-200 flex items-center justify-between text-xs text-slate-500">
          <span>
            Ledger contains <strong>{filteredMovements.length}</strong> immutable transaction record(s)
          </span>
          <span className="text-[11px] font-mono text-slate-400">
            SteelCore Inventory • Immutable Ledger Audit Engine
          </span>
        </div>
      </div>
    </div>
  );
}


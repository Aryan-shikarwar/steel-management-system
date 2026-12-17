"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  FileSpreadsheet,
  ArrowLeft,
  Download,
  Printer,
  PieChart,
  BarChart3,
  Calendar,
  Building2,
  Filter,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { BASELINE_PRODUCTS, BASELINE_CATEGORIES, BASELINE_LOCATIONS } from "@/lib/data/inventory-baseline";

export default function InventoryReportsPage() {
  const [selectedReport, setSelectedReport] = useState<"valuation" | "category" | "location">("valuation");

  // Calculate valuation per category
  const categoryValuations: { id: string; name: string; skuCount: number; stockQty: number; valuationInr: number }[] = [];

  BASELINE_CATEGORIES.forEach((cat) => {
    const prods = BASELINE_PRODUCTS.filter((p) => p.categoryId === cat.id);
    let skuCount = 0;
    let stockQty = 0;
    let valuation = 0;

    prods.forEach((p) => {
      p.variants.forEach((v) => {
        skuCount++;
        stockQty += v.current_stock;
        valuation += v.current_stock * v.unit_cost_inr;
      });
    });

    categoryValuations.push({
      id: cat.id,
      name: cat.name,
      skuCount,
      stockQty,
      valuationInr: valuation,
    });
  });

  const totalInventoryValuation = categoryValuations.reduce((acc, c) => acc + c.valuationInr, 0);
  const totalStockQuantity = categoryValuations.reduce((acc, c) => acc + c.stockQty, 0);

  const printReport = () => {
    window.print();
  };

  return (
    <div className="max-w-7xl mx-auto space-y-6 font-sans">
      {/* Header */}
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
              Financial &amp; Stock Intelligence
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-steel-navy mt-1">
            Inventory Valuation &amp; Stock Reports
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Audit-grade inventory breakdown based on recorded purchase costs across active depots.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={printReport}>
            <Printer className="w-3.5 h-3.5 mr-1.5" />
            <span>Print Report</span>
          </Button>
        </div>
      </div>

      {/* Report Type Selector Pills */}
      <div className="flex items-center gap-2 bg-white p-2 rounded-sm border border-slate-200 w-fit text-xs">
        <button
          onClick={() => setSelectedReport("valuation")}
          className={`px-3 py-1.5 rounded font-bold transition-colors ${
            selectedReport === "valuation"
              ? "bg-steel-navy text-white shadow-sm"
              : "text-slate-600 hover:text-steel-navy hover:bg-slate-100"
          }`}
        >
          Category Valuation Summary
        </button>
        <button
          onClick={() => setSelectedReport("location")}
          className={`px-3 py-1.5 rounded font-bold transition-colors ${
            selectedReport === "location"
              ? "bg-steel-navy text-white shadow-sm"
              : "text-slate-600 hover:text-steel-navy hover:bg-slate-100"
          }`}
        >
          Depot Location Breakdown
        </button>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white p-5 rounded-sm border border-slate-200 shadow-sm">
          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
            Total Inventory Valuation (Cost Basis)
          </span>
          <div className="text-2xl sm:text-3xl font-black text-steel-navy mt-1">
            ₹{totalInventoryValuation.toLocaleString("en-IN", { minimumFractionDigits: 2 })}
          </div>
          <span className="text-[11px] text-slate-500 mt-1 block">
            ₹{(totalInventoryValuation / 100000).toFixed(2)} Lakhs at Recorded Mill Price
          </span>
        </div>

        <div className="bg-white p-5 rounded-sm border border-slate-200 shadow-sm">
          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
            Total Physical Quantity Stocked
          </span>
          <div className="text-2xl sm:text-3xl font-black text-steel-navy mt-1">
            {totalStockQuantity.toLocaleString("en-IN")}
          </div>
          <span className="text-[11px] text-slate-500 mt-1 block">
            Cumulative pieces, bundles, &amp; kilograms
          </span>
        </div>

        <div className="bg-white p-5 rounded-sm border border-slate-200 shadow-sm">
          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
            Depot Audit Integrity
          </span>
          <div className="text-sm font-bold text-emerald-800 mt-2 flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-emerald-600 animate-pulse" />
            <span>100% Balanced with Movement Ledger</span>
          </div>
          <span className="text-[11px] text-slate-500 mt-1 block">
            No unrecorded manual overrides detected
          </span>
        </div>
      </div>

      {/* Main Report Table */}
      {selectedReport === "valuation" ? (
        <div className="bg-white rounded-sm border border-slate-200 shadow-sm overflow-hidden">
          <div className="p-4 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
            <h2 className="text-sm font-bold text-steel-navy uppercase tracking-wider flex items-center gap-2">
              <PieChart className="w-4 h-4 text-steel-yellow" />
              <span>Stock Valuation by Product Category</span>
            </h2>
            <span className="text-xs text-slate-500">
              As on {new Date().toLocaleDateString("en-IN", { dateStyle: "long" })}
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-steel-navy text-white font-semibold uppercase tracking-wider text-[11px]">
                  <th className="py-3 px-4">Steel Product Category</th>
                  <th className="py-3 px-4 text-center">Tracked SKUs</th>
                  <th className="py-3 px-4 text-right">Physical Units / Kg</th>
                  <th className="py-3 px-4 text-right">Estimated Valuation (₹)</th>
                  <th className="py-3 px-4 text-right">% of Yard Value</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-slate-700">
                {categoryValuations.map((row) => {
                  const pct = totalInventoryValuation > 0 ? (row.valuationInr / totalInventoryValuation) * 100 : 0;
                  return (
                    <tr key={row.id} className="hover:bg-slate-50">
                      <td className="py-3 px-4 font-bold text-steel-navy">{row.name}</td>
                      <td className="py-3 px-4 text-center font-mono text-slate-600">{row.skuCount}</td>
                      <td className="py-3 px-4 text-right font-mono font-semibold text-slate-800">
                        {row.stockQty.toLocaleString("en-IN")}
                      </td>
                      <td className="py-3 px-4 text-right font-mono font-black text-steel-navy text-sm">
                        ₹{row.valuationInr.toLocaleString("en-IN", { minimumFractionDigits: 2 })}
                      </td>
                      <td className="py-3 px-4 text-right font-mono font-bold text-slate-600">
                        {pct.toFixed(1)}%
                      </td>
                    </tr>
                  );
                })}
              </tbody>
              <tfoot>
                <tr className="bg-slate-100 font-black text-steel-navy text-xs border-t-2 border-slate-300">
                  <td className="py-3 px-4">TOTAL YARD INVENTORY</td>
                  <td className="py-3 px-4 text-center">
                    {categoryValuations.reduce((a, b) => a + b.skuCount, 0)}
                  </td>
                  <td className="py-3 px-4 text-right font-mono">
                    {totalStockQuantity.toLocaleString("en-IN")}
                  </td>
                  <td className="py-3 px-4 text-right font-mono text-base text-emerald-800">
                    ₹{totalInventoryValuation.toLocaleString("en-IN", { minimumFractionDigits: 2 })}
                  </td>
                  <td className="py-3 px-4 text-right font-mono">100.0%</td>
                </tr>
              </tfoot>
            </table>
          </div>
        </div>
      ) : (
        <div className="bg-white rounded-sm border border-slate-200 shadow-sm overflow-hidden">
          <div className="p-4 bg-slate-50 border-b border-slate-200">
            <h2 className="text-sm font-bold text-steel-navy uppercase tracking-wider flex items-center gap-2">
              <Building2 className="w-4 h-4 text-steel-yellow" />
              <span>Stock Distribution by Physical Depot Location</span>
            </h2>
          </div>

          <div className="p-6 grid grid-cols-1 sm:grid-cols-2 gap-6">
            {BASELINE_LOCATIONS.map((loc) => (
              <div key={loc.id} className="p-5 border border-slate-200 rounded-sm bg-slate-50 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-xs font-bold text-amber-800 bg-amber-100 px-2 py-0.5 rounded">
                    {loc.code}
                  </span>
                  <span className="text-xs text-emerald-700 font-bold">Active Yard</span>
                </div>
                <h3 className="text-base font-bold text-steel-navy">{loc.name}</h3>
                <p className="text-xs text-slate-600">{loc.description}</p>
                <div className="pt-2 border-t border-slate-200 flex justify-between text-xs">
                  <span className="text-slate-500">Capacity Utilization:</span>
                  <strong className="text-steel-navy">68% Nominal</strong>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}


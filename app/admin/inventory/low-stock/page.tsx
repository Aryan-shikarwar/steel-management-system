"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowLeft,
  Truck,
  Layers,
  Download,
  AlertCircle,
  Package,
  CheckCircle2,
  ChevronRight,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { BASELINE_PRODUCTS } from "@/lib/data/inventory-baseline";

export default function LowStockPage() {
  // Extract all variants that are low stock or out of stock
  const lowStockItems: any[] = [];
  BASELINE_PRODUCTS.forEach((p) => {
    p.variants.forEach((v) => {
      if (v.current_stock <= v.min_reorder_level) {
        lowStockItems.push({
          productId: p.id,
          productName: p.name,
          categoryName: p.categoryName,
          grade: p.grade,
          sku: v.sku,
          variantName: v.variant_name,
          dimensionText: v.dimension_text,
          primaryUnit: v.primary_unit,
          currentStock: v.current_stock,
          minReorderLevel: v.min_reorder_level,
          deficitQty: Math.max(0, v.min_reorder_level * 2 - v.current_stock),
          status: v.current_stock <= 0 ? "OUT_OF_STOCK" : "LOW_STOCK",
        });
      }
    });
  });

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
              Procurement Alert Engine
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-steel-navy mt-1">
            Low Stock Alerts &amp; Reorder Desk
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Active tracking of steel profiles falling below minimum yard stocking levels across active depots.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Link href="/admin/inventory/purchases/new">
            <Button variant="primary" size="sm">
              <Truck className="w-3.5 h-3.5 mr-1.5" />
              <span>Create Purchase Order</span>
            </Button>
          </Link>
        </div>
      </div>

      {/* Alert Banner */}
      <div className="p-4 bg-amber-50/90 border border-amber-300 rounded text-xs text-amber-950 flex items-start gap-3">
        <AlertTriangle className="w-5 h-5 text-amber-700 flex-shrink-0 mt-0.5" />
        <div className="space-y-1">
          <strong className="block font-bold">Automatic Reorder Alert Status:</strong>
          <p className="text-slate-700 text-[11px] leading-relaxed">
            There are currently <strong>{lowStockItems.length}</strong> steel profile(s) requiring mill replenishment to prevent fulfillment delays for ongoing commercial projects.
          </p>
        </div>
      </div>

      {/* Low Stock Table */}
      <div className="bg-white rounded-sm border border-slate-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-steel-navy text-white font-semibold uppercase tracking-wider text-[11px]">
                <th className="py-3 px-4">SKU / Profile</th>
                <th className="py-3 px-4">Product Name &amp; Category</th>
                <th className="py-3 px-4">Grade</th>
                <th className="py-3 px-4 text-right">Current Stock</th>
                <th className="py-3 px-4">Min. Threshold</th>
                <th className="py-3 px-4 text-right">Recommended Reorder</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-center">Fast Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 text-slate-700">
              {lowStockItems.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-slate-500">
                    <CheckCircle2 className="w-8 h-8 mx-auto text-emerald-600 mb-2" />
                    <p className="font-bold text-sm text-steel-navy">All steel inventory items are healthy.</p>
                    <p className="text-xs text-slate-400">All current yard stock levels exceed minimum reorder thresholds.</p>
                  </td>
                </tr>
              ) : (
                lowStockItems.map((item) => (
                  <tr key={item.sku} className="hover:bg-amber-50/40 transition-colors">
                    {/* SKU */}
                    <td className="py-3.5 px-4 font-mono font-bold text-steel-navy">
                      {item.sku}
                      <span className="block text-[11px] text-slate-500 font-normal">{item.dimensionText}</span>
                    </td>

                    {/* Product */}
                    <td className="py-3.5 px-4">
                      <span className="font-semibold text-steel-navy block">{item.productName}</span>
                      <span className="text-[10px] text-slate-500 uppercase tracking-wider block">
                        {item.categoryName}
                      </span>
                    </td>

                    {/* Grade */}
                    <td className="py-3.5 px-4">
                      <span className="px-2 py-0.5 rounded bg-slate-100 font-medium text-slate-800 text-[11px]">
                        {item.grade}
                      </span>
                    </td>

                    {/* Current Stock */}
                    <td className="py-3.5 px-4 text-right">
                      <span
                        className={`font-mono font-black text-sm ${
                          item.currentStock <= 0 ? "text-red-700" : "text-amber-800"
                        }`}
                      >
                        {item.currentStock.toLocaleString("en-IN")}
                      </span>
                      <span className="text-[11px] text-slate-500 ml-1">{item.primaryUnit}</span>
                    </td>

                    {/* Threshold */}
                    <td className="py-3.5 px-4 font-mono text-slate-500">
                      {item.minReorderLevel} {item.primaryUnit}
                    </td>

                    {/* Recommended Reorder */}
                    <td className="py-3.5 px-4 text-right font-mono font-bold text-steel-navy">
                      +{item.deficitQty.toLocaleString("en-IN")} {item.primaryUnit}
                    </td>

                    {/* Status */}
                    <td className="py-3.5 px-4">
                      {item.status === "OUT_OF_STOCK" ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded text-[10px] font-bold bg-red-100 text-red-800 border border-red-300">
                          <AlertCircle className="w-3 h-3 text-red-600" />
                          <span>Out of Stock</span>
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded text-[10px] font-bold bg-amber-100 text-amber-900 border border-amber-300">
                          <AlertTriangle className="w-3 h-3 text-amber-700" />
                          <span>Low Stock</span>
                        </span>
                      )}
                    </td>

                    {/* Fast Action */}
                    <td className="py-3.5 px-4 text-center">
                      <Link
                        href={`/admin/inventory/purchases/new?sku=${item.sku}`}
                        className="px-2.5 py-1 bg-steel-navy hover:bg-steel-navy-dark text-white text-[11px] font-bold rounded transition-colors inline-flex items-center gap-1"
                      >
                        <span>Procure</span>
                        <ChevronRight className="w-3 h-3" />
                      </Link>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}


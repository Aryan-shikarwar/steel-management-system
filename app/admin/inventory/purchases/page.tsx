"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  Truck,
  ArrowLeft,
  Plus,
  Search,
  Download,
  Calendar,
  Building2,
  Receipt,
  CheckCircle2,
  FileSpreadsheet,
} from "lucide-react";
import { Button } from "@/components/ui/button";

export default function PurchasesListPage() {
  const [search, setSearch] = useState("");

  const samplePurchases = [
    {
      id: "pur-001",
      supplierName: "Apex Steel & Power Ltd",
      invoiceNumber: "APX/IND/2026/8941",
      invoiceDate: "2026-10-28",
      itemsCount: 4,
      totalAmount: 485000,
      status: "received",
      location: "Central Steel Yard A",
    },
    {
      id: "pur-002",
      supplierName: "Bharat Alloy & Rolling Mills",
      invoiceNumber: "BARM/2026/9021",
      invoiceDate: "2026-10-20",
      itemsCount: 2,
      totalAmount: 320000,
      status: "received",
      location: "Central Steel Yard A",
    },
    {
      id: "pur-003",
      supplierName: "National Structural Steels Ltd",
      invoiceNumber: "NSS/STK/2026/112",
      invoiceDate: "2026-10-12",
      itemsCount: 3,
      totalAmount: 615000,
      status: "received",
      location: "Central Steel Yard A",
    },
  ];

  const filtered = samplePurchases.filter(
    (p) =>
      p.supplierName.toLowerCase().includes(search.toLowerCase()) ||
      p.invoiceNumber.toLowerCase().includes(search.toLowerCase())
  );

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
            <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-300">
              Procurement &amp; Mill Inwards
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-steel-navy mt-1">
            Purchase Receipts &amp; Mill Consignments
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Log of inward heavy structural steel deliveries verified at the central weighbridge.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Link href="/admin/inventory/purchases/new">
            <Button variant="primary" size="sm">
              <Plus className="w-3.5 h-3.5 mr-1" />
              <span>Record New Inward Delivery</span>
            </Button>
          </Link>
        </div>
      </div>

      {/* Filter / Search */}
      <div className="bg-white p-4 rounded-sm border border-slate-200 shadow-sm flex items-center justify-between">
        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search by supplier or invoice number..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-300 rounded text-xs focus:ring-1 focus:ring-steel-navy focus:outline-none"
          />
        </div>
      </div>

      {/* Table */}
      <div className="bg-white rounded-sm border border-slate-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-steel-navy text-white font-semibold uppercase tracking-wider text-[11px]">
                <th className="py-3 px-4">Invoice / Challan #</th>
                <th className="py-3 px-4">Supplier / Steel Mill</th>
                <th className="py-3 px-4">Invoice Date</th>
                <th className="py-3 px-4">Receiving Yard</th>
                <th className="py-3 px-4">Items</th>
                <th className="py-3 px-4 text-right">Consignment Value (₹)</th>
                <th className="py-3 px-4 text-center">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 text-slate-700">
              {filtered.map((pur) => (
                <tr key={pur.id} className="hover:bg-slate-50 transition-colors">
                  <td className="py-3 px-4 font-mono font-bold text-steel-navy">
                    {pur.invoiceNumber}
                  </td>
                  <td className="py-3 px-4 font-semibold text-slate-800">
                    {pur.supplierName}
                  </td>
                  <td className="py-3 px-4 font-mono text-slate-500">
                    {pur.invoiceDate}
                  </td>
                  <td className="py-3 px-4 text-slate-600">
                    {pur.location}
                  </td>
                  <td className="py-3 px-4 font-mono text-slate-600">
                    {pur.itemsCount} SKU(s)
                  </td>
                  <td className="py-3 px-4 text-right font-mono font-black text-steel-navy text-sm">
                    ₹{pur.totalAmount.toLocaleString("en-IN")}
                  </td>
                  <td className="py-3 px-4 text-center">
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded text-[11px] font-bold bg-emerald-100 text-emerald-800">
                      <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                      <span>Received &amp; Stocked</span>
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}


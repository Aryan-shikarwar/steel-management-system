"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import {
  Receipt,
  Search,
  Plus,
  FileText,
  DollarSign,
  Clock,
  CheckCircle2,
  AlertCircle,
  Filter,
  Eye,
  Handshake,
  Tag,
  Send,
  Printer,
  Layers,
  XCircle,
  Check,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import {
  getInvoices,
  getInvoiceById,
  BaselineInvoice,
  getInvoiceInternalDispatch,
  finalizeDraftInvoiceAction,
  cancelInvoiceAction,
} from "@/lib/actions/billing";
import { dispatchWhatsAppInvoice } from "@/lib/actions/whatsapp";
import type { InternalDispatchItem } from "@/lib/inventory/allocation";

export default function BillingPage() {
  const [invoices, setInvoices] = useState<BaselineInvoice[]>([]);
  const [statusFilter, setStatusFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);

  // Detail Modal State
  const [selectedInvoice, setSelectedInvoice] = useState<BaselineInvoice | null>(null);
  const [internalDispatch, setInternalDispatch] = useState<InternalDispatchItem[]>([]);
  const [statusActionLoading, setStatusActionLoading] = useState(false);
  const [actionNotice, setActionNotice] = useState<{ type: "success" | "error"; message: string } | null>(null);
  const [detailsLoading, setDetailsLoading] = useState(false);
  const [detailModalOpen, setDetailModalOpen] = useState(false);
  const [sendingWhatsApp, setSendingWhatsApp] = useState(false);
  const [whatsAppNotice, setWhatsAppNotice] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);

  const handleSendWhatsApp = async (invId: string) => {
    setSendingWhatsApp(true);
    setWhatsAppNotice(null);
    try {
      const res = await dispatchWhatsAppInvoice(invId);
      if (res.success) {
        setWhatsAppNotice({
          type: "success",
          message:
            res.status === "simulated_test"
              ? `[Development Test Mode] Invoice dispatched to WhatsApp (${res.recipientPhone}). Parameters verified.`
              : `Invoice sent via WhatsApp to ${res.recipientPhone}!`,
        });
      } else {
        setWhatsAppNotice({
          type: "error",
          message: res.error || "Failed to send WhatsApp invoice.",
        });
      }
    } catch (e: any) {
      setWhatsAppNotice({
        type: "error",
        message: e?.message || "Error sending WhatsApp invoice.",
      });
    } finally {
      setSendingWhatsApp(false);
    }
  };

  useEffect(() => {
    let isMounted = true;
    async function fetchInvoices() {
      setLoading(true);
      try {
        const res = await getInvoices(statusFilter);
        if (isMounted) {
          setInvoices(res.invoices);
        }
      } catch (err) {
        console.error("Failed to load invoices:", err);
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    }
    fetchInvoices();
    return () => {
      isMounted = false;
    };
  }, [statusFilter]);

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await getInvoices(statusFilter, search);
      setInvoices(res.invoices);
    } catch (err) {
      console.error("Failed to search invoices:", err);
    } finally {
      setLoading(false);
    }
  };

  const handleViewInvoice = async (inv: BaselineInvoice) => {
    setDetailsLoading(true);
    setDetailModalOpen(true);
    setActionNotice(null);
    setWhatsAppNotice(null);
    try {
      const [full, dispatchItems] = await Promise.all([
        getInvoiceById(inv.id),
        getInvoiceInternalDispatch(inv.id),
      ]);
      setSelectedInvoice(full || inv);
      setInternalDispatch(dispatchItems);
    } catch (err) {
      console.error("Failed to load invoice details:", err);
      setSelectedInvoice(inv);
    } finally {
      setDetailsLoading(false);
    }
  };

  const handleFinalizeInvoice = async (invoiceId: string) => {
    setStatusActionLoading(true);
    setActionNotice(null);
    try {
      const res = await finalizeDraftInvoiceAction(invoiceId);
      if (res.success) {
        setActionNotice({
          type: "success",
          message: "Invoice issued! Inventory stock successfully deducted from respective warehouses.",
        });
        const resList = await getInvoices(statusFilter, search);
        setInvoices(resList.invoices);
        const updated = await getInvoiceById(invoiceId);
        const updatedDispatch = await getInvoiceInternalDispatch(invoiceId);
        if (updated) setSelectedInvoice(updated);
        setInternalDispatch(updatedDispatch);
      } else {
        setActionNotice({ type: "error", message: res.error || "Failed to finalize invoice." });
      }
    } catch (err: any) {
      setActionNotice({ type: "error", message: err?.message || "Error finalizing invoice." });
    } finally {
      setStatusActionLoading(false);
    }
  };

  const handleCancelInvoice = async (invoiceId: string) => {
    if (!window.confirm("Are you sure you want to cancel this invoice? Any deducted stock will be returned to warehouse inventory.")) {
      return;
    }
    setStatusActionLoading(true);
    setActionNotice(null);
    try {
      const res = await cancelInvoiceAction(invoiceId, "User requested cancellation in ERP");
      if (res.success) {
        setActionNotice({
          type: "success",
          message: "Invoice cancelled. Stock released back to respective warehouses.",
        });
        const resList = await getInvoices(statusFilter, search);
        setInvoices(resList.invoices);
        const updated = await getInvoiceById(invoiceId);
        const updatedDispatch = await getInvoiceInternalDispatch(invoiceId);
        if (updated) setSelectedInvoice(updated);
        setInternalDispatch(updatedDispatch);
      } else {
        setActionNotice({ type: "error", message: res.error || "Failed to cancel invoice." });
      }
    } catch (err: any) {
      setActionNotice({ type: "error", message: err?.message || "Error cancelling invoice." });
    } finally {
      setStatusActionLoading(false);
    }
  };

  const totalBilled = invoices.reduce((acc, inv) => acc + (inv.total_amount || 0), 0);
  const totalOutstanding = invoices.reduce((acc, inv) => acc + (inv.balance_amount || 0), 0);
  const issuedCount = invoices.filter(
    (inv) =>
      inv.status === "issued" ||
      inv.status === "partially_paid" ||
      inv.status === "paid"
  ).length;
  const draftCount = invoices.filter((inv) => inv.status === "draft").length;

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "paid":
        return "bg-emerald-100 text-emerald-800 border-emerald-300";
      case "issued":
        return "bg-blue-100 text-blue-800 border-blue-300";
      case "partially_paid":
        return "bg-amber-100 text-amber-800 border-amber-300";
      case "draft":
        return "bg-slate-100 text-slate-700 border-slate-300";
      case "cancelled":
        return "bg-red-100 text-red-800 border-red-300";
      default:
        return "bg-slate-100 text-slate-800 border-slate-200";
    }
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto font-sans">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="text-[11px] font-bold uppercase tracking-widest text-slate-500">
            Commercial &amp; Tax Invoicing
          </span>
          <h1 className="text-2xl font-black text-steel-navy">
            Invoices &amp; Billing Management
          </h1>
        </div>

        <Link href="/admin/billing/new">
          <Button className="bg-steel-navy hover:bg-steel-navy-light text-white">
            <Plus className="w-4 h-4 mr-1.5" />
            <span>Create New Tax Invoice</span>
          </Button>
        </Link>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
        <div className="bg-white p-4 rounded-sm border border-slate-200 shadow-sm">
          <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 block">
            Total Billed Value
          </span>
          <span className="text-xl font-black text-steel-navy mt-1 block font-mono">
            ₹{totalBilled.toLocaleString("en-IN")}
          </span>
          <span className="text-[10px] text-slate-400 mt-0.5 block">Across {invoices.length} invoices</span>
        </div>

        <div className="bg-white p-4 rounded-sm border border-slate-200 shadow-sm">
          <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 block">
            Outstanding Receivables
          </span>
          <span className="text-xl font-black text-amber-700 mt-1 block font-mono">
            ₹{totalOutstanding.toLocaleString("en-IN")}
          </span>
          <span className="text-[10px] text-slate-400 mt-0.5 block">Pending settlement</span>
        </div>

        <div className="bg-white p-4 rounded-sm border border-slate-200 shadow-sm">
          <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 block">
            Finalized Invoices
          </span>
          <span className="text-xl font-black text-emerald-700 mt-1 block font-mono">
            {issuedCount}
          </span>
          <span className="text-[10px] text-slate-400 mt-0.5 block">Stock deducted atomically</span>
        </div>

        <div className="bg-white p-4 rounded-sm border border-slate-200 shadow-sm">
          <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 block">
            Draft Quotes / Bills
          </span>
          <span className="text-xl font-black text-slate-700 mt-1 block font-mono">
            {draftCount}
          </span>
          <span className="text-[10px] text-slate-400 mt-0.5 block">No stock deducted</span>
        </div>
      </div>

      {/* Filter / Search Bar */}
      <div className="bg-white p-4 rounded-sm border border-slate-200 shadow-sm flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="flex items-center gap-1.5 overflow-x-auto w-full sm:w-auto">
          {["all", "issued", "draft", "paid", "cancelled"].map((st) => (
            <button
              key={st}
              onClick={() => setStatusFilter(st)}
              className={`px-3 py-1.5 text-xs font-bold uppercase tracking-wider rounded transition-all whitespace-nowrap ${
                statusFilter === st
                  ? "bg-steel-navy text-white shadow-xs"
                  : "bg-slate-100 text-slate-600 hover:bg-slate-200"
              }`}
            >
              {st === "all" ? "All Invoices" : st}
            </button>
          ))}
        </div>

        <form onSubmit={handleSearch} className="flex items-center gap-2 w-full sm:w-auto">
          <div className="relative flex-1 sm:w-64">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder="Search invoice # or client..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-9 pr-3 py-1.5 bg-slate-50 border border-slate-300 rounded text-xs focus:ring-1 focus:ring-steel-navy focus:outline-none"
            />
          </div>
          <Button type="submit" variant="outline" size="sm">
            Search
          </Button>
        </form>
      </div>

      {/* Invoices Table */}
      <div className="bg-white rounded-sm border border-slate-200 shadow-sm overflow-hidden">
        {loading ? (
          <div className="p-8 text-center text-xs text-slate-500">Loading invoice records...</div>
        ) : invoices.length === 0 ? (
          <div className="p-12 text-center space-y-3">
            <Receipt className="w-10 h-10 text-slate-300 mx-auto" />
            <p className="text-sm font-semibold text-slate-700">No invoice records found.</p>
            <Link href="/admin/billing/new">
              <Button size="sm">Create First Invoice</Button>
            </Link>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-steel-navy text-white font-semibold uppercase tracking-wider text-[11px]">
                  <th className="py-3 px-4">Invoice #</th>
                  <th className="py-3 px-4">Customer Account</th>
                  <th className="py-3 px-4">Date &amp; Terms</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4">Negotiation</th>
                  <th className="py-3 px-4 text-right">Subtotal</th>
                  <th className="py-3 px-4 text-right">GST</th>
                  <th className="py-3 px-4 text-right">Grand Total (₹)</th>
                  <th className="py-3 px-4 text-center">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-slate-700">
                {invoices.map((inv) => (
                  <tr key={inv.id} className="hover:bg-slate-50 transition-colors">
                    <td className="py-3.5 px-4 font-mono font-bold text-steel-navy">
                      {inv.invoice_number}
                    </td>
                    <td className="py-3.5 px-4">
                      <p className="font-bold text-steel-navy">{inv.customer_name}</p>
                      {inv.customer_phone && (
                        <span className="text-[11px] text-slate-500 block">{inv.customer_phone}</span>
                      )}
                    </td>
                    <td className="py-3.5 px-4">
                      <span>{inv.issue_date}</span>
                      <span className="text-[10px] text-slate-400 block">Due: {inv.due_date}</span>
                    </td>
                    <td className="py-3.5 px-4">
                      <span
                        className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider border ${getStatusBadge(
                          inv.status
                        )}`}
                      >
                        {inv.status}
                      </span>
                    </td>
                    <td className="py-3.5 px-4">
                      {inv.agreed_total ? (
                        <span className="inline-flex items-center gap-1 text-[10px] font-bold text-amber-900 bg-amber-50 px-2 py-0.5 rounded border border-amber-200">
                          <Handshake className="w-3 h-3 text-amber-700" />
                          <span>Agreed ₹{inv.agreed_total.toLocaleString("en-IN")}</span>
                        </span>
                      ) : inv.discount_amount > 0 ? (
                        <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                          <Tag className="w-3 h-3 text-emerald-600" />
                          <span>-₹{inv.discount_amount.toLocaleString("en-IN")}</span>
                        </span>
                      ) : (
                        <span className="text-slate-400 text-[11px]">Standard</span>
                      )}
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono text-slate-600">
                      ₹{inv.subtotal.toLocaleString("en-IN", { minimumFractionDigits: 2 })}
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono text-slate-600">
                      ₹{inv.tax_amount.toLocaleString("en-IN", { minimumFractionDigits: 2 })}
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono font-bold text-steel-navy">
                      ₹{inv.total_amount.toLocaleString("en-IN", { minimumFractionDigits: 2 })}
                    </td>
                    <td className="py-3.5 px-4 text-center">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => handleViewInvoice(inv)}
                        className="text-xs h-7 px-2 text-steel-navy hover:bg-slate-100"
                        title="View invoice & negotiation details"
                      >
                        <Eye className="w-3.5 h-3.5 mr-1" />
                        <span>Inspect</span>
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Invoice Details & Negotiation Inspection Modal */}
      <Modal
        isOpen={detailModalOpen}
        onClose={() => setDetailModalOpen(false)}
        title={selectedInvoice ? `Tax Invoice ${selectedInvoice.invoice_number}` : "Invoice Details"}
        subtitle={selectedInvoice ? `Customer: ${selectedInvoice.customer_name} • Billed: ₹${selectedInvoice.total_amount.toLocaleString("en-IN")}` : ""}
        maxWidth="xl"
      >
        {detailsLoading ? (
          <div className="p-8 text-center text-xs text-slate-500">Loading invoice details...</div>
        ) : selectedInvoice ? (
          <div className="space-y-4 text-xs">
            {/* Header Summary */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 bg-slate-50 p-3 rounded border border-slate-200">
              <div>
                <span className="text-[10px] uppercase font-bold text-slate-500 block">Status</span>
                <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider border inline-block mt-0.5 ${getStatusBadge(selectedInvoice.status)}`}>
                  {selectedInvoice.status}
                </span>
              </div>
              <div>
                <span className="text-[10px] uppercase font-bold text-slate-500 block">Issue Date</span>
                <span className="font-semibold text-steel-navy">{selectedInvoice.issue_date}</span>
              </div>
              <div>
                <span className="text-[10px] uppercase font-bold text-slate-500 block">Due Date</span>
                <span className="font-semibold text-steel-navy">{selectedInvoice.due_date}</span>
              </div>
              <div>
                <span className="text-[10px] uppercase font-bold text-slate-500 block">Total Amount</span>
                <span className="font-mono font-bold text-emerald-800 text-sm">
                  ₹{selectedInvoice.total_amount.toLocaleString("en-IN", { minimumFractionDigits: 2 })}
                </span>
              </div>
            </div>

            {/* Total-Bill Negotiation Record (if captured) */}
            {(selectedInvoice.agreed_total || selectedInvoice.customer_expected_total || selectedInvoice.counter_offer_total) && (
              <div className="p-3 bg-amber-50/70 border border-amber-200 rounded space-y-2">
                <span className="font-bold text-amber-950 flex items-center gap-1.5 text-xs">
                  <Handshake className="w-4 h-4 text-amber-700" />
                  <span>Total-Bill Commercial Negotiation Log</span>
                </span>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px]">
                  <div>
                    <span className="text-slate-500 block">Original Subtotal</span>
                    <strong className="font-mono text-steel-navy">₹{selectedInvoice.subtotal.toLocaleString("en-IN")}</strong>
                  </div>
                  <div>
                    <span className="text-slate-500 block">Customer Expected Total</span>
                    <strong className="font-mono text-amber-900">
                      {selectedInvoice.customer_expected_total ? `₹${selectedInvoice.customer_expected_total.toLocaleString("en-IN")}` : "N/A"}
                    </strong>
                  </div>
                  <div>
                    <span className="text-slate-500 block">Counter-Offer Total</span>
                    <strong className="font-mono text-blue-900">
                      {selectedInvoice.counter_offer_total ? `₹${selectedInvoice.counter_offer_total.toLocaleString("en-IN")}` : "N/A"}
                    </strong>
                  </div>
                  <div>
                    <span className="text-slate-500 block">Final Agreed Total</span>
                    <strong className="font-mono text-emerald-900 font-bold">
                      {selectedInvoice.agreed_total ? `₹${selectedInvoice.agreed_total.toLocaleString("en-IN")}` : "N/A"}
                    </strong>
                  </div>
                </div>
                {selectedInvoice.negotiation_notes && (
                  <p className="text-[11px] text-amber-900 italic border-t border-amber-200/60 pt-1.5">
                    Notes: {selectedInvoice.negotiation_notes}
                  </p>
                )}
              </div>
            )}

            {/* Product Items Table with Negotiation Rates */}
            <div className="space-y-1.5">
              <span className="font-bold text-steel-navy text-xs block">Consignment Line Items &amp; Agreed Rates</span>
              <div className="overflow-x-auto border border-slate-200 rounded">
                <table className="w-full text-left border-collapse text-[11px]">
                  <thead>
                    <tr className="bg-slate-100 text-slate-700 font-semibold uppercase tracking-wider">
                      <th className="py-2 px-3">Item / Specification</th>
                      <th className="py-2 px-3 text-center">Qty</th>
                      <th className="py-2 px-3 text-right">Standard Rate</th>
                      <th className="py-2 px-3 text-right">Customer Price</th>
                      <th className="py-2 px-3 text-right">Shop Offer</th>
                      <th className="py-2 px-3 text-right">Agreed Rate</th>
                      <th className="py-2 px-3 text-right">Line Total (₹)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 text-slate-700">
                    {(selectedInvoice.items && selectedInvoice.items.length > 0 ? selectedInvoice.items : [
                      {
                        variantId: "default",
                        description: "Steel Supply Consignment",
                        quantity: 1,
                        unit: "lot",
                        standardPrice: selectedInvoice.subtotal,
                        customerExpectedPrice: null,
                        counterOfferPrice: null,
                        negotiatedPrice: selectedInvoice.subtotal,
                        taxRate: 18.0,
                        totalPrice: selectedInvoice.subtotal,
                      }
                    ]).map((it, idx) => (
                      <tr key={idx} className="hover:bg-slate-50">
                        <td className="py-2 px-3 font-medium text-steel-navy">
                          {it.variantName || it.description}
                          {it.sku && <span className="text-[10px] text-slate-400 block font-mono">{it.sku}</span>}
                        </td>
                        <td className="py-2 px-3 text-center font-mono font-bold">
                          {it.quantity} {it.unit}
                        </td>
                        <td className="py-2 px-3 text-right font-mono text-slate-500">
                          ₹{it.standardPrice.toLocaleString("en-IN")}
                        </td>
                        <td className="py-2 px-3 text-right font-mono text-amber-800">
                          {it.customerExpectedPrice ? `₹${it.customerExpectedPrice.toLocaleString("en-IN")}` : "—"}
                        </td>
                        <td className="py-2 px-3 text-right font-mono text-blue-800">
                          {it.counterOfferPrice ? `₹${it.counterOfferPrice.toLocaleString("en-IN")}` : "—"}
                        </td>
                        <td className="py-2 px-3 text-right font-mono font-bold text-emerald-800">
                          ₹{it.negotiatedPrice.toLocaleString("en-IN")}
                        </td>
                        <td className="py-2 px-3 text-right font-mono font-bold text-steel-navy">
                          ₹{it.totalPrice.toLocaleString("en-IN", { minimumFractionDigits: 2 })}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Internal Warehouse Dispatch Breakdown */}
            {internalDispatch && internalDispatch.length > 0 && (
              <div className="p-3 bg-slate-50 border border-slate-200 rounded space-y-2">
                <div className="flex items-center justify-between border-b border-slate-200 pb-1.5">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-steel-navy">
                    <Layers className="w-4 h-4 text-steel-yellow" />
                    <span>Internal Warehouse Dispatch Plan (Staff View)</span>
                  </div>
                  <span className="text-[10px] text-slate-500 font-mono">
                    {internalDispatch.length} warehouse allocation(s)
                  </span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px]">
                  {internalDispatch.map((disp, i) => (
                    <div key={i} className="p-2 bg-white rounded border border-slate-200 flex justify-between items-center">
                      <div>
                        <strong className="text-steel-navy block">{disp.productName}</strong>
                        <span className="text-[10px] text-slate-500">{disp.locationName} ({disp.locationCode})</span>
                      </div>
                      <div className="text-right">
                        <span className="font-mono font-bold text-steel-navy block">
                          {disp.quantity} {disp.unit}
                        </span>
                        <span className={`text-[9px] font-bold uppercase px-1.5 py-0.2 rounded border ${
                          disp.status === "dispatched"
                            ? "bg-emerald-50 text-emerald-800 border-emerald-300"
                            : disp.status === "reserved"
                            ? "bg-blue-50 text-blue-800 border-blue-300"
                            : "bg-slate-100 text-slate-700 border-slate-300"
                        }`}>
                          {disp.status}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Calculations Breakdown */}
            <div className="p-3 bg-slate-50 rounded border border-slate-200 flex justify-end">
              <div className="w-full sm:w-72 space-y-1.5 text-xs">
                <div className="flex justify-between text-slate-600">
                  <span>Gross Subtotal:</span>
                  <span className="font-mono">₹{selectedInvoice.subtotal.toLocaleString("en-IN", { minimumFractionDigits: 2 })}</span>
                </div>
                {selectedInvoice.discount_amount > 0 && (
                  <div className="flex justify-between text-emerald-700 font-semibold">
                    <span>Applied Invoice Discount:</span>
                    <span className="font-mono">-₹{selectedInvoice.discount_amount.toLocaleString("en-IN", { minimumFractionDigits: 2 })}</span>
                  </div>
                )}
                <div className="flex justify-between text-steel-navy font-bold border-t border-slate-200 pt-1">
                  <span>Net Taxable Amount:</span>
                  <span className="font-mono">₹{selectedInvoice.taxable_amount.toLocaleString("en-IN", { minimumFractionDigits: 2 })}</span>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>18% Steel GST:</span>
                  <span className="font-mono">₹{selectedInvoice.tax_amount.toLocaleString("en-IN", { minimumFractionDigits: 2 })}</span>
                </div>
                <div className="flex justify-between text-sm font-black text-steel-navy border-t border-slate-300 pt-1">
                  <span>Grand Total Payable:</span>
                  <span className="font-mono text-emerald-800">₹{selectedInvoice.total_amount.toLocaleString("en-IN", { minimumFractionDigits: 2 })}</span>
                </div>
              </div>
            </div>

            {whatsAppNotice && (
              <div
                className={`p-2.5 rounded text-xs border flex items-center justify-between ${
                  whatsAppNotice.type === "success"
                    ? "bg-emerald-50 border-emerald-300 text-emerald-900"
                    : "bg-rose-50 border-rose-300 text-rose-900"
                }`}
              >
                <span>{whatsAppNotice.message}</span>
                <button
                  type="button"
                  onClick={() => setWhatsAppNotice(null)}
                  className="underline text-[10px] ml-2 text-slate-500 hover:text-slate-800"
                >
                  Dismiss
                </button>
              </div>
            )}

            {actionNotice && (
              <div
                className={`p-2.5 rounded text-xs border flex items-center justify-between ${
                  actionNotice.type === "success"
                    ? "bg-emerald-50 border-emerald-300 text-emerald-900"
                    : "bg-rose-50 border-rose-300 text-rose-900"
                }`}
              >
                <span>{actionNotice.message}</span>
                <button
                  type="button"
                  onClick={() => setActionNotice(null)}
                  className="underline text-[10px] ml-2 text-slate-500 hover:text-slate-800"
                >
                  Dismiss
                </button>
              </div>
            )}

            <div className="pt-2 flex flex-wrap justify-between items-center gap-2 border-t border-slate-200">
              <div className="flex flex-wrap gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => handleSendWhatsApp(selectedInvoice.id)}
                  isLoading={sendingWhatsApp}
                  className="text-xs border-emerald-500 text-emerald-700 hover:bg-emerald-50"
                >
                  <Send className="w-3.5 h-3.5 mr-1 text-emerald-600" />
                  <span>Send on WhatsApp</span>
                </Button>

                <Link href={`/admin/billing/${selectedInvoice.id}/print`} target="_blank" rel="noopener noreferrer">
                  <Button type="button" variant="outline" size="sm" className="text-xs text-slate-700">
                    <Printer className="w-3.5 h-3.5 mr-1" />
                    <span>Print Invoice PDF</span>
                  </Button>
                </Link>

                {selectedInvoice.status === "draft" && (
                  <Button
                    type="button"
                    size="sm"
                    disabled={statusActionLoading}
                    onClick={() => handleFinalizeInvoice(selectedInvoice.id)}
                    className="text-xs bg-emerald-700 hover:bg-emerald-800 text-white font-bold"
                  >
                    <Check className="w-3.5 h-3.5 mr-1" />
                    <span>Finalize &amp; Deduct Stock</span>
                  </Button>
                )}

                {selectedInvoice.status !== "cancelled" && (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={statusActionLoading}
                    onClick={() => handleCancelInvoice(selectedInvoice.id)}
                    className="text-xs text-rose-700 border-rose-300 hover:bg-rose-50"
                  >
                    <XCircle className="w-3.5 h-3.5 mr-1 text-rose-600" />
                    <span>Cancel Invoice</span>
                  </Button>
                )}
              </div>

              <Button type="button" variant="outline" size="sm" onClick={() => setDetailModalOpen(false)}>
                Close
              </Button>
            </div>
          </div>
        ) : null}
      </Modal>
    </div>
  );
}

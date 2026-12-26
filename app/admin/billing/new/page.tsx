"use client";

import React, { useState, useEffect, Suspense } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  Receipt,
  ArrowLeft,
  Plus,
  Trash2,
  CheckCircle2,
  AlertCircle,
  Percent,
  Building,
  ShieldCheck,
  FileCheck,
  Handshake,
  Sparkles,
  Calculator,
  ArrowRight,
  Send,
  Printer,
  CreditCard,
  Layers,
  ChevronDown,
  ChevronUp,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Modal } from "@/components/ui/modal";
import { BaselineCustomer, BASELINE_LOCATIONS } from "@/lib/data/inventory-baseline";
import { calculateInvoiceTotals } from "@/lib/repositories/billing-math";
import { getCustomers } from "@/lib/actions/customers";
import { getInventoryProducts } from "@/lib/actions/inventory";
import {
  createInvoice,
  InvoiceItemInput,
  calculateAllocationAction,
  getVariantWarehouseStockAction,
} from "@/lib/actions/billing";
import { dispatchWhatsAppInvoice } from "@/lib/actions/whatsapp";
import type { LineItemAllocationResult, WarehouseStockDetail } from "@/lib/inventory/allocation";

interface VariantOption {
  id: string;
  sku: string;
  name: string;
  unit: string;
  defaultCost: number;
}

function CreateInvoiceForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const preselectedCustomerId = searchParams.get("customerId") || "";

  // Directory state
  const [customers, setCustomers] = useState<BaselineCustomer[]>([]);
  const [allVariants, setAllVariants] = useState<VariantOption[]>([]);

  // Form Header State
  const [selectedCustomerId, setSelectedCustomerId] = useState(preselectedCustomerId);
  const [issueDate, setIssueDate] = useState(new Date().toISOString().slice(0, 10));
  const [dueDate, setDueDate] = useState(
    new Date(Date.now() + 15 * 86400000).toISOString().slice(0, 10)
  );
  const [isInterstate, setIsInterstate] = useState(false);
  const [notes, setNotes] = useState("");

  // Multi-warehouse allocation state
  const [allocationResults, setAllocationResults] = useState<LineItemAllocationResult[]>([]);
  const [allocationShortageError, setAllocationShortageError] = useState<string | null>(null);
  const [showAllocationDetails, setShowAllocationDetails] = useState(false);
  const [manualOverrideMode, setManualOverrideMode] = useState<Record<number, boolean>>({});
  const [manualAllocations, setManualAllocations] = useState<Record<number, Record<string, number>>>({});
  const [warehouseStockMap, setWarehouseStockMap] = useState<Record<string, WarehouseStockDetail[]>>({});

  // Line items with product-level customer negotiation
  const [items, setItems] = useState<InvoiceItemInput[]>([
    {
      variantId: "",
      description: "",
      quantity: 10,
      unit: "piece",
      standardPrice: 620,
      customerExpectedPrice: undefined,
      counterOfferPrice: undefined,
      negotiatedPrice: 620,
      taxRate: 18.0,
    },
  ]);

  // Total-bill negotiation state
  const [customerExpectedTotal, setCustomerExpectedTotal] = useState("");
  const [counterOfferTotal, setCounterOfferTotal] = useState("");
  const [agreedTotal, setAgreedTotal] = useState("");
  const [negotiationNotes, setNegotiationNotes] = useState("");

  // Invoice-level discount
  const [discountType, setDiscountType] = useState<"none" | "percentage" | "fixed">("none");
  const [discountValue, setDiscountValue] = useState("0");
  const [discountReason, setDiscountReason] = useState("");

  // UI state
  const [confirmModalOpen, setConfirmModalOpen] = useState(false);
  const [actionStatus, setActionStatus] = useState<"draft" | "issued">("issued");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);
  const [createdInvoice, setCreatedInvoice] = useState<{ id: string; number: string } | null>(null);
  const [sendingWhatsApp, setSendingWhatsApp] = useState(false);
  const [whatsAppFeedback, setWhatsAppFeedback] = useState<{ type: "success" | "error"; message: string } | null>(null);

  const handleSendWhatsAppAfterCreate = async () => {
    if (!createdInvoice) return;
    setSendingWhatsApp(true);
    setWhatsAppFeedback(null);
    try {
      const res = await dispatchWhatsAppInvoice(createdInvoice.id);
      if (res.success) {
        setWhatsAppFeedback({
          type: "success",
          message:
            res.status === "simulated_test"
              ? `[Development Test Mode] Tax Invoice ${createdInvoice.number} simulated dispatch to WhatsApp (${res.recipientPhone}).`
              : `Tax Invoice ${createdInvoice.number} sent to customer WhatsApp (${res.recipientPhone}) successfully!`,
        });
      } else {
        setWhatsAppFeedback({
          type: "error",
          message: res.error || "Failed to dispatch WhatsApp invoice.",
        });
      }
    } catch (e: any) {
      setWhatsAppFeedback({
        type: "error",
        message: e?.message || "Error sending WhatsApp invoice.",
      });
    } finally {
      setSendingWhatsApp(false);
    }
  };

  // Load customers and inventory
  useEffect(() => {
    async function init() {
      try {
        const [custRes, prodRes] = await Promise.all([
          getCustomers(),
          getInventoryProducts(),
        ]);

        if (custRes.customers && custRes.customers.length > 0) {
          setCustomers(custRes.customers);
          const matched = custRes.customers.find((c) => c.id === preselectedCustomerId);
          setSelectedCustomerId(matched ? matched.id : custRes.customers[0].id);
        }

        const vList: VariantOption[] = [];
        (prodRes.products || []).forEach((p: any) => {
          (p.variants || []).forEach((v: any) => {
            vList.push({
              id: v.id,
              sku: v.sku,
              name: `${p.name} (${v.variant_name})`,
              unit: v.primary_unit || v.unit || "piece",
              defaultCost: Math.round(Number(v.unit_cost_inr || 500) * 1.15), // retail margin
            });
          });
        });

        if (vList.length > 0) {
          setAllVariants(vList);
          setItems([
            {
              variantId: vList[0].id,
              description: vList[0].name,
              quantity: 10,
              unit: vList[0].unit as any,
              standardPrice: vList[0].defaultCost,
              customerExpectedPrice: undefined,
              counterOfferPrice: undefined,
              negotiatedPrice: vList[0].defaultCost,
              taxRate: 18.0,
            },
          ]);
        }
      } catch (err) {
        console.error("Initialization error:", err);
      }
    }
    init();
  }, [preselectedCustomerId]);

  const selectedCustomer = customers.find((c) => c.id === selectedCustomerId);

  // Synchronize multi-warehouse stock allocations in real-time
  useEffect(() => {
    let active = true;
    async function updateAllocations() {
      const validItems = items.filter((it) => it.variantId);
      if (validItems.length === 0) {
        setAllocationResults([]);
        setAllocationShortageError(null);
        return;
      }

      try {
        const reqItems = items.map((it, idx) => {
          const isManual = manualOverrideMode[idx];
          const mAlloc = isManual && manualAllocations[idx]
            ? Object.entries(manualAllocations[idx]).map(([locationId, quantity]) => ({
                locationId,
                quantity: Number(quantity) || 0,
              }))
            : undefined;

          return {
            variantId: it.variantId,
            quantity: Number(it.quantity) || 0,
            unit: it.unit,
            manualAllocations: mAlloc,
          };
        });

        const res = await calculateAllocationAction(reqItems);
        if (active) {
          setAllocationResults(res.results);
          if (!res.canFulfillAll) {
            setAllocationShortageError(res.errorSummary || "Insufficient stock in one or more items.");
          } else {
            setAllocationShortageError(null);
          }
        }
      } catch (err) {
        console.error("Allocation preview calculation error:", err);
      }
    }

    updateAllocations();
    return () => {
      active = false;
    };
  }, [items, manualOverrideMode, manualAllocations]);

  const fetchStockForVariant = async (variantId: string) => {
    if (!variantId || warehouseStockMap[variantId]) return;
    try {
      const details = await getVariantWarehouseStockAction(variantId);
      setWarehouseStockMap((prev) => ({ ...prev, [variantId]: details }));
    } catch (err) {
      console.error("Failed to fetch warehouse stock:", err);
    }
  };

  // Line item helpers
  const handleAddItem = () => {
    const defaultVar = allVariants[0] || { id: "", unit: "piece", defaultCost: 500, name: "" };
    setItems((prev) => [
      ...prev,
      {
        variantId: defaultVar.id,
        description: defaultVar.name,
        quantity: 10,
        unit: defaultVar.unit as any,
        standardPrice: defaultVar.defaultCost,
        customerExpectedPrice: undefined,
        counterOfferPrice: undefined,
        negotiatedPrice: defaultVar.defaultCost,
        taxRate: 18.0,
      },
    ]);
  };

  const handleRemoveItem = (index: number) => {
    if (items.length <= 1) return;
    setItems((prev) => prev.filter((_, idx) => idx !== index));
  };

  const handleVariantChange = (index: number, variantId: string) => {
    const sel = allVariants.find((v) => v.id === variantId);
    if (!sel) return;
    fetchStockForVariant(variantId);
    const updated = [...items];
    updated[index] = {
      ...updated[index],
      variantId: sel.id,
      description: sel.name,
      unit: sel.unit as any,
      standardPrice: sel.defaultCost,
      customerExpectedPrice: undefined,
      counterOfferPrice: undefined,
      negotiatedPrice: sel.defaultCost,
    };
    setItems(updated);
  };

  const handleLineFieldChange = (
    index: number,
    field: keyof InvoiceItemInput,
    val: any
  ) => {
    const updated = [...items];
    updated[index] = {
      ...updated[index],
      [field]: val,
    };
    setItems(updated);
  };

  // Calculations (delegated to shared billing-math module)
  const numDiscountVal = parseFloat(discountValue) || 0;
  const gstRate = 18.0;
  const invoiceTotals = calculateInvoiceTotals({
    items: items.map((it) => ({
      quantity: it.quantity || 0,
      standardPrice: it.standardPrice || 0,
      unitPrice: it.negotiatedPrice ?? it.standardPrice ?? 0,
      taxRate: it.taxRate,
    })),
    discountType,
    discountValue: numDiscountVal,
    isInterState: isInterstate,
    defaultTaxRate: gstRate,
  });

  const subtotal = invoiceTotals.subtotal;
  const standardTotal = items.reduce(
    (acc, it) => acc + (it.quantity || 0) * (it.standardPrice || 0),
    0
  );
  const lineItemSavings = Math.max(0, standardTotal - subtotal);

  const computedDiscount = invoiceTotals.discountAmount;
  const taxableAmount = invoiceTotals.taxableAmount;
  const discountPercent = subtotal > 0 ? (computedDiscount / subtotal) * 100 : 0;

  const taxAmount = invoiceTotals.totalTaxAmount;
  const cgst = invoiceTotals.cgstAmount;
  const sgst = invoiceTotals.sgstAmount;
  const igst = invoiceTotals.igstAmount;
  const grandTotal = invoiceTotals.grandTotal;

  // Total-Bill Negotiation Reconcile Helpers
  const agreedTotalNum = parseFloat(agreedTotal) || 0;

  // Option 1: Reconcile on Subtotal
  const handleApplyAgreedSubtotal = () => {
    if (agreedTotalNum <= 0) return;
    const diff = subtotal - agreedTotalNum;
    if (diff > 0) {
      setDiscountType("fixed");
      setDiscountValue(diff.toFixed(2));
      setDiscountReason("Customer total-bill negotiation match");
    } else {
      setDiscountType("none");
      setDiscountValue("0");
    }
  };

  // Option 2: Reconcile so Grand Total (incl. GST) matches agreed target
  const handleMatchPayableTarget = () => {
    if (agreedTotalNum <= 0) return;
    const targetTaxable = agreedTotalNum / (1 + gstRate / 100);
    const neededDiscount = Math.max(0, Math.round(subtotal - targetTaxable));
    if (neededDiscount > 0) {
      setDiscountType("fixed");
      setDiscountValue(neededDiscount.toString());
      setDiscountReason(`Negotiated all-inclusive target match (₹${agreedTotalNum.toLocaleString("en-IN")})`);
    } else {
      setDiscountType("none");
      setDiscountValue("0");
    }
  };

  const handlePreSubmit = (status: "draft" | "issued") => {
    setError("");
    setActionStatus(status);

    if (!selectedCustomerId) {
      setError("Please select a customer account.");
      return;
    }

    if (items.some((it) => !it.variantId || it.quantity <= 0 || it.negotiatedPrice < 0)) {
      setError("All line items must have a valid steel variant, quantity > 0, and non-negative rate.");
      return;
    }

    if (allocationShortageError) {
      setError(allocationShortageError);
      return;
    }

    setConfirmModalOpen(true);
  };

  const handleFinalSubmit = async () => {
    setLoading(true);
    setError("");

    try {
      const res = await createInvoice({
        customerId: selectedCustomerId,
        issueDate,
        dueDate,
        status: actionStatus,
        isInterstate,
        customerExpectedTotal: parseFloat(customerExpectedTotal) || undefined,
        counterOfferTotal: parseFloat(counterOfferTotal) || undefined,
        agreedTotal: parseFloat(agreedTotal) || undefined,
        negotiationNotes: negotiationNotes.trim() || undefined,
        discountType,
        discountValue: numDiscountVal,
        discountReason: discountReason.trim() || undefined,
        notes,
        items: items.map((it, idx) => {
          const isManual = manualOverrideMode[idx];
          const mAlloc = isManual && manualAllocations[idx]
            ? Object.entries(manualAllocations[idx]).map(([locId, qty]) => ({
                locationId: locId,
                quantity: Number(qty) || 0,
              }))
            : undefined;

          return {
            ...it,
            customerExpectedPrice: it.customerExpectedPrice ? Number(it.customerExpectedPrice) : undefined,
            counterOfferPrice: it.counterOfferPrice ? Number(it.counterOfferPrice) : undefined,
            negotiatedPrice: Number(it.negotiatedPrice || it.standardPrice),
            manualAllocations: mAlloc,
          };
        }),
      });

      if (!res.success) {
        setError(res.error || "Invoice generation failed.");
        setConfirmModalOpen(false);
        setLoading(false);
        return;
      }

      setSuccess(true);
      setCreatedInvoice({
        id: res.invoiceId || "",
        number: res.invoiceNumber || "Invoice",
      });
      setConfirmModalOpen(false);
      setLoading(false);
    } catch (err: any) {
      setError(err?.message || "An unexpected error occurred.");
      setConfirmModalOpen(false);
      setLoading(false);
    }
  };

  return (
    <div className="max-w-6xl mx-auto space-y-6 font-sans">
      {/* Top Breadcrumb */}
      <div className="flex items-center justify-between">
        <Link
          href="/admin/billing"
          className="text-xs font-semibold text-slate-500 hover:text-steel-navy flex items-center gap-1.5 transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to Invoices Ledger</span>
        </Link>
        <span className="text-[11px] font-bold uppercase tracking-wider text-amber-800 bg-amber-50 px-2.5 py-1 rounded border border-amber-200">
          Commercial Billing Engine
        </span>
      </div>

      <div className="bg-white rounded-sm border border-slate-200 shadow-sm overflow-hidden">
        {/* Banner */}
        <div className="p-6 bg-steel-navy text-white flex items-center justify-between border-b border-steel-graphite">
          <div>
            <h1 className="text-xl font-bold tracking-tight">Generate Commercial Tax Invoice</h1>
            <p className="text-xs text-slate-300 mt-1">
              Supports real-time customer price negotiations, bill-level target matching, and atomic inventory deduction.
            </p>
          </div>
          <Receipt className="w-8 h-8 text-steel-yellow opacity-90" />
        </div>

        {error && (
          <div className="m-6 p-4 bg-red-50 border border-red-200 text-red-700 text-xs rounded flex items-center gap-2.5 font-medium">
            <AlertCircle className="w-4 h-4 text-red-600 flex-shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {success && createdInvoice && (
          <div className="m-6 p-5 bg-emerald-50 border border-emerald-300 rounded space-y-4 text-xs">
            <div className="flex items-center gap-2.5 font-bold text-emerald-950 text-sm">
              <CheckCircle2 className="w-5 h-5 text-emerald-600 flex-shrink-0" />
              <span>Tax Invoice {createdInvoice.number} Generated Successfully!</span>
            </div>
            <p className="text-slate-700 leading-relaxed">
              The invoice and agreed rates have been recorded. You can now dispatch the official tax invoice via WhatsApp, print the PDF, or record customer installments in Pending Payments.
            </p>

            {whatsAppFeedback && (
              <div
                className={`p-3 rounded text-xs border flex items-center justify-between ${
                  whatsAppFeedback.type === "success"
                    ? "bg-white border-emerald-400 text-emerald-900"
                    : "bg-white border-rose-400 text-rose-900"
                }`}
              >
                <span>{whatsAppFeedback.message}</span>
                <button
                  type="button"
                  onClick={() => setWhatsAppFeedback(null)}
                  className="underline text-[10px] ml-2 text-slate-500 hover:text-slate-800"
                >
                  Dismiss
                </button>
              </div>
            )}

            <div className="flex flex-wrap items-center gap-2.5 pt-1">
              <Button
                type="button"
                variant="primary"
                size="sm"
                onClick={handleSendWhatsAppAfterCreate}
                isLoading={sendingWhatsApp}
                className="bg-emerald-600 hover:bg-emerald-700 text-white border-none text-xs"
              >
                <Send className="w-3.5 h-3.5 mr-1.5" />
                <span>Send Invoice on WhatsApp</span>
              </Button>

              <Link href={`/admin/billing/${createdInvoice.id}/print`} target="_blank" rel="noopener noreferrer">
                <Button type="button" variant="outline" size="sm" className="text-xs bg-white text-slate-700">
                  <Printer className="w-3.5 h-3.5 mr-1.5" />
                  <span>Print Invoice / PDF</span>
                </Button>
              </Link>

              <Link href="/admin/billing/payments">
                <Button type="button" variant="outline" size="sm" className="text-xs bg-white text-slate-700">
                  <CreditCard className="w-3.5 h-3.5 mr-1.5" />
                  <span>Pending Payments</span>
                </Button>
              </Link>

              <Link href="/admin/billing">
                <Button type="button" variant="outline" size="sm" className="text-xs bg-white text-slate-700">
                  <span>View All Invoices</span>
                </Button>
              </Link>
            </div>
          </div>
        )}

        <div className="p-6 sm:p-8 space-y-8">
          {/* Section 1: Customer Account & Invoice Header */}
          <div className="space-y-4">
            <h2 className="text-sm font-bold text-steel-navy uppercase tracking-wider pb-1 border-b border-slate-200 flex items-center gap-2">
              <Building className="w-4 h-4 text-steel-yellow" />
              <span>1. Customer &amp; Commercial Terms</span>
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="space-y-1.5 text-left">
                <label className="block text-xs font-bold uppercase tracking-wider text-steel-navy">
                  Customer Account <span className="text-red-500 font-bold ml-1">*</span>
                </label>
                <select
                  value={selectedCustomerId}
                  onChange={(e) => setSelectedCustomerId(e.target.value)}
                  className="w-full px-4 py-2.5 bg-white border border-slate-300 rounded-sm text-steel-navy focus:outline-none focus:ring-2 focus:ring-steel-yellow focus:border-steel-navy transition-all text-sm font-medium"
                  required
                >
                  <option value="">-- Choose Customer --</option>
                  {customers.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name} {c.company_name ? `(${c.company_name})` : ""} — {c.phone}
                    </option>
                  ))}
                </select>
              </div>

              <Input
                label="Invoice Issue Date"
                type="date"
                required
                value={issueDate}
                onChange={(e) => setIssueDate(e.target.value)}
              />

              <Input
                label="Payment Due Date"
                type="date"
                required
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
              />
            </div>

            <div className="pt-2 flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 bg-slate-50 border border-slate-200 rounded">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded bg-blue-100 text-steel-navy flex items-center justify-center flex-shrink-0">
                  <Layers className="w-4 h-4" />
                </div>
                <div>
                  <span className="text-xs font-bold text-steel-navy block">
                    Automatic Multi-Warehouse Stock Allocation Active
                  </span>
                  <span className="text-[11px] text-slate-500">
                    Stock is automatically identified and reserved across all active warehouses (Central Yard A, Covered Shed B &amp; Regional Warehouse C). No manual yard selection required.
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-3 flex-shrink-0">
                <label className="flex items-center gap-2 cursor-pointer text-xs font-bold text-steel-navy">
                  <input
                    type="checkbox"
                    checked={isInterstate}
                    onChange={(e) => setIsInterstate(e.target.checked)}
                    className="rounded text-steel-navy focus:ring-steel-navy w-4 h-4"
                  />
                  <span>Inter-state Consignment (Apply 18% IGST)</span>
                </label>
              </div>
            </div>
          </div>

          {/* Section 2: Line Items with Real-time Customer Price Negotiation */}
          <div className="space-y-4">
            <div className="flex items-center justify-between pb-1 border-b border-slate-200">
              <div>
                <h2 className="text-sm font-bold text-steel-navy uppercase tracking-wider flex items-center gap-2">
                  <Receipt className="w-4 h-4 text-steel-yellow" />
                  <span>2. Product Line Items &amp; Customer Negotiation</span>
                </h2>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  Enter customer expected rate and your counter-offer while negotiating. The Final Agreed Rate is billed.
                </p>
              </div>

              <Button type="button" variant="outline" size="sm" onClick={handleAddItem}>
                <Plus className="w-3.5 h-3.5 mr-1" />
                <span>Add Material Line</span>
              </Button>
            </div>

            <div className="overflow-x-auto border border-slate-200 rounded-sm shadow-xs">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-100 text-slate-700 font-semibold uppercase tracking-wider text-[11px] border-b border-slate-200">
                    <th className="py-2.5 px-3 min-w-[220px]">Product Variant &amp; SKU <span className="text-red-500 font-bold ml-1">*</span></th>
                    <th className="py-2.5 px-3 w-24">Qty <span className="text-red-500 font-bold ml-1">*</span></th>
                    <th className="py-2.5 px-3 w-20">Unit</th>
                    <th className="py-2.5 px-3 w-28">Standard Rate</th>
                    <th className="py-2.5 px-3 w-32">Customer Expects (₹)</th>
                    <th className="py-2.5 px-3 w-32">Your Offer (₹)</th>
                    <th className="py-2.5 px-3 w-36">Final Agreed Rate (₹) <span className="text-red-500 font-bold ml-1">*</span></th>
                    <th className="py-2.5 px-3 w-28 text-right">Line Total (₹)</th>
                    <th className="py-2.5 px-3 w-10 text-center"></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {items.map((item, idx) => {
                    const lineTotal = (item.quantity || 0) * (item.negotiatedPrice || 0);
                    const isDiscounted = item.negotiatedPrice < item.standardPrice;

                    return (
                      <tr key={idx} className="hover:bg-slate-50 transition-colors">
                        {/* Variant Selector */}
                        <td className="py-2.5 px-3">
                          <select
                            value={item.variantId}
                            onChange={(e) => handleVariantChange(idx, e.target.value)}
                            className="w-full py-1.5 px-2 bg-white border border-slate-300 rounded text-xs focus:ring-1 focus:ring-steel-navy focus:outline-none"
                            required
                          >
                            <option value="">-- Choose Steel Variant --</option>
                            {allVariants.map((v) => (
                              <option key={v.id} value={v.id}>
                                {v.sku} — {v.name}
                              </option>
                            ))}
                          </select>

                          {/* Multi-Warehouse Available Stock indicator & Shortage Alert */}
                          {item.variantId && (() => {
                            const alloc = allocationResults[idx];
                            if (!alloc) return null;

                            return (
                              <div className="mt-1">
                                {alloc.isFulfilled ? (
                                  <span className="text-[10px] text-emerald-800 font-semibold flex items-center gap-1">
                                    <CheckCircle2 className="w-3 h-3 text-emerald-600 inline flex-shrink-0" />
                                    <span>Available across warehouses: <strong>{alloc.totalAvailableQuantity} {item.unit}</strong></span>
                                  </span>
                                ) : (
                                  <div className="p-1.5 rounded bg-rose-50 border border-rose-300 text-[10px] text-rose-900 font-bold space-y-0.5 mt-1">
                                    <div className="flex items-center gap-1 text-rose-700">
                                      <AlertCircle className="w-3 h-3 text-rose-600 flex-shrink-0" />
                                      <span>Insufficient stock across warehouses!</span>
                                    </div>
                                    <p className="text-[10px] text-rose-800 font-normal">
                                      Required: <strong className="font-mono text-rose-950 font-bold">{alloc.requestedQuantity}</strong> • Available: <strong className="font-mono">{alloc.totalAvailableQuantity}</strong> • Shortage: <strong className="font-mono text-rose-950">{alloc.shortage} {item.unit}</strong>
                                    </p>
                                  </div>
                                )}
                              </div>
                            );
                          })()}
                        </td>

                        {/* Quantity */}
                        <td className="py-2.5 px-3">
                          <input
                            type="number"
                            step="0.01"
                            min="0.01"
                            required
                            value={item.quantity}
                            onChange={(e) =>
                              handleLineFieldChange(idx, "quantity", parseFloat(e.target.value) || 0)
                            }
                            className="w-full py-1.5 px-2 bg-white border border-slate-300 rounded text-xs font-mono font-bold text-steel-navy focus:ring-1 focus:ring-steel-navy focus:outline-none"
                          />
                        </td>

                        {/* Unit */}
                        <td className="py-2.5 px-3">
                          <span className="font-mono text-slate-600 bg-slate-100 px-2 py-1 rounded block text-center text-[11px]">
                            {item.unit}
                          </span>
                        </td>

                        {/* Standard Rate */}
                        <td className="py-2.5 px-3 font-mono text-slate-500 text-xs">
                          ₹{item.standardPrice.toLocaleString("en-IN")}
                        </td>

                        {/* Customer Expected Price */}
                        <td className="py-2.5 px-3">
                          <div className="flex items-center gap-1">
                            <input
                              type="number"
                              step="0.01"
                              placeholder="e.g. 540"
                              value={item.customerExpectedPrice ?? ""}
                              onChange={(e) =>
                                handleLineFieldChange(
                                  idx,
                                  "customerExpectedPrice",
                                  e.target.value ? parseFloat(e.target.value) : undefined
                                )
                              }
                              className="w-full py-1.5 px-2 bg-white border border-slate-300 rounded text-xs font-mono text-slate-700 placeholder:text-slate-300 focus:ring-1 focus:ring-steel-navy focus:outline-none"
                            />
                            {item.customerExpectedPrice !== undefined && item.customerExpectedPrice > 0 && (
                              <button
                                type="button"
                                title="Accept customer price as final agreed rate"
                                onClick={() => handleLineFieldChange(idx, "negotiatedPrice", item.customerExpectedPrice)}
                                className="px-1.5 py-1 text-[10px] font-bold bg-slate-100 hover:bg-emerald-100 text-emerald-800 rounded border border-slate-200 transition-colors"
                              >
                                Match
                              </button>
                            )}
                          </div>
                        </td>

                        {/* Shop Counter-Offer */}
                        <td className="py-2.5 px-3">
                          <div className="flex items-center gap-1">
                            <input
                              type="number"
                              step="0.01"
                              placeholder="e.g. 555"
                              value={item.counterOfferPrice ?? ""}
                              onChange={(e) =>
                                handleLineFieldChange(
                                  idx,
                                  "counterOfferPrice",
                                  e.target.value ? parseFloat(e.target.value) : undefined
                                )
                              }
                              className="w-full py-1.5 px-2 bg-white border border-slate-300 rounded text-xs font-mono text-slate-700 placeholder:text-slate-300 focus:ring-1 focus:ring-steel-navy focus:outline-none"
                            />
                            {item.counterOfferPrice !== undefined && item.counterOfferPrice > 0 && (
                              <button
                                type="button"
                                title="Apply counter offer as final agreed rate"
                                onClick={() => handleLineFieldChange(idx, "negotiatedPrice", item.counterOfferPrice)}
                                className="px-1.5 py-1 text-[10px] font-bold bg-slate-100 hover:bg-blue-100 text-blue-800 rounded border border-slate-200 transition-colors"
                              >
                                Use
                              </button>
                            )}
                          </div>
                        </td>

                        {/* Final Agreed Rate */}
                        <td className="py-2.5 px-3">
                          <input
                            type="number"
                            step="0.01"
                            min="0"
                            required
                            value={item.negotiatedPrice}
                            onChange={(e) =>
                              handleLineFieldChange(idx, "negotiatedPrice", parseFloat(e.target.value) || 0)
                            }
                            className={`w-full py-1.5 px-2 bg-white border rounded text-xs font-mono font-bold focus:ring-1 focus:ring-steel-navy focus:outline-none ${
                              isDiscounted ? "text-emerald-700 border-emerald-300 bg-emerald-50/30" : "text-steel-navy border-slate-300"
                            }`}
                          />
                        </td>

                        {/* Line Total */}
                        <td className="py-2.5 px-3 text-right font-mono font-bold text-steel-navy">
                          ₹{lineTotal.toLocaleString("en-IN", { minimumFractionDigits: 2 })}
                        </td>

                        {/* Remove */}
                        <td className="py-2.5 px-3 text-center">
                          <button
                            type="button"
                            onClick={() => handleRemoveItem(idx)}
                            disabled={items.length <= 1}
                            className="text-slate-400 hover:text-red-600 disabled:opacity-30 transition-colors"
                            title="Remove line"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {lineItemSavings > 0 && (
              <div className="flex justify-end text-xs text-emerald-800 font-semibold px-2">
                <span>Total Line-Item Negotiation Savings: ₹{lineItemSavings.toLocaleString("en-IN")}</span>
              </div>
            )}

            {/* Global Insufficient Stock Warning Alert */}
            {allocationShortageError && (
              <div className="p-3 bg-rose-50 border border-rose-300 rounded text-xs text-rose-950 flex items-start gap-2.5 shadow-sm">
                <AlertCircle className="w-4 h-4 text-rose-600 flex-shrink-0 mt-0.5" />
                <div>
                  <strong className="block font-bold">Insufficient Multi-Warehouse Inventory:</strong>
                  <span className="text-[11px]">{allocationShortageError}</span>
                  <p className="text-[10px] text-rose-800 mt-0.5">
                    Negative stock generation is prohibited. Please adjust ordered quantities or inward fresh stock via Purchase Receipt.
                  </p>
                </div>
              </div>
            )}

            {/* Expandable Section: Warehouse Stock Allocation Details (Internal Review & Manual Override) */}
            <div className="bg-slate-50 border border-slate-200 rounded p-3 text-xs space-y-3">
              <button
                type="button"
                onClick={() => setShowAllocationDetails(!showAllocationDetails)}
                className="flex items-center justify-between w-full font-bold text-steel-navy hover:text-slate-800 text-left"
              >
                <div className="flex items-center gap-2">
                  <Layers className="w-4 h-4 text-steel-navy" />
                  <span>Warehouse Allocation Details (Internal Review &amp; Optional Override)</span>
                </div>
                <span className="text-[11px] text-slate-500 font-normal">
                  {showAllocationDetails ? "Hide Details ▲" : "View Warehouse Dispatch Plan ▼"}
                </span>
              </button>

              {showAllocationDetails && (
                <div className="pt-2 border-t border-slate-200 space-y-3">
                  <p className="text-[11px] text-slate-500">
                    The ERP automatically selects warehouses with sufficient stock, minimizing split shipments. Authorized administrators may manually adjust warehouse allocations when needed.
                  </p>

                  <div className="space-y-2">
                    {allocationResults.map((alloc, idx) => {
                      const isManual = manualOverrideMode[idx] || false;
                      const variantStock = warehouseStockMap[alloc.variantId] || [];

                      return (
                        <div key={idx} className="bg-white p-3 rounded border border-slate-200 space-y-2">
                          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-2">
                            <div>
                              <span className="font-bold text-steel-navy">{alloc.sku} — {alloc.productName}</span>
                              <span className="text-[11px] text-slate-500 ml-2">Ordered: <strong>{alloc.requestedQuantity} {alloc.unit}</strong></span>
                            </div>

                            <button
                              type="button"
                              onClick={() => {
                                setManualOverrideMode((prev) => ({ ...prev, [idx]: !isManual }));
                                if (!isManual) {
                                  fetchStockForVariant(alloc.variantId);
                                  const initMap: Record<string, number> = {};
                                  alloc.allocations.forEach((a) => {
                                    initMap[a.locationId] = a.quantity;
                                  });
                                  setManualAllocations((prev) => ({ ...prev, [idx]: initMap }));
                                }
                              }}
                              className={`text-[10px] font-bold px-2 py-1 rounded border transition-colors ${
                                isManual
                                  ? "bg-amber-100 text-amber-900 border-amber-300"
                                  : "bg-slate-100 text-slate-700 border-slate-300 hover:bg-slate-200"
                              }`}
                            >
                              {isManual ? "Manual Override Active (Click to Reset to Auto)" : "Customize Warehouse Split"}
                            </button>
                          </div>

                          {!isManual ? (
                            <div className="flex flex-wrap gap-2 text-[11px]">
                              {alloc.allocations.length > 0 ? (
                                alloc.allocations.map((a, j) => (
                                  <span key={j} className="px-2.5 py-1 rounded bg-blue-50 text-blue-900 border border-blue-200 font-mono">
                                    {a.locationName} ({a.locationCode}): <strong>{a.quantity} {alloc.unit}</strong>
                                  </span>
                                ))
                              ) : (
                                <span className="text-slate-400 italic">No warehouses allocated yet.</span>
                              )}
                            </div>
                          ) : (
                            <div className="space-y-1.5 pt-1">
                              <span className="text-[11px] font-bold text-slate-700 block">
                                Enter quantity to dispatch from each active warehouse:
                              </span>
                              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                                {BASELINE_LOCATIONS.map((loc) => {
                                  const wDetail = variantStock.find((ws) => ws.locationId === loc.id);
                                  const currentVal = manualAllocations[idx]?.[loc.id] ?? 0;
                                  const avail = wDetail ? wDetail.availableStock : 0;

                                  return (
                                    <div key={loc.id} className="p-2 bg-slate-50 border rounded text-[11px] space-y-1">
                                      <div className="flex justify-between">
                                        <span className="font-bold text-steel-navy">{loc.name}</span>
                                        <span className="text-slate-500 font-mono">Avail: {avail}</span>
                                      </div>
                                      <input
                                        type="number"
                                        min="0"
                                        step="0.01"
                                        value={currentVal || ""}
                                        placeholder="0"
                                        onChange={(e) => {
                                          const val = parseFloat(e.target.value) || 0;
                                          setManualAllocations((prev) => ({
                                            ...prev,
                                            [idx]: {
                                              ...(prev[idx] || {}),
                                              [loc.id]: val,
                                            },
                                          }));
                                        }}
                                        className="w-full px-2 py-1 bg-white border border-slate-300 rounded font-mono font-bold text-xs"
                                      />
                                    </div>
                                  );
                                })}
                              </div>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Section 3: Total-Bill Negotiation & Target Reconciliation */}
          <div className="bg-gradient-to-r from-slate-50 to-amber-50/40 p-5 rounded-sm border border-slate-200 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-2 border-b border-slate-200 gap-2">
              <div className="flex items-center gap-2">
                <Handshake className="w-5 h-5 text-amber-700" />
                <div>
                  <h2 className="text-sm font-bold text-steel-navy uppercase tracking-wider">
                    3. Total-Bill Commercial Negotiation
                  </h2>
                  <p className="text-[11px] text-slate-500">
                    Negotiate round lump-sum figures directly with the client. Use quick-reconcile to match the invoice to the agreed total.
                  </p>
                </div>
              </div>
              <span className="text-xs font-mono font-bold text-steel-navy bg-white px-3 py-1.5 rounded border border-slate-200">
                Current Items Total: ₹{subtotal.toLocaleString("en-IN", { minimumFractionDigits: 2 })}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-4 gap-4 pt-1">
              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1">
                  Current Items Total
                </label>
                <div className="w-full px-3 py-2 bg-slate-100 border border-slate-200 rounded font-mono font-bold text-sm text-steel-navy">
                  ₹{subtotal.toLocaleString("en-IN", { minimumFractionDigits: 2 })}
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-700 mb-1">
                  Customer Expected Total (₹)
                </label>
                <input
                  type="number"
                  step="0.01"
                  placeholder="e.g. 23500"
                  value={customerExpectedTotal}
                  onChange={(e) => setCustomerExpectedTotal(e.target.value)}
                  className="w-full px-3 py-2 bg-white border border-slate-300 rounded font-mono font-bold text-sm text-steel-navy focus:outline-none focus:ring-1 focus:ring-steel-navy"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-700 mb-1">
                  Shop Counter-Offer Total (₹)
                </label>
                <input
                  type="number"
                  step="0.01"
                  placeholder="e.g. 24000"
                  value={counterOfferTotal}
                  onChange={(e) => setCounterOfferTotal(e.target.value)}
                  className="w-full px-3 py-2 bg-white border border-slate-300 rounded font-mono font-bold text-sm text-steel-navy focus:outline-none focus:ring-1 focus:ring-steel-navy"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-emerald-800 mb-1">
                  Final Agreed Total (₹)
                </label>
                <input
                  type="number"
                  step="0.01"
                  placeholder="e.g. 24000"
                  value={agreedTotal}
                  onChange={(e) => setAgreedTotal(e.target.value)}
                  className="w-full px-3 py-2 bg-emerald-50 border border-emerald-300 rounded font-mono font-bold text-sm text-emerald-900 focus:outline-none focus:ring-1 focus:ring-emerald-600"
                />
              </div>
            </div>

            {/* Quick Reconcile Actions */}
            {agreedTotalNum > 0 && agreedTotalNum < subtotal && (
              <div className="p-3.5 bg-white rounded border border-amber-200 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs">
                <div className="space-y-0.5 text-left">
                  <span className="font-bold text-steel-navy block">
                    Reconcile Bill to Agreed Total: ₹{agreedTotalNum.toLocaleString("en-IN")}
                  </span>
                  <p className="text-[11px] text-slate-500">
                    Gross subtotal difference is <strong>₹{(subtotal - agreedTotalNum).toLocaleString("en-IN")}</strong>. Click below to reconcile via invoice discount:
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={handleApplyAgreedSubtotal}
                    className="border-emerald-600 text-emerald-800 hover:bg-emerald-50 text-xs font-semibold"
                  >
                    <Sparkles className="w-3.5 h-3.5 mr-1 text-emerald-600" />
                    <span>Apply as Pre-Tax Discount (₹{(subtotal - agreedTotalNum).toLocaleString("en-IN")})</span>
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={handleMatchPayableTarget}
                    className="border-blue-600 text-blue-800 hover:bg-blue-50 text-xs font-semibold"
                  >
                    <Calculator className="w-3.5 h-3.5 mr-1 text-blue-600" />
                    <span>Match Final Payable Incl. GST</span>
                  </Button>
                </div>
              </div>
            )}
          </div>

          {/* Section 4: Commercial Discounts & Calculations */}
          <div className="bg-slate-50 p-6 rounded-sm border border-slate-200 space-y-6">
            <h2 className="text-sm font-bold text-steel-navy uppercase tracking-wider pb-2 border-b border-slate-200 flex items-center gap-2">
              <Percent className="w-4 h-4 text-steel-yellow" />
              <span>4. Additional Invoice Discount &amp; Taxable Amount</span>
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="space-y-1.5 text-left">
                <label className="block text-xs font-bold uppercase tracking-wider text-steel-navy">
                  Invoice Discount Type
                </label>
                <select
                  value={discountType}
                  onChange={(e) => setDiscountType(e.target.value as any)}
                  className="w-full px-4 py-2.5 bg-white border border-slate-300 rounded-sm text-steel-navy focus:outline-none focus:ring-2 focus:ring-steel-yellow focus:border-steel-navy transition-all text-sm font-medium"
                >
                  <option value="none">No Additional Invoice Discount</option>
                  <option value="percentage">Percentage Discount (%)</option>
                  <option value="fixed">Fixed Rupees Discount (₹)</option>
                </select>
              </div>

              {discountType !== "none" && (
                <Input
                  label={discountType === "percentage" ? "Discount Percentage (%)" : "Discount Amount (₹)"}
                  type="number"
                  step="0.1"
                  min="0"
                  value={discountValue}
                  onChange={(e) => setDiscountValue(e.target.value)}
                />
              )}

              {discountType !== "none" && (
                <Input
                  label="Commercial Note / Negotiation Target (Optional)"
                  placeholder="e.g. Bulk volume concession / project rate match"
                  value={discountReason}
                  onChange={(e) => setDiscountReason(e.target.value)}
                />
              )}
            </div>

            {/* Calculations Breakdown */}
            <div className="pt-4 border-t border-slate-200 flex flex-col sm:flex-row justify-between gap-6">
              <div className="text-xs text-slate-500 space-y-1.5">
                <span className="font-bold text-steel-navy block">Statutory GST Sequence:</span>
                <p className="max-w-md text-[11px] leading-relaxed">
                  GST is legally assessed exclusively on the <strong>Net Taxable Amount</strong> (Subtotal minus all applied discounts). Taxes are never discounted post-calculation.
                </p>
                {agreedTotalNum > 0 && (
                  <p className="text-[11px] font-semibold text-emerald-800">
                    Negotiated target logged: Customer expects ₹{customerExpectedTotal || "N/A"}, Agreed: ₹{agreedTotalNum.toLocaleString("en-IN")}.
                  </p>
                )}
              </div>

              <div className="w-full sm:w-80 space-y-2 text-xs">
                <div className="flex justify-between text-slate-600">
                  <span>Gross Items Subtotal:</span>
                  <span className="font-mono font-semibold">
                    ₹{subtotal.toLocaleString("en-IN", { minimumFractionDigits: 2 })}
                  </span>
                </div>

                {computedDiscount > 0 && (
                  <div className="flex justify-between text-emerald-700 font-semibold">
                    <span>Invoice Discount Applied:</span>
                    <span className="font-mono">
                      -₹{computedDiscount.toLocaleString("en-IN", { minimumFractionDigits: 2 })}
                    </span>
                  </div>
                )}

                <div className="flex justify-between text-steel-navy font-bold border-t border-slate-200 pt-1">
                  <span>Net Taxable Value:</span>
                  <span className="font-mono">
                    ₹{taxableAmount.toLocaleString("en-IN", { minimumFractionDigits: 2 })}
                  </span>
                </div>

                {isInterstate ? (
                  <div className="flex justify-between text-slate-600">
                    <span>Inter-state IGST (18.0%):</span>
                    <span className="font-mono">
                      ₹{igst.toLocaleString("en-IN", { minimumFractionDigits: 2 })}
                    </span>
                  </div>
                ) : (
                  <>
                    <div className="flex justify-between text-slate-600">
                      <span>Central GST / CGST (9.0%):</span>
                      <span className="font-mono">
                        ₹{cgst.toLocaleString("en-IN", { minimumFractionDigits: 2 })}
                      </span>
                    </div>
                    <div className="flex justify-between text-slate-600">
                      <span>State GST / SGST (9.0%):</span>
                      <span className="font-mono">
                        ₹{sgst.toLocaleString("en-IN", { minimumFractionDigits: 2 })}
                      </span>
                    </div>
                  </>
                )}

                <div className="flex justify-between text-sm font-black text-steel-navy pt-2 border-t-2 border-slate-300">
                  <span>Final Amount Payable:</span>
                  <span className="font-mono text-base text-emerald-700">
                    ₹{grandTotal.toLocaleString("en-IN", { minimumFractionDigits: 2 })}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Form Actions */}
          <div className="pt-4 border-t border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-4">
            <Link href="/admin/billing">
              <Button type="button" variant="outline" size="sm">
                Cancel
              </Button>
            </Link>

            <div className="flex items-center gap-3">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => handlePreSubmit("draft")}
              >
                <FileCheck className="w-4 h-4 mr-1.5" />
                <span>Save as Draft (No Stock Deduction)</span>
              </Button>

              <Button
                type="button"
                size="sm"
                onClick={() => handlePreSubmit("issued")}
                className="bg-steel-navy hover:bg-steel-navy-light text-white px-6"
              >
                <CheckCircle2 className="w-4 h-4 mr-2" />
                <span>Issue Invoice &amp; Deduct Stock</span>
              </Button>
            </div>
          </div>
        </div>
      </div>

      {/* Confirmation Modal */}
      <Modal
        isOpen={confirmModalOpen}
        onClose={() => setConfirmModalOpen(false)}
        title={actionStatus === "issued" ? "Confirm & Issue Final Tax Invoice" : "Save Invoice as Draft"}
        subtitle={`Total Billed: ₹${grandTotal.toLocaleString("en-IN")} for ${selectedCustomer?.name}`}
      >
        <div className="space-y-4 text-xs text-slate-700">
          <div
            className={`p-3 rounded text-[11px] leading-relaxed border ${
              actionStatus === "issued"
                ? "bg-emerald-50 border-emerald-200 text-emerald-900"
                : "bg-blue-50 border-blue-200 text-blue-900"
            }`}
          >
            {actionStatus === "issued"
              ? "Issuing this invoice finalizes the commercial transaction and atomically decrements inventory stock balances in the physical yard ledger."
              : "Saving as draft allows pricing review and quotation sharing. Physical yard stock will NOT be deducted until finalized."}
          </div>

          <div className="space-y-2 border border-slate-200 rounded p-3 bg-slate-50">
            <div className="flex justify-between">
              <span className="text-slate-500">Customer:</span>
              <strong className="text-steel-navy">{selectedCustomer?.name}</strong>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Action:</span>
              <strong className={actionStatus === "issued" ? "text-emerald-700 uppercase" : "text-slate-700 uppercase"}>
                {actionStatus === "issued" ? "Issued & Ledger Deduction" : "Draft Only"}
              </strong>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Consignment Lines:</span>
              <span>{items.length} material lines</span>
            </div>
            {lineItemSavings > 0 && (
              <div className="flex justify-between text-emerald-700">
                <span>Product-Level Savings:</span>
                <span>-₹{lineItemSavings.toLocaleString("en-IN")}</span>
              </div>
            )}
            {computedDiscount > 0 && (
              <div className="flex justify-between text-emerald-700">
                <span>Invoice Discount Applied:</span>
                <span>-₹{computedDiscount.toLocaleString("en-IN")} ({discountPercent.toFixed(1)}%)</span>
              </div>
            )}
            {agreedTotalNum > 0 && (
              <div className="flex justify-between text-steel-navy font-semibold">
                <span>Agreed Bill Target:</span>
                <span>₹{agreedTotalNum.toLocaleString("en-IN")}</span>
              </div>
            )}
            <div className="flex justify-between border-t border-slate-200 pt-2 text-sm font-bold text-steel-navy">
              <span>Final Payable Total:</span>
              <span className="font-mono text-emerald-700">
                ₹{grandTotal.toLocaleString("en-IN", { minimumFractionDigits: 2 })}
              </span>
            </div>
          </div>

          <div className="pt-3 border-t border-slate-200 flex justify-end gap-2">
            <Button variant="outline" size="sm" onClick={() => setConfirmModalOpen(false)}>
              Back to Edit
            </Button>
            <Button
              size="sm"
              disabled={loading}
              onClick={handleFinalSubmit}
              className="bg-steel-navy hover:bg-steel-navy-light text-white"
            >
              <ShieldCheck className="w-4 h-4 mr-1.5" />
              <span>{loading ? "Processing Transaction..." : "Confirm & Commit"}</span>
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}

export default function CreateInvoicePage() {
  return (
    <Suspense fallback={<div className="p-8 text-center text-xs text-slate-500">Loading invoice generator...</div>}>
      <CreateInvoiceForm />
    </Suspense>
  );
}

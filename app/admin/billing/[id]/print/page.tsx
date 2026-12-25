"use client";

import React, { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import {
  Printer,
  ArrowLeft,
  Send,
  CheckCircle2,
  AlertCircle,
  Building,
  Phone,
  Mail,
  ShieldCheck,
  CreditCard,
  Layers,
  Truck,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  getInvoiceById,
  BaselineInvoice,
  getInvoiceInternalDispatch,
} from "@/lib/actions/billing";
import { getInvoicePayments, PaymentRecord } from "@/lib/actions/payments";
import { getBusinessSettings, BusinessSettingsData } from "@/lib/actions/settings";
import { dispatchWhatsAppInvoice } from "@/lib/actions/whatsapp";
import { InternalDispatchItem } from "@/lib/inventory/allocation";

export default function InvoicePrintPage() {
  const params = useParams();
  const router = useRouter();
  const invoiceId = params?.id as string;

  const [loading, setLoading] = useState(true);
  const [invoice, setInvoice] = useState<BaselineInvoice | null>(null);
  const [payments, setPayments] = useState<PaymentRecord[]>([]);
  const [settings, setSettings] = useState<BusinessSettingsData | null>(null);
  const [internalDispatch, setInternalDispatch] = useState<InternalDispatchItem[]>([]);
  const [viewMode, setViewMode] = useState<"customer_tax_invoice" | "internal_dispatch_slip">("customer_tax_invoice");

  const [sendingWhatsApp, setSendingWhatsApp] = useState(false);
  const [whatsAppNotice, setWhatsAppNotice] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);

  useEffect(() => {
    async function load() {
      if (!invoiceId) return;
      try {
        const [invData, pData, sData, dispatchData] = await Promise.all([
          getInvoiceById(invoiceId),
          getInvoicePayments(invoiceId),
          getBusinessSettings(),
          getInvoiceInternalDispatch(invoiceId),
        ]);
        setInvoice(invData);
        setPayments(pData);
        setSettings(sData.settings);
        setInternalDispatch(dispatchData);
      } catch (err) {
        console.error("Error loading invoice for print:", err);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [invoiceId]);

  const handlePrint = () => {
    window.print();
  };

  const handleSendWhatsApp = async () => {
    if (!invoice) return;
    setSendingWhatsApp(true);
    setWhatsAppNotice(null);
    try {
      const res = await dispatchWhatsAppInvoice(invoice.id);
      if (res.success) {
        setWhatsAppNotice({
          type: "success",
          message:
            res.status === "simulated_test"
              ? `[Development Test Mode] Invoice dispatch simulated for ${invoice.customer_name} (${res.recipientPhone}). Message and total verified.`
              : `Tax invoice dispatched successfully to customer WhatsApp (${res.recipientPhone})!`,
        });
      } else {
        setWhatsAppNotice({
          type: "error",
          message: res.error || "Failed to dispatch WhatsApp invoice.",
        });
      }
    } catch (err: any) {
      setWhatsAppNotice({
        type: "error",
        message: err?.message || "Error sending WhatsApp invoice.",
      });
    } finally {
      setSendingWhatsApp(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-100 flex items-center justify-center p-6 text-xs text-slate-500 font-sans">
        Generating printable tax invoice sheet...
      </div>
    );
  }

  if (!invoice) {
    return (
      <div className="min-h-screen bg-slate-100 flex flex-col items-center justify-center p-6 space-y-4 font-sans">
        <AlertCircle className="w-10 h-10 text-rose-500" />
        <h2 className="text-base font-bold text-steel-navy">Invoice Record Not Found</h2>
        <Link href="/admin/billing">
          <Button size="sm">Back to Invoices</Button>
        </Link>
      </div>
    );
  }

  const items = invoice.items && invoice.items.length > 0 ? invoice.items : [
    {
      description: "Structural Steel Supply Consignment",
      quantity: 1,
      unit: "lot",
      standardPrice: invoice.subtotal,
      negotiatedPrice: invoice.subtotal,
      taxRate: 18.0,
      totalPrice: invoice.subtotal,
    },
  ];

  const totalPaid = Number(invoice.paid_amount || 0);
  const remainingBalance = Number(invoice.balance_amount ?? (invoice.total_amount - totalPaid));
  const isPaid = remainingBalance <= 0.01;
  const isPartiallyPaid = totalPaid > 0 && remainingBalance > 0.01;

  return (
    <div className="min-h-screen bg-slate-100 py-8 px-4 sm:px-6 print:p-0 print:bg-white font-sans text-slate-800">
      {/* Action Toolbar (Screen Only) */}
      <div className="max-w-4xl mx-auto mb-6 flex flex-wrap items-center justify-between gap-3 print:hidden">
        <Link href="/admin/billing/payments">
          <Button variant="outline" size="sm" className="text-xs">
            <ArrowLeft className="w-3.5 h-3.5 mr-1.5" />
            <span>Back to Pending Payments</span>
          </Button>
        </Link>

        {/* View Mode Switcher */}
        <div className="flex items-center gap-1 bg-white p-1 rounded border border-slate-300 shadow-xs">
          <button
            type="button"
            onClick={() => setViewMode("customer_tax_invoice")}
            className={`px-3 py-1.5 rounded text-xs font-bold transition-all ${
              viewMode === "customer_tax_invoice"
                ? "bg-steel-navy text-white shadow-xs"
                : "text-slate-600 hover:text-steel-navy hover:bg-slate-50"
            }`}
          >
            Customer Tax Invoice
          </button>
          <button
            type="button"
            onClick={() => setViewMode("internal_dispatch_slip")}
            className={`px-3 py-1.5 rounded text-xs font-bold transition-all flex items-center gap-1.5 ${
              viewMode === "internal_dispatch_slip"
                ? "bg-amber-700 text-white shadow-xs"
                : "text-slate-600 hover:text-steel-navy hover:bg-slate-50"
            }`}
          >
            <Layers className="w-3.5 h-3.5" />
            <span>Internal Dispatch Slip ({internalDispatch.length})</span>
          </button>
        </div>

        <div className="flex items-center gap-2">
          {viewMode === "customer_tax_invoice" && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleSendWhatsApp}
              isLoading={sendingWhatsApp}
              className="text-xs border-emerald-500 text-emerald-700 hover:bg-emerald-50"
            >
              <Send className="w-3.5 h-3.5 mr-1.5 text-emerald-600" />
              <span>Send on WhatsApp</span>
            </Button>
          )}

          <Button
            type="button"
            variant="primary"
            size="sm"
            onClick={handlePrint}
            className="text-xs bg-steel-navy hover:bg-steel-navy-dark text-white"
          >
            <Printer className="w-3.5 h-3.5 mr-1.5" />
            <span>{viewMode === "customer_tax_invoice" ? "Print Invoice / Save PDF" : "Print Yard Dispatch Slip"}</span>
          </Button>
        </div>
      </div>

      {/* WhatsApp Notice Banner (Screen Only) */}
      {whatsAppNotice && (
        <div
          className={`max-w-4xl mx-auto mb-4 p-3 rounded text-xs border print:hidden flex items-center justify-between ${
            whatsAppNotice.type === "success"
              ? "bg-emerald-50 border-emerald-300 text-emerald-900"
              : "bg-rose-50 border-rose-300 text-rose-900"
          }`}
        >
          <div className="flex items-center gap-2 font-medium">
            {whatsAppNotice.type === "success" ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
            ) : (
              <AlertCircle className="w-4 h-4 text-rose-600 flex-shrink-0" />
            )}
            <span>{whatsAppNotice.message}</span>
          </div>
          <button
            onClick={() => setWhatsAppNotice(null)}
            className="text-[11px] underline text-slate-500 hover:text-slate-800 ml-4"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Printable Sheet: Either Customer Tax Invoice or Internal Warehouse Dispatch Advice */}
      {viewMode === "internal_dispatch_slip" ? (
        /* Internal Warehouse Dispatch Slip (Staff View) */
        <div className="max-w-4xl mx-auto bg-white border border-slate-300 shadow-md p-8 sm:p-10 rounded-sm print:shadow-none print:border-none print:p-0 font-sans space-y-6">
          <div className="border-b-2 border-amber-700 pb-4 flex flex-col sm:flex-row justify-between items-start gap-4">
            <div>
              <span className="text-[11px] font-bold uppercase tracking-widest text-amber-800 block">
                Internal Warehouse Dispatch Slip &amp; Material Loading Advice
              </span>
              <h1 className="text-2xl font-black text-steel-navy">
                {(settings?.businessName || "STEELCORE INDUSTRIAL SYSTEMS").toUpperCase()}
              </h1>
              <p className="text-xs text-slate-500 mt-0.5">
                Yard Operations • Material Dispatch Authorization • Confidential Staff Document
              </p>
            </div>
            <div className="text-right flex-shrink-0">
              <span className="inline-block px-3 py-1 bg-amber-100 text-amber-900 border border-amber-300 rounded font-bold text-xs uppercase">
                YARD DISPATCH ADVICE
              </span>
              <p className="text-xs font-mono font-bold text-steel-navy mt-1">
                Ref: {invoice.invoice_number}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 p-4 bg-slate-50 rounded border border-slate-200 text-xs">
            <div>
              <span className="text-slate-500 block text-[10px] uppercase font-bold">Consignment Ref:</span>
              <strong className="font-mono text-steel-navy text-sm">{invoice.invoice_number}</strong>
            </div>
            <div>
              <span className="text-slate-500 block text-[10px] uppercase font-bold">Customer Account:</span>
              <strong className="text-steel-navy">{invoice.customer_name}</strong>
              <span className="text-[10px] text-slate-400 block font-mono">{invoice.customer_phone}</span>
            </div>
            <div>
              <span className="text-slate-500 block text-[10px] uppercase font-bold">Issue / Dispatch Date:</span>
              <strong className="text-steel-navy">{invoice.issue_date}</strong>
            </div>
            <div>
              <span className="text-slate-500 block text-[10px] uppercase font-bold">Commercial Status:</span>
              <span className="inline-block px-2 py-0.5 rounded text-[10px] font-bold uppercase bg-blue-100 text-blue-900 border border-blue-200">
                {invoice.status}
              </span>
            </div>
          </div>

          <div className="space-y-2">
            <h3 className="text-xs font-bold uppercase tracking-wider text-steel-navy">
              Warehouse-Wise Loading &amp; Dispatch Breakdown
            </h3>
            <div className="border border-slate-200 rounded overflow-hidden">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-steel-navy text-white font-semibold uppercase text-[11px]">
                    <th className="py-2.5 px-3">#</th>
                    <th className="py-2.5 px-3">Product Description &amp; SKU</th>
                    <th className="py-2.5 px-3">Allocated Warehouse</th>
                    <th className="py-2.5 px-3">Location Code</th>
                    <th className="py-2.5 px-3 text-right">Quantity to Load</th>
                    <th className="py-2.5 px-3 text-center">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {internalDispatch.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-6 text-center text-slate-400">
                        No warehouse allocation records found.
                      </td>
                    </tr>
                  ) : (
                    internalDispatch.map((disp, idx) => (
                      <tr key={idx} className="hover:bg-slate-50">
                        <td className="py-2.5 px-3 font-mono text-slate-400">{idx + 1}</td>
                        <td className="py-2.5 px-3 font-medium text-steel-navy">
                          {disp.productName} ({disp.variantName})
                          <span className="text-[10px] text-slate-400 font-mono block">{disp.sku}</span>
                        </td>
                        <td className="py-2.5 px-3 font-bold text-steel-navy">
                          {disp.locationName}
                        </td>
                        <td className="py-2.5 px-3 font-mono text-slate-600">
                          {disp.locationCode}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono font-black text-steel-navy">
                          {disp.quantity} {disp.unit}
                        </td>
                        <td className="py-2.5 px-3 text-center">
                          <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase border ${
                            disp.status === "dispatched"
                              ? "bg-emerald-50 text-emerald-800 border-emerald-300"
                              : "bg-blue-50 text-blue-800 border-blue-300"
                          }`}>
                            {disp.status}
                          </span>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>

          <div className="p-3 bg-amber-50/70 border border-amber-200 rounded text-[11px] text-amber-950 space-y-1">
            <strong>Yard Instructions:</strong>
            <p>
              1. Verify steel grade tags and mill test certificates before loading.
              2. Inspect structural items for physical straightness and absence of surface pitting.
              3. Loading crane weight slip must be attached to this dispatch advice before vehicle gate-out.
            </p>
          </div>

          <div className="grid grid-cols-3 gap-6 pt-10 text-xs">
            <div className="border-t border-slate-400 pt-2 text-center">
              <span className="font-bold text-steel-navy block">Yard Supervisor</span>
              <span className="text-[10px] text-slate-500">Physical Stock Count Verified</span>
            </div>
            <div className="border-t border-slate-400 pt-2 text-center">
              <span className="font-bold text-steel-navy block">Crane Operator / Loader</span>
              <span className="text-[10px] text-slate-500">Material Loaded Safely</span>
            </div>
            <div className="border-t border-slate-400 pt-2 text-center">
              <span className="font-bold text-steel-navy block">Gate Security Officer</span>
              <span className="text-[10px] text-slate-500">Vehicle Outbound Checked</span>
            </div>
          </div>
        </div>
      ) : (
        /* Printable Customer Tax Invoice (Clean Customer Document) */
        <div className="max-w-4xl mx-auto bg-white border border-slate-300 shadow-md p-8 sm:p-10 rounded-sm print:shadow-none print:border-none print:p-0">
          {/* Header */}
          <div className="border-b-2 border-steel-navy pb-4">
            <div className="flex justify-between items-start gap-4">
              <div>
                <span className="text-[10px] font-black uppercase tracking-widest text-amber-700 block">
                  ORIGINAL TAX INVOICE
                </span>
                <h1 className="text-2xl sm:text-3xl font-black text-steel-navy tracking-tight">
                  {settings?.businessName || "STEELCORE INDUSTRIAL SYSTEMS"}
              </h1>
              <p className="text-xs font-semibold text-slate-600 mt-0.5">
                Wholesale &amp; Retail Dealers in CR/HR Pipes, MS Angles, Channels, GP Sheets &amp; Structural Steel
              </p>
              <div className="text-[11px] text-slate-500 mt-1 space-y-0.5">
                <p>
                  <strong>Yard Depot:</strong> {settings?.addressLine1 || "Plot 14, Industrial Estate, Sector 4"},{" "}
                  {settings?.city || "Metro Industrial Hub"} - {settings?.pincode || "400001"}
                  {settings?.state ? `, ${settings.state}` : ""}
                </p>
                <p>
                  <strong>GSTIN:</strong> {settings?.gstin || "27ABCDE1234F1Z5"} &nbsp;|&nbsp;{" "}
                  <strong>PAN:</strong> {settings?.pan || "ABCDE1234F"} &nbsp;|&nbsp;{" "}
                  <strong>Jurisdiction:</strong> {settings?.state || "Standard GST"}
                </p>
                <p>
                  <strong>Sales Desk:</strong> {settings?.primaryPhone || "+91 90000 00000"} &nbsp;|&nbsp;{" "}
                  <strong>Email:</strong> {settings?.email || "sales@steelcore-erp.com"}
                </p>
              </div>
            </div>

            <div className="text-right flex-shrink-0">
              <div className="border-2 border-steel-navy px-3 py-1.5 text-center rounded-sm bg-slate-50">
                <span className="text-[10px] uppercase font-bold text-slate-500 block">Invoice Number</span>
                <span className="text-base font-black font-mono text-steel-navy">{invoice.invoice_number}</span>
              </div>
              <div className="mt-2 text-right text-xs space-y-0.5">
                <p><strong>Date:</strong> {invoice.issue_date}</p>
                <p><strong>Payment Due:</strong> {invoice.due_date}</p>
              </div>
            </div>
          </div>
        </div>

        {/* Customer & Bill Particulars */}
        <div className="grid grid-cols-2 gap-6 py-4 border-b border-slate-200 text-xs">
          <div>
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-1">
              Billed To (Customer Details)
            </span>
            <h3 className="text-sm font-black text-steel-navy">{invoice.customer_name}</h3>
            {invoice.customer_phone && (
              <p className="text-slate-600 mt-0.5">
                <strong>Phone:</strong> {invoice.customer_phone}
              </p>
            )}
            <p className="text-slate-500 mt-0.5">
              <strong>Place of Supply:</strong> {settings?.state || "Standard Commercial Supply"}
            </p>
          </div>

          <div className="text-right space-y-1">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-1">
              Payment Status &amp; Balance
            </span>
            <div>
              <span
                className={`inline-block px-3 py-1 text-xs font-black uppercase tracking-wider rounded border ${
                  isPaid
                    ? "bg-emerald-100 text-emerald-900 border-emerald-300"
                    : isPartiallyPaid
                    ? "bg-amber-100 text-amber-900 border-amber-300"
                    : "bg-rose-100 text-rose-900 border-rose-300"
                }`}
              >
                {isPaid ? "PAID IN FULL" : isPartiallyPaid ? "PARTIALLY PAID" : "PAYMENT DUE"}
              </span>
            </div>
            <div className="pt-1">
              <span className="text-slate-500 text-[11px]">Outstanding Balance: </span>
              <strong className="font-mono text-rose-700 text-sm">
                ₹{remainingBalance.toLocaleString("en-IN", { minimumFractionDigits: 2 })}
              </strong>
            </div>
          </div>
        </div>

        {/* Line Items Table */}
        <div className="py-4">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-steel-navy text-white font-semibold uppercase tracking-wider text-[10px]">
                <th className="py-2.5 px-3 w-8 text-center">#</th>
                <th className="py-2.5 px-3">Description &amp; Specifications</th>
                <th className="py-2.5 px-3 text-center">Quantity</th>
                <th className="py-2.5 px-3 text-right">Agreed Rate</th>
                <th className="py-2.5 px-3 text-right">Taxable Value</th>
                <th className="py-2.5 px-3 text-right">GST Rate</th>
                <th className="py-2.5 px-3 text-right">Line Total (₹)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 text-slate-700">
              {items.map((it: any, idx: number) => {
                const qty = Number(it.quantity || 1);
                const rate = Number(it.negotiatedPrice || it.unit_price || it.standardPrice || 0);
                const lineTaxable = qty * rate;
                const taxRate = Number(it.taxRate || 18.0);
                const lineTotal = Number(it.totalPrice || lineTaxable * (1 + taxRate / 100));

                return (
                  <tr key={idx} className="hover:bg-slate-50">
                    <td className="py-2 px-3 text-center font-mono text-slate-400">{idx + 1}</td>
                    <td className="py-2 px-3">
                      <span className="font-bold text-steel-navy block">
                        {it.variantName || it.description}
                      </span>
                      {it.sku && <span className="text-[10px] text-slate-400 font-mono">SKU: {it.sku}</span>}
                    </td>
                    <td className="py-2 px-3 text-center font-mono font-bold">
                      {qty} {it.unit}
                    </td>
                    <td className="py-2 px-3 text-right font-mono">
                      ₹{rate.toLocaleString("en-IN", { minimumFractionDigits: 2 })}
                    </td>
                    <td className="py-2 px-3 text-right font-mono text-slate-600">
                      ₹{lineTaxable.toLocaleString("en-IN", { minimumFractionDigits: 2 })}
                    </td>
                    <td className="py-2 px-3 text-right font-mono text-slate-500">
                      {taxRate}%
                    </td>
                    <td className="py-2 px-3 text-right font-mono font-bold text-steel-navy">
                      ₹{lineTotal.toLocaleString("en-IN", { minimumFractionDigits: 2 })}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Financial Reconciliation & Tax Calculations */}
        <div className="border-t-2 border-slate-300 pt-3 grid grid-cols-1 sm:grid-cols-2 gap-6 text-xs">
          {/* Left Column: Bank Particulars & Terms */}
          <div className="space-y-3">
            <div className="p-3 bg-slate-50 rounded border border-slate-200 space-y-1 text-[11px]">
              <span className="font-bold text-steel-navy block uppercase text-[10px] tracking-wider">
                Bank Settlement Particulars
              </span>
              <p><strong>Account Name:</strong> {settings?.businessName || "SteelCore Industrial Systems"}</p>
              <p><strong>Bank &amp; Branch:</strong> National Industrial Bank, Commercial Branch</p>
              <p><strong>Account Number:</strong> 000010293847 &nbsp;|&nbsp; <strong>IFSC:</strong> NIBK0001234</p>
              <p><strong>UPI ID:</strong> steelcore.erp@upi</p>
            </div>

            <div className="text-[10px] text-slate-500 space-y-0.5 leading-relaxed">
              <p className="font-bold uppercase tracking-wider text-slate-600">Terms &amp; Conditions:</p>
              <p>1. Goods once sold and dispatched will not be taken back without mill quality certificate.</p>
              <p>2. Interest @ 18% p.a. will be levied on overdue payments exceeding terms.</p>
              <p>3. Subject to local commercial jurisdiction only.</p>
            </div>
          </div>

          {/* Right Column: Calculations */}
          <div className="space-y-1.5 text-xs">
            <div className="flex justify-between text-slate-600">
              <span>Gross Items Subtotal:</span>
              <span className="font-mono">
                ₹{invoice.subtotal.toLocaleString("en-IN", { minimumFractionDigits: 2 })}
              </span>
            </div>

            {invoice.discount_amount > 0 && (
              <div className="flex justify-between text-emerald-700 font-semibold">
                <span>Negotiated Commercial Discount:</span>
                <span className="font-mono">
                  -₹{invoice.discount_amount.toLocaleString("en-IN", { minimumFractionDigits: 2 })}
                </span>
              </div>
            )}

            <div className="flex justify-between text-steel-navy font-bold border-t border-slate-200 pt-1">
              <span>Net Taxable Base:</span>
              <span className="font-mono">
                ₹{invoice.taxable_amount.toLocaleString("en-IN", { minimumFractionDigits: 2 })}
              </span>
            </div>

            {(invoice.igst_amount ?? 0) > 0 ? (
              <div className="flex justify-between text-slate-600">
                <span>Integrated GST (IGST):</span>
                <span className="font-mono">
                  ₹{(invoice.igst_amount ?? 0).toLocaleString("en-IN", { minimumFractionDigits: 2 })}
                </span>
              </div>
            ) : (
              <>
                <div className="flex justify-between text-slate-600">
                  <span>Central GST (CGST):</span>
                  <span className="font-mono">
                    ₹{invoice.cgst_amount.toLocaleString("en-IN", { minimumFractionDigits: 2 })}
                  </span>
                </div>

                <div className="flex justify-between text-slate-600">
                  <span>State GST (SGST):</span>
                  <span className="font-mono">
                    ₹{invoice.sgst_amount.toLocaleString("en-IN", { minimumFractionDigits: 2 })}
                  </span>
                </div>
              </>
            )}

            <div className="flex justify-between text-sm font-black text-steel-navy border-t-2 border-slate-300 pt-1">
              <span>Final Invoice Amount:</span>
              <span className="font-mono text-emerald-800">
                ₹{invoice.total_amount.toLocaleString("en-IN", { minimumFractionDigits: 2 })}
              </span>
            </div>

            {/* Payment Summary */}
            <div className="bg-slate-50 p-2.5 rounded border border-slate-200 space-y-1 mt-2">
              <div className="flex justify-between text-emerald-800 font-semibold text-[11px]">
                <span>Total Amount Paid:</span>
                <span className="font-mono">
                  ₹{totalPaid.toLocaleString("en-IN", { minimumFractionDigits: 2 })}
                </span>
              </div>
              <div className="flex justify-between text-rose-700 font-black text-xs border-t border-slate-200 pt-1">
                <span>Net Outstanding Balance:</span>
                <span className="font-mono">
                  ₹{remainingBalance.toLocaleString("en-IN", { minimumFractionDigits: 2 })}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Payment History Installments (if any) */}
        {payments.length > 0 && (
          <div className="mt-6 pt-4 border-t border-slate-200">
            <span className="font-bold text-steel-navy text-xs block mb-2">
              Verified Payment Installments Recorded:
            </span>
            <table className="w-full text-left border border-slate-200 rounded text-[11px]">
              <thead>
                <tr className="bg-slate-100 text-slate-700 font-semibold uppercase">
                  <th className="py-1.5 px-2.5">Date</th>
                  <th className="py-1.5 px-2.5">Payment Mode</th>
                  <th className="py-1.5 px-2.5">Reference / UTR</th>
                  <th className="py-1.5 px-2.5 text-right">Amount Received</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-slate-700">
                {payments.map((p, idx) => (
                  <tr key={idx}>
                    <td className="py-1.5 px-2.5 font-mono">{p.payment_date}</td>
                    <td className="py-1.5 px-2.5 uppercase font-semibold">
                      {p.payment_mode === "neft_rtgs" ? "Bank Transfer" : p.payment_mode}
                    </td>
                    <td className="py-1.5 px-2.5 font-mono text-slate-500">{p.reference_number || "—"}</td>
                    <td className="py-1.5 px-2.5 text-right font-mono font-bold text-emerald-800">
                      ₹{p.amount.toLocaleString("en-IN", { minimumFractionDigits: 2 })}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Signatory Box */}
        <div className="mt-10 pt-6 flex justify-between items-end text-xs">
          <div className="text-[10px] text-slate-400">
            <p>System Generated Electronic Tax Invoice</p>
            <p>SteelCore Industrial ERP System</p>
          </div>

          <div className="text-right">
            <p className="font-bold text-steel-navy text-xs">
              For {(settings?.businessName || "STEELCORE INDUSTRIAL SYSTEMS").toUpperCase()}
            </p>
            <div className="h-14" />
            <p className="border-t border-slate-400 pt-1 text-[11px] font-semibold text-slate-700">
              Authorized Signatory
            </p>
          </div>
        </div>
        </div>
      )}
    </div>
  );
}


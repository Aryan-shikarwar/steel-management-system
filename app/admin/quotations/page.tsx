"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  FileText,
  CheckCircle,
  Clock,
  MessageSquare,
  FileSpreadsheet,
  Handshake,
  DollarSign,
  ArrowRight,
  Send,
  Plus,
  Tag,
  AlertCircle,
  CheckCircle2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Modal } from "@/components/ui/modal";

interface QuotationItem {
  id: string;
  quotation_number: string;
  customer: string;
  phone: string;
  category: string;
  productName: string;
  quantity: string;
  numericQty: number;
  unit: string;
  standardPrice: number;
  customerExpectedPrice: number | null;
  agreedPrice: number | null;
  date: string;
  status: "new_inquiry" | "pricing_negotiated" | "converted";
  type: string;
  notes: string;
}

export default function AdminQuotationsPage() {
  const [quotations, setQuotations] = useState<QuotationItem[]>([
    {
      id: "Q-2026-001",
      quotation_number: "SJ-QTN-2026-001",
      customer: "K. R. Constructions (Peenya)",
      phone: "+91 98450 12345",
      category: "MS Angles & ISMC Channels",
      productName: "MS Equal Angle 50x50x6mm",
      quantity: "200 Pieces (6m)",
      numericQty: 200,
      unit: "piece",
      standardPrice: 575.0,
      customerExpectedPrice: 540.0,
      agreedPrice: 555.0,
      date: "Today, 10:45 AM",
      status: "pricing_negotiated",
      type: "Commercial Bulk",
      notes: "Customer requesting bulk volume price for construction site at Peenya.",
    },
    {
      id: "Q-2026-002",
      quotation_number: "SJ-QTN-2026-002",
      customer: "Suresh Metal Works (Laggere)",
      phone: "+91 98860 67890",
      category: "CR / HR Hollow Pipes",
      productName: "CR Square Hollow Pipe 50x50",
      quantity: "45 Pieces (6m)",
      numericQty: 45,
      unit: "piece",
      standardPrice: 940.0,
      customerExpectedPrice: 900.0,
      agreedPrice: 920.0,
      date: "Today, 09:15 AM",
      status: "pricing_negotiated",
      type: "Fabricator Retail",
      notes: "Fabricator regular account. Expected ₹900; shop agreed on ₹920.",
    },
    {
      id: "Q-2026-003",
      quotation_number: "SJ-QTN-2026-003",
      customer: "Gowda Infrastructure Pvt Ltd",
      phone: "+91 94480 34567",
      category: "GP Sheets (120 GSM)",
      productName: "GP Sheet 120 GSM 0.50mm",
      quantity: "150 Sheets (8x4)",
      numericQty: 150,
      unit: "piece",
      standardPrice: 1250.0,
      customerExpectedPrice: 1180.0,
      agreedPrice: null,
      date: "Yesterday, 04:30 PM",
      status: "new_inquiry",
      type: "Project Consignment",
      notes: "Customer asked for ₹1,180. Awaiting sales desk review.",
    },
  ]);

  // Review & Negotiate Modal State
  const [reviewModalOpen, setReviewModalOpen] = useState(false);
  const [selectedQuote, setSelectedQuote] = useState<QuotationItem | null>(null);
  const [negotiatedRateInput, setNegotiatedRateInput] = useState<string>("");
  const [saveSuccess, setSaveSuccess] = useState(false);

  const openReviewModal = (q: QuotationItem) => {
    setSelectedQuote(q);
    setNegotiatedRateInput(
      q.agreedPrice ? q.agreedPrice.toString() : (q.customerExpectedPrice || q.standardPrice).toString()
    );
    setSaveSuccess(false);
    setReviewModalOpen(true);
  };

  const handleSaveNegotiation = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedQuote) return;

    const rate = parseFloat(negotiatedRateInput);
    if (isNaN(rate) || rate <= 0) return;

    setQuotations((prev) =>
      prev.map((item) =>
        item.id === selectedQuote.id
          ? {
              ...item,
              agreedPrice: rate,
              status: "pricing_negotiated",
            }
          : item
      )
    );

    setSaveSuccess(true);
    setTimeout(() => {
      setReviewModalOpen(false);
      setSelectedQuote(null);
    }, 1200);
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto font-sans">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="text-[11px] font-bold uppercase tracking-widest text-slate-500">
            Sales &amp; Customer Inquiries Pipeline
          </span>
          <h1 className="text-2xl font-black text-steel-navy">
            Quotations &amp; Customer Price Negotiation Ledger
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Review customer target prices, negotiate final agreed unit rates, and convert accepted quotes into billing invoices.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Link href="/admin/billing/new">
            <Button size="sm" className="bg-steel-navy text-white hover:bg-steel-navy-dark">
              + Create Direct Invoice
            </Button>
          </Link>
        </div>
      </div>

      {/* Main Table */}
      <div className="bg-white rounded-sm border border-slate-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-steel-navy text-white font-semibold uppercase tracking-wider text-[11px]">
                <th className="py-3 px-4">Quote Ref #</th>
                <th className="py-3 px-4">Customer / Project</th>
                <th className="py-3 px-4">Material Specification</th>
                <th className="py-3 px-4 text-center">Quantity</th>
                <th className="py-3 px-4 text-right">Standard Rate</th>
                <th className="py-3 px-4 text-right">Customer Expected</th>
                <th className="py-3 px-4 text-right">Agreed Rate</th>
                <th className="py-3 px-4 text-center">Pipeline Status</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 text-slate-700">
              {quotations.map((q) => {
                const totalAgreed = q.agreedPrice ? q.agreedPrice * q.numericQty : null;

                return (
                  <tr key={q.id} className="hover:bg-slate-50 transition-colors">
                    {/* Ref # */}
                    <td className="py-3 px-4 font-mono font-bold text-steel-navy">
                      {q.quotation_number}
                      <span className="text-[10px] text-slate-400 block font-normal">{q.date}</span>
                    </td>

                    {/* Customer */}
                    <td className="py-3 px-4">
                      <p className="font-bold text-steel-navy">{q.customer}</p>
                      <span className="text-[11px] text-slate-500 block font-mono">{q.phone}</span>
                    </td>

                    {/* Material */}
                    <td className="py-3 px-4">
                      <span className="font-semibold text-slate-800 block">{q.productName}</span>
                      <span className="text-[10px] text-slate-400 block">{q.category}</span>
                    </td>

                    {/* Quantity */}
                    <td className="py-3 px-4 text-center font-bold font-mono">
                      {q.quantity}
                    </td>

                    {/* Standard Rate */}
                    <td className="py-3 px-4 text-right font-mono text-slate-500">
                      ₹{q.standardPrice.toLocaleString("en-IN")}
                    </td>

                    {/* Customer Expected Price */}
                    <td className="py-3 px-4 text-right font-mono">
                      {q.customerExpectedPrice ? (
                        <span className="inline-flex items-center gap-1 font-bold text-amber-900 bg-amber-50 px-2 py-0.5 rounded border border-amber-200 text-[11px]">
                          ₹{q.customerExpectedPrice.toLocaleString("en-IN")}
                        </span>
                      ) : (
                        <span className="text-slate-400">Market Rate</span>
                      )}
                    </td>

                    {/* Final Agreed Price */}
                    <td className="py-3 px-4 text-right font-mono">
                      {q.agreedPrice ? (
                        <div>
                          <span className="font-black text-emerald-800 text-xs">
                            ₹{q.agreedPrice.toLocaleString("en-IN")}
                          </span>
                          {totalAgreed && (
                            <span className="text-[10px] text-slate-500 block">
                              Total: ₹{totalAgreed.toLocaleString("en-IN")}
                            </span>
                          )}
                        </div>
                      ) : (
                        <span className="text-amber-700 italic text-[11px]">Under Review</span>
                      )}
                    </td>

                    {/* Status */}
                    <td className="py-3 px-4 text-center">
                      <span
                        className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider border ${
                          q.status === "pricing_negotiated"
                            ? "bg-emerald-50 text-emerald-800 border-emerald-300"
                            : "bg-amber-50 text-amber-800 border-amber-300"
                        }`}
                      >
                        {q.status === "pricing_negotiated" ? "Priced & Agreed" : "Inquiry Review"}
                      </span>
                    </td>

                    {/* Actions */}
                    <td className="py-3 px-4 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => openReviewModal(q)}
                          className="h-7 text-[11px] px-2 text-steel-navy"
                        >
                          <Handshake className="w-3.5 h-3.5 mr-1" />
                          <span>Negotiate</span>
                        </Button>

                        <Link
                          href={`/admin/billing/new?quoteRef=${q.quotation_number}&rate=${q.agreedPrice || q.standardPrice}`}
                        >
                          <Button
                            type="button"
                            size="sm"
                            className="h-7 text-[11px] px-2 bg-emerald-600 hover:bg-emerald-700 text-white border-none"
                          >
                            <FileText className="w-3 h-3 mr-1" />
                            <span>Bill</span>
                          </Button>
                        </Link>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Negotiation Review Modal */}
      <Modal
        isOpen={reviewModalOpen}
        onClose={() => setReviewModalOpen(false)}
        title={selectedQuote ? `Review Negotiation — ${selectedQuote.quotation_number}` : "Negotiate Price"}
        subtitle={selectedQuote ? `${selectedQuote.customer} • ${selectedQuote.productName}` : ""}
        maxWidth="md"
      >
        {selectedQuote && (
          <form onSubmit={handleSaveNegotiation} className="space-y-4 text-xs">
            {saveSuccess && (
              <div className="p-3 bg-emerald-50 border border-emerald-300 text-emerald-800 rounded flex items-center gap-2 font-bold">
                <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
                <span>Negotiated price saved! Rate is locked under administrator control.</span>
              </div>
            )}

            <div className="p-3 bg-slate-50 border border-slate-200 rounded grid grid-cols-2 gap-3 text-xs">
              <div>
                <span className="text-slate-500 block text-[10px] uppercase font-bold">Standard Catalog Rate</span>
                <span className="font-mono font-bold text-steel-navy text-sm">
                  ₹{selectedQuote.standardPrice.toLocaleString("en-IN")} / {selectedQuote.unit}
                </span>
              </div>

              <div>
                <span className="text-slate-500 block text-[10px] uppercase font-bold">Customer Expected Target</span>
                <span className="font-mono font-bold text-amber-900 text-sm">
                  {selectedQuote.customerExpectedPrice
                    ? `₹${selectedQuote.customerExpectedPrice.toLocaleString("en-IN")} / ${selectedQuote.unit}`
                    : "Not specified"}
                </span>
              </div>
            </div>

            <div className="space-y-1">
              <label className="font-bold text-steel-navy block">
                Final Agreed Unit Rate (₹) <span className="text-red-500">*</span>
              </label>
              <Input
                type="number"
                step="0.01"
                required
                value={negotiatedRateInput}
                onChange={(e) => setNegotiatedRateInput(e.target.value)}
                placeholder="Enter agreed unit price..."
                className="text-base font-bold font-mono"
              />
              <p className="text-[11px] text-slate-500 pt-0.5">
                Admin controls the final rate. The customer&apos;s expected price is an advisory request and does not automatically alter catalog prices.
              </p>
            </div>

            {selectedQuote.notes && (
              <div className="p-2.5 bg-amber-50/60 border border-amber-200 rounded text-[11px] text-amber-950">
                <strong>Customer Inbound Notes:</strong> {selectedQuote.notes}
              </div>
            )}

            <div className="pt-2 flex justify-end gap-2 border-t border-slate-200">
              <Button type="button" variant="outline" size="sm" onClick={() => setReviewModalOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" variant="primary" size="sm" className="bg-steel-navy hover:bg-steel-navy-dark text-white">
                Save &amp; Lock Agreed Rate
              </Button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
}

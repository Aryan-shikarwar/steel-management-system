"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  FileText,
  Plus,
  Search,
  CheckCircle2,
  ArrowRightLeft,
  Printer,
  AlertCircle,
  RefreshCw,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Modal } from "@/components/ui/modal";
import {
  convertQuotationToDraftInvoice,
  createQuotation,
  getQuotations,
  updateQuotationStatusAndNegotiation,
  type QuotationRecord,
} from "@/lib/actions/quotations";
import type { MeasurementUnit, QuotationStatus } from "@/types/database.types";

const STATUS_BADGE: Record<QuotationStatus, "default" | "info" | "copper" | "success" | "danger" | "warning"> = {
  draft: "default",
  submitted: "info",
  priced: "copper",
  sent_to_customer: "info",
  accepted: "success",
  converted_to_invoice: "success",
  rejected: "danger",
  expired: "warning",
};

export default function QuotationsPage() {
  const [quotations, setQuotations] = useState<QuotationRecord[]>([]);
  const [isConfigured, setIsConfigured] = useState(true);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");

  // Create modal
  const [createOpen, setCreateOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [prospectName, setProspectName] = useState("");
  const [prospectPhone, setProspectPhone] = useState("");
  const [companyName, setCompanyName] = useState("");
  const [itemName, setItemName] = useState("");
  const [qty, setQty] = useState("1");
  const [unit, setUnit] = useState<MeasurementUnit>("piece");
  const [unitPrice, setUnitPrice] = useState("0");
  const [taxRate, setTaxRate] = useState("18");
  const [notes, setNotes] = useState("");

  // Negotiate / approve modal
  const [selected, setSelected] = useState<QuotationRecord | null>(null);
  const [negStatus, setNegStatus] = useState<QuotationStatus>("priced");
  const [agreedTotal, setAgreedTotal] = useState("");
  const [negNote, setNegNote] = useState("");

  const loadData = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await getQuotations(statusFilter, search);
      setQuotations(res.quotations);
      setIsConfigured(res.isConfigured);
      if (res.error) setError(res.error);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load quotations.");
    } finally {
      setLoading(false);
    }
  }, [statusFilter, search]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError("");
    setNotice("");
    const res = await createQuotation({
      prospectName,
      prospectPhone,
      companyName,
      notes,
      items: [
        {
          customItemName: itemName,
          quantity: Number(qty),
          unit,
          unitPrice: Number(unitPrice),
          taxRate: Number(taxRate),
        },
      ],
    });
    setSaving(false);
    if (!res.success) {
      setError(res.error || "Failed to create quotation.");
      return;
    }
    setNotice(`Quotation ${res.quotationNumber} created.`);
    setCreateOpen(false);
    setProspectName("");
    setProspectPhone("");
    setCompanyName("");
    setItemName("");
    setQty("1");
    setUnitPrice("0");
    setNotes("");
    loadData();
  };

  const handleUpdateNegotiation = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selected) return;
    setSaving(true);
    setError("");
    setNotice("");
    const res = await updateQuotationStatusAndNegotiation({
      quotationId: selected.id,
      status: negStatus,
      agreedTotal: agreedTotal.trim() ? Number(agreedTotal) : null,
      notes: negNote,
    });
    setSaving(false);
    if (!res.success) {
      setError(res.error || "Failed to update quotation.");
      return;
    }
    setNotice(`Quotation ${selected.quotation_number} updated to ${negStatus}.`);
    setSelected(null);
    setNegNote("");
    loadData();
  };

  const handleConvert = async (q: QuotationRecord) => {
    setError("");
    setNotice("");
    const res = await convertQuotationToDraftInvoice(q.id);
    if (!res.success) {
      setError(res.error || "Could not convert quotation to invoice.");
      return;
    }
    setNotice(`Converted to draft invoice ${res.invoiceNumber}.`);
    loadData();
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-mist-border dark:border-graphite-700 pb-5">
        <div>
          <h2 className="font-heading text-2xl font-extrabold text-graphite dark:text-white flex items-center gap-2">
            <FileText className="w-6 h-6 text-copper-dark dark:text-copper-light" />
            <span>Quotations &amp; Enquiries</span>
          </h2>
          <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">
            Live database enquiries, negotiated pricing versions, approvals, and draft invoice conversion.
          </p>
        </div>

        <div className="flex flex-wrap gap-2 print:hidden">
          <Button variant="outline" size="sm" onClick={loadData} isLoading={loading}>
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Refresh</span>
          </Button>
          <Button variant="outline" size="sm" onClick={() => window.print()}>
            <Printer className="w-3.5 h-3.5" />
            <span>Print PDF</span>
          </Button>
          <Button variant="copper" size="sm" onClick={() => setCreateOpen(true)}>
            <Plus className="w-3.5 h-3.5" />
            <span>New Quotation</span>
          </Button>
        </div>
      </div>

      {!isConfigured && (
        <div className="p-4 bg-amber-50 border border-amber-300 rounded-sm text-xs text-amber-950 flex items-center gap-2.5">
          <AlertCircle className="w-4 h-4 text-amber-700 flex-shrink-0" />
          <span>Supabase is not configured. Connect database credentials to persist and manage live quotations.</span>
        </div>
      )}

      {error && (
        <div className="p-3 bg-red-50 border border-red-200 text-red-800 rounded-sm text-xs font-medium flex items-center gap-2">
          <AlertCircle className="w-4 h-4 flex-shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {notice && (
        <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-900 rounded-sm text-xs font-medium flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
          <span>{notice}</span>
        </div>
      )}

      <div className="flex flex-col sm:flex-row gap-3 print:hidden">
        <div className="relative flex-1 max-w-sm">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search quote #, prospect, phone..."
            aria-label="Search quotations"
            className="w-full h-10 pl-9 pr-3 bg-white dark:bg-graphite-900 border border-mist-border dark:border-graphite-700 rounded-sm text-xs"
          />
        </div>
        <select
          aria-label="Filter quotation status"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="h-10 px-3 bg-white dark:bg-graphite-900 border border-mist-border dark:border-graphite-700 rounded-sm text-xs"
        >
          <option value="all">All Statuses</option>
          <option value="draft">Draft</option>
          <option value="submitted">Submitted</option>
          <option value="priced">Priced</option>
          <option value="sent_to_customer">Sent</option>
          <option value="accepted">Accepted</option>
          <option value="converted_to_invoice">Converted</option>
          <option value="rejected">Rejected</option>
        </select>
      </div>

      <div className="bg-white dark:bg-graphite-900 border border-mist-border dark:border-graphite-700 rounded-sm overflow-x-auto">
        <table className="w-full text-left border-collapse text-xs">
          <thead>
            <tr className="bg-mist-soft dark:bg-graphite-950 border-b border-mist-border dark:border-graphite-700 text-[10px] font-bold uppercase tracking-wider text-steelblue dark:text-slate-400">
              <th className="px-4 py-3">Quote #</th>
              <th className="px-4 py-3">Prospect / Company</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3 text-right">Total</th>
              <th className="px-4 py-3 text-right">Agreed</th>
              <th className="px-4 py-3 text-right print:hidden">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-mist-border dark:divide-graphite-800">
            {loading ? (
              <tr>
                <td colSpan={6} className="px-4 py-10 text-center text-slate-500">Loading quotations...</td>
              </tr>
            ) : quotations.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-4 py-10 text-center text-slate-500">
                  No quotations found in the database. Create a new quotation to begin.
                </td>
              </tr>
            ) : (
              quotations.map((q) => (
                <tr key={q.id} className="hover:bg-mist-soft/60 dark:hover:bg-graphite-800/50">
                  <td className="px-4 py-3 font-mono font-bold text-graphite dark:text-white">{q.quotation_number}</td>
                  <td className="px-4 py-3">
                    <p className="font-semibold text-graphite dark:text-mist">{q.prospect_name}</p>
                    <p className="text-[11px] text-slate-500 font-mono">{q.company_name || q.prospect_phone}</p>
                  </td>
                  <td className="px-4 py-3">
                    <Badge variant={STATUS_BADGE[q.status] || "default"}>
                      {q.status.replace(/_/g, " ")}
                    </Badge>
                  </td>
                  <td className="px-4 py-3 text-right font-mono tabular-nums">
                    ₹{q.total_amount.toLocaleString("en-IN", { minimumFractionDigits: 2 })}
                  </td>
                  <td className="px-4 py-3 text-right font-mono tabular-nums">
                    {q.agreed_total !== null
                      ? `₹${q.agreed_total.toLocaleString("en-IN", { minimumFractionDigits: 2 })}`
                      : "—"}
                  </td>
                  <td className="px-4 py-3 text-right print:hidden">
                    <div className="inline-flex items-center gap-2">
                      {q.status !== "converted_to_invoice" && (
                        <>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => {
                              setSelected(q);
                              setNegStatus(q.status);
                              setAgreedTotal(q.agreed_total !== null ? String(q.agreed_total) : "");
                            }}
                          >
                            Negotiate
                          </Button>
                          <Button variant="copper" size="sm" onClick={() => handleConvert(q)}>
                            <ArrowRightLeft className="w-3 h-3" />
                            <span>Convert</span>
                          </Button>
                        </>
                      )}
                      {q.status === "converted_to_invoice" && (
                        <Link href="/admin/billing" className="text-xs font-semibold text-copper-dark hover:underline">
                          View Billing →
                        </Link>
                      )}
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <Modal isOpen={createOpen} onClose={() => setCreateOpen(false)} title="Create Quotation" subtitle="Persist a formal quote directly to PostgreSQL">
        <form onSubmit={handleCreate} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input label="Prospect Name" required value={prospectName} onChange={(e) => setProspectName(e.target.value)} />
            <Input label="Phone Number" required value={prospectPhone} onChange={(e) => setProspectPhone(e.target.value)} />
          </div>
          <Input label="Company Name" value={companyName} onChange={(e) => setCompanyName(e.target.value)} />
          <Input label="Line Item Description" required value={itemName} onChange={(e) => setItemName(e.target.value)} placeholder="e.g. MS Equal Angle 50×50×6" />
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <Input label="Quantity" type="number" step="any" min="0.001" required value={qty} onChange={(e) => setQty(e.target.value)} />
            <Select
              label="Unit"
              value={unit}
              onChange={(e) => setUnit(e.target.value as MeasurementUnit)}
              options={[
                { label: "Piece", value: "piece" },
                { label: "Bundle", value: "bundle" },
                { label: "Meter", value: "meter" },
                { label: "Kg", value: "kg" },
                { label: "Tonne", value: "tonne" },
              ]}
            />
            <Input label="Unit Price (₹)" type="number" step="0.01" min="0" required value={unitPrice} onChange={(e) => setUnitPrice(e.target.value)} />
            <Input label="GST %" type="number" step="0.1" min="0" max="100" required value={taxRate} onChange={(e) => setTaxRate(e.target.value)} />
          </div>
          <Textarea label="Terms / Notes" value={notes} onChange={(e) => setNotes(e.target.value)} />
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setCreateOpen(false)}>Cancel</Button>
            <Button type="submit" variant="copper" isLoading={saving}>Save Quotation</Button>
          </div>
        </form>
      </Modal>

      <Modal
        isOpen={Boolean(selected)}
        onClose={() => setSelected(null)}
        title={`Update ${selected?.quotation_number || ""}`}
        subtitle="Record negotiated total, revision notes, and approval status"
      >
        <form onSubmit={handleUpdateNegotiation} className="space-y-4">
          <Select
            label="Quotation Status"
            value={negStatus}
            onChange={(e) => setNegStatus(e.target.value as QuotationStatus)}
            options={[
              { label: "Draft", value: "draft" },
              { label: "Priced", value: "priced" },
              { label: "Sent to Customer", value: "sent_to_customer" },
              { label: "Accepted / Approved", value: "accepted" },
              { label: "Rejected", value: "rejected" },
            ]}
          />
          <Input
            label="Agreed Subtotal Before Tax (₹)"
            type="number"
            step="0.01"
            min="0"
            value={agreedTotal}
            onChange={(e) => setAgreedTotal(e.target.value)}
            placeholder="Optional — role discount limits enforced server-side"
          />
          <Textarea label="Revision / Negotiation Note" value={negNote} onChange={(e) => setNegNote(e.target.value)} />
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setSelected(null)}>Cancel</Button>
            <Button type="submit" variant="copper" isLoading={saving}>Save Revision</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

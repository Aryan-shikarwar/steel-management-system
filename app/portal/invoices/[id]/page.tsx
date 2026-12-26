"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft, Printer, ShieldAlert } from "lucide-react";
import { getPortalInvoiceById } from "@/lib/actions/customer-portal";
import { Button } from "@/components/ui/button";

export default function PortalInvoicePrintPage() {
  const params = useParams();
  const id = String(params?.id || "");
  const [data, setData] = useState<Awaited<ReturnType<typeof getPortalInvoiceById>>>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getPortalInvoiceById(id)
      .then((res) => setData(res))
      .catch(() => setData(null))
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) return <div className="p-12 text-center text-xs text-slate-500">Loading invoice…</div>;

  if (!data) {
    return (
      <div className="min-h-screen bg-mist flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-white border border-mist-border rounded-sm p-6 text-center space-y-3">
          <ShieldAlert className="w-8 h-8 text-red-600 mx-auto" />
          <h1 className="font-heading text-base font-bold">Invoice Not Found or Access Denied</h1>
          <p className="text-xs text-slate-600">You can only view issued tax invoices belonging to your authenticated customer account.</p>
          <Link href="/portal"><Button variant="primary" size="sm">Return to Portal</Button></Link>
        </div>
      </div>
    );
  }

  const inv = data.invoice;
  const items = inv.invoice_items || [];

  return (
    <div className="min-h-screen surface-brushed-steel py-8 px-4 print:bg-white print:p-0">
      <div className="max-w-3xl mx-auto space-y-4">
        <div className="flex items-center justify-between print:hidden">
          <Link href="/portal" className="inline-flex items-center gap-1.5 text-xs font-semibold text-steel hover:text-ink transition-colors">
            <ArrowLeft className="w-3.5 h-3.5" /> Back to Portal
          </Link>
          <Button size="sm" variant="primary" onClick={() => window.print()}>
            <Printer className="w-3.5 h-3.5 mr-1.5" /> Print / Save PDF
          </Button>
        </div>

        <div className="bg-white border border-silver rounded-sm shadow-elevation-2 p-8 space-y-6 print:border-0 print:shadow-none">
          <div className="flex justify-between border-b border-mist-border pb-4">
            <div>
              <h1 className="font-heading text-xl font-extrabold text-graphite">TAX INVOICE</h1>
              <p className="font-mono text-xs text-slate-600 mt-1">{String(inv.invoice_number)}</p>
            </div>
            <div className="text-right text-xs font-mono">
              <p>Date: {inv.issue_date}</p>
              <p>Status: {inv.status.toUpperCase()}</p>
            </div>
          </div>

          <div className="text-xs">
            <p className="font-mono text-[10px] uppercase text-slate-500">Billed To</p>
            <p className="font-bold text-graphite mt-0.5">{data.customer.companyName}</p>
            <p className="text-slate-600">{data.customer.email}</p>
          </div>

          <table className="w-full text-xs border-collapse">
            <thead className="bg-mist-soft font-mono text-[10px] uppercase text-slate-500 text-left">
              <tr>
                <th className="px-3 py-2 border border-mist-border">Description</th>
                <th className="px-3 py-2 border border-mist-border text-right">Qty</th>
                <th className="px-3 py-2 border border-mist-border text-right">Rate</th>
                <th className="px-3 py-2 border border-mist-border text-right">Total</th>
              </tr>
            </thead>
            <tbody>
              {items.map((it, i) => (
                <tr key={i}>
                  <td className="px-3 py-2 border border-mist-border">{String(it.description || "Steel Item")}</td>
                  <td className="px-3 py-2 border border-mist-border text-right font-mono">{Number(it.quantity || 0)}</td>
                  <td className="px-3 py-2 border border-mist-border text-right font-mono">₹{Number(it.unit_price || 0).toLocaleString("en-IN")}</td>
                  <td className="px-3 py-2 border border-mist-border text-right font-mono">₹{Number(it.total_price || 0).toLocaleString("en-IN")}</td>
                </tr>
              ))}
            </tbody>
          </table>

          <div className="flex justify-end">
            <div className="w-64 space-y-1 text-xs font-mono">
              <div className="flex justify-between"><span>Total:</span><strong>₹{Number(inv.total_amount || 0).toLocaleString("en-IN")}</strong></div>
              <div className="flex justify-between"><span>Paid:</span><span>₹{Number(inv.paid_amount || 0).toLocaleString("en-IN")}</span></div>
              <div className="flex justify-between border-t border-mist-border pt-1"><span>Balance Due:</span><strong className="text-copper-dark">₹{Number(inv.balance_amount || 0).toLocaleString("en-IN")}</strong></div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

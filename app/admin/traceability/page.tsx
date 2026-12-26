"use client";

import React, { useEffect, useState } from "react";
import { QrCode, FileCheck2, Search, ShieldCheck, AlertCircle, Printer } from "lucide-react";
import {
  getMillTestCertificates,
  getSteelBatches,
  lookupInventoryByScanCode,
  verifyMillTestCertificate,
  type MillTestCertificateRecord,
  type SteelBatchRecord,
} from "@/lib/actions/traceability";
import { encodeSteelQrPayload, generateCode39Svg } from "@/lib/inventory/barcode";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";

export default function TraceabilityPage() {
  const [batches, setBatches] = useState<SteelBatchRecord[]>([]);
  const [certs, setCerts] = useState<MillTestCertificateRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [scanInput, setScanInput] = useState("");
  const [scanResult, setScanResult] = useState<string | null>(null);
  const [barcodeValue, setBarcodeValue] = useState("SC-B-SHS-50X50");
  const [feedback, setFeedback] = useState<{ tone: "ok" | "err"; text: string } | null>(null);
  const [tab, setTab] = useState<"batches" | "mtc" | "scanner">("batches");

  const load = async () => {
    setLoading(true);
    try {
      const [b, c] = await Promise.all([getSteelBatches(), getMillTestCertificates()]);
      setBatches(b);
      setCerts(c);
    } catch (err) {
      setFeedback({ tone: "err", text: err instanceof Error ? err.message : "Failed to load traceability data." });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleScanLookup = async (e: React.FormEvent) => {
    e.preventDefault();
    setScanResult(null);
    setFeedback(null);
    const res = await lookupInventoryByScanCode(scanInput);
    if (!res.success) {
      setFeedback({ tone: "err", text: res.error || "Scan failed." });
      return;
    }
    const label = res.variant
      ? `Matched SKU ${res.variant.sku} (${res.variant.product_name}) — Stock: ${res.variant.current_stock} ${res.variant.unit}`
      : `Parsed ${res.parsed?.mode === "qr_structured" ? "QR Payload" : "Raw Code"} "${res.parsed?.sku || res.parsed?.raw}" (${res.batches?.length || 0} matching batch records)`;
    setScanResult(label);
    if (res.parsed?.sku) setBarcodeValue(res.parsed.sku);
  };

  const handleVerifyMtc = async (id: string, decision: "verified" | "rejected") => {
    const res = await verifyMillTestCertificate({ id, decision, notes: `Reviewed in admin portal (${decision})` });
    if (res.success) {
      setFeedback({ tone: "ok", text: `MTC marked ${decision}.` });
      load();
    } else {
      setFeedback({ tone: "err", text: res.error || "Verification failed." });
    }
  };

  let barcodeSvg = "";
  let qrPreview = "";
  try {
    barcodeSvg = generateCode39Svg(barcodeValue || "STEELCORE");
    qrPreview = encodeSteelQrPayload({ sku: barcodeValue || "STEELCORE", heatNumber: batches[0]?.heat_number });
  } catch {
    barcodeSvg = "";
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-copper-dark dark:text-copper-light font-semibold">
            Quality & Traceability
          </p>
          <h1 className="font-heading text-2xl font-extrabold text-graphite dark:text-white tracking-tight mt-1">
            Heat Numbers, Mill Test Certificates &amp; Barcodes
          </h1>
        </div>
        <div className="flex gap-2">
          {(["batches", "mtc", "scanner"] as const).map((t) => (
            <Button
              key={t}
              size="sm"
              variant={tab === t ? "primary" : "outline"}
              onClick={() => setTab(t)}
            >
              {t === "batches" ? "Heat Batches" : t === "mtc" ? "Mill Test Certs" : "Barcode & QR"}
            </Button>
          ))}
        </div>
      </div>

      {feedback && (
        <div
          className={`px-4 py-3 rounded-sm border text-xs flex items-center gap-2 ${
            feedback.tone === "ok"
              ? "bg-emerald-50 border-emerald-200 text-emerald-800 dark:bg-emerald-950/30 dark:border-emerald-800 dark:text-emerald-300"
              : "bg-red-50 border-red-200 text-red-800 dark:bg-red-950/30 dark:border-red-800 dark:text-red-300"
          }`}
        >
          {feedback.tone === "ok" ? <ShieldCheck className="w-4 h-4" /> : <AlertCircle className="w-4 h-4" />}
          <span>{feedback.text}</span>
        </div>
      )}

      {tab === "scanner" && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <form
            onSubmit={handleScanLookup}
            className="bg-white dark:bg-graphite-900 border border-mist-border dark:border-graphite-700 rounded-sm p-5 space-y-4"
          >
            <div className="flex items-center gap-2">
              <QrCode className="w-4 h-4 text-copper" />
              <h2 className="font-heading text-sm font-bold text-graphite dark:text-white">
                Barcode / QR Scanner Lookup
              </h2>
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-400">
              Scan with a USB HID scanner or enter a SKU, Heat Number, or structured{" "}
              <code className="font-mono text-[11px]">SC1|SKU=...|HEAT=...</code> payload.
            </p>
            <div className="flex gap-2">
              <Input
                value={scanInput}
                onChange={(e) => setScanInput(e.target.value)}
                placeholder="Scan or type SKU / Heat # / SC1|..."
              />
              <Button type="submit">
                <Search className="w-4 h-4 mr-1.5" /> Lookup
              </Button>
            </div>
            {scanResult && (
              <div className="p-3 bg-mist-soft dark:bg-graphite-800 border border-mist-border dark:border-graphite-700 rounded-sm text-xs font-mono text-graphite dark:text-mist">
                {scanResult}
              </div>
            )}
          </form>

          <div className="bg-white dark:bg-graphite-900 border border-mist-border dark:border-graphite-700 rounded-sm p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-heading text-sm font-bold text-graphite dark:text-white">
                Printable Code-39 Tag Generator
              </h2>
              <Button size="sm" variant="outline" onClick={() => window.print()}>
                <Printer className="w-3.5 h-3.5 mr-1.5" /> Print Label
              </Button>
            </div>
            <Input
              value={barcodeValue}
              onChange={(e) => setBarcodeValue(e.target.value)}
              placeholder="e.g., SC-B-SHS-50X50"
            />
            {barcodeSvg && (
              <div className="border border-mist-border p-4 bg-white flex justify-center overflow-x-auto">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={`data:image/svg+xml;charset=utf-8,${encodeURIComponent(barcodeSvg)}`}
                  alt={`Code-39 barcode for ${barcodeValue}`}
                  className="max-w-full h-auto"
                />
              </div>
            )}
            {qrPreview && (
              <p className="font-mono text-[10px] text-slate-500 break-all">
                QR Payload: {qrPreview}
              </p>
            )}
          </div>
        </div>
      )}

      {tab === "batches" && (
        <div className="bg-white dark:bg-graphite-900 border border-mist-border dark:border-graphite-700 rounded-sm overflow-x-auto">
          <table className="w-full text-xs">
            <thead className="bg-mist-soft dark:bg-graphite-800 border-b border-mist-border dark:border-graphite-700 text-left font-mono text-[10px] uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-4 py-3">Batch Code</th>
                <th className="px-4 py-3">Heat Number</th>
                <th className="px-4 py-3">SKU / Mill</th>
                <th className="px-4 py-3">Grade</th>
                <th className="px-4 py-3 text-right">Remaining (kg)</th>
                <th className="px-4 py-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-mist-border dark:divide-graphite-700">
              {loading ? (
                <tr><td colSpan={6} className="px-4 py-8 text-center text-slate-500">Loading steel batches…</td></tr>
              ) : batches.length === 0 ? (
                <tr><td colSpan={6} className="px-4 py-8 text-center text-slate-500">No steel batches recorded yet. Register heat lots after applying migration 015.</td></tr>
              ) : (
                batches.map((b) => (
                  <tr key={b.id} className="hover:bg-mist-soft/60 dark:hover:bg-graphite-800/60">
                    <td className="px-4 py-3 font-mono font-semibold">{b.batch_code}</td>
                    <td className="px-4 py-3 font-mono text-copper-dark dark:text-copper-light">{b.heat_number}</td>
                    <td className="px-4 py-3">
                      <div className="font-semibold">{b.variant_sku || b.product_name || "—"}</div>
                      <div className="text-[11px] text-slate-500">{b.mill_name}</div>
                    </td>
                    <td className="px-4 py-3">{b.material_grade}</td>
                    <td className="px-4 py-3 text-right font-mono">{b.remaining_weight_kg.toLocaleString("en-IN")}</td>
                    <td className="px-4 py-3"><Badge variant={b.status === "approved" ? "success" : "warning"}>{b.status}</Badge></td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}

      {tab === "mtc" && (
        <div className="bg-white dark:bg-graphite-900 border border-mist-border dark:border-graphite-700 rounded-sm overflow-x-auto">
          <table className="w-full text-xs">
            <thead className="bg-mist-soft dark:bg-graphite-800 border-b border-mist-border dark:border-graphite-700 text-left font-mono text-[10px] uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-4 py-3">Certificate #</th>
                <th className="px-4 py-3">Heat #</th>
                <th className="px-4 py-3">Mill & Standard</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-mist-border dark:divide-graphite-700">
              {loading ? (
                <tr><td colSpan={5} className="px-4 py-8 text-center text-slate-500">Loading Mill Test Certificates…</td></tr>
              ) : certs.length === 0 ? (
                <tr><td colSpan={5} className="px-4 py-8 text-center text-slate-500">No Mill Test Certificates uploaded yet.</td></tr>
              ) : (
                certs.map((c) => (
                  <tr key={c.id}>
                    <td className="px-4 py-3 font-mono font-semibold">{c.certificate_number}</td>
                    <td className="px-4 py-3 font-mono">{c.heat_number}</td>
                    <td className="px-4 py-3">{c.mill_name} · <span className="text-slate-500">{c.standard_spec}</span></td>
                    <td className="px-4 py-3">
                      <Badge variant={c.verification_status === "verified" ? "success" : c.verification_status === "rejected" ? "danger" : "warning"}>
                        {c.verification_status}
                      </Badge>
                    </td>
                    <td className="px-4 py-3 text-right space-x-2">
                      {c.verification_status === "pending" && (
                        <>
                          <Button size="sm" onClick={() => handleVerifyMtc(c.id, "verified")}>
                            <FileCheck2 className="w-3.5 h-3.5 mr-1" /> Verify
                          </Button>
                          <Button size="sm" variant="outline" onClick={() => handleVerifyMtc(c.id, "rejected")}>
                            Reject
                          </Button>
                        </>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

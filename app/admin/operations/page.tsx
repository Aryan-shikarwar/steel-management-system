"use client";

import React, { useEffect, useState } from "react";
import { Scissors, Scale, FileSpreadsheet, KanbanSquare, Clock, ShieldCheck, AlertCircle, Download, Upload } from "lucide-react";
import {
  approveCuttingPlan,
  awardSupplierQuote,
  createCuttingPlan,
  getCuttingPlans,
  getFulfilmentBoardOrders,
  getInventoryAgingReport,
  getPurchaseRfqsWithQuotes,
  getQualityInspections,
  getWeighbridgeTickets,
  transitionOrderFulfilmentState,
} from "@/lib/actions/operations";
import {
  FULFILMENT_STATES,
  getNextAllowedStates,
  type FulfilmentState,
} from "@/lib/operations/fulfilment";
import {
  parseCutListCsv,
  type CuttingAlgorithmName,
  type CuttingOptimizationResult,
} from "@/lib/operations/cutting-optimizer";
import {
  reconcileThreeWayWeighment,
  type ThreeWayReconciliationResult,
  type WeighmentUnit,
} from "@/lib/operations/weighbridge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";

type Tab = "cutting" | "weighbridge" | "rfq" | "fulfilment" | "aging" | "quality";

export default function OperationsSuitePage() {
  const [tab, setTab] = useState<Tab>("cutting");
  const [feedback, setFeedback] = useState<{ tone: "ok" | "err"; text: string } | null>(null);

  // Cutting Optimization state
  const [profile, setProfile] = useState("ISMC 100 Channel");
  const [materialGrade, setMaterialGrade] = useState("IS 2062 E250");
  const [stockLengthsStr, setStockLengthsStr] = useState("6000, 12000");
  const [cutsStr, setCutsStr] = useState("2400x4, 1800x6, 1150x5");
  const [kerfMm, setKerfMm] = useState("3");
  const [toleranceMm, setToleranceMm] = useState("1");
  const [minRemnant, setMinRemnant] = useState("500");
  const [costPerMeter, setCostPerMeter] = useState("");
  const [cutPreview, setCutPreview] = useState<CuttingOptimizationResult | null>(null);
  const [selectedAlg, setSelectedAlg] = useState<CuttingAlgorithmName | null>(null);
  const [savedPlans, setSavedPlans] = useState<Array<Record<string, unknown>>>([]);

  // Weighbridge live reconciliation calculator state
  const [wbDirection, setWbDirection] = useState<"inward" | "outward">("inward");
  const [wbUnit, setWbUnit] = useState<WeighmentUnit>("kg");
  const [wbGross, setWbGross] = useState("");
  const [wbTare, setWbTare] = useState("");
  const [wbExpected, setWbExpected] = useState("");
  const [wbInvoice, setWbInvoice] = useState("");
  const [wbTol, setWbTol] = useState("1.5");
  const [wbPreview, setWbPreview] = useState<ThreeWayReconciliationResult | null>(null);

  // Fulfilment Command Centre view state
  const [fulfilmentFilter, setFulfilmentFilter] = useState<FulfilmentState | "ALL">("ALL");
  const [fulfilmentView, setFulfilmentView] = useState<"table" | "board">("table");

  // Other tabs data
  const [tickets, setTickets] = useState<Array<Record<string, unknown>>>([]);
  const [rfqs, setRfqs] = useState<Array<Record<string, unknown>>>([]);
  const [orders, setOrders] = useState<Array<Record<string, unknown>>>([]);
  const [aging, setAging] = useState<Awaited<ReturnType<typeof getInventoryAgingReport>> | null>(null);
  const [inspections, setInspections] = useState<Array<Record<string, unknown>>>([]);

  const refresh = async () => {
    const [p, t, r, o, a, q] = await Promise.allSettled([
      getCuttingPlans(),
      getWeighbridgeTickets(),
      getPurchaseRfqsWithQuotes(),
      getFulfilmentBoardOrders(),
      getInventoryAgingReport(),
      getQualityInspections(),
    ]);
    if (p.status === "fulfilled") setSavedPlans(p.value);
    if (t.status === "fulfilled") setTickets(t.value);
    if (r.status === "fulfilled") setRfqs(r.value);
    if (o.status === "fulfilled") setOrders(o.value);
    if (a.status === "fulfilled") setAging(a.value);
    if (q.status === "fulfilled") setInspections(q.value);
  };

  useEffect(() => {
    refresh();
  }, []);

  const runCuttingOpt = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    const stockLengths = stockLengthsStr
      .split(",")
      .map((s) => Number(s.trim()))
      .filter((n) => n > 0)
      .map((lengthMm) => ({ lengthMm }));

    const cutRequirements = cutsStr
      .split(",")
      .map((tok) => tok.trim())
      .map((tok) => {
        const [len, qty] = tok.toLowerCase().split("x");
        return { lengthMm: Number(len), quantity: Number(qty || 1) };
      })
      .filter((c) => c.lengthMm > 0 && c.quantity > 0);

    const parsedCost = costPerMeter.trim() ? Number(costPerMeter) : undefined;
    const res = await createCuttingPlan({
      materialProfile: profile,
      materialGrade: materialGrade.trim() || undefined,
      stockLengths,
      cutRequirements,
      kerfMm: Number(kerfMm) || 0,
      toleranceMm: Number(toleranceMm) || 0,
      minReusableRemnantMm: Number(minRemnant) || 0,
      costPerMeterPaise:
        parsedCost !== undefined && Number.isFinite(parsedCost) && parsedCost >= 0
          ? Math.round(parsedCost * 100)
          : undefined,
    });
    if (!res.success) {
      setFeedback({ tone: "err", text: res.error || "Optimization failed." });
      return;
    }
    if (res.plan) {
      setCutPreview(res.plan);
      setSelectedAlg(res.plan.selectedAlgorithm);
    }
    setFeedback({
      tone: "ok",
      text: res.persisted
        ? `Saved cutting plan ${res.planNumber} (pending approval — no stock deducted or reserved).`
        : "Computed live cutting optimization preview (database unconfigured — no stock modified).",
    });
    refresh();
  };

  const handleUploadCutCsv = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = parseCutListCsv(text);
      setCutsStr(parsed.map((c) => `${c.lengthMm}x${c.quantity}`).join(", "));
      setFeedback({ tone: "ok", text: `Loaded ${parsed.length} cut rows from ${file.name}.` });
    } catch (err) {
      setFeedback({ tone: "err", text: err instanceof Error ? err.message : "Failed to parse CSV." });
    } finally {
      e.target.value = "";
    }
  };

  const exportCuttingSheetCsv = () => {
    if (!cutPreview) return;
    const activeAlg =
      cutPreview.comparison.find((c) => c.algorithm === selectedAlg) ||
      cutPreview.comparison[0];
    const safeCell = (v: string | number) => {
      const s = String(v ?? "");
      const guarded = /^[=+\-@\t\r]/.test(s) ? `'${s}` : s;
      return `"${guarded.replace(/"/g, '""')}"`;
    };
    const header = ["Pattern", "Repeat", "Stock Length (mm)", "Cuts (mm)", "Kerf Loss (mm)", "Reusable Offcut (mm)", "Scrap (mm)"];
    const rows = activeAlg.patterns.map((p, i) =>
      [i + 1, p.repeatCount, p.stockLengthMm, p.cutsMm.join(" + "), p.kerfLossMm, p.reusableRemnantMm, p.scrapMm]
        .map(safeCell)
        .join(",")
    );
    const csv = [header.join(","), ...rows].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `steelcore-cutting-sheet-${activeAlg.algorithm.toLowerCase()}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const tabs: Array<{ key: Tab; label: string; icon: React.ComponentType<{ className?: string }> }> = [
    { key: "cutting", label: "Cutting Optimization", icon: Scissors },
    { key: "weighbridge", label: "Weighbridge", icon: Scale },
    { key: "rfq", label: "Supplier RFQs", icon: FileSpreadsheet },
    { key: "fulfilment", label: "Fulfilment Board", icon: KanbanSquare },
    { key: "aging", label: "Inventory Aging", icon: Clock },
    { key: "quality", label: "Quality Inspection", icon: ShieldCheck },
  ];

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      <div className="border-b border-basalt pb-4">
        <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-oxide-dark">
          Steel Distribution Operations
        </p>
        <h2 className="font-heading text-3xl font-bold uppercase text-basalt dark:text-mineral-surface mt-1">
          Advanced Operations Suite
        </h2>
      </div>

      <div className="flex flex-wrap gap-1.5">
        {tabs.map((t) => {
          const Icon = t.icon;
          return (
            <Button key={t.key} size="sm" variant={tab === t.key ? "primary" : "outline"} onClick={() => setTab(t.key)}>
              <Icon className="w-3.5 h-3.5" />
              <span>{t.label}</span>
            </Button>
          );
        })}
      </div>

      {feedback && (
        <div className={`px-4 py-3 border text-xs flex items-center gap-2 ${feedback.tone === "ok" ? "bg-pine-soft border-pine/40 text-pine-dark" : "bg-[#F7E6E4] border-[#C98A84] text-[#7D241C]"}`}>
          {feedback.tone === "ok" ? <ShieldCheck className="w-4 h-4" /> : <AlertCircle className="w-4 h-4" />}
          <span>{feedback.text}</span>
        </div>
      )}

      {tab === "cutting" && (
        <div className="space-y-6">
          <form onSubmit={runCuttingOpt} className="bg-mineral-surface border border-mineral-border p-5 space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-4 gap-3">
              <Input label="Material Profile" value={profile} onChange={(e) => setProfile(e.target.value)} />
              <Input label="Material Grade" value={materialGrade} onChange={(e) => setMaterialGrade(e.target.value)} placeholder="IS 2062 E250" />
              <Input label="Stock Lengths (mm, comma sep)" value={stockLengthsStr} onChange={(e) => setStockLengthsStr(e.target.value)} />
              <Input label="Required Cuts (LxQty mm)" value={cutsStr} onChange={(e) => setCutsStr(e.target.value)} placeholder="2400x4, 1800x6" />
              <Input label="Kerf (mm)" type="number" step="0.25" value={kerfMm} onChange={(e) => setKerfMm(e.target.value)} />
              <Input label="Tolerance (mm)" type="number" step="0.5" value={toleranceMm} onChange={(e) => setToleranceMm(e.target.value)} />
              <Input label="Min Reusable Remnant (mm)" type="number" value={minRemnant} onChange={(e) => setMinRemnant(e.target.value)} />
              <Input label="Cost per Metre (₹, opt.)" type="number" step="1" value={costPerMeter} onChange={(e) => setCostPerMeter(e.target.value)} placeholder="e.g. 520" />
            </div>
            <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-mineral-border">
              <label className="inline-flex items-center gap-1.5 h-9 px-3 border border-mineral-border-strong bg-mineral text-xs font-medium text-ink rounded-sm cursor-pointer hover:border-ink">
                <Upload className="w-3.5 h-3.5" />
                <span>Upload Cut-List CSV</span>
                <input type="file" accept=".csv,.txt" className="hidden" onChange={handleUploadCutCsv} />
              </label>
              <Button type="submit" variant="primary">Run Optimization</Button>
            </div>
          </form>

          {cutPreview && (() => {
            const activeAlg =
              cutPreview.comparison.find((c) => c.algorithm === selectedAlg) ||
              cutPreview.comparison[0];
            return (
              <div className="bg-mineral-surface border border-basalt p-5 space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-mineral-border pb-3">
                  <div>
                    <span className="font-heading text-lg font-bold uppercase block">
                      Viewing Plan: {activeAlg.algorithm}
                    </span>
                    <span className="font-mono text-[10px] text-slag">
                      {cutPreview.materialProfile}
                      {cutPreview.materialGrade ? ` · ${cutPreview.materialGrade}` : ""} · Kerf {cutPreview.kerfMm} mm · Tol ±{cutPreview.toleranceMm} mm
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant="success">{activeAlg.materialUtilizationPercent}% Util · {activeAlg.barsRequired} Bars</Badge>
                    <Button size="sm" variant="outline" onClick={exportCuttingSheetCsv}>
                      <Download className="w-3.5 h-3.5" />
                      <span>Export Cutting Sheet</span>
                    </Button>
                  </div>
                </div>

                <p className="text-[11px] text-slag bg-mineral border border-concrete px-3 py-2">
                  {cutPreview.optimalityDisclaimer}
                </p>

                <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3 font-mono text-xs">
                  <div className="p-3 bg-mineral border border-mineral-border"><span className="text-slag block text-[10px]">Stock Material</span><strong>{activeAlg.totalMaterialMm.toLocaleString("en-IN")} mm</strong></div>
                  <div className="p-3 bg-mineral border border-mineral-border"><span className="text-slag block text-[10px]">Cut Length</span><strong>{activeAlg.totalUsedMm.toLocaleString("en-IN")} mm</strong></div>
                  <div className="p-3 bg-mineral border border-mineral-border"><span className="text-slag block text-[10px]">Kerf Loss</span><strong>{activeAlg.totalKerfLossMm.toLocaleString("en-IN")} mm</strong></div>
                  <div className="p-3 bg-mineral border border-mineral-border"><span className="text-slag block text-[10px]">Reusable Offcuts</span><strong className="text-pine">{activeAlg.totalReusableMm.toLocaleString("en-IN")} mm</strong></div>
                  <div className="p-3 bg-mineral border border-mineral-border"><span className="text-slag block text-[10px]">Scrap / Wastage</span><strong className="text-oxide-dark">{activeAlg.totalScrapMm.toLocaleString("en-IN")} mm ({activeAlg.wastagePercent}%)</strong></div>
                  <div className="p-3 bg-mineral border border-mineral-border"><span className="text-slag block text-[10px]">Est. Material Cost</span><strong>{activeAlg.estimatedCostPaise !== null ? `₹${(activeAlg.estimatedCostPaise / 100).toLocaleString("en-IN", { minimumFractionDigits: 2 })}` : "Not set"}</strong></div>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-xs font-mono border border-mineral-border border-collapse">
                    <thead className="bg-mineral-deep text-left text-[10px] uppercase text-slag">
                      <tr>
                        <th className="p-2 border border-mineral-border">Algorithm (click to inspect)</th>
                        <th className="p-2 border border-mineral-border text-right">Bars</th>
                        <th className="p-2 border border-mineral-border text-right">Kerf (mm)</th>
                        <th className="p-2 border border-mineral-border text-right">Scrap (mm)</th>
                        <th className="p-2 border border-mineral-border text-right">Util. %</th>
                        <th className="p-2 border border-mineral-border text-right">Wastage %</th>
                        <th className="p-2 border border-mineral-border text-right">Est. Cost</th>
                      </tr>
                    </thead>
                    <tbody>
                      {cutPreview.comparison.map((a) => (
                        <tr
                          key={a.algorithm}
                          onClick={() => setSelectedAlg(a.algorithm)}
                          className={`cursor-pointer transition-colors ${activeAlg.algorithm === a.algorithm ? "bg-forest-soft" : "hover:bg-mineral"}`}
                        >
                          <td className="p-2 border border-mineral-border font-semibold">
                            {a.algorithm} {a.isExact && <Badge variant="info" className="ml-1">Exact</Badge>}
                          </td>
                          <td className="p-2 border border-mineral-border text-right">{a.barsRequired}</td>
                          <td className="p-2 border border-mineral-border text-right">{a.totalKerfLossMm}</td>
                          <td className="p-2 border border-mineral-border text-right">{a.totalScrapMm}</td>
                          <td className="p-2 border border-mineral-border text-right">{a.materialUtilizationPercent}%</td>
                          <td className="p-2 border border-mineral-border text-right">{a.wastagePercent}%</td>
                          <td className="p-2 border border-mineral-border text-right">
                            {a.estimatedCostPaise !== null ? `₹${(a.estimatedCostPaise / 100).toLocaleString("en-IN")}` : "—"}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {/* Pattern bar-packing schematic */}
                <div className="space-y-2.5 pt-2 border-t border-mineral-border">
                  <p className="font-mono text-[10px] uppercase tracking-wider text-slag">
                    Proposed Cutting Patterns ({activeAlg.patterns.length} unique pattern{activeAlg.patterns.length === 1 ? "" : "s"})
                  </p>
                  {activeAlg.patterns.map((p, idx) => (
                    <div key={idx} className="space-y-1 text-xs font-mono">
                      <div className="flex flex-wrap justify-between gap-2 text-[11px]">
                        <span><strong>×{p.repeatCount}</strong> · {p.stockLengthMm} mm stock → {p.cutsMm.join(" + ")} mm</span>
                        <span className="text-slag">
                          Kerf {p.kerfLossMm} · Offcut {p.reusableRemnantMm} · Scrap {p.scrapMm} mm
                        </span>
                      </div>
                      <div className="flex h-4 w-full border border-ink bg-mineral-deep overflow-hidden">
                        {p.cutsMm.map((c, ci) => (
                          <div
                            key={ci}
                            title={`${c} mm cut`}
                            className="h-full bg-forest border-r border-paper/60"
                            style={{ width: `${(c / p.stockLengthMm) * 100}%` }}
                          />
                        ))}
                        {p.reusableRemnantMm > 0 && (
                          <div
                            title={`${p.reusableRemnantMm} mm reusable remnant`}
                            className="h-full bg-[#C8D8CE]"
                            style={{ width: `${(p.reusableRemnantMm / p.stockLengthMm) * 100}%` }}
                          />
                        )}
                        {p.scrapMm > 0 && (
                          <div
                            title={`${p.scrapMm} mm scrap`}
                            className="h-full bg-oxide/80"
                            style={{ width: `${(p.scrapMm / p.stockLengthMm) * 100}%` }}
                          />
                        )}
                      </div>
                    </div>
                  ))}
                  <div className="flex flex-wrap gap-4 pt-1 font-mono text-[10px] text-slag">
                    <span className="inline-flex items-center gap-1"><span className="w-2.5 h-2.5 bg-forest" /> Cuts</span>
                    <span className="inline-flex items-center gap-1"><span className="w-2.5 h-2.5 bg-[#C8D8CE]" /> Reusable Remnant</span>
                    <span className="inline-flex items-center gap-1"><span className="w-2.5 h-2.5 bg-oxide/80" /> Scrap</span>
                  </div>
                </div>
              </div>
            );
          })()}

          {savedPlans.length > 0 && (
            <div className="bg-mineral-surface border border-mineral-border p-4 space-y-2">
              <h3 className="font-heading text-sm font-bold uppercase">Saved Plans (Approval Queue)</h3>
              {savedPlans.map((p) => (
                <div key={String(p.id)} className="flex items-center justify-between py-2 border-b border-mineral-border last:border-0 text-xs font-mono">
                  <span>{String(p.plan_number)} · {String(p.material_profile)} ({String(p.efficiency_percent)}%)</span>
                  <div className="flex items-center gap-2">
                    <Badge variant={p.approval_status === "approved" ? "success" : "warning"}>{String(p.approval_status)}</Badge>
                    {p.approval_status === "pending_approval" && (
                      <Button size="sm" onClick={async () => { const r = await approveCuttingPlan(String(p.id), "approved"); setFeedback({ tone: r.success ? "ok" : "err", text: r.success ? "Plan approved." : r.error || "Failed." }); refresh(); }}>
                        Approve
                      </Button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {tab === "weighbridge" && (
        <div className="space-y-6">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              setFeedback(null);
              try {
                const factor = wbUnit === "tonne" ? 1000 : 1;
                const result = reconcileThreeWayWeighment({
                  direction: wbDirection,
                  grossWeightKg: Number(wbGross) * factor,
                  tareWeightKg: Number(wbTare) * factor,
                  expectedWeightKg: Number(wbExpected) * factor,
                  supplierInvoiceWeightKg: wbInvoice.trim() ? Number(wbInvoice) * factor : undefined,
                  tolerancePercent: Number(wbTol),
                });
                setWbPreview(result);
                setFeedback({
                  tone: result.requiresApproval ? "err" : "ok",
                  text: result.requiresApproval
                    ? `Discrepancy flagged (${result.flags.join(" ")}) — authorized review required before posting stock.`
                    : "Reconciliation matched within configured tolerance. Preview only — zero stock movements posted.",
                });
              } catch (err) {
                setWbPreview(null);
                setFeedback({ tone: "err", text: err instanceof Error ? err.message : "Invalid weighbridge readings." });
              }
            }}
            className="bg-mineral-surface border border-mineral-border p-5 space-y-4"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-mineral-border pb-3">
              <div>
                <h3 className="font-heading text-base font-bold uppercase">Weighbridge &amp; 3-Way Reconciliation Check</h3>
                <p className="text-[11px] text-slag">Calculates Net = Gross − Tare without creating stock movements or modifying historical tickets.</p>
              </div>
              <Badge variant="default">Read-Only Preview</Badge>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <Select
                label="Direction"
                value={wbDirection}
                onChange={(e) => setWbDirection(e.target.value as "inward" | "outward")}
                options={[
                  { label: "Purchase Inward (PO + Invoice)", value: "inward" },
                  { label: "Customer Dispatch (Outward)", value: "outward" },
                ]}
              />
              <Select
                label="Input Weight Unit"
                value={wbUnit}
                onChange={(e) => setWbUnit(e.target.value as WeighmentUnit)}
                options={[
                  { label: "Kilograms (kg)", value: "kg" },
                  { label: "Metric Tonnes (MT)", value: "tonne" },
                ]}
              />
              <Input label={`Gross Weight (${wbUnit})`} type="number" step="any" required value={wbGross} onChange={(e) => setWbGross(e.target.value)} placeholder="Enter reading" />
              <Input label={`Tare Weight (${wbUnit})`} type="number" step="any" required value={wbTare} onChange={(e) => setWbTare(e.target.value)} placeholder="Enter reading" />
              <Input label={wbDirection === "inward" ? `PO Expected (${wbUnit})` : `Dispatch Expected (${wbUnit})`} type="number" step="any" required value={wbExpected} onChange={(e) => setWbExpected(e.target.value)} placeholder="Enter expected qty" />
              <Input label={`Supplier Invoice (${wbUnit}, opt.)`} type="number" step="any" value={wbInvoice} onChange={(e) => setWbInvoice(e.target.value)} placeholder="Optional 3-way check" />
              <Input label="Discrepancy Tolerance (%)" type="number" step="0.1" value={wbTol} onChange={(e) => setWbTol(e.target.value)} />
              <div className="flex items-end"><Button type="submit" variant="primary" className="w-full justify-center">Reconcile Readings</Button></div>
            </div>
          </form>

          {wbPreview && (
            <div className="bg-mineral-surface border border-basalt p-5 grid grid-cols-2 md:grid-cols-4 gap-3 font-mono text-xs">
              <div className="p-3 bg-mineral border border-mineral-border"><span className="text-slag block text-[10px]">Net Weight (Gross−Tare)</span><strong className="text-sm">{wbPreview.netWeightKg.toLocaleString("en-IN")} kg</strong></div>
              <div className="p-3 bg-mineral border border-mineral-border"><span className="text-slag block text-[10px]">vs Expected</span><strong className={wbPreview.requiresApproval ? "text-oxide-dark" : "text-pine"}>{wbPreview.varianceKg > 0 ? "+" : ""}{wbPreview.varianceKg} kg ({wbPreview.variancePercent}%)</strong></div>
              <div className="p-3 bg-mineral border border-mineral-border"><span className="text-slag block text-[10px]">vs Supplier Invoice</span><strong>{wbPreview.invoiceVsActualVarianceKg !== null ? `${wbPreview.invoiceVsActualVarianceKg > 0 ? "+" : ""}${wbPreview.invoiceVsActualVarianceKg} kg (${wbPreview.invoiceVsActualVariancePercent}%)` : "Not supplied"}</strong></div>
              <div className="p-3 bg-mineral border border-mineral-border"><span className="text-slag block text-[10px]">Review Status</span><Badge variant={wbPreview.requiresApproval ? "warning" : "success"}>{wbPreview.status}</Badge></div>
            </div>
          )}

          <div className="bg-mineral-surface border border-mineral-border overflow-x-auto">
            <table className="w-full text-xs">
              <thead className="bg-mineral-deep font-mono text-[10px] uppercase text-slag text-left">
                <tr><th className="p-3">Ticket / Vehicle</th><th className="p-3">Party</th><th className="p-3 text-right">Net (kg)</th><th className="p-3 text-right">Variance</th><th className="p-3">Status</th></tr>
              </thead>
              <tbody className="divide-y divide-mineral-border font-mono">
                {tickets.length === 0 ? (
                  <tr><td colSpan={5} className="p-8 text-center text-slag font-sans">No weighbridge tickets recorded yet. Apply migration 018 to persist reconciliation tickets.</td></tr>
                ) : tickets.map((t) => (
                  <tr key={String(t.id)}>
                    <td className="p-3">{String(t.ticket_number)} · {String(t.vehicle_number)}</td>
                    <td className="p-3 font-sans">{String(t.party_name)}</td>
                    <td className="p-3 text-right">{Number(t.net_weight_kg).toLocaleString("en-IN")}</td>
                    <td className="p-3 text-right">{Number(t.variance_kg) > 0 ? "+" : ""}{String(t.variance_kg)} kg ({String(t.variance_percent)}%)</td>
                    <td className="p-3"><Badge variant={t.reconciliation_status === "matched" ? "success" : "warning"}>{String(t.reconciliation_status)}</Badge></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === "rfq" && (
        <div className="space-y-4">
          {rfqs.length === 0 ? (
            <div className="bg-mineral-surface border border-mineral-border p-8 text-center text-xs text-slag">
              No supplier RFQs recorded yet.
            </div>
          ) : rfqs.map((rfq) => (
            <div key={String(rfq.id)} className="bg-mineral-surface border border-mineral-border p-5 space-y-3">
              <div className="flex justify-between font-mono text-xs">
                <strong className="text-basalt">{String(rfq.rfq_number)} — {String(rfq.material_grade)}</strong>
                <Badge variant="default">{String(rfq.status)}</Badge>
              </div>
              {((rfq.rankedQuotes as Array<{ id: string; rank: number; supplierName: string; landedCostFormatted: string; deliveryDays: number; compositeScore: number }>) || []).map((q) => (
                <div key={q.id} className="flex items-center justify-between py-2 border-t border-mineral-border text-xs font-mono">
                  <span>#{q.rank} {q.supplierName} — ₹{q.landedCostFormatted} ({q.deliveryDays}d · score {q.compositeScore})</span>
                  {rfq.status === "open" && (
                    <Button size="sm" onClick={async () => { await awardSupplierQuote(String(rfq.id), q.id); refresh(); }}>Award</Button>
                  )}
                </div>
              ))}
            </div>
          ))}
        </div>
      )}

      {tab === "fulfilment" && (() => {
        const filteredOrders =
          fulfilmentFilter === "ALL"
            ? orders
            : orders.filter((o) => String(o.fulfilment_state || "CONFIRMED") === fulfilmentFilter);
        return (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 bg-mineral-surface border border-mineral-border p-3">
              <div className="flex flex-wrap gap-1.5">
                <Button size="sm" variant={fulfilmentFilter === "ALL" ? "primary" : "outline"} onClick={() => setFulfilmentFilter("ALL")}>
                  ALL ({orders.length})
                </Button>
                {FULFILMENT_STATES.map((st) => {
                  const cnt = orders.filter((o) => String(o.fulfilment_state || "CONFIRMED") === st).length;
                  return (
                    <Button key={st} size="sm" variant={fulfilmentFilter === st ? "primary" : "outline"} onClick={() => setFulfilmentFilter(st)}>
                      {st.replace(/_/g, " ")} ({cnt})
                    </Button>
                  );
                })}
              </div>
              <div className="flex gap-1">
                <Button size="sm" variant={fulfilmentView === "table" ? "secondary" : "outline"} onClick={() => setFulfilmentView("table")}>Table</Button>
                <Button size="sm" variant={fulfilmentView === "board" ? "secondary" : "outline"} onClick={() => setFulfilmentView("board")}>Board</Button>
              </div>
            </div>

            {fulfilmentView === "table" ? (
              <div className="bg-mineral-surface border border-mineral-border overflow-x-auto">
                <table className="w-full text-xs">
                  <thead className="bg-mineral-deep font-mono text-[10px] uppercase text-slag text-left">
                    <tr>
                      <th className="p-3">Order #</th>
                      <th className="p-3">State</th>
                      <th className="p-3 text-right">Lines</th>
                      <th className="p-3">Destination</th>
                      <th className="p-3 text-right">Next Permitted Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-mineral-border">
                    {filteredOrders.length === 0 ? (
                      <tr>
                        <td colSpan={5} className="p-8 text-center text-slag">
                          No orders match the selected fulfilment state. All transitions are validated server-side against reservation guards.
                        </td>
                      </tr>
                    ) : filteredOrders.map((o) => {
                      const state = String(o.fulfilment_state || "CONFIRMED") as FulfilmentState;
                      const next = getNextAllowedStates(state);
                      const items = (o.order_fulfilment_items as Array<Record<string, unknown>> | undefined) || [];
                      return (
                        <tr key={String(o.id)} className="hover:bg-mineral/70 transition-colors">
                          <td className="p-3 font-mono font-semibold">{String(o.order_number)}</td>
                          <td className="p-3"><Badge variant={state === "DELIVERED" ? "success" : state === "CANCELLED" ? "danger" : "default"}>{state}</Badge></td>
                          <td className="p-3 text-right font-mono">{items.length}</td>
                          <td className="p-3 truncate max-w-xs">{String(o.delivery_address_snapshot || "—")}</td>
                          <td className="p-3 text-right space-x-1 whitespace-nowrap">
                            {next.map((st) => (
                              <Button
                                key={st}
                                size="sm"
                                variant={st === "CANCELLED" ? "outline" : "primary"}
                                onClick={async () => {
                                  const r = await transitionOrderFulfilmentState(String(o.id), st);
                                  setFeedback({ tone: r.success ? "ok" : "err", text: r.success ? `Moved to ${st}.` : r.error || "Blocked." });
                                  refresh();
                                }}
                              >
                                {st.replace(/_/g, " ")}
                              </Button>
                            ))}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                {FULFILMENT_STATES.map((st) => {
                  const colOrders = orders.filter((o) => String(o.fulfilment_state || "CONFIRMED") === st);
                  return (
                    <div key={st} className="bg-mineral-surface border border-mineral-border flex flex-col">
                      <div className="px-3 py-2 bg-mineral-deep border-b border-mineral-border flex justify-between font-mono text-[10px] uppercase">
                        <span className="font-semibold text-ink">{st.replace(/_/g, " ")}</span>
                        <span className="text-slag">{colOrders.length}</span>
                      </div>
                      <div className="p-2.5 space-y-2 min-h-[90px]">
                        {colOrders.length === 0 ? (
                          <p className="text-[11px] text-slag/80 py-3 text-center">No orders</p>
                        ) : colOrders.map((o) => (
                          <div key={String(o.id)} className="p-2.5 bg-mineral border border-concrete text-xs space-y-1.5">
                            <p className="font-mono font-semibold text-ink">{String(o.order_number)}</p>
                            <p className="text-[11px] text-slag truncate">{String(o.delivery_address_snapshot || "—")}</p>
                          </div>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        );
      })()}

      {tab === "aging" && (
        <div className="bg-mineral-surface border border-mineral-border overflow-x-auto">
          <table className="w-full text-xs">
            <thead className="bg-mineral-deep font-mono text-[10px] uppercase text-slag text-left">
              <tr><th className="p-3">SKU</th><th className="p-3 text-right">Stock</th><th className="p-3 text-right">Since Inward</th><th className="p-3">Bucket</th><th className="p-3">Class</th><th className="p-3 text-right">Carrying Value</th></tr>
            </thead>
            <tbody className="divide-y divide-mineral-border font-mono">
              {!aging || aging.rows.length === 0 ? (
                <tr><td colSpan={6} className="p-8 text-center text-slag font-sans">Connect Supabase with actual stock movement history to compute aging buckets.</td></tr>
              ) : aging.rows.map((r) => (
                <tr key={r.variantId}>
                  <td className="p-3 font-semibold">{r.sku}</td>
                  <td className="p-3 text-right">{r.currentStock} {r.unit}</td>
                  <td className="p-3 text-right">{r.daysSinceLastInward !== null ? `${r.daysSinceLastInward}d` : "—"}</td>
                  <td className="p-3">{r.agingBucket}</td>
                  <td className="p-3"><Badge variant={r.classification === "dormant" ? "danger" : r.classification === "slow_moving" || r.classification === "excess" ? "warning" : "success"}>{r.classification}</Badge></td>
                  <td className="p-3 text-right">₹{r.carryingValue}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {tab === "quality" && (
        <div className="bg-mineral-surface border border-mineral-border overflow-x-auto">
          <table className="w-full text-xs">
            <thead className="bg-mineral-deep font-mono text-[10px] uppercase text-slag text-left">
              <tr><th className="p-3">Inspection #</th><th className="p-3">Dimensions</th><th className="p-3 text-right">Accepted / Rejected</th><th className="p-3">Decision</th></tr>
            </thead>
            <tbody className="divide-y divide-mineral-border font-mono">
              {inspections.length === 0 ? (
                <tr><td colSpan={4} className="p-8 text-center text-slag font-sans">No quality inspections logged yet.</td></tr>
              ) : inspections.map((i) => (
                <tr key={String(i.id)}>
                  <td className="p-3 font-semibold">{String(i.inspection_number)}</td>
                  <td className="p-3 font-sans">{String(i.verified_dimensions)}</td>
                  <td className="p-3 text-right">{String(i.accepted_qty)} / {String(i.rejected_qty)}</td>
                  <td className="p-3"><Badge variant={i.decision === "approved" ? "success" : "danger"}>{String(i.decision)}</Badge></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

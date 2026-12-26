"use client";

import React, { useEffect, useState } from "react";
import { BarChart3, Sparkles, AlertTriangle, TrendingUp, Info } from "lucide-react";
import {
  getAdvancedBusinessAnalytics,
  getReorderRecommendations,
} from "@/lib/actions/boq-intelligence";
import { Badge } from "@/components/ui/badge";

export default function AnalyticsPage() {
  const [analytics, setAnalytics] = useState<Awaited<ReturnType<typeof getAdvancedBusinessAnalytics>> | null>(null);
  const [reorder, setReorder] = useState<Awaited<ReturnType<typeof getReorderRecommendations>> | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([getAdvancedBusinessAnalytics(), getReorderRecommendations()])
      .then(([a, r]) => {
        setAnalytics(a);
        setReorder(r);
      })
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return <div className="p-8 text-xs text-slate-500">Loading profitability, Outstanding Balances, and reorder report…</div>;
  }

  return (
    <div className="space-y-6">
      <div>
        <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-copper-dark dark:text-copper-light font-semibold">
          Read-Only Operational Report
        </p>
        <h1 className="font-heading text-2xl font-extrabold text-graphite dark:text-white tracking-tight mt-1">
          Stock Valuation, Margins &amp; Reorder Recommendations
        </h1>
        <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">
          Review Landed Cost, gross profit, Outstanding Balance aging buckets, and reorder advisory alerts in one operational report.
        </p>
      </div>

      {/* Explicit Advisory-Only Guard Banner */}
      <div className="bg-steelblue/10 dark:bg-steelblue/20 border border-steelblue/30 rounded-sm px-4 py-3 text-xs flex items-start gap-2.5">
        <Info className="w-4 h-4 text-steelblue dark:text-copper-light flex-shrink-0 mt-0.5" />
        <p className="text-graphite dark:text-mist">
          <strong>Advisory Only:</strong> Reorder suggestions and margin alerts are read-only calculations derived from recorded Stock Movements and invoices using exact BigInt arithmetic. This module <strong>never</strong> creates purchase orders, adjusts stock balances, or changes prices automatically.
        </p>
      </div>

      {analytics && (
        <>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              { label: "Gross Revenue (ex-tax)", value: `₹${analytics.totalRevenue}` },
              { label: "Weighted Landed Cost", value: `₹${analytics.totalCost}` },
              { label: "Gross Profit", value: `₹${analytics.totalGrossProfit}` },
              { label: "Overall Margin", value: `${analytics.overallMarginPercent.toFixed(2)}%` },
            ].map((k) => (
              <div key={k.label} className="bg-white dark:bg-graphite-900 border border-mist-border dark:border-graphite-700 rounded-sm p-4">
                <p className="font-mono text-[10px] uppercase tracking-wider text-slate-500">{k.label}</p>
                <p className="font-mono text-xl font-bold text-graphite dark:text-white mt-1.5">{k.value}</p>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Receivables Aging */}
            <div className="bg-white dark:bg-graphite-900 border border-mist-border dark:border-graphite-700 rounded-sm p-5 space-y-3">
              <div className="flex items-center gap-2">
                <BarChart3 className="w-4 h-4 text-copper" />
                <h2 className="font-heading text-sm font-bold">Receivables Aging Buckets</h2>
              </div>
              <div className="space-y-2 text-xs font-mono">
                {[
                  { label: "Current (Not Overdue)", val: analytics.receivablesAging.current },
                  { label: "1–30 Days Overdue", val: analytics.receivablesAging.days1To30 },
                  { label: "31–60 Days Overdue", val: analytics.receivablesAging.days31To60 },
                  { label: "60+ Days Overdue", val: analytics.receivablesAging.days60Plus },
                ].map((b) => (
                  <div key={b.label} className="flex items-center justify-between py-1.5 border-b border-mist-border/60 dark:border-graphite-800 last:border-0">
                    <span className="text-slate-600 dark:text-slate-400">{b.label}</span>
                    <span className="font-bold text-graphite dark:text-white">₹{b.val}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Low Margin Leak Alerts */}
            <div className="bg-white dark:bg-graphite-900 border border-mist-border dark:border-graphite-700 rounded-sm p-5 space-y-3">
              <div className="flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-amber-600" />
                <h2 className="font-heading text-sm font-bold">Low-Margin / Loss Alerts</h2>
              </div>
              {analytics.lowMarginAlerts.length === 0 ? (
                <p className="text-xs text-slate-500 py-4">No invoice lines fall below the configured margin floor.</p>
              ) : (
                <ul className="divide-y divide-mist-border dark:divide-graphite-800 text-xs">
                  {analytics.lowMarginAlerts.map((a, i) => (
                    <li key={i} className="py-2 flex items-center justify-between gap-2">
                      <span className="truncate font-medium">{a.label}</span>
                      <Badge variant={a.status === "loss" ? "danger" : "warning"}>{a.marginPercent.toFixed(1)}%</Badge>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              { label: "Active Heat Batches", val: analytics.counts.activeBatches },
              { label: "Pending Approvals", val: analytics.counts.pendingApprovals },
              { label: "Dispatches In Transit", val: analytics.counts.dispatchesInTransit },
              { label: "BOQs Awaiting Review", val: analytics.counts.awaitingBoqVerification },
            ].map((c) => (
              <div key={c.label} className="bg-white dark:bg-graphite-900 border border-mist-border dark:border-graphite-700 rounded-sm p-4 flex items-center justify-between">
                <span className="text-xs text-slate-600 dark:text-slate-400">{c.label}</span>
                <span className="font-mono text-lg font-bold text-copper-dark dark:text-copper-light">{c.val}</span>
              </div>
            ))}
          </div>
        </>
      )}

      {/* Intelligent Reorder Recommendations */}
      <div className="bg-white dark:bg-graphite-900 border border-mist-border dark:border-graphite-700 rounded-sm overflow-hidden">
        <div className="px-5 py-4 border-b border-mist-border dark:border-graphite-700 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-copper" />
            <h2 className="font-heading text-sm font-bold">Intelligent Reorder Recommendations</h2>
          </div>
          <Badge variant="default">ADVISORY ONLY</Badge>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead className="bg-mist-soft dark:bg-graphite-800 font-mono text-[10px] uppercase text-slate-500 text-left">
              <tr>
                <th className="px-4 py-3">SKU / Product</th>
                <th className="px-4 py-3 text-right">On Hand</th>
                <th className="px-4 py-3 text-right">ROP (w/ Safety)</th>
                <th className="px-4 py-3 text-right">Suggested Qty</th>
                <th className="px-4 py-3">Priority</th>
                <th className="px-4 py-3">Rationale</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-mist-border dark:divide-graphite-700">
              {!reorder || reorder.recommendations.length === 0 ? (
                <tr><td colSpan={6} className="px-4 py-8 text-center text-slate-500">Connect Supabase with inventory & movement history to compute statistical reorder velocity.</td></tr>
              ) : (
                reorder.recommendations.slice(0, 25).map((r) => (
                  <tr key={r.variantId}>
                    <td className="px-4 py-3">
                      <div className="font-mono font-semibold">{r.sku}</div>
                      <div className="text-[11px] text-slate-500">{r.productName}</div>
                    </td>
                    <td className="px-4 py-3 text-right font-mono">{r.currentStock} {r.unit}</td>
                    <td className="px-4 py-3 text-right font-mono">{r.computedReorderPoint}</td>
                    <td className="px-4 py-3 text-right font-mono font-semibold">{r.suggestedOrderQty}</td>
                    <td className="px-4 py-3">
                      <Badge variant={r.priority === "critical" ? "danger" : r.priority === "high" ? "warning" : "default"}>
                        {r.priority}
                      </Badge>
                    </td>
                    <td className="px-4 py-3 text-[11px] text-slate-600 dark:text-slate-400 max-w-xs">{r.rationale}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        <div className="px-5 py-2.5 bg-mist-soft dark:bg-graphite-950 border-t border-mist-border dark:border-graphite-700 font-mono text-[10px] text-slate-500 flex items-center gap-2">
          <TrendingUp className="w-3.5 h-3.5" />
          <span>95% service-level safety stock model (z = 1.65). Human purchase order approval required.</span>
        </div>
      </div>
    </div>
  );
}

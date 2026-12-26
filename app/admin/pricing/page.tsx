"use client";

import React, { useEffect, useState } from "react";
import { ShieldAlert, Tag, CheckCircle2 } from "lucide-react";
import {
  getCustomerPriceLists,
  toggleCustomerPriceRule,
  type CustomerPriceListRow,
} from "@/lib/actions/pricing-approvals";
import { evaluateMarginProtection } from "@/lib/pricing/engine";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";

export default function PricingPage() {
  const [rules, setRules] = useState<CustomerPriceListRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [catalogPrice, setCatalogPrice] = useState("65000");
  const [offeredPrice, setOfferedPrice] = useState("59500");
  const [landedCost, setLandedCost] = useState("56000");
  const [minMargin, setMinMargin] = useState("8");

  const load = async () => {
    setLoading(true);
    try {
      setRules(await getCustomerPriceLists());
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  let simResult: ReturnType<typeof evaluateMarginProtection> | null = null;
  let simError = "";
  try {
    simResult = evaluateMarginProtection({
      role: "sales_executive",
      catalogUnitPrice: catalogPrice,
      offeredUnitPrice: offeredPrice,
      landedCostUnitPrice: landedCost,
      minMarginPercent: Number(minMargin) || 8,
    });
  } catch (err) {
    simError = err instanceof Error ? err.message : "Invalid inputs.";
  }

  return (
    <div className="space-y-6">
      <div>
        <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-copper-dark dark:text-copper-light font-semibold">
          Commercial Controls
        </p>
        <h1 className="font-heading text-2xl font-extrabold text-graphite dark:text-white tracking-tight mt-1">
          Customer Dynamic Pricing & Margin Protection
        </h1>
      </div>

      {/* Exact BigInt Margin Guard Simulator */}
      <div className="bg-white dark:bg-graphite-900 border border-mist-border dark:border-graphite-700 rounded-sm p-5 space-y-4">
        <div className="flex items-center gap-2">
          <Tag className="w-4 h-4 text-copper" />
          <h2 className="font-heading text-sm font-bold text-graphite dark:text-white">
            Live Margin Protection Check (Exact BigInt Paise)
          </h2>
        </div>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <Input label="Catalog Price (₹/MT)" value={catalogPrice} onChange={(e) => setCatalogPrice(e.target.value)} />
          <Input label="Offered Price (₹/MT)" value={offeredPrice} onChange={(e) => setOfferedPrice(e.target.value)} />
          <Input label="Landed Cost (₹/MT)" value={landedCost} onChange={(e) => setLandedCost(e.target.value)} />
          <Input label="Margin Floor (%)" value={minMargin} onChange={(e) => setMinMargin(e.target.value)} />
        </div>
        {simError ? (
          <p className="text-xs text-red-600">{simError}</p>
        ) : simResult ? (
          <div
            className={`p-3 rounded-sm border text-xs flex items-start gap-2.5 ${
              simResult.requiresApproval
                ? "bg-amber-50 border-amber-200 text-amber-900 dark:bg-amber-950/30 dark:border-amber-800 dark:text-amber-200"
                : "bg-emerald-50 border-emerald-200 text-emerald-900 dark:bg-emerald-950/30 dark:border-emerald-800 dark:text-emerald-200"
            }`}
          >
            {simResult.requiresApproval ? (
              <ShieldAlert className="w-4 h-4 flex-shrink-0 mt-0.5" />
            ) : (
              <CheckCircle2 className="w-4 h-4 flex-shrink-0 mt-0.5" />
            )}
            <div>
              <p className="font-semibold">
                {simResult.requiresApproval
                  ? `Approval Required (${simResult.approvalType})`
                  : "Within Policy — Direct Issuance Permitted"}
              </p>
              <p className="mt-0.5 font-mono text-[11px]">{simResult.summary}</p>
            </div>
          </div>
        ) : null}
      </div>

      {/* Customer Price Rules Table */}
      <div className="bg-white dark:bg-graphite-900 border border-mist-border dark:border-graphite-700 rounded-sm overflow-x-auto">
        <table className="w-full text-xs">
          <thead className="bg-mist-soft dark:bg-graphite-800 border-b border-mist-border dark:border-graphite-700 text-left font-mono text-[10px] uppercase tracking-wider text-slate-500">
            <tr>
              <th className="px-4 py-3">Customer</th>
              <th className="px-4 py-3">SKU</th>
              <th className="px-4 py-3">Pricing Mode</th>
              <th className="px-4 py-3 text-right">Min Qty</th>
              <th className="px-4 py-3">Validity</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3 text-right">Toggle</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-mist-border dark:divide-graphite-700">
            {loading ? (
              <tr><td colSpan={7} className="px-4 py-8 text-center text-slate-500">Loading customer price contracts…</td></tr>
            ) : rules.length === 0 ? (
              <tr><td colSpan={7} className="px-4 py-8 text-center text-slate-500">No customer-specific price contracts configured yet.</td></tr>
            ) : (
              rules.map((r) => (
                <tr key={r.id}>
                  <td className="px-4 py-3 font-semibold">{r.customer_name || r.customer_id.slice(0, 8)}</td>
                  <td className="px-4 py-3 font-mono">{r.variant_sku || r.variant_id.slice(0, 8)}</td>
                  <td className="px-4 py-3 font-mono">
                    {r.pricing_mode === "fixed_unit_price"
                      ? `₹${Number(r.unit_price || 0).toLocaleString("en-IN")} fixed`
                      : `${r.discount_percent}% off`}
                  </td>
                  <td className="px-4 py-3 text-right font-mono">{r.min_quantity}</td>
                  <td className="px-4 py-3 font-mono text-[11px]">{r.effective_from} → {r.effective_to || "open"}</td>
                  <td className="px-4 py-3"><Badge variant={r.is_active ? "success" : "default"}>{r.is_active ? "Active" : "Paused"}</Badge></td>
                  <td className="px-4 py-3 text-right">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={async () => {
                        await toggleCustomerPriceRule(r.id, !r.is_active);
                        load();
                      }}
                    >
                      {r.is_active ? "Pause" : "Activate"}
                    </Button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

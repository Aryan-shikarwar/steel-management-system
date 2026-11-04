"use client";

import React, { useState, useEffect, Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  Layers,
  ArrowLeft,
  Save,
  CheckCircle2,
  AlertCircle,
  PlusCircle,
  MinusCircle,
  Boxes,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { BASELINE_PRODUCTS, BASELINE_LOCATIONS } from "@/lib/data/inventory-baseline";
import { recordStockMovement, getInventoryProducts } from "@/lib/actions/inventory";

interface VariantOption {
  id: string;
  sku: string;
  name: string;
  unit: string;
  currentStock: number;
}

function StockAdjustForm() {
  const searchParams = useSearchParams();
  const preselectedSku = searchParams.get("sku") || "";

  // Mode: "increase" (Add Stock) | "decrease" (Remove Stock)
  const [mode, setMode] = useState<"increase" | "decrease">("increase");

  const [allVariants, setAllVariants] = useState<VariantOption[]>([]);
  const [selectedVariantId, setSelectedVariantId] = useState("");
  const [locationId] = useState(BASELINE_LOCATIONS[0].id);

  const [quantity, setQuantity] = useState("10");
  const [reason, setReason] = useState("");

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState<string | null>(null);

  // Load products & variants on mount
  useEffect(() => {
    async function loadData() {
      try {
        const res = await getInventoryProducts();
        const list: VariantOption[] = [];
        (res.products || []).forEach((p: any) => {
          (p.variants || []).forEach((v: any) => {
            list.push({
              id: v.id,
              sku: v.sku,
              name: `${p.name} — ${v.variant_name} (${v.sku})`,
              unit: v.primary_unit || v.unit || "piece",
              currentStock: Number(v.current_stock || 0),
            });
          });
        });

        if (list.length > 0) {
          setAllVariants(list);
          const matched = list.find((v) => v.sku === preselectedSku);
          setSelectedVariantId(matched ? matched.id : list[0].id);
        } else {
          // Fallback to baseline
          const fallbackList: VariantOption[] = [];
          BASELINE_PRODUCTS.forEach((p) => {
            p.variants.forEach((v) => {
              fallbackList.push({
                id: v.id,
                sku: v.sku,
                name: `${p.name} — ${v.variant_name} (${v.sku})`,
                unit: v.primary_unit,
                currentStock: v.current_stock,
              });
            });
          });
          setAllVariants(fallbackList);
          const matched = fallbackList.find((v) => v.sku === preselectedSku);
          setSelectedVariantId(matched ? matched.id : fallbackList[0]?.id || "");
        }
      } catch (err) {
        console.error("Failed to load inventory for adjustment:", err);
      }
    }
    loadData();
  }, [preselectedSku]);

  const currentVariant = allVariants.find((v) => v.id === selectedVariantId);
  const numQty = parseFloat(quantity) || 0;
  const currentStock = currentVariant?.currentStock || 0;
  const unit = currentVariant?.unit || "piece";

  // Projected balance calculation
  const delta = mode === "increase" ? Math.abs(numQty) : -Math.abs(numQty);
  const projectedBalance = currentStock + delta;
  const isNegativeStock = mode === "decrease" && projectedBalance < 0;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSuccess(null);

    if (!selectedVariantId) {
      setError("Please select a product variant / SKU.");
      return;
    }

    if (numQty <= 0) {
      setError("Please enter an adjustment quantity greater than zero.");
      return;
    }

    if (!reason.trim()) {
      setError("Please enter an operational reason or yard note.");
      return;
    }

    // Negative stock prevention
    if (isNegativeStock) {
      setError(
        `Cannot remove ${numQty} ${unit}. Available yard stock is only ${currentStock} ${unit}. Negative stock is not allowed.`
      );
      return;
    }

    setLoading(true);

    try {
      const finalSignedQty = mode === "increase" ? Math.abs(numQty) : -Math.abs(numQty);

      const res = await recordStockMovement({
        variantId: selectedVariantId,
        locationId,
        movementType: "inventory_adjustment",
        quantity: finalSignedQty,
        unit: (currentVariant?.unit as any) || "piece",
        reason: reason.trim(),
        referenceDocType: "inventory_adjustment",
      });

      if (!res.success) {
        setError(res.error || "Failed to record stock movement.");
        setLoading(false);
        return;
      }

      // Automatically update local variant stock balance
      setAllVariants((prev) =>
        prev.map((v) =>
          v.id === selectedVariantId ? { ...v, currentStock: projectedBalance } : v
        )
      );

      setSuccess(
        `✓ Stock adjustment saved successfully! Physical balance for ${currentVariant?.name} is now ${projectedBalance} ${unit}.`
      );
      setQuantity("");
      setReason("");
      setLoading(false);
    } catch (err: any) {
      setError(err?.message || "An unexpected error occurred.");
      setLoading(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto space-y-6 font-sans">
      {/* Top Navigation */}
      <div className="flex items-center justify-between">
        <Link
          href="/admin/inventory"
          className="text-xs font-semibold text-slate-500 hover:text-steel-navy flex items-center gap-1.5 transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to Inventory Overview</span>
        </Link>
        <Link
          href="/admin/inventory/movements"
          className="text-xs font-semibold text-steel-navy hover:underline flex items-center gap-1.5"
        >
          <Boxes className="w-3.5 h-3.5" />
          <span>View Stock Ledger</span>
        </Link>
      </div>

      <div className="bg-white rounded-sm border border-slate-200 shadow-sm overflow-hidden">
        {/* Banner */}
        <div className="p-6 bg-steel-navy text-white flex items-center justify-between border-b border-steel-graphite">
          <div>
            <h1 className="text-xl font-bold tracking-tight">Adjust Stock Balance</h1>
            <p className="text-xs text-slate-300 mt-1">
              Add or remove physical steel stock in the yard with automatic ledger updating.
            </p>
          </div>
          <Layers className="w-7 h-7 text-steel-yellow opacity-90" />
        </div>

        {/* Status Messages */}
        <div className="p-6 sm:p-8 space-y-6">
          {error && (
            <div className="p-4 bg-red-50 border border-red-200 text-red-700 text-xs rounded flex items-center gap-2.5 font-medium">
              <AlertCircle className="w-4 h-4 text-red-600 flex-shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {success && (
            <div className="p-4 bg-emerald-50 border border-emerald-300 text-emerald-800 text-xs rounded flex items-center gap-2.5 font-semibold">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
              <span>{success}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-6">
            {/* 1. Select Product */}
            <div className="space-y-1.5 text-left">
              <label className="block text-xs font-bold uppercase tracking-wider text-steel-navy">
                Select Product / Steel SKU <span className="text-red-500 font-bold ml-1">*</span>
              </label>
              <select
                value={selectedVariantId}
                onChange={(e) => setSelectedVariantId(e.target.value)}
                className="w-full px-4 py-2.5 bg-white border border-slate-300 rounded-sm text-steel-navy focus:outline-none focus:ring-2 focus:ring-steel-yellow focus:border-steel-navy transition-all text-sm font-medium"
                required
              >
                {allVariants.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.name} — Current Yard Stock: {v.currentStock} {v.unit}
                  </option>
                ))}
              </select>
            </div>

            {/* 2. Action Mode Toggle: Add Stock vs Remove Stock */}
            <div className="space-y-1.5 text-left">
              <label className="block text-xs font-bold uppercase tracking-wider text-steel-navy">
                Adjustment Action <span className="text-red-500 font-bold ml-1">*</span>
              </label>
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setMode("increase")}
                  className={`py-3 px-4 rounded-sm border text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-2 transition-all ${
                    mode === "increase"
                      ? "bg-emerald-600 border-emerald-600 text-white shadow-sm ring-2 ring-emerald-300"
                      : "bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100"
                  }`}
                >
                  <PlusCircle className="w-4 h-4" />
                  <span>+ Add Stock (Inward)</span>
                </button>
                <button
                  type="button"
                  onClick={() => setMode("decrease")}
                  className={`py-3 px-4 rounded-sm border text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-2 transition-all ${
                    mode === "decrease"
                      ? "bg-red-600 border-red-600 text-white shadow-sm ring-2 ring-red-300"
                      : "bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100"
                  }`}
                >
                  <MinusCircle className="w-4 h-4" />
                  <span>- Remove Stock (Outward)</span>
                </button>
              </div>
            </div>

            {/* Live Stock Balance Calculation Card */}
            {currentVariant && (
              <div className="p-4 bg-slate-50 border border-slate-200 rounded-sm grid grid-cols-3 gap-3 text-center text-xs">
                <div className="p-2 bg-white rounded border border-slate-100">
                  <span className="text-slate-500 text-[10px] font-bold uppercase block">
                    Current Yard Stock
                  </span>
                  <span className="font-mono font-black text-sm text-steel-navy">
                    {currentStock} {unit}
                  </span>
                </div>
                <div className="p-2 bg-white rounded border border-slate-100">
                  <span className="text-slate-500 text-[10px] font-bold uppercase block">
                    Adjustment
                  </span>
                  <span
                    className={`font-mono font-black text-sm ${
                      mode === "increase" ? "text-emerald-700" : "text-red-700"
                    }`}
                  >
                    {mode === "increase" ? "+" : "-"}{numQty || 0} {unit}
                  </span>
                </div>
                <div className="p-2 bg-white rounded border border-slate-100">
                  <span className="text-slate-500 text-[10px] font-bold uppercase block">
                    Projected New Stock
                  </span>
                  <span
                    className={`font-mono font-black text-sm ${
                      isNegativeStock ? "text-red-700 font-extrabold" : "text-emerald-700"
                    }`}
                  >
                    {projectedBalance} {unit}
                  </span>
                </div>
              </div>
            )}

            {/* 3. Enter Quantity */}
            <div className="space-y-1.5 text-left">
              <Input
                label={`Quantity (${unit})`}
                type="number"
                step="0.01"
                min="0.01"
                required
                placeholder="e.g. 10"
                value={quantity}
                onChange={(e) => setQuantity(e.target.value)}
              />
              {isNegativeStock && (
                <p className="text-xs text-red-600 font-bold flex items-center gap-1.5 pt-1">
                  <AlertCircle className="w-3.5 h-3.5 flex-shrink-0" />
                  <span>
                    Cannot remove {numQty} {unit}. Available balance is only {currentStock} {unit}. Negative stock is prohibited.
                  </span>
                </p>
              )}
            </div>

            {/* 4. Enter Reason */}
            <div className="space-y-1.5 text-left">
              <Textarea
                label="Reason / Audit Note"
                required
                rows={3}
                placeholder="e.g. Physical inventory count verified by yard staff. 10 pieces adjusted after manual recount."
                value={reason}
                onChange={(e) => setReason(e.target.value)}
              />
            </div>

            {/* 5. Save Button with duplicate submission lock */}
            <div className="pt-4 border-t border-slate-200 flex items-center justify-end gap-3">
              <Link href="/admin/inventory">
                <Button type="button" variant="outline" size="sm" disabled={loading}>
                  Cancel
                </Button>
              </Link>
              <Button
                type="submit"
                size="sm"
                disabled={loading || numQty <= 0 || !reason.trim() || isNegativeStock}
                className={
                  mode === "decrease"
                    ? "bg-red-700 hover:bg-red-800 text-white min-w-[170px]"
                    : "bg-steel-navy hover:bg-steel-navy-light text-white min-w-[170px]"
                }
              >
                <Save className="w-4 h-4 mr-1.5" />
                <span>
                  {loading
                    ? "Saving Adjustment..."
                    : mode === "increase"
                    ? "Save Stock Addition (+)"
                    : "Save Stock Deduction (-)"}
                </span>
              </Button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}

export default function StockAdjustPage() {
  return (
    <Suspense fallback={<div className="p-8 text-center text-xs text-slate-500">Loading adjustment form...</div>}>
      <StockAdjustForm />
    </Suspense>
  );
}

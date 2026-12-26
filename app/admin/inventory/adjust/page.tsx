"use client";

import React, { useEffect, useState, Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ArrowLeft, ArrowLeftRight, CheckCircle2, AlertCircle, Package } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import {
  getInventoryProducts,
  getStockLocations,
  recordStockMovement,
  transferStock,
} from "@/lib/actions/inventory";
import type { BaselineProduct } from "@/lib/data/inventory-baseline";

function AdjustAndTransferInner() {
  const searchParams = useSearchParams();
  const initialSku = searchParams.get("sku") || "";

  const [mode, setMode] = useState<"adjust" | "transfer">("adjust");
  const [products, setProducts] = useState<BaselineProduct[]>([]);
  const [locations, setLocations] = useState<Array<{ id: string; code: string; name: string }>>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [selectedVariantId, setSelectedVariantId] = useState("");
  const [direction, setDirection] = useState<"in" | "out">("in");
  const [locationId, setLocationId] = useState("");
  const [destLocationId, setDestLocationId] = useState("");
  const [quantity, setQuantity] = useState("");
  const [reason, setReason] = useState("");

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const [prodRes, locRes] = await Promise.all([
          getInventoryProducts(),
          getStockLocations(),
        ]);
        setProducts(prodRes.products);
        setLocations(locRes.locations);
        if (locRes.locations.length > 0) {
          setLocationId(locRes.locations[0].id);
          if (locRes.locations.length > 1) setDestLocationId(locRes.locations[1].id);
        }
        const allVariants = prodRes.products.flatMap((p) => p.variants);
        const match = initialSku
          ? allVariants.find((v) => v.sku.toLowerCase() === initialSku.toLowerCase())
          : allVariants[0];
        if (match) setSelectedVariantId(match.id);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to load inventory data.");
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [initialSku]);

  const allVariants = products.flatMap((p) =>
    p.variants.map((v) => ({ ...v, productName: p.name }))
  );
  const activeVariant = allVariants.find((v) => v.id === selectedVariantId);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeVariant) {
      setError("Please select a product variant.");
      return;
    }
    const qty = Number(quantity);
    if (!Number.isFinite(qty) || qty <= 0) {
      setError("Quantity must be strictly positive.");
      return;
    }
    if (!reason.trim()) {
      setError("A clear reason is required for audit compliance.");
      return;
    }

    setSaving(true);
    setError("");
    setSuccess("");

    try {
      if (mode === "transfer") {
        const res = await transferStock({
          variantId: activeVariant.id,
          sourceLocationId: locationId,
          destLocationId,
          quantity: qty,
          unit: activeVariant.primary_unit,
          reason,
        });
        if (!res.success) {
          setError(res.error || "Transfer failed.");
        } else {
          setSuccess(`Transferred ${qty} ${activeVariant.primary_unit} of ${activeVariant.sku}.`);
          setQuantity("");
          setReason("");
        }
      } else {
        const res = await recordStockMovement({
          variantId: activeVariant.id,
          locationId,
          movementType: "inventory_adjustment",
          quantity: direction === "in" ? qty : -qty,
          unit: activeVariant.primary_unit,
          reason,
        });
        if (!res.success) {
          setError(res.error || "Stock adjustment failed.");
        } else {
          setSuccess(`Recorded ${direction === "in" ? "+" : "-"}${qty} ${activeVariant.primary_unit} adjustment for ${activeVariant.sku}.`);
          setQuantity("");
          setReason("");
        }
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6 max-w-3xl mx-auto">
      <div className="flex items-center justify-between border-b border-mist-border dark:border-graphite-700 pb-4">
        <div>
          <Link href="/admin/inventory" className="text-xs font-semibold text-copper-dark hover:underline inline-flex items-center gap-1 mb-1">
            <ArrowLeft className="w-3.5 h-3.5" /> Back to Inventory
          </Link>
          <h2 className="font-heading text-2xl font-extrabold text-graphite dark:text-white">
            Stock Adjustment &amp; Warehouse Transfer
          </h2>
        </div>
      </div>

      <div className="flex gap-2">
        <Button variant={mode === "adjust" ? "secondary" : "outline"} size="sm" onClick={() => setMode("adjust")}>
          <Package className="w-3.5 h-3.5" />
          <span>Adjustment (+/-)</span>
        </Button>
        <Button variant={mode === "transfer" ? "secondary" : "outline"} size="sm" onClick={() => setMode("transfer")}>
          <ArrowLeftRight className="w-3.5 h-3.5" />
          <span>Warehouse Transfer</span>
        </Button>
      </div>

      {error && (
        <div className="p-3 bg-red-50 border border-red-200 text-red-800 rounded-sm text-xs flex items-center gap-2">
          <AlertCircle className="w-4 h-4 flex-shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {success && (
        <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-900 rounded-sm text-xs flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
          <span>{success}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="bg-white dark:bg-graphite-900 border border-mist-border dark:border-graphite-700 rounded-sm p-6 space-y-4">
        {loading ? (
          <p className="text-xs text-slate-500">Loading SKUs and warehouses...</p>
        ) : (
          <>
            <Select
              label="Product Variant / SKU"
              value={selectedVariantId}
              onChange={(e) => setSelectedVariantId(e.target.value)}
              options={allVariants.map((v) => ({
                label: `${v.sku} — ${v.productName} (${v.current_stock} ${v.primary_unit})`,
                value: v.id,
              }))}
            />

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Select
                label={mode === "transfer" ? "Source Warehouse" : "Warehouse / Yard"}
                value={locationId}
                onChange={(e) => setLocationId(e.target.value)}
                options={locations.map((l) => ({ label: `${l.code} — ${l.name}`, value: l.id }))}
              />

              {mode === "transfer" ? (
                <Select
                  label="Destination Warehouse"
                  value={destLocationId}
                  onChange={(e) => setDestLocationId(e.target.value)}
                  options={locations.map((l) => ({ label: `${l.code} — ${l.name}`, value: l.id }))}
                />
              ) : (
                <Select
                  label="Direction"
                  value={direction}
                  onChange={(e) => setDirection(e.target.value as "in" | "out")}
                  options={[
                    { label: "+ Add Stock (Inward)", value: "in" },
                    { label: "− Remove Stock (Outward)", value: "out" },
                  ]}
                />
              )}
            </div>

            <Input
              label={`Quantity (${activeVariant?.primary_unit || "units"})`}
              type="number"
              step="0.001"
              min="0.001"
              required
              value={quantity}
              onChange={(e) => setQuantity(e.target.value)}
            />

            <Input
              label="Audit Reason / Reference"
              required
              placeholder={mode === "transfer" ? "e.g. Balancing stock to Peenya depot" : "e.g. Physical weighment reconciliation"}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
            />

            <div className="pt-2 flex justify-end">
              <Button type="submit" variant="copper" isLoading={saving} disabled={locations.length === 0 || allVariants.length === 0}>
                {mode === "transfer" ? "Execute Warehouse Transfer" : "Commit Stock Adjustment"}
              </Button>
            </div>
          </>
        )}
      </form>
    </div>
  );
}

export default function AdjustPage() {
  return (
    <Suspense fallback={<div className="p-8 text-xs text-slate-500">Loading...</div>}>
      <AdjustAndTransferInner />
    </Suspense>
  );
}

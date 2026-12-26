/**
 * Intelligent Reorder Recommendations, Purchase Cost / Profitability Intelligence,
 * and Business Analytics Aggregations.
 *
 * SAFETY CONTRACT:
 *   All functions in this module are strictly PURE, READ-ONLY, and ADVISORY.
 *   They NEVER mutate inventory, create purchase orders, or change invoice/product prices.
 */

import { divRoundHalfUp, parseScaled, toPaise, type Paise } from "../finance/decimal.ts";

// -----------------------------------------------------------------------------
// 1. Intelligent Reorder Recommendations (Advisory Only)
// -----------------------------------------------------------------------------

export interface ReorderInputVariant {
  variantId: string;
  sku: string;
  productName: string;
  variantName: string;
  currentStock: number;
  reorderThreshold: number;
  unit: string;
  dailyOutwardHistory: number[]; // trailing daily consumption samples (e.g., 30 days)
  leadTimeDays: number;
  unitPurchaseCost?: number;
}

export interface ReorderRecommendation {
  variantId: string;
  sku: string;
  productName: string;
  variantName: string;
  unit: string;
  currentStock: number;
  reorderThreshold: number;
  avgDailyDemand: number;
  demandStdDev: number;
  safetyStock: number;
  computedReorderPoint: number;
  runwayDays: number | null;
  suggestedOrderQty: number;
  estimatedOrderValuePaise: Paise | null;
  priority: "critical" | "high" | "watch" | "healthy";
  advisoryOnly: true;
  rationale: string;
}

function round2(n: number): number {
  return Math.round((n + Number.EPSILON) * 100) / 100;
}

export function computeReorderRecommendations(
  variants: ReorderInputVariant[],
  options?: { serviceLevelZ?: number; targetCoverDays?: number }
): ReorderRecommendation[] {
  const z = options?.serviceLevelZ ?? 1.65; // ~95% service level
  const targetCoverDays = options?.targetCoverDays ?? 21;

  const recs: ReorderRecommendation[] = variants.map((v) => {
    const samples = v.dailyOutwardHistory.length ? v.dailyOutwardHistory : [0];
    const mean = samples.reduce((s, x) => s + Math.max(0, x), 0) / samples.length;
    const variance =
      samples.reduce((s, x) => s + (Math.max(0, x) - mean) ** 2, 0) / samples.length;
    const stdDev = Math.sqrt(variance);
    const leadTime = Math.max(1, v.leadTimeDays || 7);

    const safetyStock = Math.ceil(z * stdDev * Math.sqrt(leadTime));
    const statisticalRop = Math.ceil(mean * leadTime + safetyStock);
    const effectiveRop = Math.max(v.reorderThreshold, statisticalRop);

    const runwayDays = mean > 0 ? round2(v.currentStock / mean) : null;
    const targetStock = Math.ceil(mean * (leadTime + targetCoverDays) + safetyStock);
    const rawOrderQty = Math.max(0, Math.max(targetStock, v.reorderThreshold * 2) - v.currentStock);
    const suggestedOrderQty = v.currentStock <= effectiveRop ? rawOrderQty : 0;

    let priority: ReorderRecommendation["priority"] = "healthy";
    let rationale = "Stock comfortably exceeds statistical reorder point.";

    if (v.currentStock <= 0 || (runwayDays !== null && runwayDays <= leadTime * 0.5)) {
      priority = "critical";
      rationale =
        v.currentStock <= 0
          ? "Out of stock — immediate human PO review advised."
          : `Projected stockout in ${runwayDays} days (under half of ${leadTime}-day lead time).`;
    } else if (v.currentStock <= effectiveRop) {
      priority = "high";
      rationale = `On-hand (${v.currentStock}) is at/below effective ROP (${effectiveRop} incl. ${safetyStock} safety stock).`;
    } else if (runwayDays !== null && runwayDays <= leadTime + 7) {
      priority = "watch";
      rationale = `Runway ${runwayDays} days approaching ${leadTime}-day replenishment lead time.`;
    }

    let estimatedOrderValuePaise: Paise | null = null;
    if (suggestedOrderQty > 0 && v.unitPurchaseCost !== undefined && v.unitPurchaseCost > 0) {
      const qtyMilli = parseScaled(suggestedOrderQty, 3);
      estimatedOrderValuePaise = divRoundHalfUp(qtyMilli * toPaise(v.unitPurchaseCost), 1000n);
    }

    return {
      variantId: v.variantId,
      sku: v.sku,
      productName: v.productName,
      variantName: v.variantName,
      unit: v.unit,
      currentStock: v.currentStock,
      reorderThreshold: v.reorderThreshold,
      avgDailyDemand: round2(mean),
      demandStdDev: round2(stdDev),
      safetyStock,
      computedReorderPoint: effectiveRop,
      runwayDays,
      suggestedOrderQty,
      estimatedOrderValuePaise,
      priority,
      advisoryOnly: true,
      rationale,
    };
  });

  const order = { critical: 0, high: 1, watch: 2, healthy: 3 };
  return recs.sort((a, b) => order[a.priority] - order[b.priority]);
}

// -----------------------------------------------------------------------------
// 2. Purchase Landed Cost & Profitability Intelligence (Exact BigInt)
// -----------------------------------------------------------------------------

export interface PurchaseLotCost {
  variantId: string;
  quantity: number | string;
  materialUnitPrice: number | string;
  allocatedFreightTotal?: number | string;
  allocatedHandlingTotal?: number | string;
}

/**
 * Computes exact weighted-average landed unit cost across purchase receipts.
 */
export function calculateWeightedAverageLandedCostPaise(lots: PurchaseLotCost[]): Paise {
  let totalCostMilliPaise = 0n; // paise * 1000
  let totalQtyMilli = 0n;

  for (const lot of lots) {
    const qtyMilli = parseScaled(lot.quantity, 3);
    if (qtyMilli <= 0n) continue;
    const matCost = toPaise(lot.materialUnitPrice) * qtyMilli;
    const freight = toPaise(lot.allocatedFreightTotal ?? 0) * 1000n;
    const handling = toPaise(lot.allocatedHandlingTotal ?? 0) * 1000n;
    totalCostMilliPaise += matCost + freight + handling;
    totalQtyMilli += qtyMilli;
  }

  if (totalQtyMilli === 0n) return 0n;
  return divRoundHalfUp(totalCostMilliPaise, totalQtyMilli);
}

export interface ProfitabilityLineInput {
  key: string;
  label: string;
  quantity: number | string;
  revenueSubtotal: number | string; // ex-tax net revenue
  landedUnitCostPaise: Paise;
}

export interface ProfitabilityRow {
  key: string;
  label: string;
  revenuePaise: Paise;
  costPaise: Paise;
  grossProfitPaise: Paise;
  marginPercent: number;
  status: "strong" | "healthy" | "thin" | "loss";
}

export function analyzeProfitability(
  lines: ProfitabilityLineInput[],
  minMarginPercent: number = 8
): {
  totalRevenuePaise: Paise;
  totalCostPaise: Paise;
  totalGrossProfitPaise: Paise;
  overallMarginPercent: number;
  rows: ProfitabilityRow[];
  lowMarginAlerts: ProfitabilityRow[];
} {
  let totalRev = 0n;
  let totalCost = 0n;
  const rows: ProfitabilityRow[] = [];

  for (const line of lines) {
    const rev = toPaise(line.revenueSubtotal);
    const qtyMilli = parseScaled(line.quantity, 3);
    const cost = divRoundHalfUp(qtyMilli * line.landedUnitCostPaise, 1000n);
    const profit = rev - cost;
    const marginPercent =
      rev > 0n ? Number(divRoundHalfUp(profit * 10000n, rev)) / 100 : 0;

    let status: ProfitabilityRow["status"] = "healthy";
    if (profit < 0n) status = "loss";
    else if (marginPercent < minMarginPercent) status = "thin";
    else if (marginPercent >= 18) status = "strong";

    totalRev += rev;
    totalCost += cost;
    rows.push({
      key: line.key,
      label: line.label,
      revenuePaise: rev,
      costPaise: cost,
      grossProfitPaise: profit,
      marginPercent,
      status,
    });
  }

  rows.sort((a, b) => (b.grossProfitPaise > a.grossProfitPaise ? 1 : b.grossProfitPaise < a.grossProfitPaise ? -1 : 0));
  const totalProfit = totalRev - totalCost;
  const overallMarginPercent =
    totalRev > 0n ? Number(divRoundHalfUp(totalProfit * 10000n, totalRev)) / 100 : 0;

  return {
    totalRevenuePaise: totalRev,
    totalCostPaise: totalCost,
    totalGrossProfitPaise: totalProfit,
    overallMarginPercent,
    rows,
    lowMarginAlerts: rows.filter((r) => r.status === "thin" || r.status === "loss"),
  };
}

// -----------------------------------------------------------------------------
// 3. Receivables & Stock Aging Buckets
// -----------------------------------------------------------------------------

export interface AgingBuckets {
  currentPaise: Paise;
  days1To30Paise: Paise;
  days31To60Paise: Paise;
  days60PlusPaise: Paise;
  totalOutstandingPaise: Paise;
}

export function computeReceivablesAging(
  invoices: Array<{ dueDate: string | null; balanceDue: number | string; status: string }>,
  asOfIsoDate?: string
): AgingBuckets {
  const asOf = new Date((asOfIsoDate ?? new Date().toISOString().slice(0, 10)) + "T00:00:00Z").getTime();
  const buckets: AgingBuckets = {
    currentPaise: 0n,
    days1To30Paise: 0n,
    days31To60Paise: 0n,
    days60PlusPaise: 0n,
    totalOutstandingPaise: 0n,
  };

  for (const inv of invoices) {
    if (inv.status === "cancelled" || inv.status === "draft" || inv.status === "paid") continue;
    const bal = toPaise(inv.balanceDue);
    if (bal <= 0n) continue;
    buckets.totalOutstandingPaise += bal;

    if (!inv.dueDate) {
      buckets.currentPaise += bal;
      continue;
    }
    const dueMs = new Date(inv.dueDate.slice(0, 10) + "T00:00:00Z").getTime();
    const overdueDays = Math.floor((asOf - dueMs) / 86_400_000);
    if (overdueDays <= 0) buckets.currentPaise += bal;
    else if (overdueDays <= 30) buckets.days1To30Paise += bal;
    else if (overdueDays <= 60) buckets.days31To60Paise += bal;
    else buckets.days60PlusPaise += bal;
  }

  return buckets;
}

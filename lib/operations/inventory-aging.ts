/**
 * Inventory Health & Aging Intelligence Engine.
 * Computed exclusively from ACTUAL stock movement history (receipts vs. sales deductions).
 * Transfers and returns do NOT distort aging clocks or consumption velocity.
 * Zero invented entries; exact BigInt integer-paise carrying value calculation.
 * Strictly advisory — never purchases or disposes of stock automatically.
 */

import { divRoundHalfUp, formatPaise, parseScaled, toPaise, type Paise } from "../finance/decimal.ts";

export interface StockMovementSample {
  variantId: string;
  quantity: number;
  movementType: string;
  createdAt: string;
  warehouseCode?: string;
}

export interface VariantAgingInput {
  variantId: string;
  sku: string;
  productName: string;
  category?: string;
  warehouseCode?: string;
  currentStock: number;
  reservedStock?: number;
  unit: string;
  unitCost: number;
  reorderLevel: number;
  leadTimeDays?: number;
}

export type AgingBucketKey =
  | "0-30d"
  | "31-60d"
  | "61-90d"
  | "91-180d"
  | "180d+"
  | "no_movements";

export interface InventoryAgingRow {
  variantId: string;
  sku: string;
  productName: string;
  category: string;
  warehouseCode: string;
  currentStock: number;
  reservedStock: number;
  availableStock: number;
  unit: string;
  daysSinceLastInward: number | null;
  daysSinceLastMovement: number | null;
  avgDailyConsumption: number;
  daysOfInventoryOnHand: number | null;
  agingBucket: AgingBucketKey;
  classification: "active" | "slow_moving" | "dormant" | "excess" | "empty";
  carryingValuePaise: Paise;
  carryingValue: string;
  valuationWarning: string | null;
  reorderCandidate: boolean;
  recommendation: string;
}

export interface AgingBucketSummary {
  bucket: AgingBucketKey;
  skuCount: number;
  carryingValuePaise: Paise;
  carryingValue: string;
}

export interface InventoryIntelligenceSummary {
  rows: InventoryAgingRow[];
  byBucket: AgingBucketSummary[];
  byWarehouse: Array<{ warehouseCode: string; skuCount: number; carryingValuePaise: Paise; carryingValue: string }>;
  byCategory: Array<{ category: string; skuCount: number; carryingValuePaise: Paise; carryingValue: string }>;
  totalCarryingValuePaise: Paise;
  totalCarryingValue: string;
  dormantValuePaise: Paise;
  excessValuePaise: Paise;
  reorderCandidateCount: number;
}

const RECEIPT_TYPES = new Set([
  "opening_stock",
  "purchase_receipt",
  "inward",
]);

const CONSUMPTION_TYPES = new Set([
  "sales_deduction",
  "sale",
  "outward",
  "dispatch",
]);

export interface AgingThresholds {
  bucket1Days?: number; // default 30
  bucket2Days?: number; // default 60
  bucket3Days?: number; // default 90
  bucket4Days?: number; // default 180
  slowMovingDohDays?: number; // default 120
  excessReorderMultiplier?: number; // default 5
  consumptionWindowDays?: number; // default 90
}

function round3(n: number): number {
  return Math.round((n + Number.EPSILON) * 1000) / 1000;
}

export function computeInventoryAging(
  variants: VariantAgingInput[],
  movements: StockMovementSample[],
  nowMs: number = Date.now(),
  thresholds: AgingThresholds = {}
): InventoryAgingRow[] {
  const b1 = thresholds.bucket1Days ?? 30;
  const b2 = thresholds.bucket2Days ?? 60;
  const b3 = thresholds.bucket3Days ?? 90;
  const b4 = thresholds.bucket4Days ?? 180;
  const slowDoh = thresholds.slowMovingDohDays ?? 120;
  const excessMult = thresholds.excessReorderMultiplier ?? 5;
  const windowDays = Math.max(1, thresholds.consumptionWindowDays ?? 90);

  const lastReceipt = new Map<string, number>();
  const lastAny = new Map<string, number>();
  const consumedInWindow = new Map<string, number>();

  for (const m of movements) {
    const ts = new Date(m.createdAt).getTime();
    if (!Number.isFinite(ts) || ts > nowMs + 60_000) continue;

    const prevAny = lastAny.get(m.variantId) ?? 0;
    if (ts > prevAny) lastAny.set(m.variantId, ts);

    const type = (m.movementType || "").toLowerCase();

    // Only true inward receipts reset aging clock (exclude transfers & customer returns)
    if (m.quantity > 0 && RECEIPT_TYPES.has(type)) {
      const prevIn = lastReceipt.get(m.variantId) ?? 0;
      if (ts > prevIn) lastReceipt.set(m.variantId, ts);
    }

    // Only true sales/outward deductions count as consumption velocity (exclude warehouse transfers)
    if (m.quantity < 0 && CONSUMPTION_TYPES.has(type) && nowMs - ts <= windowDays * 86_400_000) {
      consumedInWindow.set(
        m.variantId,
        (consumedInWindow.get(m.variantId) ?? 0) + Math.abs(m.quantity)
      );
    }
  }

  return variants.map((v) => {
    const inTs = lastReceipt.get(v.variantId);
    const anyTs = lastAny.get(v.variantId);
    const daysSinceLastInward =
      inTs !== undefined ? Math.max(0, Math.floor((nowMs - inTs) / 86_400_000)) : null;
    const daysSinceLastMovement =
      anyTs !== undefined ? Math.max(0, Math.floor((nowMs - anyTs) / 86_400_000)) : null;

    let agingBucket: AgingBucketKey = "no_movements";
    if (daysSinceLastInward !== null) {
      if (daysSinceLastInward <= b1) agingBucket = "0-30d";
      else if (daysSinceLastInward <= b2) agingBucket = "31-60d";
      else if (daysSinceLastInward <= b3) agingBucket = "61-90d";
      else if (daysSinceLastInward <= b4) agingBucket = "91-180d";
      else agingBucket = "180d+";
    }

    const physical = Math.max(0, Number.isFinite(v.currentStock) ? v.currentStock : 0);
    const reserved = Math.max(0, Number.isFinite(v.reservedStock ?? 0) ? (v.reservedStock ?? 0) : 0);
    const available = Math.max(0, round3(physical - reserved));

    const outQty = consumedInWindow.get(v.variantId) ?? 0;
    const avgDailyConsumption = round3(outQty / windowDays);
    const daysOfInventoryOnHand =
      avgDailyConsumption > 0 ? round3(available / avgDailyConsumption) : null;

    let classification: InventoryAgingRow["classification"] = "active";
    if (physical <= 0) {
      classification = "empty";
    } else if (daysSinceLastMovement !== null && daysSinceLastMovement > b3 && outQty === 0) {
      classification = "dormant";
    } else if (v.reorderLevel > 0 && physical > v.reorderLevel * excessMult) {
      classification = "excess";
    } else if (daysOfInventoryOnHand !== null && daysOfInventoryOnHand > slowDoh) {
      classification = "slow_moving";
    }

    let valuationWarning: string | null = null;
    let safeUnitCost = 0;
    if (!Number.isFinite(v.unitCost) || v.unitCost < 0) {
      valuationWarning = `Invalid unit cost (${String(v.unitCost)}) excluded from valuation.`;
    } else {
      safeUnitCost = v.unitCost;
      if (physical > 0 && safeUnitCost === 0) {
        valuationWarning = "Zero unit cost recorded — carrying value requires cost review.";
      }
    }

    const qtyMilli = parseScaled(physical, 3);
    const carryingValuePaise = divRoundHalfUp(qtyMilli * toPaise(safeUnitCost), 1000n);

    const leadTime = v.leadTimeDays ?? 7;
    const reorderTarget = Math.max(v.reorderLevel, avgDailyConsumption * leadTime);
    const reorderCandidate = available <= reorderTarget && v.reorderLevel > 0;

    let recommendation: string;
    if (daysSinceLastInward === null && physical > 0) {
      recommendation = "Underlying receipt history unavailable — aging cannot be inferred from aggregate balance.";
    } else if (classification === "empty") {
      recommendation = v.reorderLevel > 0 ? "Zero physical stock — review reorder threshold." : "Zero stock (no reorder threshold configured).";
    } else if (classification === "dormant") {
      recommendation = `No sales consumption in ${windowDays}d and last movement ${daysSinceLastMovement}d ago — review for clearance or project allocation.`;
    } else if (classification === "excess") {
      recommendation = `Physical stock exceeds ${excessMult}× reorder threshold (${v.reorderLevel}) — pause purchasing (advisory only).`;
    } else if (classification === "slow_moving") {
      recommendation = `DOH (${daysOfInventoryOnHand}d) exceeds ${slowDoh}d threshold at ${avgDailyConsumption}/day — monitor demand.`;
    } else if (reorderCandidate) {
      recommendation = `Available stock (${available}) at or below target (${round3(reorderTarget)}) — advisory reorder candidate.`;
    } else {
      recommendation = "Healthy movement velocity and balance (advisory only).";
    }

    return {
      variantId: v.variantId,
      sku: v.sku,
      productName: v.productName,
      category: v.category || "Uncategorized",
      warehouseCode: v.warehouseCode || "ALL",
      currentStock: physical,
      reservedStock: reserved,
      availableStock: available,
      unit: v.unit,
      daysSinceLastInward,
      daysSinceLastMovement,
      avgDailyConsumption,
      daysOfInventoryOnHand,
      agingBucket,
      classification,
      carryingValuePaise,
      carryingValue: formatPaise(carryingValuePaise),
      valuationWarning,
      reorderCandidate,
      recommendation,
    };
  });
}

export function summarizeInventoryIntelligence(
  rows: InventoryAgingRow[]
): InventoryIntelligenceSummary {
  const bucketOrder: AgingBucketKey[] = ["0-30d", "31-60d", "61-90d", "91-180d", "180d+", "no_movements"];
  const bucketMap = new Map<AgingBucketKey, { count: number; value: Paise }>(
    bucketOrder.map((b) => [b, { count: 0, value: 0n }])
  );
  const whMap = new Map<string, { count: number; value: Paise }>();
  const catMap = new Map<string, { count: number; value: Paise }>();

  let totalValue = 0n;
  let dormantValue = 0n;
  let excessValue = 0n;
  let reorderCandidateCount = 0;

  for (const r of rows) {
    totalValue += r.carryingValuePaise;
    if (r.classification === "dormant") dormantValue += r.carryingValuePaise;
    if (r.classification === "excess") excessValue += r.carryingValuePaise;
    if (r.reorderCandidate) reorderCandidateCount += 1;

    const b = bucketMap.get(r.agingBucket)!;
    b.count += 1;
    b.value += r.carryingValuePaise;

    const wh = whMap.get(r.warehouseCode) || { count: 0, value: 0n };
    wh.count += 1;
    wh.value += r.carryingValuePaise;
    whMap.set(r.warehouseCode, wh);

    const cat = catMap.get(r.category) || { count: 0, value: 0n };
    cat.count += 1;
    cat.value += r.carryingValuePaise;
    catMap.set(r.category, cat);
  }

  return {
    rows,
    byBucket: bucketOrder.map((bucket) => {
      const entry = bucketMap.get(bucket)!;
      return {
        bucket,
        skuCount: entry.count,
        carryingValuePaise: entry.value,
        carryingValue: formatPaise(entry.value),
      };
    }),
    byWarehouse: Array.from(whMap.entries()).map(([warehouseCode, e]) => ({
      warehouseCode,
      skuCount: e.count,
      carryingValuePaise: e.value,
      carryingValue: formatPaise(e.value),
    })),
    byCategory: Array.from(catMap.entries()).map(([category, e]) => ({
      category,
      skuCount: e.count,
      carryingValuePaise: e.value,
      carryingValue: formatPaise(e.value),
    })),
    totalCarryingValuePaise: totalValue,
    totalCarryingValue: formatPaise(totalValue),
    dormantValuePaise: dormantValue,
    excessValuePaise: excessValue,
    reorderCandidateCount,
  };
}

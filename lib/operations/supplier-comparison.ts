/**
 * Supplier RFQ Landed-Cost Comparison Engine (Exact BigInt Integer Paise).
 * Zero floating-point math for authoritative supplier comparison totals.
 * Explicitly flags incompatible material grades, specifications, partial availability,
 * and non-compliant offers rather than treating them as interchangeable.
 */

import { divRoundHalfUp, formatPaise, parseScaled, toPaise, type Paise } from "../finance/decimal.ts";

export type RfqPricingUnit = "kg" | "tonne" | "piece" | "length" | string;

export interface SupplierQuoteInput {
  id: string;
  supplierName: string;
  materialGrade: string;
  specification: string;
  quantity: number | string;
  requestedQuantity?: number | string;
  pricingUnit?: RfqPricingUnit;
  baseCost: number | string;
  gstPercent: number | string;
  transportCost: number | string;
  loadingCost: number | string;
  insuranceCost?: number | string;
  otherAuthorizedCost?: number | string;
  deliveryDays: number;
  performanceScore: number; // 0–100 historical reliability score
  technicalCompliant?: boolean;
  revision?: number;
}

export interface EvaluatedSupplierQuote extends SupplierQuoteInput {
  baseCostPaise: Paise;
  gstAmountPaise: Paise;
  transportCostPaise: Paise;
  loadingCostPaise: Paise;
  insuranceCostPaise: Paise;
  otherAuthorizedCostPaise: Paise;
  landedCostPaise: Paise;
  landedCostFormatted: string;
  landedCostPerUnitPaise: Paise;
  landedCostPerUnitFormatted: string;
  fulfillsFullQuantity: boolean;
  compatibilityFlags: string[];
  compositeScore: number; // Higher is better (cost 60% + delivery 20% + reliability 20%)
  rank: number;
}

export interface ComparativeStatement {
  referenceGrade: string;
  referenceSpecification: string;
  referenceUnit: string;
  rankedQuotes: EvaluatedSupplierQuote[];
  incompatibleQuotes: EvaluatedSupplierQuote[];
  lowestCompliantLandedPaise: Paise | null;
  spreadVsHighestPaise: Paise | null;
  hasMixedUnits: boolean;
  hasSpecMismatch: boolean;
  hasPartialAvailability: boolean;
}

function normToken(s: string): string {
  return s.trim().toLowerCase().replace(/\s+/g, " ");
}

function safeOptionalPaise(v: number | string | undefined): Paise {
  if (v === undefined || v === "") return 0n;
  const p = toPaise(v);
  if (p < 0n) throw new Error(`Cost components cannot be negative (got ${v}).`);
  return p;
}

export function compareSupplierQuotes(quotes: SupplierQuoteInput[]): EvaluatedSupplierQuote[] {
  if (!quotes.length) return [];

  const refGrade = normToken(quotes[0].materialGrade);
  const refSpec = normToken(quotes[0].specification);
  const refUnit = normToken(quotes[0].pricingUnit || "unit");

  const computed = quotes.map((q) => {
    const qtyNum = Number(q.quantity);
    if (!Number.isFinite(qtyNum) || qtyNum <= 0) {
      throw new Error(`Offered quantity must be positive for ${q.supplierName}.`);
    }
    const baseCostPaise = toPaise(q.baseCost);
    if (baseCostPaise < 0n) {
      throw new Error(`Base cost cannot be negative for ${q.supplierName}.`);
    }
    const gstBps = parseScaled(q.gstPercent, 2);
    if (gstBps < 0n || gstBps > 2800n) {
      throw new Error(`GST percent must be between 0% and 28% for ${q.supplierName}.`);
    }
    const gstAmountPaise = divRoundHalfUp(baseCostPaise * gstBps, 10_000n);
    const transportCostPaise = safeOptionalPaise(q.transportCost);
    const loadingCostPaise = safeOptionalPaise(q.loadingCost);
    const insuranceCostPaise = safeOptionalPaise(q.insuranceCost);
    const otherAuthorizedCostPaise = safeOptionalPaise(q.otherAuthorizedCost);

    const landedCostPaise =
      baseCostPaise +
      gstAmountPaise +
      transportCostPaise +
      loadingCostPaise +
      insuranceCostPaise +
      otherAuthorizedCostPaise;

    const qtyScaled = parseScaled(q.quantity, 3);
    const landedCostPerUnitPaise =
      qtyScaled > 0n ? divRoundHalfUp(landedCostPaise * 1000n, qtyScaled) : 0n;

    const reqNum = q.requestedQuantity !== undefined ? Number(q.requestedQuantity) : qtyNum;
    const fulfillsFullQuantity = Number.isFinite(reqNum) ? qtyNum >= reqNum : true;

    const compatibilityFlags: string[] = [];
    if (normToken(q.materialGrade) !== refGrade) {
      compatibilityFlags.push(`Grade mismatch (${q.materialGrade} vs ${quotes[0].materialGrade})`);
    }
    if (normToken(q.specification) !== refSpec) {
      compatibilityFlags.push(`Spec mismatch (${q.specification} vs ${quotes[0].specification})`);
    }
    if (normToken(q.pricingUnit || "unit") !== refUnit) {
      compatibilityFlags.push(`Unit mismatch (${q.pricingUnit} vs ${quotes[0].pricingUnit || "unit"})`);
    }
    if (!fulfillsFullQuantity) {
      compatibilityFlags.push(`Partial availability (${qtyNum} of ${reqNum})`);
    }
    if (q.technicalCompliant === false) {
      compatibilityFlags.push("Technical non-compliance flagged");
    }

    return {
      ...q,
      baseCostPaise,
      gstAmountPaise,
      transportCostPaise,
      loadingCostPaise,
      insuranceCostPaise,
      otherAuthorizedCostPaise,
      landedCostPaise,
      landedCostFormatted: formatPaise(landedCostPaise),
      landedCostPerUnitPaise,
      landedCostPerUnitFormatted: formatPaise(landedCostPerUnitPaise),
      fulfillsFullQuantity,
      compatibilityFlags,
      compositeScore: 0,
      rank: 0,
    };
  });

  const minLanded = computed.reduce(
    (min, q) => (q.landedCostPaise < min ? q.landedCostPaise : min),
    computed[0].landedCostPaise
  );
  const maxDays = Math.max(1, ...computed.map((q) => Math.max(0, q.deliveryDays)));

  for (const q of computed) {
    const costRatio =
      q.landedCostPaise > 0n
        ? Number(divRoundHalfUp(minLanded * 10000n, q.landedCostPaise)) / 100
        : 0;
    const speedScore = Math.max(0, 100 - (Math.max(0, q.deliveryDays) / maxDays) * 100);
    const relScore = Math.max(0, Math.min(100, q.performanceScore));
    q.compositeScore = Math.round((costRatio * 0.6 + speedScore * 0.2 + relScore * 0.2) * 100) / 100;
  }

  computed.sort((a, b) => {
    // Non-compliant quotes never outrank compliant quotes
    const aComp = a.technicalCompliant !== false ? 1 : 0;
    const bComp = b.technicalCompliant !== false ? 1 : 0;
    if (bComp !== aComp) return bComp - aComp;
    if (b.compositeScore !== a.compositeScore) return b.compositeScore - a.compositeScore;
    return a.landedCostPaise < b.landedCostPaise ? -1 : a.landedCostPaise > b.landedCostPaise ? 1 : 0;
  });

  return computed.map((q, idx) => ({ ...q, rank: idx + 1 }));
}

export function buildComparativeStatement(
  reference: { materialGrade: string; specification: string; pricingUnit: RfqPricingUnit; requestedQuantity: number },
  quotes: SupplierQuoteInput[]
): ComparativeStatement {
  const normalized = quotes.map((q) => ({
    ...q,
    requestedQuantity: q.requestedQuantity ?? reference.requestedQuantity,
    pricingUnit: q.pricingUnit ?? reference.pricingUnit,
  }));
  const ranked = compareSupplierQuotes(normalized);

  const refGradeNorm = normToken(reference.materialGrade);
  const refSpecNorm = normToken(reference.specification);
  const refUnitNorm = normToken(reference.pricingUnit);

  const compatible: EvaluatedSupplierQuote[] = [];
  const incompatible: EvaluatedSupplierQuote[] = [];

  for (const q of ranked) {
    const mismatch =
      normToken(q.materialGrade) !== refGradeNorm ||
      normToken(q.specification) !== refSpecNorm ||
      normToken(q.pricingUnit || "") !== refUnitNorm ||
      q.technicalCompliant === false;
    if (mismatch) incompatible.push(q);
    else compatible.push(q);
  }

  const lowestCompliant =
    compatible.length > 0
      ? compatible.reduce((m, q) => (q.landedCostPaise < m ? q.landedCostPaise : m), compatible[0].landedCostPaise)
      : null;
  const highestCompliant =
    compatible.length > 0
      ? compatible.reduce((m, q) => (q.landedCostPaise > m ? q.landedCostPaise : m), compatible[0].landedCostPaise)
      : null;

  return {
    referenceGrade: reference.materialGrade,
    referenceSpecification: reference.specification,
    referenceUnit: reference.pricingUnit,
    rankedQuotes: ranked,
    incompatibleQuotes: incompatible,
    lowestCompliantLandedPaise: lowestCompliant,
    spreadVsHighestPaise:
      lowestCompliant !== null && highestCompliant !== null ? highestCompliant - lowestCompliant : null,
    hasMixedUnits: quotes.some((q) => normToken(q.pricingUnit || reference.pricingUnit) !== refUnitNorm),
    hasSpecMismatch: quotes.some(
      (q) => normToken(q.materialGrade) !== refGradeNorm || normToken(q.specification) !== refSpecNorm
    ),
    hasPartialAvailability: ranked.some((q) => !q.fulfillsFullQuantity),
  };
}

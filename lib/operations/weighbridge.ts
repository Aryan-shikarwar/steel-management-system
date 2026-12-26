/**
 * Weighbridge & Material Reconciliation Engine.
 * Calculates Net = Gross − Tare (canonical kg) and reconciles against PO, supplier invoice,
 * or expected dispatch quantities.
 * NEVER silently overwrites historical weighment records or inventory balances.
 */

export type WeighmentUnit = "kg" | "tonne";

export interface WeighbridgeEvaluation {
  grossWeightKg: number;
  tareWeightKg: number;
  netWeightKg: number;
  expectedWeightKg: number;
  varianceKg: number;
  variancePercent: number;
  tolerancePercent: number;
  status: "matched" | "discrepancy_flagged";
  requiresApproval: boolean;
}

export interface ThreeWayReconciliationResult extends WeighbridgeEvaluation {
  direction: "inward" | "outward";
  purchaseOrderWeightKg: number | null;
  supplierInvoiceWeightKg: number | null;
  invoiceVsActualVarianceKg: number | null;
  invoiceVsActualVariancePercent: number | null;
  poVsInvoiceVarianceKg: number | null;
  flags: string[];
}

export interface ReweighmentDelta {
  originalTicketNumber: string;
  originalNetWeightKg: number;
  reweighedNetWeightKg: number;
  deltaKg: number;
  deltaPercent: number;
  preservesOriginalRecord: true;
}

function round3(n: number): number {
  return Math.round((n + Number.EPSILON) * 1000) / 1000;
}

export function convertWeightToKg(value: number, unit: WeighmentUnit): number {
  if (!Number.isFinite(value)) throw new Error(`Weight must be finite (got ${value}).`);
  if (unit === "kg") return round3(value);
  if (unit === "tonne") return round3(value * 1000);
  throw new Error(`Unsupported weight unit: ${String(unit)}`);
}

/**
 * Enforces explicit unit consistency between gross, tare, and expected readings.
 * Rejects mismatched units unless the caller explicitly sets `allowUnitConversion = true`.
 */
export function assertAndNormalizeWeighmentUnits(params: {
  gross: number;
  grossUnit: WeighmentUnit;
  tare: number;
  tareUnit: WeighmentUnit;
  expected: number;
  expectedUnit: WeighmentUnit;
  allowUnitConversion?: boolean;
}): { grossWeightKg: number; tareWeightKg: number; expectedWeightKg: number } {
  const { gross, grossUnit, tare, tareUnit, expected, expectedUnit, allowUnitConversion = false } = params;
  const allSame = grossUnit === tareUnit && tareUnit === expectedUnit;
  if (!allSame && !allowUnitConversion) {
    throw new Error(
      `Unit mismatch detected (gross=${grossUnit}, tare=${tareUnit}, expected=${expectedUnit}). Align units or enable explicit conversion.`
    );
  }
  return {
    grossWeightKg: convertWeightToKg(gross, grossUnit),
    tareWeightKg: convertWeightToKg(tare, tareUnit),
    expectedWeightKg: convertWeightToKg(expected, expectedUnit),
  };
}

export function evaluateWeighbridgeTicket(params: {
  grossWeightKg: number;
  tareWeightKg: number;
  expectedWeightKg: number;
  tolerancePercent?: number;
}): WeighbridgeEvaluation {
  const { grossWeightKg, tareWeightKg, expectedWeightKg } = params;
  const tolerancePercent = params.tolerancePercent ?? 1.5;

  if (!Number.isFinite(grossWeightKg) || grossWeightKg <= 0) {
    throw new Error("Gross weight (kg) must be strictly positive.");
  }
  if (!Number.isFinite(tareWeightKg) || tareWeightKg < 0) {
    throw new Error("Tare weight (kg) must be non-negative.");
  }
  if (tareWeightKg >= grossWeightKg) {
    throw new Error("Tare weight must be strictly less than gross weight (negative or zero net weight rejected).");
  }
  if (!Number.isFinite(expectedWeightKg) || expectedWeightKg <= 0) {
    throw new Error("Expected weight (kg) must be strictly positive.");
  }
  if (!Number.isFinite(tolerancePercent) || tolerancePercent < 0 || tolerancePercent > 25) {
    throw new Error("Tolerance percent must be between 0% and 25%.");
  }

  const netWeightKg = round3(grossWeightKg - tareWeightKg);
  const varianceKg = round3(netWeightKg - expectedWeightKg);
  const variancePercent = round3((varianceKg / expectedWeightKg) * 100);
  const matched = Math.abs(variancePercent) <= tolerancePercent;

  return {
    grossWeightKg: round3(grossWeightKg),
    tareWeightKg: round3(tareWeightKg),
    netWeightKg,
    expectedWeightKg: round3(expectedWeightKg),
    varianceKg,
    variancePercent,
    tolerancePercent,
    status: matched ? "matched" : "discrepancy_flagged",
    requiresApproval: !matched,
  };
}

/**
 * Supports first-pass / second-pass weighment capture regardless of order
 * (loaded-first for inward OR empty-first for outward), rejecting impossible readings.
 */
export function evaluateTwoPassWeighment(params: {
  firstPassKg: number;
  secondPassKg: number;
  firstPassType: "gross" | "tare";
  expectedWeightKg: number;
  tolerancePercent?: number;
}): WeighbridgeEvaluation {
  const grossWeightKg = params.firstPassType === "gross" ? params.firstPassKg : params.secondPassKg;
  const tareWeightKg = params.firstPassType === "tare" ? params.firstPassKg : params.secondPassKg;
  return evaluateWeighbridgeTicket({
    grossWeightKg,
    tareWeightKg,
    expectedWeightKg: params.expectedWeightKg,
    tolerancePercent: params.tolerancePercent,
  });
}

/**
 * Reconciles PO qty, supplier invoice qty, and actual weighbridge weight (inward)
 * or expected dispatch qty vs actual dispatched weight (outward).
 */
export function reconcileThreeWayWeighment(params: {
  direction: "inward" | "outward";
  grossWeightKg: number;
  tareWeightKg: number;
  expectedWeightKg: number;
  supplierInvoiceWeightKg?: number;
  tolerancePercent?: number;
}): ThreeWayReconciliationResult {
  const base = evaluateWeighbridgeTicket({
    grossWeightKg: params.grossWeightKg,
    tareWeightKg: params.tareWeightKg,
    expectedWeightKg: params.expectedWeightKg,
    tolerancePercent: params.tolerancePercent,
  });

  const flags: string[] = [];
  if (Math.abs(base.variancePercent) > base.tolerancePercent) {
    flags.push(
      `${params.direction === "inward" ? "PO vs Actual" : "Expected vs Dispatched"} variance (${base.variancePercent}%) exceeds ±${base.tolerancePercent}% tolerance.`
    );
  }

  let invWt: number | null = null;
  let invVsActualKg: number | null = null;
  let invVsActualPct: number | null = null;
  let poVsInvKg: number | null = null;

  if (params.supplierInvoiceWeightKg !== undefined) {
    if (!Number.isFinite(params.supplierInvoiceWeightKg) || params.supplierInvoiceWeightKg <= 0) {
      throw new Error("Supplier invoice weight (kg) must be strictly positive.");
    }
    invWt = round3(params.supplierInvoiceWeightKg);
    invVsActualKg = round3(base.netWeightKg - invWt);
    invVsActualPct = round3((invVsActualKg / invWt) * 100);
    poVsInvKg = round3(invWt - base.expectedWeightKg);

    if (Math.abs(invVsActualPct) > base.tolerancePercent) {
      flags.push(
        `Supplier Invoice vs Actual variance (${invVsActualPct}%) exceeds ±${base.tolerancePercent}% tolerance.`
      );
    }
  }

  const flagged = flags.length > 0;
  return {
    ...base,
    direction: params.direction,
    purchaseOrderWeightKg: params.direction === "inward" ? base.expectedWeightKg : null,
    supplierInvoiceWeightKg: invWt,
    invoiceVsActualVarianceKg: invVsActualKg,
    invoiceVsActualVariancePercent: invVsActualPct,
    poVsInvoiceVarianceKg: poVsInvKg,
    flags,
    status: flagged ? "discrepancy_flagged" : "matched",
    requiresApproval: flagged,
  };
}

/** Computes a deterministic key to detect duplicate weighbridge slips without mutating history. */
export function buildWeighbridgeDuplicateKey(params: {
  vehicleNumber: string;
  grossWeightKg: number;
  tareWeightKg: number;
  referenceCode?: string;
  weighedAtIso?: string;
}): string {
  const plate = params.vehicleNumber.replace(/[\s-]+/g, "").toUpperCase();
  const ref = (params.referenceCode || "MANUAL").trim().toUpperCase();
  const day = (params.weighedAtIso || new Date().toISOString()).slice(0, 10);
  return `${plate}|${ref}|${round3(params.grossWeightKg)}|${round3(params.tareWeightKg)}|${day}`;
}

/** Calculates delta for a reweighment linked to an immutable original ticket. */
export function evaluateReweighment(params: {
  originalTicketNumber: string;
  originalNetWeightKg: number;
  reweighedGrossKg: number;
  reweighedTareKg: number;
}): ReweighmentDelta {
  if (!Number.isFinite(params.originalNetWeightKg) || params.originalNetWeightKg <= 0) {
    throw new Error("Original net weight must be strictly positive.");
  }
  const ev = evaluateWeighbridgeTicket({
    grossWeightKg: params.reweighedGrossKg,
    tareWeightKg: params.reweighedTareKg,
    expectedWeightKg: params.originalNetWeightKg,
  });
  return {
    originalTicketNumber: params.originalTicketNumber,
    originalNetWeightKg: round3(params.originalNetWeightKg),
    reweighedNetWeightKg: ev.netWeightKg,
    deltaKg: ev.varianceKg,
    deltaPercent: ev.variancePercent,
    preservesOriginalRecord: true,
  };
}

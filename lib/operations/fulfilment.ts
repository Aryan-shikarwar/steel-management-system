/**
 * Order Fulfilment Command Centre — Strict Server-Validated Finite State Machine.
 * Enforces:
 *   - Allowed transitions across all 8 canonical states
 *   - Pre-dispatch stock reservation & quantity verification (blocks unreserved dispatch)
 *   - Partial fulfilment tracking per line item
 */

export const FULFILMENT_STATES = [
  "CONFIRMED",
  "RESERVED",
  "PICKING",
  "READY_FOR_LOADING",
  "LOADED",
  "DISPATCHED",
  "DELIVERED",
  "CANCELLED",
] as const;

export type FulfilmentState = (typeof FULFILMENT_STATES)[number];

const ALLOWED_TRANSITIONS: Record<FulfilmentState, readonly FulfilmentState[]> = {
  CONFIRMED: ["RESERVED", "CANCELLED"],
  RESERVED: ["PICKING", "CANCELLED"],
  PICKING: ["READY_FOR_LOADING", "CANCELLED"],
  READY_FOR_LOADING: ["LOADED", "CANCELLED"],
  LOADED: ["DISPATCHED", "CANCELLED"],
  DISPATCHED: ["DELIVERED"],
  DELIVERED: [],
  CANCELLED: [],
};

export interface FulfilmentLineCheck {
  orderedQty: number;
  reservedQty: number;
  dispatchedQty: number;
  batchNumber?: string | null;
}

export interface DispatchReadinessResult {
  ready: boolean;
  isPartial: boolean;
  fulfilmentPercent: number;
  blockers: string[];
}

export function validateFulfilmentTransition(
  from: FulfilmentState,
  to: FulfilmentState
): { allowed: true } | { allowed: false; error: string } {
  if (from === to) {
    return { allowed: false, error: `Order is already in state ${from}.` };
  }
  const allowed = ALLOWED_TRANSITIONS[from] ?? [];
  if (!allowed.includes(to)) {
    return {
      allowed: false,
      error: `Invalid fulfilment transition: ${from} → ${to}. Allowed next states: ${allowed.join(", ") || "none (terminal)"}.`,
    };
  }
  return { allowed: true };
}

export function getNextAllowedStates(from: FulfilmentState): readonly FulfilmentState[] {
  return ALLOWED_TRANSITIONS[from] ?? [];
}

/**
 * Verifies stock reservation and non-zero picked/dispatched quantities before advancing
 * an order to DISPATCHED — prevents dispatching unreserved inventory.
 */
export function evaluateDispatchReadiness(
  lines: FulfilmentLineCheck[]
): DispatchReadinessResult {
  const blockers: string[] = [];
  if (!lines.length) {
    return {
      ready: false,
      isPartial: false,
      fulfilmentPercent: 0,
      blockers: ["Cannot dispatch order without allocated/reserved fulfilment lines."],
    };
  }

  let totalOrdered = 0;
  let totalDispatched = 0;

  for (let i = 0; i < lines.length; i++) {
    const l = lines[i];
    if (!Number.isFinite(l.orderedQty) || l.orderedQty <= 0) {
      blockers.push(`Line ${i + 1}: ordered quantity must be positive.`);
      continue;
    }
    if (!Number.isFinite(l.reservedQty) || l.reservedQty <= 0) {
      blockers.push(`Line ${i + 1}: no stock reserved — cannot dispatch unreserved stock.`);
    }
    if (l.dispatchedQty > l.reservedQty) {
      blockers.push(`Line ${i + 1}: dispatched quantity (${l.dispatchedQty}) exceeds reserved (${l.reservedQty}).`);
    }
    if (l.dispatchedQty < 0) {
      blockers.push(`Line ${i + 1}: dispatched quantity cannot be negative.`);
    }
    totalOrdered += l.orderedQty;
    totalDispatched += Math.max(0, l.dispatchedQty);
  }

  if (totalDispatched <= 0) {
    blockers.push("At least one unit must be allocated for dispatch.");
  }

  const pct =
    totalOrdered > 0 ? Math.min(100, Math.round((totalDispatched / totalOrdered) * 10000) / 100) : 0;

  return {
    ready: blockers.length === 0,
    isPartial: totalDispatched > 0 && totalDispatched < totalOrdered,
    fulfilmentPercent: pct,
    blockers,
  };
}

/**
 * Customer-Specific Dynamic Pricing & Margin Protection Engine.
 * All authoritative monetary math uses exact BigInt integer paise (zero floating-point drift).
 */

import { divRoundHalfUp, formatPaise, parseScaled, toPaise, type Paise } from "../finance/decimal.ts";
import { getRoleMaxDiscountPercent } from "../auth/permissions.ts";
import type { UserRoleType } from "../../types/database.types.ts";

export interface CustomerPriceRule {
  id: string;
  customer_id: string;
  variant_id: string;
  pricing_mode: "fixed_unit_price" | "discount_percent";
  unit_price: number | string | null;
  discount_percent: number | string | null;
  min_quantity: number | string;
  priority: number;
  effective_from: string;
  effective_to: string | null;
  is_active: boolean;
}

export interface ResolvedCustomerPrice {
  standardUnitPricePaise: Paise;
  resolvedUnitPricePaise: Paise;
  appliedRuleId: string | null;
  pricingSource: "standard_catalog" | "customer_fixed_contract" | "customer_volume_discount";
  effectiveDiscountPercent: number;
}

/**
 * Selects the highest-priority active customer price rule eligible for the given date & quantity.
 * Priority: lower `priority` number wins; tie-breaker favors higher `min_quantity`.
 */
export function resolveCustomerUnitPricePaise(params: {
  standardUnitPrice: string | number;
  customerId: string;
  variantId: string;
  quantity: number | string;
  asOfDate?: string; // YYYY-MM-DD
  rules: CustomerPriceRule[];
}): ResolvedCustomerPrice {
  const stdPaise = toPaise(params.standardUnitPrice);
  const qtyMilli = parseScaled(params.quantity, 3);
  const asOf = (params.asOfDate ?? new Date().toISOString().slice(0, 10)).slice(0, 10);

  if (stdPaise <= 0n) {
    throw new Error("Standard unit price must be strictly positive.");
  }

  const eligible = params.rules
    .filter((r) => {
      if (!r.is_active) return false;
      if (r.customer_id !== params.customerId || r.variant_id !== params.variantId) return false;
      if (r.effective_from.slice(0, 10) > asOf) return false;
      if (r.effective_to && r.effective_to.slice(0, 10) < asOf) return false;
      return qtyMilli >= parseScaled(r.min_quantity, 3);
    })
    .sort((a, b) => {
      if (a.priority !== b.priority) return a.priority - b.priority;
      const diff = parseScaled(b.min_quantity, 3) - parseScaled(a.min_quantity, 3);
      return diff > 0n ? 1 : diff < 0n ? -1 : 0;
    });

  const best = eligible[0];
  if (!best) {
    return {
      standardUnitPricePaise: stdPaise,
      resolvedUnitPricePaise: stdPaise,
      appliedRuleId: null,
      pricingSource: "standard_catalog",
      effectiveDiscountPercent: 0,
    };
  }

  let resolved = stdPaise;
  let source: ResolvedCustomerPrice["pricingSource"] = "standard_catalog";

  if (best.pricing_mode === "fixed_unit_price" && best.unit_price !== null) {
    resolved = toPaise(best.unit_price);
    source = "customer_fixed_contract";
  } else if (best.pricing_mode === "discount_percent" && best.discount_percent !== null) {
    const discBps = parseScaled(best.discount_percent, 2); // 100 bps = 1%
    const clampedBps = discBps < 0n ? 0n : discBps > 10000n ? 10000n : discBps;
    resolved = divRoundHalfUp(stdPaise * (10000n - clampedBps), 10000n);
    source = "customer_volume_discount";
  }

  const effectiveDiscountPercent =
    stdPaise > 0n
      ? Number(divRoundHalfUp((stdPaise - resolved) * 10000n, stdPaise)) / 100
      : 0;

  return {
    standardUnitPricePaise: stdPaise,
    resolvedUnitPricePaise: resolved,
    appliedRuleId: best.id,
    pricingSource: source,
    effectiveDiscountPercent,
  };
}

export interface MarginProtectionResult {
  allowed: boolean;
  requiresApproval: boolean;
  approvalType: "none" | "discount_approval" | "margin_exception" | "both";
  netUnitPricePaise: Paise;
  costUnitPricePaise: Paise;
  grossMarginPerUnitPaise: Paise;
  marginPercent: number;
  minMarginPercent: number;
  discountPercent: number;
  roleMaxDiscountPercent: number;
  reasons: string[];
  summary: string;
}

/**
 * Evaluates exact BigInt gross margin floor and role-based discount limits.
 * Blocks direct approval whenever margin < minMarginPercent OR discount > role limit.
 */
export function evaluateMarginProtection(params: {
  role: UserRoleType | null | undefined;
  catalogUnitPrice: string | number;
  offeredUnitPrice: string | number;
  landedCostUnitPrice: string | number;
  minMarginPercent: number;
}): MarginProtectionResult {
  const catalogPaise = toPaise(params.catalogUnitPrice);
  const offeredPaise = toPaise(params.offeredUnitPrice);
  const costPaise = toPaise(params.landedCostUnitPrice);
  const minMargin = Math.max(0, Math.min(100, Number(params.minMarginPercent) || 0));
  const roleMaxDiscount = getRoleMaxDiscountPercent(params.role);

  if (offeredPaise <= 0n) {
    throw new Error("Offered unit price must be strictly positive.");
  }
  if (costPaise < 0n) {
    throw new Error("Cost price cannot be negative.");
  }

  const grossMarginPerUnitPaise = offeredPaise - costPaise;
  const marginBps = divRoundHalfUp(grossMarginPerUnitPaise * 10000n, offeredPaise);
  const marginPercent = Number(marginBps) / 100;

  const discountBps =
    catalogPaise > 0n && offeredPaise < catalogPaise
      ? divRoundHalfUp((catalogPaise - offeredPaise) * 10000n, catalogPaise)
      : 0n;
  const discountPercent = Number(discountBps) / 100;

  const marginBreached = costPaise > 0n && marginPercent < minMargin;
  const discountBreached = discountPercent > roleMaxDiscount;

  const reasons: string[] = [];
  if (discountBreached) {
    reasons.push(
      `Discount ${discountPercent.toFixed(2)}% exceeds role limit of ${roleMaxDiscount.toFixed(2)}%.`
    );
  }
  if (marginBreached) {
    reasons.push(
      `Gross margin ${marginPercent.toFixed(2)}% (₹${formatPaise(grossMarginPerUnitPaise)}/unit) is below floor of ${minMargin.toFixed(2)}%.`
    );
  }

  let approvalType: MarginProtectionResult["approvalType"] = "none";
  if (discountBreached && marginBreached) approvalType = "both";
  else if (marginBreached) approvalType = "margin_exception";
  else if (discountBreached) approvalType = "discount_approval";

  return {
    allowed: reasons.length === 0,
    requiresApproval: reasons.length > 0,
    approvalType,
    netUnitPricePaise: offeredPaise,
    costUnitPricePaise: costPaise,
    grossMarginPerUnitPaise,
    marginPercent,
    minMarginPercent: minMargin,
    discountPercent,
    roleMaxDiscountPercent: roleMaxDiscount,
    reasons,
    summary:
      reasons.length === 0
        ? `Margin ${marginPercent.toFixed(2)}% and discount ${discountPercent.toFixed(2)}% within policy.`
        : reasons.join(" "),
  };
}

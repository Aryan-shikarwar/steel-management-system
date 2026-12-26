import type { UserRoleType } from "@/types/database.types";
import {
  canApproveDiscount,
  canApproveLargeStockAdjustment,
  canOverrideNegativeStock,
  getRoleMaxDiscountPercent,
} from "../auth/permissions.ts";

export const STOCK_ADJUSTMENT_APPROVAL_THRESHOLD = 1000;

export interface DiscountCheckInput {
  role: UserRoleType | null | undefined;
  subtotal: number;
  discountAmount: number;
  /** Verified role of an explicit approver, if an approval workflow authorized this discount */
  approverRole?: UserRoleType | null;
}

export function validateDiscountAuthorization(
  input: DiscountCheckInput
): { allowed: true; discountPercent: number } | { allowed: false; error: string } {
  const subtotal = Number(input.subtotal) || 0;
  const discountAmount = Math.max(0, Number(input.discountAmount) || 0);

  if (discountAmount === 0) {
    return { allowed: true, discountPercent: 0 };
  }
  if (subtotal <= 0) {
    return { allowed: false, error: "Discount cannot be applied when subtotal is zero or negative." };
  }
  if (discountAmount > subtotal) {
    return { allowed: false, error: "Discount amount cannot exceed the invoice subtotal." };
  }

  const discountPercent = Math.round((discountAmount / subtotal) * 10000) / 100;
  const maxAllowed = getRoleMaxDiscountPercent(input.role);

  if (discountPercent <= maxAllowed) {
    return { allowed: true, discountPercent };
  }

  if (input.approverRole && canApproveDiscount(input.approverRole)) {
    const approverMax = getRoleMaxDiscountPercent(input.approverRole);
    if (discountPercent <= approverMax) {
      return { allowed: true, discountPercent };
    }
  }

  return {
    allowed: false,
    error: `Discount of ${discountPercent.toFixed(2)}% exceeds your role limit of ${maxAllowed}%. Manager or Owner approval is required.`,
  };
}

export function validateStockAdjustmentAuthorization(input: {
  role: UserRoleType | null | undefined;
  quantity: number;
  allowNegativeStockOverride?: boolean;
}): { allowed: true } | { allowed: false; error: string } {
  const absQty = Math.abs(Number(input.quantity) || 0);

  if (input.allowNegativeStockOverride && !canOverrideNegativeStock(input.role)) {
    return {
      allowed: false,
      error: "Only an Owner or Super Admin may authorize a negative-stock override.",
    };
  }

  if (
    absQty > STOCK_ADJUSTMENT_APPROVAL_THRESHOLD &&
    !canApproveLargeStockAdjustment(input.role)
  ) {
    return {
      allowed: false,
      error: `Stock adjustments exceeding ${STOCK_ADJUSTMENT_APPROVAL_THRESHOLD} units require Inventory Manager, Manager, Owner, or Super Admin approval.`,
    };
  }

  return { allowed: true };
}

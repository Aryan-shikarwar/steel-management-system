export interface BillingLineCalculationInput {
  quantity: number;
  standardPrice: number;
  unitPrice: number;
  taxRate?: number | null;
}

export interface BillingLineCalculationResult {
  lineGrossTotal: number;
  lineDiscountAmount: number;
  taxRate: number;
  lineTaxableAmount: number;
  lineTaxAmount: number;
}

export interface InvoiceCalculationInput {
  items: BillingLineCalculationInput[];
  discountType?: "none" | "percentage" | "fixed";
  discountValue?: number;
  agreedTotal?: number | null;
  isInterState?: boolean;
  defaultTaxRate?: number;
}

export interface InvoiceCalculationResult {
  lines: BillingLineCalculationResult[];
  subtotal: number;
  discountType: "none" | "percentage" | "fixed";
  discountValue: number;
  discountAmount: number;
  taxableAmount: number;
  totalTaxAmount: number;
  cgstAmount: number;
  sgstAmount: number;
  igstAmount: number;
  rawGrandTotal: number;
  roundOff: number;
  grandTotal: number;
}

export function roundPaise(amount: number): number {
  if (!Number.isFinite(amount)) return 0;
  return Math.round((amount + Number.EPSILON) * 100) / 100;
}

/**
 * Single source of truth for invoice subtotal, discount, GST (CGST/SGST/IGST), and round-off.
 * - Preserves 0% tax-exempt items (`??`, never `||`).
 * - Guarantees `cgstAmount + sgstAmount === totalTaxAmount` with exact paise rounding.
 */
export function calculateInvoiceTotals(
  input: InvoiceCalculationInput
): InvoiceCalculationResult {
  const defaultTaxRate = input.defaultTaxRate ?? 18;
  const discountType = input.discountType || "none";
  const isInterState = Boolean(input.isInterState);

  let subtotal = 0;

  const lines: BillingLineCalculationResult[] = input.items.map((item) => {
    const qty = Number(item.quantity) || 0;
    const stdPrice = Number(item.standardPrice) || 0;
    const effPrice = Number(item.unitPrice) || 0;
    const taxRate =
      item.taxRate !== null && item.taxRate !== undefined && Number.isFinite(Number(item.taxRate))
        ? Math.min(100, Math.max(0, Number(item.taxRate)))
        : defaultTaxRate;

    const lineGrossTotal = roundPaise(qty * effPrice);
    const lineDiscountAmount = roundPaise(Math.max(0, (stdPrice - effPrice) * qty));
    subtotal = roundPaise(subtotal + lineGrossTotal);

    return {
      lineGrossTotal,
      lineDiscountAmount,
      taxRate,
      lineTaxableAmount: lineGrossTotal,
      lineTaxAmount: 0,
    };
  });

  let discountAmount = 0;
  let discountValue = Number(input.discountValue) || 0;

  if (
    input.agreedTotal !== undefined &&
    input.agreedTotal !== null &&
    Number(input.agreedTotal) > 0 &&
    Number(input.agreedTotal) <= subtotal
  ) {
    discountAmount = roundPaise(subtotal - Number(input.agreedTotal));
    discountValue = discountAmount;
  } else if (discountType === "percentage") {
    const pct = Math.min(100, Math.max(0, discountValue));
    discountValue = pct;
    discountAmount = roundPaise((subtotal * pct) / 100);
  } else if (discountType === "fixed") {
    discountValue = Math.max(0, discountValue);
    discountAmount = roundPaise(Math.min(subtotal, discountValue));
  } else {
    discountValue = 0;
    discountAmount = 0;
  }

  const taxableAmount = roundPaise(Math.max(0, subtotal - discountAmount));
  const discountRatio = subtotal > 0 ? taxableAmount / subtotal : 0;

  // Allocate invoice-level discount proportionally across lines so per-item GST rates are honored accurately.
  let totalTaxAmount = 0;
  let allocatedTaxableSum = 0;

  lines.forEach((line, idx) => {
    const lineTaxable =
      idx === lines.length - 1
        ? roundPaise(Math.max(0, taxableAmount - allocatedTaxableSum))
        : roundPaise(line.lineGrossTotal * discountRatio);
    allocatedTaxableSum = roundPaise(allocatedTaxableSum + lineTaxable);

    const lineTax = roundPaise((lineTaxable * line.taxRate) / 100);
    line.lineTaxableAmount = lineTaxable;
    line.lineTaxAmount = lineTax;
    totalTaxAmount = roundPaise(totalTaxAmount + lineTax);
  });

  let cgstAmount = 0;
  let sgstAmount = 0;
  let igstAmount = 0;

  if (isInterState) {
    igstAmount = totalTaxAmount;
  } else {
    // Exact paise split so CGST + SGST always equals totalTaxAmount
    cgstAmount = roundPaise(totalTaxAmount / 2);
    sgstAmount = roundPaise(totalTaxAmount - cgstAmount);
  }

  const rawGrandTotal = roundPaise(taxableAmount + totalTaxAmount);
  const grandTotal = Math.round(rawGrandTotal);
  const roundOff = roundPaise(grandTotal - rawGrandTotal);

  return {
    lines,
    subtotal,
    discountType,
    discountValue,
    discountAmount,
    taxableAmount,
    totalTaxAmount,
    cgstAmount,
    sgstAmount,
    igstAmount,
    rawGrandTotal,
    roundOff,
    grandTotal,
  };
}

/**
 * Generates a collision-resistant invoice number suffix using Web Crypto when available.
 */
export function generateInvoiceNumber(prefix: string = "INV-", date: Date = new Date()): string {
  const year = date.getFullYear();
  const bytes = new Uint8Array(3);
  if (typeof globalThis.crypto !== "undefined" && globalThis.crypto.getRandomValues) {
    globalThis.crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < 3; i++) {
      bytes[i] = Math.floor(Math.random() * 256);
    }
  }
  const suffix = Array.from(bytes, (b) => b.toString(16).padStart(2, "0"))
    .join("")
    .toUpperCase();
  const cleanPrefix = prefix.endsWith("-") ? prefix : `${prefix}-`;
  return `${cleanPrefix}${year}-${suffix}`;
}

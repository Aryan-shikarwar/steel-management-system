/**
 * Exact Decimal / Scaled-Integer Financial Arithmetic Engine (BigInt-backed).
 *
 * ZERO floating-point arithmetic is used for authoritative monetary amounts.
 * Internal representations:
 *   - Money (INR): integer paise (scale 10^2; ₹1.00 = 100n paise)
 *   - Quantity / Rate: scaled integer (scale 10^3 or 10^4)
 *   - Tax / Discount basis points: 100 bps = 1.00% (10000 bps = 100.00%)
 */

export type Paise = bigint;

/**
 * Parses a decimal string or number into a scaled BigInt using half-up rounding.
 * Example: parseScaled("123.456", 2) === 12346n
 */
export function parseScaled(value: string | number | bigint, scale: number): bigint {
  if (typeof value === "bigint") {
    return value * 10n ** BigInt(scale);
  }

  const raw = typeof value === "number" ? value.toString() : value.trim();
  if (!raw || raw.toLowerCase() === "nan") {
    throw new Error(`Invalid decimal value: "${String(value)}"`);
  }

  // Handle scientific notation from JS numbers (e.g. 1e-7)
  let normalized = raw;
  if (/[eE]/.test(raw)) {
    const num = Number(raw);
    if (!Number.isFinite(num)) {
      throw new Error(`Non-finite decimal value: "${raw}"`);
    }
    normalized = num.toFixed(Math.max(scale + 4, 12));
  }

  const match = normalized.match(/^([+-]?)(\d+)(?:\.(\d+))?$/);
  if (!match) {
    throw new Error(`Malformed decimal string: "${raw}"`);
  }

  const sign = match[1] === "-" ? -1n : 1n;
  const intPart = match[2];
  const fracPart = match[3] || "";

  const padded = fracPart.padEnd(scale + 1, "0");
  const kept = padded.slice(0, scale);
  const roundDigit = Number(padded[scale] || "0");

  let result = BigInt(intPart + kept);
  if (roundDigit >= 5) {
    result += 1n;
  }

  return sign * result;
}

/**
 * Converts a rupee string/number to exact integer paise (scale 2).
 */
export function toPaise(value: string | number | bigint): Paise {
  return parseScaled(value, 2);
}

/**
 * Formats integer paise to an exact canonical decimal string ("1234.50").
 */
export function formatPaise(paise: Paise): string {
  const negative = paise < 0n;
  const abs = negative ? -paise : paise;
  const rupees = abs / 100n;
  const cents = abs % 100n;
  return `${negative ? "-" : ""}${rupees.toString()}.${cents.toString().padStart(2, "0")}`;
}

/**
 * Exact integer division with half-up rounding: round(numerator / denominator).
 */
export function divRoundHalfUp(numerator: bigint, denominator: bigint): bigint {
  if (denominator === 0n) {
    throw new Error("Division by zero in exact decimal arithmetic.");
  }
  const negative = (numerator < 0n) !== (denominator < 0n);
  const absNum = numerator < 0n ? -numerator : numerator;
  const absDen = denominator < 0n ? -denominator : denominator;
  const quotient = absNum / absDen;
  const remainder = absNum % absDen;
  const rounded = remainder * 2n >= absDen ? quotient + 1n : quotient;
  return negative ? -rounded : rounded;
}

/**
 * Computes exact line gross amount = roundHalfUp(qty * unitPrice) in paise.
 * Quantity parsed to 3 decimals (milli-units, matching SQL NUMERIC(14,3)).
 */
export function multiplyQtyByPricePaise(
  quantity: string | number,
  unitPrice: string | number
): Paise {
  const qtyMilli = parseScaled(quantity, 3); // scale 3
  const pricePaise = toPaise(unitPrice); // scale 2
  // qtyMilli * pricePaise has scale 5 -> divide by 1000 to get scale 2 (paise)
  return divRoundHalfUp(qtyMilli * pricePaise, 1000n);
}

/**
 * Computes percentage of paise using exact basis points (scale 2 percent: 18.00% = 1800 bps).
 */
export function percentOfPaise(amountPaise: Paise, percent: string | number): Paise {
  const bps = parseScaled(percent, 2); // 100.00% -> 10000n
  return divRoundHalfUp(amountPaise * bps, 10_000n);
}

export interface ExactInvoiceLineInput {
  quantity: string | number;
  standardUnitPrice: string | number;
  unitPrice: string | number;
  taxRatePercent: string | number; // e.g. 0, 5, 12, 18, 28
  unitCost?: string | number; // optional COGS per unit for profit calculation
}

export interface ExactInvoiceLineResult {
  grossPaise: Paise;
  lineDiscountPaise: Paise;
  taxRateBps: bigint;
  taxablePaise: Paise;
  taxPaise: Paise;
  totalWithTaxPaise: Paise;
  cogsPaise: Paise;
}

export interface ExactInvoiceInput {
  items: ExactInvoiceLineInput[];
  discountType?: "none" | "percentage" | "fixed";
  discountValue?: string | number;
  isInterState?: boolean;
  roundToRupee?: boolean;
}

export interface ExactInvoiceResult {
  lines: ExactInvoiceLineResult[];
  subtotalPaise: Paise;
  discountPaise: Paise;
  taxablePaise: Paise;
  totalTaxPaise: Paise;
  cgstPaise: Paise;
  sgstPaise: Paise;
  igstPaise: Paise;
  rawGrandTotalPaise: Paise;
  roundOffPaise: Paise;
  grandTotalPaise: Paise;
  totalCogsPaise: Paise;
  grossProfitPaise: Paise;
  grossMarginPercent: string; // formatted to 2 decimal places
}

/**
 * Exact, zero-float ERP invoice, GST, discount, round-off, and profit calculator.
 * Guarantees:
 *   - taxablePaise === subtotalPaise - discountPaise
 *   - sum(lines[i].taxablePaise) === taxablePaise (last line absorbs rounding remainder)
 *   - sum(lines[i].taxPaise) === totalTaxPaise
 *   - cgstPaise + sgstPaise + igstPaise === totalTaxPaise
 *   - rawGrandTotalPaise + roundOffPaise === grandTotalPaise
 *   - grossProfitPaise === taxablePaise - totalCogsPaise (excludes GST!)
 */
export function calculateExactInvoice(input: ExactInvoiceInput): ExactInvoiceResult {
  if (input.items.length === 0) {
    throw new Error("Invoice must contain at least one line item.");
  }

  let subtotalPaise = 0n;
  let totalCogsPaise = 0n;

  const lines: ExactInvoiceLineResult[] = input.items.map((item) => {
    const qtyMilli = parseScaled(item.quantity, 3);
    if (qtyMilli <= 0n) {
      throw new Error("Line item quantity must be strictly positive.");
    }
    const unitPricePaise = toPaise(item.unitPrice);
    const stdPricePaise = toPaise(item.standardUnitPrice);
    if (unitPricePaise < 0n || stdPricePaise < 0n) {
      throw new Error("Line item price cannot be negative.");
    }
    const taxRateBps = parseScaled(item.taxRatePercent, 2);
    if (taxRateBps < 0n || taxRateBps > 10_000n) {
      throw new Error("Tax rate must be between 0% and 100%.");
    }

    const grossPaise = divRoundHalfUp(qtyMilli * unitPricePaise, 1000n);
    const stdGrossPaise = divRoundHalfUp(qtyMilli * stdPricePaise, 1000n);
    const lineDiscountPaise = stdGrossPaise > grossPaise ? stdGrossPaise - grossPaise : 0n;

    const unitCostPaise = item.unitCost !== undefined ? toPaise(item.unitCost) : 0n;
    const cogsPaise = divRoundHalfUp(qtyMilli * unitCostPaise, 1000n);

    subtotalPaise += grossPaise;
    totalCogsPaise += cogsPaise;

    return {
      grossPaise,
      lineDiscountPaise,
      taxRateBps,
      taxablePaise: grossPaise,
      taxPaise: 0n,
      totalWithTaxPaise: grossPaise,
      cogsPaise,
    };
  });

  // Compute invoice-level discount
  let discountPaise = 0n;
  const discountType = input.discountType || "none";
  if (discountType === "percentage") {
    const pctBps = parseScaled(input.discountValue ?? 0, 2);
    if (pctBps < 0n || pctBps > 10_000n) {
      throw new Error("Discount percentage must be between 0% and 100%.");
    }
    discountPaise = divRoundHalfUp(subtotalPaise * pctBps, 10_000n);
  } else if (discountType === "fixed") {
    discountPaise = toPaise(input.discountValue ?? 0);
    if (discountPaise < 0n) {
      throw new Error("Fixed discount cannot be negative.");
    }
    if (discountPaise > subtotalPaise) {
      throw new Error("Discount amount cannot exceed subtotal.");
    }
  }

  const taxablePaise = subtotalPaise - discountPaise;

  // Allocate discount pro-rata across lines so mixed GST rates are exact
  let allocatedTaxable = 0n;
  let totalTaxPaise = 0n;

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const lineTaxable =
      i === lines.length - 1
        ? taxablePaise - allocatedTaxable
        : subtotalPaise > 0n
          ? divRoundHalfUp(line.grossPaise * taxablePaise, subtotalPaise)
          : 0n;
    allocatedTaxable += lineTaxable;

    const lineTax = divRoundHalfUp(lineTaxable * line.taxRateBps, 10_000n);
    line.taxablePaise = lineTaxable;
    line.taxPaise = lineTax;
    line.totalWithTaxPaise = lineTaxable + lineTax;
    totalTaxPaise += lineTax;
  }

  let cgstPaise = 0n;
  let sgstPaise = 0n;
  let igstPaise = 0n;

  if (input.isInterState) {
    igstPaise = totalTaxPaise;
  } else {
    cgstPaise = totalTaxPaise / 2n;
    sgstPaise = totalTaxPaise - cgstPaise;
  }

  const rawGrandTotalPaise = taxablePaise + totalTaxPaise;
  let grandTotalPaise = rawGrandTotalPaise;
  if (input.roundToRupee !== false) {
    const wholeRupees = divRoundHalfUp(rawGrandTotalPaise, 100n);
    grandTotalPaise = wholeRupees * 100n;
  }
  const roundOffPaise = grandTotalPaise - rawGrandTotalPaise;

  // Profit calculated strictly on revenue EXCLUDING GST
  const grossProfitPaise = taxablePaise - totalCogsPaise;
  const grossMarginBps =
    taxablePaise > 0n ? divRoundHalfUp(grossProfitPaise * 10_000n, taxablePaise) : 0n;

  return {
    lines,
    subtotalPaise,
    discountPaise,
    taxablePaise,
    totalTaxPaise,
    cgstPaise,
    sgstPaise,
    igstPaise,
    rawGrandTotalPaise,
    roundOffPaise,
    grandTotalPaise,
    totalCogsPaise,
    grossProfitPaise,
    grossMarginPercent: formatPaise(grossMarginBps),
  };
}

export interface PaymentAllocationTarget {
  invoiceId: string;
  dueDate: string;
  outstandingPaise: Paise;
}

export interface PaymentAllocationEntry {
  invoiceId: string;
  allocatedPaise: Paise;
  remainingOutstandingPaise: Paise;
}

/**
 * Allocates a customer payment across open invoices using FIFO (earliest due date first)
 * without ever over-allocating or losing a single paisa.
 */
export function allocatePaymentFifo(
  paymentPaise: Paise,
  invoices: PaymentAllocationTarget[]
): {
  allocations: PaymentAllocationEntry[];
  totalAllocatedPaise: Paise;
  unappliedCreditPaise: Paise;
} {
  if (paymentPaise <= 0n) {
    throw new Error("Payment amount must be strictly positive.");
  }

  const sorted = [...invoices]
    .filter((inv) => inv.outstandingPaise > 0n)
    .sort((a, b) => a.dueDate.localeCompare(b.dueDate));

  let remaining = paymentPaise;
  let totalAllocatedPaise = 0n;
  const allocations: PaymentAllocationEntry[] = [];

  for (const inv of sorted) {
    if (remaining <= 0n) break;
    const alloc = remaining >= inv.outstandingPaise ? inv.outstandingPaise : remaining;
    remaining -= alloc;
    totalAllocatedPaise += alloc;
    allocations.push({
      invoiceId: inv.invoiceId,
      allocatedPaise: alloc,
      remainingOutstandingPaise: inv.outstandingPaise - alloc,
    });
  }

  return {
    allocations,
    totalAllocatedPaise,
    unappliedCreditPaise: remaining,
  };
}

/**
 * Computes exact outstanding balance for an invoice accounting for payments and credit notes.
 */
export function computeOutstandingBalance(params: {
  invoiceTotalPaise: Paise;
  paymentsPaise: readonly Paise[];
  creditNotesPaise: readonly Paise[];
}): {
  paidPaise: Paise;
  creditedPaise: Paise;
  balancePaise: Paise;
  status: "issued" | "partially_paid" | "paid";
  isOverpaid: boolean;
} {
  const paidPaise = params.paymentsPaise.reduce((acc, p) => acc + p, 0n);
  const creditedPaise = params.creditNotesPaise.reduce((acc, c) => acc + c, 0n);
  const rawBalance = params.invoiceTotalPaise - paidPaise - creditedPaise;
  const isOverpaid = rawBalance < 0n;
  const balancePaise = rawBalance < 0n ? 0n : rawBalance;

  let status: "issued" | "partially_paid" | "paid" = "issued";
  if (balancePaise === 0n) {
    status = "paid";
  } else if (paidPaise > 0n || creditedPaise > 0n) {
    status = "partially_paid";
  }

  return { paidPaise, creditedPaise, balancePaise, status, isOverpaid };
}

/**
 * Computes credit note / sales return reversal strictly using exact decimal math.
 */
export function calculateCreditNote(params: {
  items: Array<{
    quantity: string | number;
    unitPrice: string | number;
    taxRatePercent: string | number;
  }>;
  isInterState?: boolean;
}): {
  subtotalPaise: Paise;
  taxPaise: Paise;
  cgstPaise: Paise;
  sgstPaise: Paise;
  igstPaise: Paise;
  totalCreditPaise: Paise;
} {
  let subtotalPaise = 0n;
  let taxPaise = 0n;
  for (const it of params.items) {
    const lineSub = multiplyQtyByPricePaise(it.quantity, it.unitPrice);
    const lineTax = percentOfPaise(lineSub, it.taxRatePercent);
    subtotalPaise += lineSub;
    taxPaise += lineTax;
  }
  const igstPaise = params.isInterState ? taxPaise : 0n;
  const cgstPaise = params.isInterState ? 0n : taxPaise / 2n;
  const sgstPaise = params.isInterState ? 0n : taxPaise - cgstPaise;
  return {
    subtotalPaise,
    taxPaise,
    cgstPaise,
    sgstPaise,
    igstPaise,
    totalCreditPaise: subtotalPaise + taxPaise,
  };
}

import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  calculateInvoiceTotals,
  generateInvoiceNumber,
  roundPaise,
} from "../../lib/repositories/billing-math.ts";

describe("billing math", () => {
  it("preserves exact CGST + SGST === totalTaxAmount on odd paise", () => {
    const result = calculateInvoiceTotals({
      items: [{ quantity: 1, standardPrice: 100.05, unitPrice: 100.05, taxRate: 18 }],
      discountType: "none",
      isInterState: false,
    });
    assert.equal(result.igstAmount, 0);
    assert.equal(roundPaise(result.cgstAmount + result.sgstAmount), result.totalTaxAmount);
    assert.equal(roundPaise(result.rawGrandTotal + result.roundOff), result.grandTotal);
  });

  it("calculates inter-state IGST cleanly with zero CGST/SGST", () => {
    const result = calculateInvoiceTotals({
      items: [{ quantity: 10, standardPrice: 500, unitPrice: 480, taxRate: 18 }],
      discountType: "fixed",
      discountValue: 300,
      isInterState: true,
    });
    assert.equal(result.subtotal, 4800);
    assert.equal(result.discountAmount, 300);
    assert.equal(result.taxableAmount, 4500);
    assert.equal(result.cgstAmount, 0);
    assert.equal(result.sgstAmount, 0);
    assert.equal(result.igstAmount, 810);
    assert.equal(result.grandTotal, 5310);
  });

  it("honors mixed per-item tax rates including 0% tax-exempt", () => {
    const result = calculateInvoiceTotals({
      items: [
        { quantity: 1, standardPrice: 1000, unitPrice: 1000, taxRate: 0 },
        { quantity: 1, standardPrice: 1000, unitPrice: 1000, taxRate: 18 },
      ],
      discountType: "percentage",
      discountValue: 10,
      isInterState: false,
    });
    assert.equal(result.subtotal, 2000);
    assert.equal(result.discountAmount, 200);
    assert.equal(result.taxableAmount, 1800);
    assert.equal(result.totalTaxAmount, 162); // 18% of 900 + 0% of 900
    assert.equal(result.cgstAmount, 81);
    assert.equal(result.sgstAmount, 81);
    assert.equal(result.grandTotal, 1962);
  });

  it("generates distinct invoice numbers with prefix", () => {
    const a = generateInvoiceNumber("INV-", new Date("2026-12-25"));
    const b = generateInvoiceNumber("INV-", new Date("2026-12-25"));
    assert.match(a, /^INV-2026-[0-9A-F]{6}$/);
    assert.match(b, /^INV-2026-[0-9A-F]{6}$/);
    assert.notEqual(a, b);
  });
});

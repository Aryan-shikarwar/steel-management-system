import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  allocatePaymentFifo,
  calculateCreditNote,
  calculateExactInvoice,
  computeOutstandingBalance,
  formatPaise,
  parseScaled,
  toPaise,
} from "../../lib/finance/decimal.ts";

describe("exact decimal / BigInt financial engine (zero floating-point drift)", () => {
  it("eliminates classic IEEE 754 floating-point error (0.1 + 0.2 === 0.30)", () => {
    const sum = toPaise("0.10") + toPaise("0.20");
    assert.equal(sum, 30n);
    assert.equal(formatPaise(sum), "0.30");
  });

  it("handles exact half-up rounding and preserves mixed GST invariants", () => {
    const inv = calculateExactInvoice({
      items: [
        { quantity: "3", standardUnitPrice: "100.00", unitPrice: "95.33", taxRatePercent: "18", unitCost: "70.00" },
        { quantity: "1.5", standardUnitPrice: "200.00", unitPrice: "200.00", taxRatePercent: "0", unitCost: "150.00" },
        { quantity: "2.25", standardUnitPrice: "50.50", unitPrice: "50.50", taxRatePercent: "12", unitCost: "40.00" },
      ],
      discountType: "percentage",
      discountValue: "5.5",
      isInterState: false,
      roundToRupee: true,
    });

    // Core accounting invariants
    assert.equal(inv.taxablePaise, inv.subtotalPaise - inv.discountPaise);
    assert.equal(
      inv.lines.reduce((s, l) => s + l.taxablePaise, 0n),
      inv.taxablePaise
    );
    assert.equal(
      inv.lines.reduce((s, l) => s + l.taxPaise, 0n),
      inv.totalTaxPaise
    );
    assert.equal(inv.cgstPaise + inv.sgstPaise + inv.igstPaise, inv.totalTaxPaise);
    assert.equal(inv.rawGrandTotalPaise + inv.roundOffPaise, inv.grandTotalPaise);

    // Profit strictly excludes GST
    assert.equal(inv.grossProfitPaise, inv.taxablePaise - inv.totalCogsPaise);
    assert.ok(Number(inv.grossMarginPercent) > 0);
  });

  it("handles inter-state IGST, fixed discounts, and odd-paise CGST/SGST splits", () => {
    const intra = calculateExactInvoice({
      items: [{ quantity: "1", standardUnitPrice: "100.05", unitPrice: "100.05", taxRatePercent: "18" }],
      isInterState: false,
      roundToRupee: false,
    });
    assert.equal(intra.totalTaxPaise, 1801n); // 18% of 100.05 = 18.009 -> 18.01
    assert.equal(intra.cgstPaise, 900n);
    assert.equal(intra.sgstPaise, 901n);
    assert.equal(intra.cgstPaise + intra.sgstPaise, intra.totalTaxPaise);

    const inter = calculateExactInvoice({
      items: [{ quantity: "10", standardUnitPrice: "500.00", unitPrice: "480.00", taxRatePercent: "18", unitCost: "400.00" }],
      discountType: "fixed",
      discountValue: "300.00",
      isInterState: true,
    });
    assert.equal(formatPaise(inter.subtotalPaise), "4800.00");
    assert.equal(formatPaise(inter.taxablePaise), "4500.00");
    assert.equal(formatPaise(inter.igstPaise), "810.00");
    assert.equal(formatPaise(inter.grandTotalPaise), "5310.00");
    assert.equal(formatPaise(inter.grossProfitPaise), "500.00"); // 4500 - 4000
    assert.equal(inter.grossMarginPercent, "11.11");
  });

  it("allocates payments FIFO without losing a paisa or over-allocating", () => {
    const res = allocatePaymentFifo(toPaise("1500.00"), [
      { invoiceId: "inv-2", dueDate: "2026-11-15", outstandingPaise: toPaise("1000.00") },
      { invoiceId: "inv-1", dueDate: "2026-11-01", outstandingPaise: toPaise("800.00") },
      { invoiceId: "inv-3", dueDate: "2026-12-01", outstandingPaise: toPaise("500.00") },
    ]);

    assert.equal(res.allocations.length, 2);
    assert.equal(res.allocations[0].invoiceId, "inv-1");
    assert.equal(formatPaise(res.allocations[0].allocatedPaise), "800.00");
    assert.equal(formatPaise(res.allocations[0].remainingOutstandingPaise), "0.00");
    assert.equal(res.allocations[1].invoiceId, "inv-2");
    assert.equal(formatPaise(res.allocations[1].allocatedPaise), "700.00");
    assert.equal(formatPaise(res.allocations[1].remainingOutstandingPaise), "300.00");
    assert.equal(formatPaise(res.totalAllocatedPaise), "1500.00");
    assert.equal(formatPaise(res.unappliedCreditPaise), "0.00");
  });

  it("reconciles partial payments, credit notes, sales returns, and flags overpayment", () => {
    const cn = calculateCreditNote({
      items: [{ quantity: "2", unitPrice: "100.00", taxRatePercent: "18" }],
      isInterState: false,
    });
    assert.equal(formatPaise(cn.subtotalPaise), "200.00");
    assert.equal(formatPaise(cn.cgstPaise), "18.00");
    assert.equal(formatPaise(cn.sgstPaise), "18.00");
    assert.equal(formatPaise(cn.totalCreditPaise), "236.00");

    const partial = computeOutstandingBalance({
      invoiceTotalPaise: toPaise("1000.00"),
      paymentsPaise: [toPaise("400.00")],
      creditNotesPaise: [cn.totalCreditPaise],
    });
    assert.equal(formatPaise(partial.balancePaise), "364.00");
    assert.equal(partial.status, "partially_paid");
    assert.equal(partial.isOverpaid, false);

    const settled = computeOutstandingBalance({
      invoiceTotalPaise: toPaise("1000.00"),
      paymentsPaise: [toPaise("400.00"), toPaise("364.00")],
      creditNotesPaise: [cn.totalCreditPaise],
    });
    assert.equal(formatPaise(settled.balancePaise), "0.00");
    assert.equal(settled.status, "paid");
    assert.equal(settled.isOverpaid, false);

    const over = computeOutstandingBalance({
      invoiceTotalPaise: toPaise("1000.00"),
      paymentsPaise: [toPaise("1000.01")],
      creditNotesPaise: [],
    });
    assert.equal(over.isOverpaid, true);
  });

  it("handles parseScaled edge cases cleanly", () => {
    assert.equal(parseScaled("12.345", 2), 1235n);
    assert.equal(parseScaled("12.344", 2), 1234n);
    assert.equal(parseScaled(1e-7, 2), 0n);
    assert.throws(() => parseScaled("abc", 2));
  });
});

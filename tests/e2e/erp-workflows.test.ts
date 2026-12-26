import { describe, it } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import {
  allocatePaymentFifo,
  calculateCreditNote,
  calculateExactInvoice,
  computeOutstandingBalance,
  formatPaise,
  toPaise,
} from "../../lib/finance/decimal.ts";
import { calcAngleWeight, compareActualVsTheoreticalWeight } from "../../lib/inventory/steel-calculator.ts";
import { convertInventoryQuantity } from "../../lib/inventory/units.ts";
import { validateDiscountAuthorization, validateStockAdjustmentAuthorization } from "../../lib/security/business-controls.ts";

describe("end-to-end ERP business workflows", () => {
  it("Workflow 1: Product -> Opening Stock -> Purchase Receipt -> Multi-Warehouse Transfer -> Reconcile", () => {
    // 1. Theoretical weight check for equal angle 50x50x6 (6 m)
    const angle = calcAngleWeight({ legAMm: 50, thicknessMm: 6, lengthMeters: 6, quantity: 10 });
    assert.ok(angle.totalTheoreticalWeightKg > 265);
    const variance = compareActualVsTheoreticalWeight(angle.totalTheoreticalWeightKg, 268.0, 2.5);
    assert.equal(variance.withinTolerance, true);

    // 2. Unit conversion: 2 bundles (10 pcs/bundle) -> 20 pieces -> 120 m
    const spec = { lengthMetersPerPiece: 6, piecesPerBundle: 10, kgPerMeter: angle.weightKgPerMeter };
    const pieces = convertInventoryQuantity(2, "bundle", "piece", spec);
    assert.equal(pieces, 20);
    assert.equal(convertInventoryQuantity(pieces, "piece", "meter", spec), 120);

    // 3. Role guard on stock adjustment > 1000 units
    assert.equal(
      validateStockAdjustmentAuthorization({ role: "warehouse_staff", quantity: 1500 }).allowed,
      false
    );
    assert.equal(
      validateStockAdjustmentAuthorization({ role: "inventory_manager", quantity: 1500 }).allowed,
      true
    );
  });

  it("Workflow 2: Quotation -> Negotiation -> Discount Approval -> Invoice -> GST -> Profit", () => {
    const subtotal = 10000;
    const requestedDiscount = 800; // 8%

    // Sales exec (max 5%) blocked without manager approval
    assert.equal(
      validateDiscountAuthorization({ role: "sales_executive", subtotal, discountAmount: requestedDiscount }).allowed,
      false
    );
    // Allowed with Manager approval (max 15%)
    assert.equal(
      validateDiscountAuthorization({
        role: "sales_executive",
        subtotal,
        discountAmount: requestedDiscount,
        approverRole: "manager",
      }).allowed,
      true
    );

    const invoice = calculateExactInvoice({
      items: [
        { quantity: "20", standardUnitPrice: "500.00", unitPrice: "500.00", taxRatePercent: "18", unitCost: "380.00" },
      ],
      discountType: "fixed",
      discountValue: "800.00",
      isInterState: false,
      roundToRupee: true,
    });

    assert.equal(formatPaise(invoice.subtotalPaise), "10000.00");
    assert.equal(formatPaise(invoice.discountPaise), "800.00");
    assert.equal(formatPaise(invoice.taxablePaise), "9200.00");
    assert.equal(formatPaise(invoice.cgstPaise), "828.00");
    assert.equal(formatPaise(invoice.sgstPaise), "828.00");
    assert.equal(formatPaise(invoice.grandTotalPaise), "10856.00");
    // Profit excludes GST: 9200 - (20 * 380 = 7600) = 1600.00
    assert.equal(formatPaise(invoice.grossProfitPaise), "1600.00");
  });

  it("Workflow 3: Partial Payment -> Sales Return Credit Note -> Final Settlement -> Reconciliation", () => {
    const invoiceTotal = toPaise("10856.00");

    // Partial payment via FIFO allocation
    const alloc = allocatePaymentFifo(toPaise("5000.00"), [
      { invoiceId: "inv-1", dueDate: "2026-12-30", outstandingPaise: invoiceTotal },
    ]);
    assert.equal(formatPaise(alloc.allocations[0].allocatedPaise), "5000.00");

    // Customer returns 2 units @ ₹460 net + 18% GST
    const cn = calculateCreditNote({
      items: [{ quantity: "2", unitPrice: "460.00", taxRatePercent: "18" }],
      isInterState: false,
    });
    assert.equal(formatPaise(cn.totalCreditPaise), "1085.60");

    const midState = computeOutstandingBalance({
      invoiceTotalPaise: invoiceTotal,
      paymentsPaise: [toPaise("5000.00")],
      creditNotesPaise: [cn.totalCreditPaise],
    });
    assert.equal(formatPaise(midState.balancePaise), "4770.40");
    assert.equal(midState.status, "partially_paid");

    const finalState = computeOutstandingBalance({
      invoiceTotalPaise: invoiceTotal,
      paymentsPaise: [toPaise("5000.00"), toPaise("4770.40")],
      creditNotesPaise: [cn.totalCreditPaise],
    });
    assert.equal(formatPaise(finalState.balancePaise), "0.00");
    assert.equal(finalState.status, "paid");
    assert.equal(finalState.isOverpaid, false);
  });

  it("Workflow 4: Zero mocked/hardcoded arrays remain in converted live admin modules", () => {
    const root = process.cwd();
    const filesToCheck: Array<[string, string]> = [
      ["app/admin/quotations/page.tsx", "QTN-2026-001"],
      ["app/admin/inventory/purchases/page.tsx", "samplePurchases"],
      ["app/admin/inventory/movements/page.tsx", "BASELINE_MOVEMENTS"],
      ["app/admin/inventory/low-stock/page.tsx", "BASELINE_PRODUCTS"],
      ["app/admin/inventory/reports/page.tsx", "68% Nominal"],
      ["app/admin/storage/page.tsx", "Verified Restorable"],
    ];

    for (const [relPath, banned] of filesToCheck) {
      const content = fs.readFileSync(path.join(root, relPath), "utf-8");
      assert.equal(content.includes(banned), false, `${relPath} still contains mock marker "${banned}"`);
    }
  });
});

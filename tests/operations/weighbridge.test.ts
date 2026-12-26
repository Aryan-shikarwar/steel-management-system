import test from "node:test";
import assert from "node:assert/strict";
import {
  assertAndNormalizeWeighmentUnits,
  buildWeighbridgeDuplicateKey,
  evaluateReweighment,
  evaluateTwoPassWeighment,
  evaluateWeighbridgeTicket,
  reconcileThreeWayWeighment,
} from "../../lib/operations/weighbridge.ts";

test("Rejects incorrect gross/tare order and negative or zero net weight", () => {
  assert.throws(() =>
    evaluateWeighbridgeTicket({
      grossWeightKg: 9000,
      tareWeightKg: 14000,
      expectedWeightKg: 5000,
    })
  );
  assert.throws(() =>
    evaluateWeighbridgeTicket({
      grossWeightKg: 10000,
      tareWeightKg: 10000,
      expectedWeightKg: 5000,
    })
  );
  assert.throws(() =>
    evaluateTwoPassWeighment({
      firstPassKg: 9000,
      secondPassKg: 12000,
      firstPassType: "gross", // gross < tare!
      expectedWeightKg: 3000,
    })
  );
});

test("Supports valid two-pass weighment in empty-first (outward) order", () => {
  const res = evaluateTwoPassWeighment({
    firstPassKg: 9500, // tare first
    secondPassKg: 24500, // gross after loading
    firstPassType: "tare",
    expectedWeightKg: 15000,
    tolerancePercent: 1.0,
  });
  assert.equal(res.netWeightKg, 15000);
  assert.equal(res.varianceKg, 0);
  assert.equal(res.status, "matched");
  assert.equal(res.requiresApproval, false);
});

test("Detects unit mismatch and safely converts when explicitly enabled", () => {
  assert.throws(() =>
    assertAndNormalizeWeighmentUnits({
      gross: 25,
      grossUnit: "tonne",
      tare: 9500,
      tareUnit: "kg",
      expected: 15.5,
      expectedUnit: "tonne",
    })
  );

  const ok = assertAndNormalizeWeighmentUnits({
    gross: 25,
    grossUnit: "tonne",
    tare: 9500,
    tareUnit: "kg",
    expected: 15.5,
    expectedUnit: "tonne",
    allowUnitConversion: true,
  });
  assert.equal(ok.grossWeightKg, 25000);
  assert.equal(ok.tareWeightKg, 9500);
  assert.equal(ok.expectedWeightKg, 15500);
});

test("Three-way reconciliation compares PO, supplier invoice, and actual weighbridge weight", () => {
  const res = reconcileThreeWayWeighment({
    direction: "inward",
    grossWeightKg: 24000,
    tareWeightKg: 9500, // net = 14500
    expectedWeightKg: 14600, // PO
    supplierInvoiceWeightKg: 15200, // invoiced 700 kg higher!
    tolerancePercent: 1.5,
  });

  assert.equal(res.netWeightKg, 14500);
  assert.equal(res.invoiceVsActualVarianceKg, -700);
  assert.equal(res.poVsInvoiceVarianceKg, 600);
  assert.equal(res.status, "discrepancy_flagged");
  assert.equal(res.requiresApproval, true);
  assert.equal(res.flags.length, 1);
});

test("Duplicate ticket detection key normalizes plate formatting and day", () => {
  const k1 = buildWeighbridgeDuplicateKey({
    vehicleNumber: "KA-01 AB 1234",
    grossWeightKg: 24500,
    tareWeightKg: 9500,
    referenceCode: "po-2026-10",
    weighedAtIso: "2026-12-26T08:15:00Z",
  });
  const k2 = buildWeighbridgeDuplicateKey({
    vehicleNumber: "ka01ab1234",
    grossWeightKg: 24500,
    tareWeightKg: 9500,
    referenceCode: "PO-2026-10",
    weighedAtIso: "2026-12-26T16:40:00Z",
  });
  assert.equal(k1, k2);
});

test("Reweighment preserves original record reference and computes exact delta", () => {
  const delta = evaluateReweighment({
    originalTicketNumber: "WB-2026-AB12",
    originalNetWeightKg: 15000,
    reweighedGrossKg: 24350,
    reweighedTareKg: 9500,
  });
  assert.equal(delta.preservesOriginalRecord, true);
  assert.equal(delta.reweighedNetWeightKg, 14850);
  assert.equal(delta.deltaKg, -150);
  assert.equal(delta.deltaPercent, -1);
});

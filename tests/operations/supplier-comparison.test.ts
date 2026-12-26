import test from "node:test";
import assert from "node:assert/strict";
import {
  buildComparativeStatement,
  compareSupplierQuotes,
} from "../../lib/operations/supplier-comparison.ts";

test("Exact BigInt landed cost includes GST, freight, loading, insurance, and other authorized costs", () => {
  const ranked = compareSupplierQuotes([
    {
      id: "q-low-base",
      supplierName: "Supplier A",
      materialGrade: "IS 2062 E250",
      specification: "ISMC 100",
      quantity: 10,
      pricingUnit: "tonne",
      baseCost: "500000.00",
      gstPercent: 18,
      transportCost: "25000.00",
      loadingCost: "4500.00",
      insuranceCost: "2500.00",
      otherAuthorizedCost: "1000.00",
      deliveryDays: 7,
      performanceScore: 80,
    },
    {
      id: "q-low-landed",
      supplierName: "Supplier B",
      materialGrade: "IS 2062 E250",
      specification: "ISMC 100",
      quantity: 10,
      pricingUnit: "tonne",
      baseCost: "510000.00",
      gstPercent: 18,
      transportCost: "8000.00",
      loadingCost: "2000.00",
      insuranceCost: "0.00",
      deliveryDays: 4,
      performanceScore: 90,
    },
  ]);

  // A: 500000 + 90000 + 25000 + 4500 + 2500 + 1000 = 623000.00
  // B: 510000 + 91800 + 8000 + 2000 = 611800.00
  assert.equal(ranked[0].id, "q-low-landed");
  assert.equal(ranked[0].landedCostPaise, 61180000n);
  assert.equal(ranked[0].landedCostPerUnitPaise, 6118000n); // ₹61,180.00 / tonne
  assert.equal(ranked[1].landedCostPaise, 62300000n);
});

test("Flags incompatible grades, specifications, mixed units, and partial availability honestly", () => {
  const stmt = buildComparativeStatement(
    {
      materialGrade: "IS 2062 E250",
      specification: "MS Angle 50x50x6",
      pricingUnit: "tonne",
      requestedQuantity: 20,
    },
    [
      {
        id: "q-ok",
        supplierName: "Mill Alpha",
        materialGrade: "IS 2062 E250",
        specification: "MS Angle 50x50x6",
        quantity: 20,
        pricingUnit: "tonne",
        baseCost: "1000000",
        gstPercent: 18,
        transportCost: "10000",
        loadingCost: "2000",
        deliveryDays: 5,
        performanceScore: 88,
      },
      {
        id: "q-bad-grade",
        supplierName: "Mill Beta",
        materialGrade: "IS 2062 E350",
        specification: "MS Angle 50x50x6",
        quantity: 12,
        pricingUnit: "kg",
        baseCost: "900000",
        gstPercent: 12,
        transportCost: "15000",
        loadingCost: "1000",
        deliveryDays: 3,
        performanceScore: 70,
        technicalCompliant: false,
      },
    ]
  );

  assert.equal(stmt.hasSpecMismatch, true);
  assert.equal(stmt.hasMixedUnits, true);
  assert.equal(stmt.hasPartialAvailability, true);
  assert.equal(stmt.incompatibleQuotes.length, 1);
  assert.equal(stmt.rankedQuotes[0].id, "q-ok"); // compliant always outranks non-compliant
  assert.ok(stmt.incompatibleQuotes[0].compatibilityFlags.some((f) => /Grade mismatch/i.test(f)));
  assert.ok(stmt.incompatibleQuotes[0].compatibilityFlags.some((f) => /Unit mismatch/i.test(f)));
  assert.ok(stmt.incompatibleQuotes[0].compatibilityFlags.some((f) => /Partial availability/i.test(f)));
});

test("Rejects negative costs and invalid GST percentages", () => {
  assert.throws(() =>
    compareSupplierQuotes([
      {
        id: "bad-gst",
        supplierName: "Bad",
        materialGrade: "IS 2062",
        specification: "ISMC 100",
        quantity: 5,
        baseCost: "1000",
        gstPercent: 35,
        transportCost: "0",
        loadingCost: "0",
        deliveryDays: 2,
        performanceScore: 80,
      },
    ])
  );
  assert.throws(() =>
    compareSupplierQuotes([
      {
        id: "neg-ins",
        supplierName: "Bad",
        materialGrade: "IS 2062",
        specification: "ISMC 100",
        quantity: 5,
        baseCost: "1000",
        gstPercent: 18,
        transportCost: "0",
        loadingCost: "0",
        insuranceCost: "-50",
        deliveryDays: 2,
        performanceScore: 80,
      },
    ])
  );
});

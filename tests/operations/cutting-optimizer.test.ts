import test from "node:test";
import assert from "node:assert/strict";
import { optimizeSteelCuttingPlan, parseCutListCsv } from "../../lib/operations/cutting-optimizer.ts";

test("Multiple lengths, duplicates, kerf loss, utilization, wastage, and cost math", () => {
  const res = optimizeSteelCuttingPlan({
    materialProfile: "ISMC 100",
    materialGrade: "IS 2062 E250",
    stockLengths: [{ lengthMm: 6000 }, { lengthMm: 6000 }], // duplicates merge cleanly
    cutRequirements: [
      { lengthMm: 2500, quantity: 2 },
      { lengthMm: 2500, quantity: 1 }, // duplicate cut length
      { lengthMm: 1200, quantity: 2 },
    ],
    kerfMm: 3,
    toleranceMm: 1,
    minReusableRemnantMm: 500,
    costPerMeterPaise: 50000, // ₹500/m
  });

  assert.equal(res.requiresHumanApproval, true);
  assert.equal(res.materialGrade, "IS 2062 E250");
  assert.equal(res.totalUsedMm, 9900);
  assert.ok(res.totalKerfLossMm > 0);
  assert.ok(res.materialUtilizationPercent > 0 && res.materialUtilizationPercent <= 100);
  assert.ok(res.wastagePercent >= 0 && res.wastagePercent <= 100);
  assert.equal(res.estimatedCostPaise, (res.totalMaterialMm / 1000) * 50000);
  assert.ok(res.comparison.length >= 3);
  assert.ok(res.optimalityDisclaimer.length > 20);
});

test("Large quantities (250 pieces) complete deterministically via heuristics without exact blowup", () => {
  const res = optimizeSteelCuttingPlan({
    materialProfile: "MS Angle 50x50x6",
    stockLengths: [{ lengthMm: 6000 }, { lengthMm: 12000 }],
    cutRequirements: [
      { lengthMm: 1450, quantity: 100 },
      { lengthMm: 920, quantity: 100 },
      { lengthMm: 610, quantity: 50 },
    ],
    kerfMm: 3,
    minReusableRemnantMm: 400,
  });

  assert.equal(res.isExactForProblemSize, false);
  assert.match(res.optimalityDisclaimer, /does NOT guarantee/i);
  assert.equal(res.totalUsedMm, 100 * 1450 + 100 * 920 + 50 * 610);
  assert.ok(res.totalMaterialMm >= res.totalUsedMm + res.totalKerfLossMm);
});

test("Rejects zero-length, negative, fractional qty, kerf out of range, and infeasible cuts", () => {
  assert.throws(() =>
    optimizeSteelCuttingPlan({
      materialProfile: "SHS 50x50",
      stockLengths: [{ lengthMm: 6000 }],
      cutRequirements: [{ lengthMm: 0, quantity: 2 }],
    })
  );
  assert.throws(() =>
    optimizeSteelCuttingPlan({
      materialProfile: "SHS 50x50",
      stockLengths: [{ lengthMm: 6000 }],
      cutRequirements: [{ lengthMm: 1000, quantity: 1.5 }],
    })
  );
  assert.throws(() =>
    optimizeSteelCuttingPlan({
      materialProfile: "SHS 50x50",
      stockLengths: [{ lengthMm: 6000 }],
      cutRequirements: [{ lengthMm: 1000, quantity: 2 }],
      kerfMm: 50,
    })
  );
  assert.throws(() =>
    optimizeSteelCuttingPlan({
      materialProfile: "SHS 50x50",
      stockLengths: [{ lengthMm: 6000 }],
      cutRequirements: [{ lengthMm: 6500, quantity: 1 }],
    })
  );
});

test("Kerf greater than remaining length prevents impossible second cut on same bar", () => {
  const res = optimizeSteelCuttingPlan({
    materialProfile: "Round Bar 25",
    stockLengths: [{ lengthMm: 6000 }],
    cutRequirements: [
      { lengthMm: 3000, quantity: 2 }, // 3000 + 3 kerf + 3000 = 6003 > 6000! Must take 2 bars
    ],
    kerfMm: 3,
    minReusableRemnantMm: 500,
  });

  assert.equal(res.barsRequired, 2);
  assert.equal(res.totalKerfLossMm, 0);
  assert.equal(res.totalReusableMm, 6000);
});

test("Exhausted finite stock count throws infeasible error instead of silently overselling", () => {
  assert.throws(() =>
    optimizeSteelCuttingPlan({
      materialProfile: "Flat Bar 50x8",
      stockLengths: [{ lengthMm: 6000, availableCount: 1 }],
      cutRequirements: [{ lengthMm: 4000, quantity: 2 }],
      kerfMm: 3,
    })
  );
});

test("Decimal rounding precision preserves exact sums with fractional mm cuts", () => {
  const res = optimizeSteelCuttingPlan({
    materialProfile: "Pipe 48.3 OD",
    stockLengths: [{ lengthMm: 6000 }],
    cutRequirements: [{ lengthMm: 1998.5, quantity: 3 }],
    kerfMm: 2.25,
    minReusableRemnantMm: 500,
  });

  // 3 * 1998.5 + 2 * 2.25 = 5995.5 + 4.5 = 6000.0 exact!
  assert.equal(res.barsRequired, 1);
  assert.equal(res.totalUsedMm, 5995.5);
  assert.equal(res.totalKerfLossMm, 4.5);
  assert.equal(res.totalScrapMm, 0);
  assert.equal(res.totalReusableMm, 0);
});

test("CSV cut-list parser supports headers, labels, and rejects malformed rows", () => {
  const parsed = parseCutListCsv(`label,length_mm,quantity\nColumn A,2400,4\nPurlin,1800,6`);
  assert.equal(parsed.length, 2);
  assert.equal(parsed[0].label, "Column A");
  assert.equal(parsed[1].quantity, 6);
  assert.throws(() => parseCutListCsv(`bad,-100,2`));
});

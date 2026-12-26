import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  calcAngleWeight,
  calcChannelWeight,
  calcCircularPipeWeight,
  calcFlatBarWeight,
  calcRhsWeight,
  calcRoundBarWeight,
  calcSheetOrPlateWeight,
  calcShsWeight,
  calcSquareBarWeight,
  compareActualVsTheoreticalWeight,
  STEEL_DENSITIES_KG_PER_M3,
} from "../../lib/inventory/steel-calculator.ts";
import { convertInventoryQuantity } from "../../lib/inventory/units.ts";

describe("steel theoretical weight calculations (ρ = 7850 kg/m³ mild steel)", () => {
  it("1. Round bar (20 mm dia, 6 m): d²/162.2 ≈ 2.466 kg/m", () => {
    const res = calcRoundBarWeight({ diameterMm: 20, lengthMeters: 6, quantity: 2 });
    // π * 20² / 4 * 7850 / 1e6 = 2.46615 kg/m
    assert.ok(Math.abs(res.weightKgPerMeter - 2.4662) < 0.001);
    assert.ok(Math.abs(res.unitWeightKg - 14.797) < 0.01);
    assert.ok(Math.abs(res.totalTheoreticalWeightKg - 29.594) < 0.01);
  });

  it("2. Square bar (25 mm × 25 mm, 6 m): 4.90625 kg/m", () => {
    const res = calcSquareBarWeight({ sideMm: 25, lengthMeters: 6 });
    assert.equal(res.weightKgPerMeter, 4.9063);
    assert.equal(res.unitWeightKg, 29.438);
  });

  it("3. Rectangular flat bar (50 mm × 6 mm, 6 m): 2.355 kg/m", () => {
    const res = calcFlatBarWeight({ widthMm: 50, thicknessMm: 6, lengthMeters: 6, quantity: 5 });
    assert.equal(res.weightKgPerMeter, 2.355);
    assert.equal(res.unitWeightKg, 14.13);
    assert.equal(res.totalTheoreticalWeightKg, 70.65);
  });

  it("4. Equal & unequal angles (50×50×6 mm and 75×50×6 mm, 6 m)", () => {
    const equal = calcAngleWeight({ legAMm: 50, thicknessMm: 6, lengthMeters: 6 });
    // (50+50-6)*6 = 564 mm² -> 564*7850/1e6 = 4.4274 kg/m
    assert.equal(equal.section, "equal_angle");
    assert.equal(equal.weightKgPerMeter, 4.4274);
    assert.equal(equal.unitWeightKg, 26.564);

    const unequal = calcAngleWeight({ legAMm: 75, legBMm: 50, thicknessMm: 6, lengthMeters: 6 });
    // (75+50-6)*6 = 714 mm² -> 714*7850/1e6 = 5.6049 kg/m
    assert.equal(unequal.section, "unequal_angle");
    assert.equal(unequal.weightKgPerMeter, 5.6049);
  });

  it("5. Channel (ISMC-like 100×50, tw=4.7, tf=7.5 mm, 6 m)", () => {
    const res = calcChannelWeight({
      webHeightMm: 100,
      flangeWidthMm: 50,
      webThicknessMm: 4.7,
      flangeThicknessMm: 7.5,
      lengthMeters: 6,
    });
    // 100*4.7 + 2*(50-4.7)*7.5 = 470 + 679.5 = 1149.5 mm² -> 9.023575 kg/m
    assert.equal(res.crossSectionAreaMm2, 1149.5);
    assert.equal(res.weightKgPerMeter, 9.0236);
  });

  it("6. SHS (50×50×2.5 mm, 6 m)", () => {
    const res = calcShsWeight({ sideMm: 50, thicknessMm: 2.5, lengthMeters: 6 });
    // 50² - 45² = 475 mm² -> 3.72875 kg/m
    assert.equal(res.crossSectionAreaMm2, 475);
    assert.equal(res.weightKgPerMeter, 3.7288);
    assert.equal(res.unitWeightKg, 22.373);
  });

  it("7. RHS (80×40×3 mm, 6 m)", () => {
    const res = calcRhsWeight({ widthMm: 80, heightMm: 40, thicknessMm: 3, lengthMeters: 6 });
    // 80*40 - 74*34 = 3200 - 2516 = 684 mm² -> 5.3694 kg/m
    assert.equal(res.crossSectionAreaMm2, 684);
    assert.equal(res.weightKgPerMeter, 5.3694);
  });

  it("8. Circular pipe (OD 48.3 mm, wall 3.2 mm, 6 m)", () => {
    const res = calcCircularPipeWeight({ outerDiameterMm: 48.3, wallThicknessMm: 3.2, lengthMeters: 6 });
    // π * (48.3 - 3.2) * 3.2 = 453.3946 mm² -> 3.5591 kg/m
    assert.ok(Math.abs(res.weightKgPerMeter - 3.5591) < 0.001);
  });

  it("9. Sheets & plates (1250×2500×2 mm sheet, 1500×6000×12 mm plate)", () => {
    const sheet = calcSheetOrPlateWeight({ widthMm: 1250, lengthMm: 2500, thicknessMm: 2 });
    // 1.25 * 2.5 * 0.002 * 7850 = 49.0625 kg
    assert.equal(sheet.section, "sheet");
    assert.equal(sheet.unitWeightKg, 49.063);

    const plate = calcSheetOrPlateWeight({ widthMm: 1500, lengthMm: 6000, thicknessMm: 12 });
    // 1.5 * 6 * 0.012 * 7850 = 847.8 kg
    assert.equal(plate.section, "plate");
    assert.equal(plate.unitWeightKg, 847.8);
  });

  it("respects explicit alternate material densities (SS304, SS316, aluminium, custom)", () => {
    const ms = calcSquareBarWeight({ sideMm: 20, lengthMeters: 1, material: "mild_steel" });
    const ss304 = calcSquareBarWeight({ sideMm: 20, lengthMeters: 1, material: "stainless_304" });
    const al = calcSquareBarWeight({ sideMm: 20, lengthMeters: 1, material: "aluminium" });
    const custom = calcSquareBarWeight({ sideMm: 20, lengthMeters: 1, customDensityKgPerM3: 8900 });

    assert.equal(ms.densityKgPerM3, STEEL_DENSITIES_KG_PER_M3.mild_steel);
    assert.equal(ss304.densityKgPerM3, 7930);
    assert.equal(al.densityKgPerM3, 2700);
    assert.equal(custom.densityKgPerM3, 8900);
    assert.ok(al.unitWeightKg < ms.unitWeightKg && ms.unitWeightKg < ss304.unitWeightKg && ss304.unitWeightKg < custom.unitWeightKg);
  });

  it("rejects impossible geometries", () => {
    assert.throws(() => calcAngleWeight({ legAMm: 20, thicknessMm: 20, lengthMeters: 6 }));
    assert.throws(() => calcShsWeight({ sideMm: 40, thicknessMm: 20, lengthMeters: 6 }));
    assert.throws(() => calcRhsWeight({ widthMm: 40, heightMm: 20, thicknessMm: 10, lengthMeters: 6 }));
    assert.throws(() => calcCircularPipeWeight({ outerDiameterMm: 20, wallThicknessMm: 10, lengthMeters: 6 }));
    assert.throws(() => calcChannelWeight({ webHeightMm: 100, flangeWidthMm: 50, webThicknessMm: 50, lengthMeters: 6 }));
  });

  it("compares actual weighbridge weight vs theoretical weight with tolerance flag", () => {
    const ok = compareActualVsTheoreticalWeight(1000, 1018, 2.5);
    assert.equal(ok.varianceKg, 18);
    assert.equal(ok.variancePercent, 1.8);
    assert.equal(ok.withinTolerance, true);

    const fail = compareActualVsTheoreticalWeight(1000, 960, 2.5);
    assert.equal(fail.varianceKg, -40);
    assert.equal(fail.variancePercent, -4);
    assert.equal(fail.withinTolerance, false);
  });
});

describe("multi-unit inventory conversions", () => {
  const spec = {
    lengthMetersPerPiece: 6,
    piecesPerBundle: 10,
    kgPerMeter: 2.5,
  };

  it("converts accurately across pieces, bundles, meters, kg, and metric tonnes", () => {
    assert.equal(convertInventoryQuantity(2, "bundle", "piece", spec), 20);
    assert.equal(convertInventoryQuantity(2, "bundle", "meter", spec), 120);
    assert.equal(convertInventoryQuantity(2, "bundle", "kg", spec), 300);
    assert.equal(convertInventoryQuantity(2, "bundle", "tonne", spec), 0.3);
    assert.equal(convertInventoryQuantity(1.5, "tonne", "kg", spec), 1500);
    assert.equal(convertInventoryQuantity(1.5, "tonne", "bundle", spec), 10);
    assert.equal(convertInventoryQuantity(150, "kg", "meter", spec), 60);
    assert.equal(convertInventoryQuantity(60, "meter", "piece", spec), 10);
  });

  it("fails loudly when required conversion specs are missing", () => {
    assert.throws(() => convertInventoryQuantity(1, "bundle", "piece", {}));
    assert.throws(() => convertInventoryQuantity(1, "piece", "kg", {}));
    assert.throws(() => convertInventoryQuantity(1, "meter", "bundle", {}));
  });
});

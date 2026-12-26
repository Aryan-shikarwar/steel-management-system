import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

import { optimizeSteelCuttingPlan } from "../../lib/operations/cutting-optimizer.ts";
import { evaluateWeighbridgeTicket } from "../../lib/operations/weighbridge.ts";
import { compareSupplierQuotes } from "../../lib/operations/supplier-comparison.ts";
import { validateFulfilmentTransition } from "../../lib/operations/fulfilment.ts";
import { computeInventoryAging } from "../../lib/operations/inventory-aging.ts";

test("Feature A: Cutting optimizer compares 3 algorithms and enforces human approval", () => {
  const res = optimizeSteelCuttingPlan({
    materialProfile: "ISMC 100",
    stockLengths: [{ lengthMm: 6000 }, { lengthMm: 12000 }],
    cutRequirements: [
      { lengthMm: 2400, quantity: 4 },
      { lengthMm: 1800, quantity: 6 },
      { lengthMm: 1150, quantity: 5 },
    ],
    kerfMm: 3,
    minReusableRemnantMm: 500,
  });

  assert.equal(res.requiresHumanApproval, true);
  assert.equal(res.comparison.length, 3);
  assert.ok(res.barsRequired > 0);
  assert.ok(res.efficiencyPercent > 75 && res.efficiencyPercent <= 100);
  assert.ok(res.totalMaterialMm >= res.totalUsedMm);
});

test("Feature B: Weighbridge computes exact net weight and flags discrepancies", () => {
  const ok = evaluateWeighbridgeTicket({
    grossWeightKg: 24500,
    tareWeightKg: 9500,
    expectedWeightKg: 14900,
    tolerancePercent: 1.5,
  });
  assert.equal(ok.netWeightKg, 15000);
  assert.equal(ok.status, "matched");
  assert.equal(ok.requiresApproval, false);

  const bad = evaluateWeighbridgeTicket({
    grossWeightKg: 24500,
    tareWeightKg: 9500,
    expectedWeightKg: 16200,
    tolerancePercent: 1.5,
  });
  assert.equal(bad.status, "discrepancy_flagged");
  assert.equal(bad.requiresApproval, true);
  assert.equal(bad.varianceKg, -1200);
});

test("Feature C: Supplier comparison ranks exact BigInt landed cost accurately", () => {
  const ranked = compareSupplierQuotes([
    {
      id: "q1",
      supplierName: "Mill A",
      materialGrade: "IS 2062 E250",
      specification: "ISMC 100",
      quantity: 10,
      baseCost: "500000.00",
      gstPercent: 18,
      transportCost: "20000.00",
      loadingCost: "5000.00",
      deliveryDays: 10,
      performanceScore: 75,
    },
    {
      id: "q2",
      supplierName: "Mill B",
      materialGrade: "IS 2062 E250",
      specification: "ISMC 100",
      quantity: 10,
      baseCost: "495000.00",
      gstPercent: 18,
      transportCost: "12000.00",
      loadingCost: "3000.00",
      deliveryDays: 4,
      performanceScore: 92,
    },
  ]);

  assert.equal(ranked[0].id, "q2");
  assert.equal(ranked[0].rank, 1);
  // 495000 + 89100 GST + 12000 + 3000 = 599100.00
  assert.equal(ranked[0].landedCostPaise, 59910000n);
});

test("Feature D: Order fulfilment FSM blocks invalid transitions", () => {
  assert.equal(validateFulfilmentTransition("CONFIRMED", "RESERVED").allowed, true);
  assert.equal(validateFulfilmentTransition("CONFIRMED", "DISPATCHED").allowed, false);
  assert.equal(validateFulfilmentTransition("DISPATCHED", "CANCELLED").allowed, false);
  assert.equal(validateFulfilmentTransition("DELIVERED", "PICKING").allowed, false);
});

test("Feature E: Inventory aging classifies dormant & carrying value from actual movements", () => {
  const now = new Date("2026-12-25T00:00:00Z").getTime();
  const rows = computeInventoryAging(
    [
      {
        variantId: "v1",
        sku: "OLD-ANGLE",
        productName: "MS Angle",
        currentStock: 10,
        unit: "piece",
        unitCost: 2500,
        reorderLevel: 5,
      },
    ],
    [
      {
        variantId: "v1",
        quantity: 10,
        movementType: "purchase_receipt",
        createdAt: "2026-06-01T00:00:00Z",
      },
    ],
    now
  );
  assert.equal(rows[0].agingBucket, "180d+");
  assert.equal(rows[0].classification, "dormant");
  assert.equal(rows[0].carryingValuePaise, 2500000n); // ₹25,000.00
});

test("Migration 017 enables RLS, SoD on cutting plans, no ALTER TYPE ADD VALUE, and syncs backups", () => {
  const mig = fs.readFileSync(
    path.join(process.cwd(), "supabase/migrations/20261225000018_advanced_operations_suite.sql"),
    "utf8"
  );
  const backup = fs.readFileSync(path.join(process.cwd(), "lib/backup/engine.ts"), "utf8");
  const tables = [
    "cutting_plans",
    "weighbridge_tickets",
    "purchase_rfqs",
    "supplier_rfq_quotes",
    "order_fulfilment_items",
    "quality_inspections",
  ];
  for (const t of tables) {
    assert.ok(mig.includes(`ALTER TABLE public.${t} ENABLE ROW LEVEL SECURITY;`), `Missing RLS on ${t}`);
    assert.ok(backup.includes(`"${t}"`), `Backup missing ${t}`);
  }
  assert.ok(mig.includes("ck_cutting_plan_sod"));
  const sqlOnly = mig.split("\n").filter((l) => !l.trim().startsWith("--")).join("\n");
  assert.ok(!/ALTER\s+TYPE/i.test(sqlOnly));
});

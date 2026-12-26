import test from "node:test";
import assert from "node:assert/strict";
import {
  computeInventoryAging,
  summarizeInventoryIntelligence,
} from "../../lib/operations/inventory-aging.ts";

const NOW = new Date("2026-12-26T00:00:00Z").getTime();

test("Transfers and customer returns do NOT distort aging clock or sales velocity", () => {
  const rows = computeInventoryAging(
    [
      {
        variantId: "v-transfer",
        sku: "ISMC-100",
        productName: "Channel ISMC 100",
        category: "Channels",
        warehouseCode: "WH-01",
        currentStock: 20,
        reservedStock: 5,
        unit: "piece",
        unitCost: 3000,
        reorderLevel: 10,
      },
    ],
    [
      {
        variantId: "v-transfer",
        quantity: 20,
        movementType: "purchase_receipt",
        createdAt: "2026-05-01T00:00:00Z", // >180d ago!
      },
      {
        variantId: "v-transfer",
        quantity: -10,
        movementType: "warehouse_transfer", // must NOT count as sales consumption
        createdAt: "2026-12-20T00:00:00Z",
      },
      {
        variantId: "v-transfer",
        quantity: 2,
        movementType: "customer_return", // must NOT reset receipt aging clock
        createdAt: "2026-12-21T00:00:00Z",
      },
    ],
    NOW
  );

  assert.equal(rows[0].agingBucket, "180d+");
  assert.equal(rows[0].avgDailyConsumption, 0);
  assert.equal(rows[0].daysOfInventoryOnHand, null);
  assert.equal(rows[0].availableStock, 15);
  assert.equal(rows[0].carryingValuePaise, 6000000n); // ₹60,000.00
});

test("Missing movement history returns no_movements and never infers aging", () => {
  const rows = computeInventoryAging(
    [
      {
        variantId: "v-none",
        sku: "NO-HIST",
        productName: "Legacy Stock",
        currentStock: 50,
        unit: "kg",
        unitCost: 65,
        reorderLevel: 10,
      },
    ],
    [],
    NOW
  );

  assert.equal(rows[0].agingBucket, "no_movements");
  assert.equal(rows[0].daysSinceLastInward, null);
  assert.match(rows[0].recommendation, /unavailable/i);
});

test("Intermittent sales compute exact avg daily consumption, DOH, and slow-moving flag", () => {
  const rows = computeInventoryAging(
    [
      {
        variantId: "v-slow",
        sku: "SQB-16",
        productName: "Square Bar 16mm",
        currentStock: 300,
        reservedStock: 0,
        unit: "kg",
        unitCost: 70,
        reorderLevel: 100,
      },
    ],
    [
      {
        variantId: "v-slow",
        quantity: 400,
        movementType: "purchase_receipt",
        createdAt: "2026-11-15T00:00:00Z",
      },
      {
        variantId: "v-slow",
        quantity: -90,
        movementType: "sales_deduction",
        createdAt: "2026-12-01T00:00:00Z", // 90/90 = 1/day → DOH = 300d > 120d!
      },
    ],
    NOW
  );

  assert.equal(rows[0].avgDailyConsumption, 1);
  assert.equal(rows[0].daysOfInventoryOnHand, 300);
  assert.equal(rows[0].classification, "slow_moving");
  assert.equal(rows[0].agingBucket, "31-60d");
});

test("Handles negative/zero valuation safely with explicit warnings and exact summaries", () => {
  const rows = computeInventoryAging(
    [
      {
        variantId: "v-bad-cost",
        sku: "BAD-COST",
        productName: "Corrupt Cost SKU",
        category: "Sheets",
        warehouseCode: "WH-02",
        currentStock: 10,
        unit: "piece",
        unitCost: -500,
        reorderLevel: 2,
      },
      {
        variantId: "v-zero-cost",
        sku: "ZERO-COST",
        productName: "Unpriced SKU",
        category: "Sheets",
        warehouseCode: "WH-02",
        currentStock: 10,
        unit: "piece",
        unitCost: 0,
        reorderLevel: 20,
      },
    ],
    [],
    NOW
  );

  assert.equal(rows[0].carryingValuePaise, 0n);
  assert.match(rows[0].valuationWarning || "", /Invalid unit cost/i);
  assert.match(rows[1].valuationWarning || "", /Zero unit cost/i);
  assert.equal(rows[1].reorderCandidate, true);

  const summary = summarizeInventoryIntelligence(rows);
  assert.equal(summary.totalCarryingValuePaise, 0n);
  assert.equal(summary.reorderCandidateCount, 1);
  assert.equal(summary.byWarehouse.length, 1);
  assert.equal(summary.byCategory.length, 1);
});

test("Multiple receipt batches pick most recent actual receipt for aging bucket", () => {
  const rows = computeInventoryAging(
    [
      {
        variantId: "v-multi",
        sku: "PIPE-50",
        productName: "Pipe 50x50",
        currentStock: 100,
        unit: "piece",
        unitCost: 1200,
        reorderLevel: 15,
      },
    ],
    [
      { variantId: "v-multi", quantity: 50, movementType: "purchase_receipt", createdAt: "2026-06-01T00:00:00Z" },
      { variantId: "v-multi", quantity: 50, movementType: "purchase_receipt", createdAt: "2026-12-10T00:00:00Z" },
    ],
    NOW
  );

  assert.equal(rows[0].agingBucket, "0-30d");
  assert.equal(rows[0].classification, "excess"); // 100 > 15*5
});

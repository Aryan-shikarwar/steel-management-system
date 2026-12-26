import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

import {
  calcChequeredPlateWeight,
  calcIBeamWeight,
  calcTmtRebarWeight,
  calcTSectionWeight,
  summarizeCutListWithCost,
} from "../../lib/inventory/steel-calculator.ts";
import {
  encodeSteelQrPayload,
  generateCode39Svg,
  parseSteelScanCode,
} from "../../lib/inventory/barcode.ts";
import {
  evaluateMarginProtection,
  resolveCustomerUnitPricePaise,
} from "../../lib/pricing/engine.ts";
import {
  assertBoqHumanVerified,
  neutralizeCsvCell,
  parseBoqDocument,
} from "../../lib/boq/parser.ts";
import {
  analyzeProfitability,
  calculateWeightedAverageLandedCostPaise,
  computeReceivablesAging,
  computeReorderRecommendations,
} from "../../lib/analytics/intelligence.ts";
import {
  buildNotificationIdempotencyKey,
  checkVehiclePayload,
  isValidIndianPlate,
  renderNotificationTemplate,
} from "../../lib/notifications/templates.ts";

// ---------------------------------------------------------------------------
// 1. Advanced Steel Weight Calculator (new sections + BigInt cut-list)
// ---------------------------------------------------------------------------
test("Advanced steel calculator: I-Beam, T-Section, Chequered Plate, TMT Rebar", () => {
  const iBeam = calcIBeamWeight({
    heightMm: 200,
    flangeWidthMm: 100,
    webThicknessMm: 5.7,
    flangeThicknessMm: 10.8,
    lengthMeters: 6,
    quantity: 2,
  });
  assert.ok(iBeam.weightKgPerMeter > 20 && iBeam.weightKgPerMeter < 30);
  assert.equal(iBeam.section, "i_beam");

  const tSec = calcTSectionWeight({
    heightMm: 100,
    flangeWidthMm: 100,
    webThicknessMm: 10,
    flangeThicknessMm: 10,
    lengthMeters: 6,
  });
  assert.ok(tSec.unitWeightKg > 80);

  const cheq = calcChequeredPlateWeight({
    widthMm: 1250,
    lengthMm: 2500,
    baseThicknessMm: 6,
  });
  assert.equal(cheq.section, "chequered_plate");
  assert.ok(cheq.unitWeightKg > 150);

  // 16mm TMT rebar: 16^2 / 162.2 ≈ 1.5783 kg/m
  const tmt = calcTmtRebarWeight({ diameterMm: 16, lengthMeters: 12, quantity: 1 });
  assert.ok(Math.abs(tmt.weightKgPerMeter - 1.5783) < 0.01);

  const cut = summarizeCutListWithCost({
    items: [
      { label: "ISMB 200", weightKg: 100 },
      { label: "TMT 16", weightKg: 50 },
    ],
    wastagePercent: 10,
    ratePerKgPaise: 6000n, // ₹60.00/kg
    gstPercent: 18,
  });
  assert.equal(cut.netWeightKg, 150);
  assert.equal(cut.grossWeightKg, 165);
  assert.equal(cut.subtotalPaise, 990000n); // ₹9,900.00
  assert.equal(cut.gstPaise, 178200n); // ₹1,782.00
  assert.equal(cut.grandTotalPaise, 1168200n); // ₹11,682.00
});

// ---------------------------------------------------------------------------
// 2. Barcode & QR Payload Roundtrip + XSS-safe SVG
// ---------------------------------------------------------------------------
test("Barcode SVG escapes unsafe chars and QR payload round-trips cleanly", () => {
  const svg = generateCode39Svg("SC-B-SHS-50X50");
  assert.ok(svg.startsWith("<svg "));
  assert.ok(svg.includes("SC-B-SHS-50X50"));
  assert.ok(!svg.includes("<script"));

  const qr = encodeSteelQrPayload({
    sku: "SHS-50X50-2.5",
    heatNumber: "HT-2026-99",
    batchCode: "BCH-001",
    locationCode: "LAG-A",
    quantity: 25,
    unit: "bundle",
  });
  const parsed = parseSteelScanCode(qr);
  assert.equal(parsed.mode, "qr_structured");
  assert.equal(parsed.sku, "SHS-50X50-2.5");
  assert.equal(parsed.heatNumber, "HT-2026-99");
  assert.equal(parsed.quantity, 25);
});

// ---------------------------------------------------------------------------
// 3. Dynamic Customer Pricing & Margin Protection
// ---------------------------------------------------------------------------
test("Dynamic pricing picks highest priority eligible tier and margin guard enforces floors", () => {
  const rules = [
    {
      id: "r1",
      customer_id: "c1",
      variant_id: "v1",
      pricing_mode: "discount_percent" as const,
      unit_price: null,
      discount_percent: 5,
      min_quantity: 1,
      priority: 50,
      effective_from: "2026-01-01",
      effective_to: null,
      is_active: true,
    },
    {
      id: "r2",
      customer_id: "c1",
      variant_id: "v1",
      pricing_mode: "fixed_unit_price" as const,
      unit_price: "58000.00",
      discount_percent: null,
      min_quantity: 10,
      priority: 10,
      effective_from: "2026-01-01",
      effective_to: null,
      is_active: true,
    },
  ];

  const small = resolveCustomerUnitPricePaise({
    standardUnitPrice: "62000.00",
    customerId: "c1",
    variantId: "v1",
    quantity: 3,
    asOfDate: "2026-12-25",
    rules,
  });
  assert.equal(small.appliedRuleId, "r1");
  assert.equal(small.resolvedUnitPricePaise, 5890000n); // 5% off ₹62,000

  const bulk = resolveCustomerUnitPricePaise({
    standardUnitPrice: "62000.00",
    customerId: "c1",
    variantId: "v1",
    quantity: 12,
    asOfDate: "2026-12-25",
    rules,
  });
  assert.equal(bulk.appliedRuleId, "r2");
  assert.equal(bulk.resolvedUnitPricePaise, 5800000n);

  const breach = evaluateMarginProtection({
    role: "sales_executive",
    catalogUnitPrice: "65000.00",
    offeredUnitPrice: "58000.00",
    landedCostUnitPrice: "56000.00",
    minMarginPercent: 8,
  });
  assert.equal(breach.requiresApproval, true);
  assert.equal(breach.approvalType, "both");
});

// ---------------------------------------------------------------------------
// 4. BOQ Parsing, Formula-Injection Defense & Mandatory Human Verification
// ---------------------------------------------------------------------------
test("BOQ parser neutralizes formula injection and blocks unverified conversion", () => {
  assert.equal(neutralizeCsvCell("=CMD|' /C calc'!A0"), "'=CMD|' /C calc'!A0");

  const parsed = parseBoqDocument(
    "Section,Grade,Dimensions,Quantity,Unit\nISMB 200x100,IS 2062 E250,200x100mm,10,MT\n=HYPERLINK(\"bad\"),Fe 500D,16mm,5,MT",
    "csv"
  );
  assert.equal(parsed.lines.length, 2);
  assert.equal(parsed.totalEstimatedWeightKg, 15000);
  assert.equal(parsed.lines[0].humanVerified, false);
  assert.ok(parsed.lines[1].rawText.startsWith("'=HYPERLINK"));

  const blocked = assertBoqHumanVerified({
    status: "awaiting_verification",
    verifiedBy: null,
    verifiedAt: null,
    lines: parsed.lines.map((l) => ({ lineNumber: l.lineNumber, humanVerified: false })),
  });
  assert.equal(blocked.ok, false);

  const allowed = assertBoqHumanVerified({
    status: "verified",
    verifiedBy: "user-1",
    verifiedAt: "2026-12-25T10:00:00Z",
    lines: parsed.lines.map((l) => ({ lineNumber: l.lineNumber, humanVerified: true })),
  });
  assert.equal(allowed.ok, true);
});

// ---------------------------------------------------------------------------
// 5. Intelligent Reorder (Advisory Only) & Profitability / Aging Intelligence
// ---------------------------------------------------------------------------
test("Reorder recommendations are strictly advisory-only and profitability math is exact BigInt", () => {
  const recs = computeReorderRecommendations([
    {
      variantId: "v1",
      sku: "SHS-50",
      productName: "SHS Tube",
      variantName: "50x50x2.5",
      currentStock: 5,
      reorderThreshold: 20,
      unit: "piece",
      dailyOutwardHistory: [4, 5, 3, 6, 4, 5, 4],
      leadTimeDays: 7,
      unitPurchaseCost: 1500,
    },
  ]);
  assert.equal(recs[0].priority, "critical");
  assert.equal(recs[0].advisoryOnly, true);
  assert.ok(recs[0].suggestedOrderQty > 0);

  const avgCost = calculateWeightedAverageLandedCostPaise([
    { variantId: "v1", quantity: 10, materialUnitPrice: "50000.00", allocatedFreightTotal: "10000.00" },
    { variantId: "v1", quantity: 10, materialUnitPrice: "52000.00", allocatedFreightTotal: "10000.00" },
  ]);
  // (510,000 + 530,000) / 20 = ₹52,000.00
  assert.equal(avgCost, 5200000n);

  const prof = analyzeProfitability([
    { key: "v1", label: "ISMB 200", quantity: 2, revenueSubtotal: "110000.00", landedUnitCostPaise: 5200000n },
    { key: "v2", label: "Thin Pipe", quantity: 1, revenueSubtotal: "10000.00", landedUnitCostPaise: 980000n },
  ]);
  assert.equal(prof.totalGrossProfitPaise, 620000n); // ₹6,000 + ₹200
  assert.equal(prof.lowMarginAlerts.length, 2);

  const aging = computeReceivablesAging(
    [
      { dueDate: "2026-12-30", balanceDue: "1000.00", status: "unpaid" },
      { dueDate: "2026-12-10", balanceDue: "2000.00", status: "partially_paid" },
      { dueDate: "2026-10-01", balanceDue: "3000.00", status: "unpaid" },
      { dueDate: "2026-09-01", balanceDue: "4000.00", status: "paid" },
    ],
    "2026-12-25"
  );
  assert.equal(aging.currentPaise, 100000n);
  assert.equal(aging.days1To30Paise, 200000n);
  assert.equal(aging.days60PlusPaise, 300000n);
  assert.equal(aging.totalOutstandingPaise, 600000n);
});

// ---------------------------------------------------------------------------
// 6. Vehicle Payload, Plates & Notification Template Escaping
// ---------------------------------------------------------------------------
test("Logistics payload checks, Indian plate validation, and XSS-safe email templates", () => {
  assert.equal(isValidIndianPlate("KA-01-AB-1234"), true);
  assert.equal(isValidIndianPlate("INVALID123"), false);

  const okLoad = checkVehiclePayload({ loadedWeightKg: 14500, maxPayloadTonnes: 16 });
  assert.equal(okLoad.allowed, true);
  const overload = checkVehiclePayload({ loadedWeightKg: 17200, maxPayloadTonnes: 16 });
  assert.equal(overload.allowed, false);
  assert.equal(overload.overloadKg, 1200);

  const rendered = renderNotificationTemplate(
    "Hello {{customer}}, ref {{ref}}",
    { customer: "<script>alert(1)</script>", ref: "INV-01" },
    "email"
  );
  assert.ok(!rendered.includes("<script>"));
  assert.ok(rendered.includes("&lt;script&gt;"));

  const key = buildNotificationIdempotencyKey({
    eventType: "invoice_issued",
    channel: "whatsapp",
    entityId: "inv-123",
  });
  assert.equal(key, "invoice_issued:whatsapp:inv-123");
});

// ---------------------------------------------------------------------------
// 7. Migration 015 RLS, SoD & Backup Table Sync Static Verification
// ---------------------------------------------------------------------------
test("Migration 015 enables RLS on every new table, enforces SoD & human verification, and syncs backups", () => {
  const mig = fs.readFileSync(
    path.join(process.cwd(), "supabase/migrations/20261225000016_advanced_distribution_features.sql"),
    "utf8"
  );
  const requiredTables = [
    "weight_calculations",
    "steel_batches",
    "mill_test_certificates",
    "customer_price_lists",
    "approval_requests",
    "boq_uploads",
    "boq_extracted_lines",
    "vehicles",
    "dispatches",
    "dispatch_items",
    "dispatch_events",
    "notification_templates",
    "notification_queue",
  ];
  const backupSrc = fs.readFileSync(path.join(process.cwd(), "lib/backup/engine.ts"), "utf8");
  for (const tbl of requiredTables) {
    assert.ok(mig.includes(`ALTER TABLE public.${tbl} ENABLE ROW LEVEL SECURITY;`), `Missing RLS on ${tbl}`);
    assert.ok(backupSrc.includes(`"${tbl}"`), `Backup CORE_BUSINESS_TABLES missing ${tbl}`);
  }
  assert.ok(mig.includes("ck_approval_separation_of_duties"));
  assert.ok(mig.includes("ck_boq_verified_audit"));
  assert.ok(mig.includes("trg_immutable_dispatch_events"));
});

import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

const ROOT = path.resolve(import.meta.dirname, "../..");

function read(rel: string): string {
  return fs.readFileSync(path.join(ROOT, rel), "utf8");
}

test("P0-01 contract: zero invalid column/enum references in remediated files", () => {
  const targetFiles = [
    "lib/actions/customer-portal.ts",
    "app/portal/page.tsx",
    "app/portal/invoices/[id]/page.tsx",
    "lib/actions/boq-intelligence.ts",
    "lib/actions/traceability.ts",
    "lib/actions/search.ts",
    "lib/auth/customer-session.ts",
  ];

  const forbidden = [
    /\binvoice_date\b/,
    /\bbalance_due\b/,
    /\btaxable_amount\b/,
    /\bunit_price\b.*product_variants/,
    /\bcost_price\b/,
    /\breorder_level\b/,
    /\btheoretical_weight_per_unit\b/,
    /\bgst_number\b/,
    /\breference_id\b/,
    /status:\s*"new"/,
    /\["sale",\s*"outward",\s*"dispatch"\]/,
    /\bas any\b/,
  ];

  for (const rel of targetFiles) {
    const src = read(rel);
    for (const pattern of forbidden) {
      assert.ok(
        !pattern.test(src),
        `${rel} still contains forbidden schema pattern: ${pattern}`
      );
    }
  }
});

test("P0-01 contract: real schema columns and enum values are used", () => {
  const portal = read("lib/actions/customer-portal.ts");
  assert.ok(portal.includes("issue_date"));
  assert.ok(portal.includes("balance_amount"));
  assert.ok(portal.includes("selling_price"));
  assert.ok(portal.includes("min_reorder_level"));
  assert.ok(portal.includes("v_inventory_stock_balances"));
  assert.ok(portal.includes('status: "submitted"'));

  const boq = read("lib/actions/boq-intelligence.ts");
  assert.ok(boq.includes("conversion_factor"));
  assert.ok(boq.includes("weight_kg_per_meter"));
  assert.ok(boq.includes("purchase_cost"));
  assert.ok(boq.includes("received_qty"));
  assert.ok(boq.includes('"sales_deduction"'));
  assert.ok(boq.includes("balance_amount"));
  assert.ok(boq.includes("total_price"));

  const trace = read("lib/actions/traceability.ts");
  assert.ok(trace.includes("reference_doc_id"));
  assert.ok(trace.includes("reference_doc_type"));
  assert.ok(!/\.select\([^)]*current_stock[^)]*\)/.test(trace));

  const search = read("lib/actions/search.ts");
  assert.ok(search.includes("gstin"));
  assert.ok(!search.includes("gst_number"));
});

test("P0-01 contract: multi-warehouse stock balance summing accumulates across locations", () => {
  for (const rel of [
    "lib/actions/customer-portal.ts",
    "lib/actions/boq-intelligence.ts",
    "lib/actions/operations.ts",
  ]) {
    const src = read(rel);
    assert.ok(
      src.includes("?? 0) + Number("),
      `${rel} must sum v_inventory_stock_balances across locations instead of overwriting`
    );
  }
});

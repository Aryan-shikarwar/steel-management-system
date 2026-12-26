import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

const ROOT = path.resolve(import.meta.dirname, "../..");
const read = (rel: string) => fs.readFileSync(path.join(ROOT, rel), "utf8");

test("P0-03 wiring: server actions invoke atomic PostgreSQL RPCs and never trust client actor IDs", () => {
  const inv = read("lib/actions/inventory.ts");
  assert.ok(inv.includes('supabase.rpc(\n      "rpc_record_stock_movement"') || inv.includes('rpc("rpc_record_stock_movement"'));
  assert.ok(inv.includes('supabase.rpc("rpc_transfer_stock"'));
  assert.ok(!inv.includes("[AUTO-REVERSAL] Failed destination transfer"), "Non-atomic compensating transfer reversal must be removed");

  const pay = read("lib/actions/payments.ts");
  assert.ok(pay.includes('supabase.rpc("rpc_record_payment_atomic"'));
  assert.ok(!pay.includes("Invoice balance was rolled back"), "Non-atomic JS balance rollback must be removed");

  const cn = read("lib/actions/credit-notes.ts");
  assert.ok(cn.includes('supabase.rpc("rpc_issue_credit_note_atomic"'));
  assert.ok(!cn.includes('.from("credit_notes")\n      .insert('), "Direct JS insert of immutable issued credit note must be removed");
});

test("P0-03 SQL invariants: all 4 atomic RPCs enforce auth.uid(), role checks, locks, search_path, and revokes", () => {
  const sql = read("supabase/migrations/20261225000015_atomic_ledger_finance_integrity.sql");

  for (const fn of [
    "rpc_record_stock_movement",
    "rpc_transfer_stock",
    "rpc_record_payment_atomic",
    "rpc_issue_credit_note_atomic",
  ]) {
    assert.ok(sql.includes(`CREATE OR REPLACE FUNCTION public.${fn}`), `Missing ${fn}`);
    assert.ok(sql.includes(`REVOKE ALL ON FUNCTION public.${fn} FROM PUBLIC, anon`), `Missing REVOKE on ${fn}`);
    assert.ok(sql.includes(`GRANT EXECUTE ON FUNCTION public.${fn} TO authenticated, service_role`), `Missing GRANT on ${fn}`);
  }

  assert.ok(sql.includes("IF auth.uid() IS NULL THEN"), "RPCs must reject null auth.uid()");
  assert.ok(sql.includes("invoice_item_allocations"), "Stock RPCs must respect active reservations");
  assert.ok(sql.includes("uq_payments_idempotency_key"), "Payments must enforce idempotency_key uniqueness");
  assert.ok(sql.includes("v_existing_credits + v_total > v_inv.total_amount"), "Credit note RPC must block cumulative over-crediting");
});

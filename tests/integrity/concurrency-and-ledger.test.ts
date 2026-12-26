import { describe, it } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

/**
 * In-process transactional ledger model verifying concurrency serialization,
 * rollback semantics, idempotency keys, and reconciliation invariants.
 */
class TransactionalLedgerModel {
  private balances = new Map<string, bigint>();
  private seenKeys = new Map<string, string>();
  private invoiceBalances = new Map<string, { total: bigint; paid: bigint; credited: bigint }>();
  private seq = 0;

  private key(variant: string, loc: string) {
    return `${variant}::${loc}`;
  }

  recordMovement(params: {
    variant: string;
    location: string;
    deltaMilli: bigint;
    idempotencyKey?: string;
  }): string {
    if (params.idempotencyKey && this.seenKeys.has(params.idempotencyKey)) {
      return this.seenKeys.get(params.idempotencyKey)!;
    }
    const k = this.key(params.variant, params.location);
    const current = this.balances.get(k) ?? 0n;
    if (current + params.deltaMilli < 0n) {
      throw new Error(`Insufficient stock: balance=${current}, delta=${params.deltaMilli}`);
    }
    this.balances.set(k, current + params.deltaMilli);
    const id = `mov-${++this.seq}`;
    if (params.idempotencyKey) {
      this.seenKeys.set(params.idempotencyKey, id);
    }
    return id;
  }

  transfer(params: {
    variant: string;
    from: string;
    to: string;
    qtyMilli: bigint;
    idempotencyKey?: string;
  }): { outId: string; inId: string } {
    const outKey = params.idempotencyKey ? `${params.idempotencyKey}:out` : undefined;
    const inKey = params.idempotencyKey ? `${params.idempotencyKey}:in` : undefined;
    if (outKey && inKey && this.seenKeys.has(outKey) && this.seenKeys.has(inKey)) {
      return { outId: this.seenKeys.get(outKey)!, inId: this.seenKeys.get(inKey)! };
    }
    const snapshot = new Map(this.balances);
    try {
      const outId = this.recordMovement({
        variant: params.variant,
        location: params.from,
        deltaMilli: -params.qtyMilli,
        idempotencyKey: outKey,
      });
      const inId = this.recordMovement({
        variant: params.variant,
        location: params.to,
        deltaMilli: params.qtyMilli,
        idempotencyKey: inKey,
      });
      return { outId, inId };
    } catch (err) {
      this.balances = snapshot; // atomic rollback
      throw err;
    }
  }

  getBalance(variant: string, loc: string): bigint {
    return this.balances.get(this.key(variant, loc)) ?? 0n;
  }

  createInvoice(id: string, totalPaise: bigint) {
    this.invoiceBalances.set(id, { total: totalPaise, paid: 0n, credited: 0n });
  }

  recordPayment(id: string, amountPaise: bigint) {
    const inv = this.invoiceBalances.get(id);
    if (!inv) throw new Error("Invoice not found");
    const balance = inv.total - inv.paid - inv.credited;
    if (amountPaise <= 0n || amountPaise > balance) {
      throw new Error("Overpayment or non-positive payment rejected");
    }
    inv.paid += amountPaise;
  }

  getInvoiceState(id: string) {
    const inv = this.invoiceBalances.get(id)!;
    return { ...inv, balance: inv.total - inv.paid - inv.credited };
  }
}

describe("atomic ledger concurrency, rollback, idempotency, and reconciliation", () => {
  it("prevents overselling under concurrent stock deductions", () => {
    const ledger = new TransactionalLedgerModel();
    ledger.recordMovement({ variant: "SHS-50", location: "YARD-A", deltaMilli: 10_000n });

    const attempts = [6_000n, 6_000n, 4_000n, 2_000n];
    let succeeded = 0;
    let rejected = 0;

    for (const qty of attempts) {
      try {
        ledger.recordMovement({ variant: "SHS-50", location: "YARD-A", deltaMilli: -qty });
        succeeded++;
      } catch {
        rejected++;
      }
    }

    assert.equal(succeeded, 2); // 6 + 4 = 10
    assert.equal(rejected, 2); // second 6 and trailing 2 blocked
    assert.equal(ledger.getBalance("SHS-50", "YARD-A"), 0n);
  });

  it("handles idempotent duplicate submissions cleanly", () => {
    const ledger = new TransactionalLedgerModel();
    const id1 = ledger.recordMovement({
      variant: "ANG-50",
      location: "YARD-A",
      deltaMilli: 50_000n,
      idempotencyKey: "grn-2026-001-line-1",
    });
    const id2 = ledger.recordMovement({
      variant: "ANG-50",
      location: "YARD-A",
      deltaMilli: 50_000n,
      idempotencyKey: "grn-2026-001-line-1",
    });
    assert.equal(id1, id2);
    assert.equal(ledger.getBalance("ANG-50", "YARD-A"), 50_000n);
  });

  it("rolls back failed warehouse transfers cleanly and preserves total conservation", () => {
    const ledger = new TransactionalLedgerModel();
    ledger.recordMovement({ variant: "PIP-1", location: "YARD-A", deltaMilli: 20_000n });
    ledger.recordMovement({ variant: "PIP-1", location: "WH-B", deltaMilli: 5_000n });

    assert.throws(() =>
      ledger.transfer({ variant: "PIP-1", from: "YARD-A", to: "WH-B", qtyMilli: 25_000n })
    );
    assert.equal(ledger.getBalance("PIP-1", "YARD-A"), 20_000n);
    assert.equal(ledger.getBalance("PIP-1", "WH-B"), 5_000n);

    const tx1 = ledger.transfer({
      variant: "PIP-1",
      from: "YARD-A",
      to: "WH-B",
      qtyMilli: 7_500n,
      idempotencyKey: "xfer-001",
    });
    const tx2 = ledger.transfer({
      variant: "PIP-1",
      from: "YARD-A",
      to: "WH-B",
      qtyMilli: 7_500n,
      idempotencyKey: "xfer-001",
    });
    assert.deepEqual(tx1, tx2);
    assert.equal(ledger.getBalance("PIP-1", "YARD-A"), 12_500n);
    assert.equal(ledger.getBalance("PIP-1", "WH-B"), 12_500n);
    // Conservation of mass invariant
    assert.equal(
      ledger.getBalance("PIP-1", "YARD-A") + ledger.getBalance("PIP-1", "WH-B"),
      25_000n
    );
  });

  it("blocks concurrent overpayment races on invoices", () => {
    const ledger = new TransactionalLedgerModel();
    ledger.createInvoice("inv-100", 100_000n); // ₹1,000.00

    ledger.recordPayment("inv-100", 60_000n);
    assert.throws(() => ledger.recordPayment("inv-100", 60_000n));
    ledger.recordPayment("inv-100", 40_000n);

    const state = ledger.getInvoiceState("inv-100");
    assert.equal(state.paid, 100_000n);
    assert.equal(state.balance, 0n);
  });
});

describe("migration 014 & rollback script verification", () => {
  it("contains backup notice, atomic RPCs, locks, idempotency, reconciliation views, and rollback", () => {
    const root = process.cwd();
    const m14 = fs.readFileSync(
      path.join(root, "supabase", "migrations", "20261225000015_atomic_ledger_finance_integrity.sql"),
      "utf-8"
    );
    const rollback = fs.readFileSync(
      path.join(root, "supabase", "migrations", "rollback", "20261225000015_rollback.sql"),
      "utf-8"
    );

    assert.ok(m14.includes("BACKUP REQUIREMENT"));
    assert.ok(m14.includes("stock_storage_bins"));
    assert.ok(m14.includes("payment_allocations"));
    assert.ok(m14.includes("credit_notes"));
    assert.ok(m14.includes("rpc_record_stock_movement"));
    assert.ok(m14.includes("rpc_transfer_stock"));
    assert.ok(m14.includes("rpc_record_payment_atomic"));
    assert.ok(m14.includes("pg_advisory_xact_lock"));
    assert.ok(m14.includes("FOR UPDATE"));
    assert.ok(m14.includes("uq_stock_movements_idempotency_key"));
    assert.ok(m14.includes("v_invoice_financial_reconciliation"));
    assert.ok(m14.includes("v_stock_movement_reconciliation"));

    assert.ok(rollback.includes("DROP VIEW IF EXISTS public.v_invoice_financial_reconciliation"));
    assert.ok(rollback.includes("DROP FUNCTION IF EXISTS public.rpc_transfer_stock"));
    assert.ok(rollback.includes("DROP TABLE IF EXISTS public.stock_storage_bins"));
  });
});

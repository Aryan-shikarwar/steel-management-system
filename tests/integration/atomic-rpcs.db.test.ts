import test from "node:test";
import assert from "node:assert/strict";
import crypto from "node:crypto";
import { createClient } from "@supabase/supabase-js";
import type { Database } from "../../types/database.types.ts";

/**
 * REAL Concurrent PostgreSQL / Supabase Atomic RPC Tests (P0-03)
 *
 * Uses separate database client connections to test TRUE concurrency,
 * rollback, idempotency, credit notes, reconciliation views, and RBAC denial.
 *
 * REQUIRES an isolated staging Supabase project with migrations 001–018 applied:
 *   ALLOW_ATOMIC_RPC_TESTS=true
 *   TEST_SUPABASE_URL=https://<staging-ref>.supabase.co
 *   TEST_SUPABASE_ANON_KEY=<staging-anon-key>
 *   TEST_SUPABASE_SERVICE_ROLE_KEY=<staging-service-role-key>
 *   TEST_STAFF_OWNER_EMAIL=<owner-email>
 *   TEST_STAFF_OWNER_PASSWORD=<owner-password>
 *
 * NEVER runs against Production. Explicitly SKIPs (never mocks) when unset.
 */

const url = process.env.TEST_SUPABASE_URL || "";
const anonKey = process.env.TEST_SUPABASE_ANON_KEY || "";
const serviceKey = process.env.TEST_SUPABASE_SERVICE_ROLE_KEY || "";
const ownerEmail = process.env.TEST_STAFF_OWNER_EMAIL || "";
const ownerPassword = process.env.TEST_STAFF_OWNER_PASSWORD || "";
const allowed = process.env.ALLOW_ATOMIC_RPC_TESTS === "true";
const isProd = /steelcore-erp-two\.vercel\.app/i.test(url);

const skipReason = isProd
  ? "Refusing to run atomic RPC concurrency tests against Production."
  : !allowed || !url || !anonKey || !serviceKey || !ownerEmail || !ownerPassword
    ? "Isolated staging Supabase + owner auth credentials not configured (ALLOW_ATOMIC_RPC_TESTS=true required)."
    : false;

test(
  "DB Concurrency: P0-03 stock deductions, payments, idempotency, credit note rollback & RBAC denial",
  { skip: skipReason },
  async () => {
    const admin = createClient<Database>(url, serviceKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const anon = createClient<Database>(url, anonKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });

    // Two distinct authenticated connections for real concurrency tests
    const connA = createClient<Database>(url, anonKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const connB = createClient<Database>(url, anonKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const loginA = await connA.auth.signInWithPassword({ email: ownerEmail, password: ownerPassword });
    const loginB = await connB.auth.signInWithPassword({ email: ownerEmail, password: ownerPassword });
    assert.ifError(loginA.error);
    assert.ifError(loginB.error);
    const actorId = loginA.data.user!.id;

    const tag = `AT-${crypto.randomBytes(4).toString("hex").toUpperCase()}`;
    const ids: Record<string, string> = {};

    try {
      // Seed isolated test entities
      const { data: cat } = await admin.from("product_categories").insert({ slug: `at-${tag.toLowerCase()}`, name: `AT ${tag}` }).select("id").single();
      ids.categoryId = cat!.id;
      const { data: prod } = await admin.from("products").insert({ category_id: ids.categoryId, slug: `at-p-${tag.toLowerCase()}`, name: `AT Prod ${tag}`, grade: "E250", material: "MS", tax_rate: 18 }).select("id").single();
      ids.productId = prod!.id;
      const { data: variant } = await admin.from("product_variants").insert({ product_id: ids.productId, sku: `AT-${tag}`, variant_name: "50x50", dimension_text: "50x50", primary_unit: "piece", selling_price: 100, purchase_cost: 80 }).select("id").single();
      ids.variantId = variant!.id;
      const { data: locA } = await admin.from("stock_locations").insert({ code: `AT-A-${tag}`, name: `Yard A ${tag}`, location_type: "indoor_warehouse" }).select("id").single();
      const { data: locB } = await admin.from("stock_locations").insert({ code: `AT-B-${tag}`, name: `Yard B ${tag}`, location_type: "indoor_warehouse" }).select("id").single();
      ids.locA = locA!.id;
      ids.locB = locB!.id;
      const { data: cust } = await admin.from("customers").insert({ name: `AT Cust ${tag}`, phone: "9000099999" }).select("id").single();
      ids.customerId = cust!.id;

      // 1. Opening stock = 10 pcs in Yard A (via RPC)
      const openRes = await connA.rpc("rpc_record_stock_movement", {
        p_variant_id: ids.variantId,
        p_location_id: ids.locA,
        p_movement_type: "opening_stock",
        p_quantity: 10,
        p_unit: "piece",
        p_reason: `Opening ${tag}`,
        p_idempotency_key: `open:${tag}`,
      });
      assert.ifError(openRes.error);

      // 2. Duplicate idempotency retry must return the exact same movement ID
      const retryRes = await connB.rpc("rpc_record_stock_movement", {
        p_variant_id: ids.variantId,
        p_location_id: ids.locA,
        p_movement_type: "opening_stock",
        p_quantity: 10,
        p_unit: "piece",
        p_reason: `Opening retry ${tag}`,
        p_idempotency_key: `open:${tag}`,
      });
      assert.ifError(retryRes.error);
      assert.equal(retryRes.data, openRes.data);

      // 3. Two simultaneous stock deductions of 7 pcs from 10 pcs -> EXACTLY 1 succeeds, 1 fails
      const [dedA, dedB] = await Promise.all([
        connA.rpc("rpc_record_stock_movement", {
          p_variant_id: ids.variantId,
          p_location_id: ids.locA,
          p_movement_type: "sales_deduction",
          p_quantity: 7,
          p_unit: "piece",
          p_reason: `Concurrent A ${tag}`,
        }),
        connB.rpc("rpc_record_stock_movement", {
          p_variant_id: ids.variantId,
          p_location_id: ids.locA,
          p_movement_type: "sales_deduction",
          p_quantity: 7,
          p_unit: "piece",
          p_reason: `Concurrent B ${tag}`,
        }),
      ]);
      const dedOk = [dedA, dedB].filter((r) => !r.error).length;
      const dedFail = [dedA, dedB].filter((r) => Boolean(r.error)).length;
      assert.equal(dedOk, 1, "Exactly one concurrent stock deduction should succeed");
      assert.equal(dedFail, 1, "Second concurrent deduction must fail without overselling");

      // Verify immutable ledger balance == 3
      const { data: stockRecon } = await admin
        .from("v_stock_movement_reconciliation")
        .select("net_balance_qty")
        .eq("variant_id", ids.variantId)
        .eq("location_id", ids.locA)
        .single();
      assert.equal(Number(stockRecon!.net_balance_qty), 3);

      // 4. Create invoice for ₹1000.00; two simultaneous payments of ₹700 -> EXACTLY 1 succeeds
      const { data: inv } = await admin.from("invoices").insert({
        invoice_number: `INV-${tag}`,
        customer_id: ids.customerId,
        issue_date: new Date().toISOString().slice(0, 10),
        due_date: new Date().toISOString().slice(0, 10),
        status: "issued",
        subtotal: 847.46,
        tax_amount: 152.54,
        total_amount: 1000.0,
        paid_amount: 0.0,
        balance_amount: 1000.0,
        created_by: actorId,
      }).select("id").single();
      ids.invoiceId = inv!.id;

      const [payA, payB] = await Promise.all([
        connA.rpc("rpc_record_payment_atomic", {
          p_invoice_id: ids.invoiceId,
          p_amount: 700,
          p_payment_mode: "upi",
          p_idempotency_key: `payA:${tag}`,
        }),
        connB.rpc("rpc_record_payment_atomic", {
          p_invoice_id: ids.invoiceId,
          p_amount: 700,
          p_payment_mode: "neft_rtgs",
          p_idempotency_key: `payB:${tag}`,
        }),
      ]);
      const payOk = [payA, payB].filter((r) => !r.error).length;
      const payFail = [payA, payB].filter((r) => Boolean(r.error)).length;
      assert.equal(payOk, 1, "Exactly one concurrent payment should succeed");
      assert.equal(payFail, 1, "Second concurrent payment must be blocked from overpaying");

      // 5. Credit note rollback: item 2 references invalid warehouse UUID -> ENTIRE tx rolls back!
      const badCn = await connA.rpc("rpc_issue_credit_note_atomic", {
        p_invoice_id: ids.invoiceId,
        p_credit_note_number: `CN-FAIL-${tag}`,
        p_reason: "Forced rollback test",
        p_is_inter_state: false,
        p_items: [
          { variant_id: ids.variantId, description: "Valid line", quantity: 1, unit: "piece", unit_price: 100, tax_rate: 18, restock_location_id: ids.locA },
          { variant_id: ids.variantId, description: "Bad location line", quantity: 1, unit: "piece", unit_price: 100, tax_rate: 18, restock_location_id: "00000000-0000-4000-8000-000000000999" },
        ],
      });
      assert.ok(badCn.error, "Credit note with invalid restock location must fail and roll back");
      const { count: cnCount } = await admin.from("credit_notes").select("id", { count: "exact", head: true }).eq("credit_note_number", `CN-FAIL-${tag}`);
      assert.equal(cnCount, 0, "Zero immutable credit notes may persist after rollback");

      // 6. Unauthorized anon RPC invocation MUST fail on all 4 RPCs
      const anonStock = await anon.rpc("rpc_record_stock_movement", {
        p_variant_id: ids.variantId, p_location_id: ids.locA, p_movement_type: "opening_stock", p_quantity: 1, p_unit: "piece", p_reason: "anon attack",
      });
      const anonTransfer = await anon.rpc("rpc_transfer_stock", {
        p_variant_id: ids.variantId, p_source_location_id: ids.locA, p_dest_location_id: ids.locB, p_quantity: 1, p_unit: "piece", p_reason: "anon attack",
      });
      const anonPay = await anon.rpc("rpc_record_payment_atomic", {
        p_invoice_id: ids.invoiceId, p_amount: 1, p_payment_mode: "cash",
      });
      const anonCn = await anon.rpc("rpc_issue_credit_note_atomic", {
        p_invoice_id: ids.invoiceId, p_credit_note_number: `CN-ANON-${tag}`, p_reason: "anon attack", p_is_inter_state: false, p_items: [],
      });
      for (const r of [anonStock, anonTransfer, anonPay, anonCn]) {
        assert.ok(r.error, "Anonymous RPC call MUST be rejected");
      }

      // 7. Financial reconciliation view confirms exact match
      const { data: finRecon } = await admin
        .from("v_invoice_financial_reconciliation")
        .select("is_reconciled, stored_paid_amount, stored_balance_amount")
        .eq("invoice_id", ids.invoiceId)
        .single();
      assert.equal(finRecon!.is_reconciled, true);
      assert.equal(Number(finRecon!.stored_paid_amount), 700);
      assert.equal(Number(finRecon!.stored_balance_amount), 300);
    } finally {
      // Best-effort cleanup (note: immutable triggers may retain ledger rows in staging; test prefix identifies synthetic data)
      await connA.auth.signOut();
      await connB.auth.signOut();
    }
  }
);

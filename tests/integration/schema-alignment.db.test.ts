import test from "node:test";
import assert from "node:assert/strict";
import crypto from "node:crypto";
import { createClient } from "@supabase/supabase-js";
import type { Database } from "../../types/database.types.ts";

/**
 * REAL PostgreSQL / Supabase Schema-Alignment Integration Tests (P0-01)
 *
 * REQUIRES an isolated staging/test Supabase database with migrations applied:
 *   TEST_SUPABASE_URL=https://<staging-ref>.supabase.co
 *   TEST_SUPABASE_SERVICE_ROLE_KEY=<staging-service-role-key>
 *   ALLOW_SCHEMA_INTEGRATION_TESTS=true
 *
 * NEVER point this suite at Production.
 * Without these environment variables, tests explicitly SKIP (never mocked as PASS).
 */

const url = process.env.TEST_SUPABASE_URL || "";
const serviceKey = process.env.TEST_SUPABASE_SERVICE_ROLE_KEY || "";
const allowed = process.env.ALLOW_SCHEMA_INTEGRATION_TESTS === "true";
const isProductionGuard = /steelcore-erp-two\.vercel\.app/i.test(url);

const skipReason = isProductionGuard
  ? "Refusing to run integration tests against a production URL."
  : !allowed || !url || !serviceKey
    ? "Isolated staging PostgreSQL/Supabase not configured (set ALLOW_SCHEMA_INTEGRATION_TESTS=true, TEST_SUPABASE_URL, TEST_SUPABASE_SERVICE_ROLE_KEY)."
    : false;

test("DB Integration: P0-01 full schema alignment across all 9 real database workflows", { skip: skipReason }, async () => {
  const supabase = createClient<Database>(url, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const tag = `SCH-${crypto.randomBytes(4).toString("hex").toUpperCase()}`;
  const created = {
    categoryId: "",
    productId: "",
    variantId: "",
    locationId: "",
    customerId: "",
    quotationId: "",
    orderId: "",
    invoiceId: "",
    batchId: "",
    mtcId: "",
    boqId: "",
    profileId: "",
    movementId: "",
  };

  try {
    // Seed isolated prerequisite profile, category, product, variant, warehouse, customer
    const { data: existingProfile } = await supabase.from("profiles").select("id").limit(1).maybeSingle();
    assert.ok(existingProfile?.id, "Isolated staging DB must have at least one staff profile row.");
    created.profileId = existingProfile.id;

    const { data: cat, error: catErr } = await supabase
      .from("product_categories")
      .insert({ slug: `test-${tag.toLowerCase()}`, name: `Test Category ${tag}` })
      .select("id")
      .single();
    assert.ifError(catErr);
    created.categoryId = cat!.id;

    const { data: prod, error: prodErr } = await supabase
      .from("products")
      .insert({
        category_id: created.categoryId,
        slug: `test-prod-${tag.toLowerCase()}`,
        name: `Test Angle ${tag}`,
        grade: "IS 2062 E250",
        material: "Mild Steel",
        tax_rate: 18,
      })
      .select("id, name, tax_rate")
      .single();
    assert.ifError(prodErr);
    created.productId = prod!.id;

    const { data: variant, error: varErr } = await supabase
      .from("product_variants")
      .insert({
        product_id: created.productId,
        sku: `SKU-${tag}`,
        variant_name: "50x50x6mm",
        dimension_text: "50x50x6mm",
        length_meters: 6,
        weight_kg_per_meter: 4.5,
        primary_unit: "piece",
        conversion_factor: 27,
        min_reorder_level: 10,
        purchase_cost: 1200,
        selling_price: 1500,
      })
      .select("id, sku, primary_unit, selling_price, purchase_cost, min_reorder_level, conversion_factor, weight_kg_per_meter, length_meters")
      .single();
    assert.ifError(varErr);
    created.variantId = variant!.id;

    const { data: loc, error: locErr } = await supabase
      .from("stock_locations")
      .insert({ code: `LOC-${tag}`, name: `Test Yard ${tag}`, location_type: "indoor_warehouse" })
      .select("id")
      .single();
    assert.ifError(locErr);
    created.locationId = loc!.id;

    const { data: cust, error: custErr } = await supabase
      .from("customers")
      .insert({
        name: `Test Customer ${tag}`,
        phone: "9000012345",
        gstin: "29ABCDE1234F1Z5",
      })
      .select("id, gstin")
      .single();
    assert.ifError(custErr);
    created.customerId = cust!.id;

    // 1. Product catalogue (variant selling_price/min_reorder_level + product tax_rate + view stock)
    const { data: mv, error: mvErr } = await supabase
      .from("stock_movements")
      .insert({
        variant_id: created.variantId,
        location_id: created.locationId,
        movement_type: "opening_stock",
        quantity: 25,
        unit: "piece",
        reference_doc_type: "opening",
        reason: `Schema test ${tag}`,
        recorded_by: created.profileId,
      })
      .select("id, reference_doc_type, reference_doc_id")
      .single();
    assert.ifError(mvErr);
    created.movementId = mv!.id;

    const { data: balRows, error: balErr } = await supabase
      .from("v_inventory_stock_balances")
      .select("variant_id, current_stock")
      .eq("variant_id", created.variantId);
    assert.ifError(balErr);
    const totalStock = (balRows || []).reduce((sum, r) => sum + Number(r.current_stock || 0), 0);
    assert.equal(totalStock, 25);

    // 2. Quotation creation with valid quotation_status enum ('submitted')
    const { data: qtn, error: qtnErr } = await supabase
      .from("quotations")
      .insert({
        quotation_number: `QTN-${tag}`,
        customer_id: created.customerId,
        prospect_name: `Test Customer ${tag}`,
        prospect_phone: "9000012345",
        status: "submitted",
        subtotal: 1500,
        tax_amount: 270,
        total_amount: 1770,
      })
      .select("id, status")
      .single();
    assert.ifError(qtnErr);
    assert.equal(qtn!.status, "submitted");
    created.quotationId = qtn!.id;

    // 3. Customer order placement (Migration 016)
    const { data: ord, error: ordErr } = await supabase
      .from("customer_orders")
      .insert({
        order_number: `ORD-${tag}`,
        customer_id: created.customerId,
        delivery_address_snapshot: "Test Yard, Bengaluru",
        status: "pending_review",
        subtotal: 1500,
        tax_amount: 270,
        total_amount: 1770,
      })
      .select("id")
      .single();
    assert.ifError(ordErr);
    created.orderId = ord!.id;

    const { error: oiErr } = await supabase.from("customer_order_items").insert({
      order_id: created.orderId,
      variant_id: created.variantId,
      sku: variant!.sku,
      item_name: `${prod!.name} 50x50x6mm`,
      quantity: 1,
      unit: variant!.primary_unit,
      unit_price: Number(variant!.selling_price),
      tax_rate: Number(prod!.tax_rate),
      line_total: 1770,
    });
    assert.ifError(oiErr);

    // 4. Invoice retrieval & customer dashboard columns (issue_date, balance_amount, total_price)
    const { data: inv, error: invErr } = await supabase
      .from("invoices")
      .insert({
        invoice_number: `INV-${tag}`,
        customer_id: created.customerId,
        issue_date: new Date().toISOString().slice(0, 10),
        due_date: new Date().toISOString().slice(0, 10),
        status: "issued",
        subtotal: 1500,
        tax_amount: 270,
        total_amount: 1770,
        paid_amount: 0,
        balance_amount: 1770,
        created_by: created.profileId,
      })
      .select("id, invoice_number, issue_date, due_date, total_amount, paid_amount, balance_amount, status")
      .single();
    assert.ifError(invErr);
    assert.equal(Number(inv!.balance_amount), 1770);
    created.invoiceId = inv!.id;

    const { data: invItem, error: iiErr } = await supabase
      .from("invoice_items")
      .insert({
        invoice_id: created.invoiceId,
        variant_id: created.variantId,
        description: "Test Angle Line",
        quantity: 1,
        unit: "piece",
        unit_price: 1500,
        tax_rate: 18,
        total_price: 1500,
      })
      .select("id, total_price")
      .single();
    assert.ifError(iiErr);
    assert.equal(Number(invItem!.total_price), 1500);

    // 5. BOQ upload (Migration 015)
    const { data: boq, error: boqErr } = await supabase
      .from("boq_uploads")
      .insert({
        reference_number: `BOQ-${tag}`,
        customer_id: created.customerId,
        project_name: `Test Project ${tag}`,
        file_name: "test.csv",
        source_format: "csv",
        raw_preview: "section,qty\nangle,10",
        file_sha256: crypto.createHash("sha256").update(tag).digest("hex"),
        status: "awaiting_verification",
        parsed_line_count: 1,
        total_estimated_weight_kg: 270,
        created_by: created.profileId,
      })
      .select("id")
      .single();
    assert.ifError(boqErr);
    created.boqId = boq!.id;

    // 6. Traceability lookup (steel_batches + reference_doc_id/type on stock_movements)
    const { data: batch, error: bErr } = await supabase
      .from("steel_batches")
      .insert({
        batch_code: `BAT-${tag}`,
        heat_number: `HT-${tag}`,
        variant_id: created.variantId,
        location_id: created.locationId,
        mill_name: "Test Mill",
        material_grade: "E250",
        initial_weight_kg: 500,
        remaining_weight_kg: 500,
        status: "approved",
        created_by: created.profileId,
      })
      .select("id")
      .single();
    assert.ifError(bErr);
    created.batchId = batch!.id;

    const { data: traceMovs, error: tmErr } = await supabase
      .from("stock_movements")
      .select("id, movement_type, quantity, reference_doc_type, reference_doc_id, created_at")
      .eq("id", created.movementId);
    assert.ifError(tmErr);
    assert.equal(traceMovs?.length, 1);

    // 7. Global search (customers.gstin)
    const { data: custSearch, error: csErr } = await supabase
      .from("customers")
      .select("id, name, phone, gstin")
      .or(`name.ilike.%${tag}%,gstin.ilike.%29ABCDE1234F1Z5%`)
      .limit(5);
    assert.ifError(csErr);
    assert.ok((custSearch || []).some((c) => c.id === created.customerId));

    // 8. Reorder calculation queries (valid stock_movement_type = 'sales_deduction' + business_settings.default_lead_time_days)
    const { error: reorderMovErr } = await supabase
      .from("stock_movements")
      .select("variant_id, quantity, movement_type, created_at")
      .eq("movement_type", "sales_deduction")
      .limit(5);
    assert.ifError(reorderMovErr);

    const { error: settErr } = await supabase
      .from("business_settings")
      .select("default_lead_time_days, min_margin_percent")
      .limit(1)
      .maybeSingle();
    assert.ifError(settErr);

    // 9. Purchase items received_qty vs ordered_qty
    const { error: piErr } = await supabase
      .from("purchase_items")
      .select("variant_id, ordered_qty, received_qty, unit_price")
      .limit(5);
    assert.ifError(piErr);
  } finally {
    // Best-effort cleanup in reverse FK order
    if (created.boqId) await supabase.from("boq_uploads").delete().eq("id", created.boqId);
    if (created.batchId) await supabase.from("steel_batches").delete().eq("id", created.batchId);
    if (created.invoiceId) await supabase.from("invoices").delete().eq("id", created.invoiceId);
    if (created.orderId) await supabase.from("customer_orders").delete().eq("id", created.orderId);
    if (created.quotationId) await supabase.from("quotations").delete().eq("id", created.quotationId);
    if (created.movementId) await supabase.from("stock_movements").delete().eq("id", created.movementId);
    if (created.variantId) await supabase.from("product_variants").delete().eq("id", created.variantId);
    if (created.productId) await supabase.from("products").delete().eq("id", created.productId);
    if (created.categoryId) await supabase.from("product_categories").delete().eq("id", created.categoryId);
    if (created.locationId) await supabase.from("stock_locations").delete().eq("id", created.locationId);
    if (created.customerId) await supabase.from("customers").delete().eq("id", created.customerId);
  }
});

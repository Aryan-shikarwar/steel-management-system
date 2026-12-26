import { describe, it } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import {
  pickAllowedFields,
  validateExternalHttpsUrl,
} from "../../lib/security/http.ts";
import { redactSensitiveMetadata } from "../../lib/security/audit.ts";
import {
  validateDiscountAuthorization,
  validateStockAdjustmentAuthorization,
} from "../../lib/security/business-controls.ts";

describe("SSRF, mass assignment, and audit redaction", () => {
  it("blocks private IPs, metadata endpoints, HTTP, and embedded credentials", () => {
    assert.equal(validateExternalHttpsUrl("https://cdn.example.com/inv.pdf").valid, true);
    assert.equal(validateExternalHttpsUrl("http://cdn.example.com/inv.pdf").valid, false);
    assert.equal(validateExternalHttpsUrl("https://user:pass@cdn.example.com/inv.pdf").valid, false);
    assert.equal(validateExternalHttpsUrl("https://localhost/admin").valid, false);
    assert.equal(validateExternalHttpsUrl("https://127.0.0.1/secret").valid, false);
    assert.equal(validateExternalHttpsUrl("https://169.254.169.254/latest/meta-data/").valid, false);
    assert.equal(validateExternalHttpsUrl("https://10.0.0.5/internal").valid, false);
    assert.equal(validateExternalHttpsUrl("https://192.168.1.1/router").valid, false);
    assert.equal(validateExternalHttpsUrl("https://172.16.0.10/db").valid, false);
    assert.equal(validateExternalHttpsUrl("https://metadata.google.internal/").valid, false);
    assert.equal(
      validateExternalHttpsUrl("https://evil.example/file.pdf", { allowedHosts: ["supabase.co"] }).valid,
      false
    );
  });

  it("strips unauthorized fields via pickAllowedFields", () => {
    const raw = { name: "ACME", phone: "9876543210", role: "super_admin", is_active: true };
    const clean = pickAllowedFields(raw, ["name", "phone"]);
    assert.deepEqual(clean, { name: "ACME", phone: "9876543210" });
    assert.equal("role" in clean, false);
  });

  it("redacts passwords, tokens, API keys, and secrets from audit metadata", () => {
    const clean = redactSensitiveMetadata({
      action: "login",
      password: "super-secret-password",
      nested: {
        api_key: "sk_live_123",
        authorization: "Bearer xyz",
        safeField: "INV-2026-001",
      },
    }) as Record<string, any>;

    assert.equal(clean.password, "[REDACTED]");
    assert.equal(clean.nested.api_key, "[REDACTED]");
    assert.equal(clean.nested.authorization, "[REDACTED]");
    assert.equal(clean.nested.safeField, "INV-2026-001");
  });
});

describe("business security controls", () => {
  it("enforces role-based discount thresholds and approver overrides", () => {
    assert.equal(
      validateDiscountAuthorization({ role: "sales_executive", subtotal: 1000, discountAmount: 50 }).allowed,
      true
    );
    assert.equal(
      validateDiscountAuthorization({ role: "sales_executive", subtotal: 1000, discountAmount: 100 }).allowed,
      false
    );
    assert.equal(
      validateDiscountAuthorization({
        role: "sales_executive",
        subtotal: 1000,
        discountAmount: 100,
        approverRole: "manager",
      }).allowed,
      true
    );
    assert.equal(
      validateDiscountAuthorization({
        role: "manager",
        subtotal: 1000,
        discountAmount: 250,
      }).allowed,
      false
    );
    assert.equal(
      validateDiscountAuthorization({
        role: "owner",
        subtotal: 1000,
        discountAmount: 500,
      }).allowed,
      true
    );
  });

  it("enforces negative-stock override and large stock adjustment thresholds", () => {
    assert.equal(
      validateStockAdjustmentAuthorization({ role: "warehouse_staff", quantity: 100 }).allowed,
      true
    );
    assert.equal(
      validateStockAdjustmentAuthorization({ role: "warehouse_staff", quantity: 1500 }).allowed,
      false
    );
    assert.equal(
      validateStockAdjustmentAuthorization({ role: "inventory_manager", quantity: 1500 }).allowed,
      true
    );
    assert.equal(
      validateStockAdjustmentAuthorization({
        role: "inventory_manager",
        quantity: 10,
        allowNegativeStockOverride: true,
      }).allowed,
      false
    );
    assert.equal(
      validateStockAdjustmentAuthorization({
        role: "owner",
        quantity: 10,
        allowNegativeStockOverride: true,
      }).allowed,
      true
    );
  });
});

describe("additive SQL security hardening migrations 013 & 014", () => {
  it("isolates 8-role enum additions in 013 and applies hardening, triggers, and SVG removal in 014", () => {
    const enumSqlPath = path.join(
      process.cwd(),
      "supabase",
      "migrations",
      "20261225000013_roles_enum.sql"
    );
    const sqlPath = path.join(
      process.cwd(),
      "supabase",
      "migrations",
      "20261225000014_security_hardening_rbac_rls.sql"
    );
    const enumSql = fs.readFileSync(enumSqlPath, "utf-8");
    const sql = fs.readFileSync(sqlPath, "utf-8");

    for (const role of [
      "super_admin",
      "manager",
      "accountant",
      "inventory_manager",
      "sales_executive",
      "warehouse_staff",
      "auditor",
    ]) {
      assert.ok(enumSql.includes(`'${role}'`), `Missing role ${role} in migration 013`);
    }
    assert.ok(!/CREATE\s+(POLICY|FUNCTION)/i.test(enumSql), "Migration 013 must only add enum values");
    assert.ok(sql.includes("p.is_active = true"));
    assert.ok(sql.includes("pg_advisory_xact_lock"));
    assert.ok(sql.includes("trg_stock_movements_immutable"));
    assert.ok(sql.includes("trg_audit_logs_immutable"));
    assert.ok(sql.includes("security_invoker = true"));
    assert.ok(sql.includes("REVOKE ALL ON FUNCTION public.get_database_size() FROM PUBLIC, anon"));
    assert.ok(sql.includes("ARRAY['image/jpeg', 'image/png', 'image/webp']"));
    assert.ok(sql.includes("REVOKE SELECT, INSERT ON TABLES FROM authenticated"));
    const nonCommentSql = sql
      .split("\n")
      .filter((line) => !line.trim().startsWith("--"))
      .join("\n");
    assert.equal(nonCommentSql.includes("USING (true)"), false);
  });
});

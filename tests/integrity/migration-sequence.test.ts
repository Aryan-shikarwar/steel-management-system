import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

const MIGRATIONS_DIR = path.resolve(import.meta.dirname, "../../supabase/migrations");
const ROLLBACK_DIR = path.join(MIGRATIONS_DIR, "rollback");

function stripComments(sql: string): string {
  return sql
    .split("\n")
    .filter((l) => !l.trim().startsWith("--"))
    .join("\n");
}

test("P0-02: restructured migration sequence 013-018 and companion rollbacks exist", () => {
  const expected = [
    ["20261225000013_roles_enum.sql", "20261225000013_rollback.sql"],
    ["20261225000014_security_hardening_rbac_rls.sql", "20261225000014_rollback.sql"],
    ["20261225000015_atomic_ledger_finance_integrity.sql", "20261225000015_rollback.sql"],
    ["20261225000016_advanced_distribution_features.sql", "20261225000016_rollback.sql"],
    ["20261225000017_customer_portal_and_leads.sql", "20261225000017_rollback.sql"],
    ["20261225000018_advanced_operations_suite.sql", "20261225000018_rollback.sql"],
  ];

  for (const [mig, rb] of expected) {
    assert.ok(fs.existsSync(path.join(MIGRATIONS_DIR, mig)), `Missing migration ${mig}`);
    assert.ok(fs.existsSync(path.join(ROLLBACK_DIR, rb)), `Missing rollback ${rb}`);
  }
});

test("P0-02: migration 013 contains ONLY ALTER TYPE ADD VALUE statements (no 55P04 hazard)", () => {
  const raw = fs.readFileSync(path.join(MIGRATIONS_DIR, "20261225000013_roles_enum.sql"), "utf8");
  const stmts = stripComments(raw)
    .split(";")
    .map((s) => s.trim())
    .filter(Boolean);

  assert.equal(stmts.length, 7, "Expected exactly 7 ALTER TYPE ADD VALUE statements");
  for (const stmt of stmts) {
    assert.match(
      stmt,
      /^ALTER TYPE public\.user_role_type ADD VALUE IF NOT EXISTS '[a-z_]+'$/
    );
  }
});

test("P0-02: NO migration mixes ALTER TYPE ADD VALUE with policies/functions/casts in one file", () => {
  const files = fs.readdirSync(MIGRATIONS_DIR).filter((f) => f.endsWith(".sql")).sort();
  for (const f of files) {
    const clean = stripComments(fs.readFileSync(path.join(MIGRATIONS_DIR, f), "utf8"));
    const addsEnum = /ALTER\s+TYPE\s+[^\n;]*ADD\s+VALUE/i.test(clean);
    if (addsEnum) {
      assert.equal(/CREATE\s+POLICY/i.test(clean), false, `${f} mixes ADD VALUE with CREATE POLICY`);
      assert.equal(/CREATE\s+(?:OR\s+REPLACE\s+)?FUNCTION/i.test(clean), false, `${f} mixes ADD VALUE with CREATE FUNCTION`);
      assert.equal(/::\s*public\.user_role_type/i.test(clean), false, `${f} mixes ADD VALUE with enum casts`);
    }
  }
});

test("P0-02: every SECURITY DEFINER function in 014-018 sets search_path and revokes PUBLIC/anon", () => {
  const files = fs
    .readdirSync(MIGRATIONS_DIR)
    .filter((f) => /^2026122500001[4-8]_/.test(f))
    .sort();

  for (const f of files) {
    const clean = stripComments(fs.readFileSync(path.join(MIGRATIONS_DIR, f), "utf8"));
    const fnRegex = /CREATE\s+(?:OR\s+REPLACE\s+)?FUNCTION\s+([^(]+)\([^)]*\)([\s\S]*?)\$\$/gi;
    let match: RegExpExecArray | null;
    while ((match = fnRegex.exec(clean)) !== null) {
      const fnName = match[1].trim();
      const header = match[2];
      assert.ok(/SECURITY\s+DEFINER/i.test(header), `${f}: ${fnName} should declare SECURITY DEFINER explicitly`);
      assert.ok(/SET\s+search_path\s*=/i.test(header), `${f}: ${fnName} missing SET search_path`);
      const revokeRegex = new RegExp(`REVOKE\\s+ALL\\s+ON\\s+FUNCTION\\s+${fnName.replace(".", "\\.")}\\b`, "i");
      assert.ok(revokeRegex.test(clean), `${f}: ${fnName} missing REVOKE ALL ON FUNCTION`);
    }
  }
});

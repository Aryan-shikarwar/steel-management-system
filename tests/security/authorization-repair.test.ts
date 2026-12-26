import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import {
  DB_ROLE_PRECEDENCE,
  resolveHighestStaffRole,
  resolveStaffSessionFromRows,
} from "../../lib/auth/roles.ts";

const ROOT = path.resolve(import.meta.dirname, "../..");

test("P1-02: single-role users resolve cleanly (canonical and legacy aliases)", () => {
  const activeProfile = { full_name: "Test Staff", department: "Ops", is_active: true };
  const user = { id: "u-1", email: "staff@example.com" };

  const owner = resolveStaffSessionFromRows(user, activeProfile, [{ role: "owner" }]);
  assert.equal(owner?.role, "owner");
  assert.deepEqual(owner?.roles, ["owner"]);

  const legacyAdmin = resolveStaffSessionFromRows(user, activeProfile, [{ role: "admin" }]);
  assert.equal(legacyAdmin?.role, "manager");
  assert.deepEqual(legacyAdmin?.rawRoles, ["admin"]);

  const legacySales = resolveStaffSessionFromRows(user, activeProfile, [{ role: "sales_staff" }]);
  assert.equal(legacySales?.role, "sales_executive");

  const legacyInv = resolveStaffSessionFromRows(user, activeProfile, [{ role: "inventory_staff" }]);
  assert.equal(legacyInv?.role, "inventory_manager");
});

test("P1-02: multi-role users resolve deterministically matching PostgreSQL precedence", () => {
  const activeProfile = { full_name: "Multi Role", department: "HQ", is_active: true };
  const user = { id: "u-2", email: "multi@example.com" };

  // accountant (5) must rank above inventory_manager (6) — matching SQL current_user_role()
  assert.ok(DB_ROLE_PRECEDENCE.accountant < DB_ROLE_PRECEDENCE.inventory_manager);
  const accInv = resolveStaffSessionFromRows(user, activeProfile, [
    { role: "inventory_manager" },
    { role: "accountant" },
  ]);
  assert.equal(accInv?.role, "accountant");
  assert.deepEqual(accInv?.roles, ["accountant", "inventory_manager"]);

  // Legacy admin + inventory_staff -> manager
  const adminInv = resolveStaffSessionFromRows(user, activeProfile, [
    { role: "inventory_staff" },
    { role: "admin" },
  ]);
  assert.equal(adminInv?.role, "manager");
  assert.deepEqual(adminInv?.rawRoles, ["admin", "inventory_staff"]);

  // sales_executive + owner + warehouse_staff -> owner
  const ownerCombo = resolveStaffSessionFromRows(user, activeProfile, [
    { role: "sales_executive" },
    { role: "warehouse_staff" },
    { role: "owner" },
  ]);
  assert.equal(ownerCombo?.role, "owner");
  assert.deepEqual(ownerCombo?.roles, ["owner", "sales_executive", "warehouse_staff"]);
});

test("P1-02: conflicting and unknown roles never cause privilege escalation", () => {
  const activeProfile = { full_name: "Conflicting", department: "Ops", is_active: true };
  const user = { id: "u-3", email: "conflict@example.com" };

  // Unknown roles discarded; lowest valid role wins without escalation
  const mixed = resolveStaffSessionFromRows(user, activeProfile, [
    { role: "super_hacker" },
    { role: "customer" },
    { role: "auditor" },
  ]);
  assert.equal(mixed?.role, "auditor");
  assert.deepEqual(mixed?.roles, ["auditor"]);

  // Only unknown roles -> denied completely
  const bogusOnly = resolveStaffSessionFromRows(user, activeProfile, [
    { role: "customer" },
    { role: "root" },
    { role: "" },
    { role: null },
  ]);
  assert.equal(bogusOnly, null);

  // Duplicate canonical + legacy alias deduplicated
  const dup = resolveHighestStaffRole(["manager", "admin", "manager"]);
  assert.equal(dup?.role, "manager");
  assert.deepEqual(dup?.roles, ["manager"]);
  assert.deepEqual(dup?.rawRoles, ["manager", "admin"]);

  // Empty roles -> null
  assert.equal(resolveHighestStaffRole([]), null);
});

test("P1-02: inactive users, missing profiles, and missing user are strictly rejected", () => {
  const superAdminRoles = [{ role: "super_admin" }];
  const user = { id: "u-4", email: "inactive@example.com" };

  assert.equal(
    resolveStaffSessionFromRows(user, { full_name: "Suspended", is_active: false }, superAdminRoles),
    null
  );
  assert.equal(
    resolveStaffSessionFromRows(user, { full_name: "Null flag", is_active: null }, superAdminRoles),
    null
  );
  assert.equal(resolveStaffSessionFromRows(user, null, superAdminRoles), null);
  assert.equal(
    resolveStaffSessionFromRows(null, { full_name: "No User", is_active: true }, superAdminRoles),
    null
  );
});

test("P1-02: lib/auth/session.ts no longer uses .maybeSingle() on user_roles", () => {
  const src = fs.readFileSync(path.join(ROOT, "lib/auth/session.ts"), "utf8");
  assert.ok(src.includes("resolveStaffSessionFromRows"));
  assert.ok(!/\.from\("user_roles"\)\s*\.select\("role"\)\s*\.eq\("user_id", user\.id\)\s*\.maybeSingle\(\)/.test(src));
});

test("P1-03: allocation.ts has zero createAdminClient(), enforces server-only & RBAC boundaries", () => {
  const allocSrc = fs.readFileSync(path.join(ROOT, "lib/inventory/allocation.ts"), "utf8");
  assert.ok(!allocSrc.includes("createAdminClient"), "allocation.ts must NOT import or call createAdminClient");
  assert.ok(allocSrc.includes("assertServerOnly"), "allocation.ts must enforce server-only runtime boundary");

  const guardCount = (allocSrc.match(/await requireStaffAccess\(/g) || []).length;
  assert.equal(guardCount, 5, `Expected 5 requireStaffAccess() guards across all 5 exported functions, got ${guardCount}`);

  // All 3 client component imports must be type-only (never pulled into browser bundle)
  for (const rel of [
    "app/admin/billing/new/page.tsx",
    "app/admin/billing/[id]/print/page.tsx",
    "app/admin/billing/page.tsx",
  ]) {
    const uiSrc = fs.readFileSync(path.join(ROOT, rel), "utf8");
    const importLine = uiSrc.match(/import[^\n]*@\/lib\/inventory\/allocation[^\n]*/)?.[0] || "";
    assert.ok(
      importLine.startsWith("import type "),
      `${rel} must use type-only import for allocation.ts (found: ${importLine})`
    );
  }
});

import { describe, it } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

const ROOT = process.cwd();

describe("integration contracts", () => {
  it("backup CORE_BUSINESS_TABLES contains only real tables defined in SQL migrations", () => {
    const migrationsDir = path.join(ROOT, "supabase", "migrations");
    const sqlFiles = fs.readdirSync(migrationsDir).filter((f) => f.endsWith(".sql"));
    const definedTables = new Set<string>();

    for (const file of sqlFiles) {
      const sql = fs.readFileSync(path.join(migrationsDir, file), "utf-8");
      const matches = sql.matchAll(/CREATE TABLE(?:\s+IF NOT EXISTS)?\s+(?:public\.)?([a-z_]+)/gi);
      for (const m of matches) {
        definedTables.add(m[1].toLowerCase());
      }
    }

    const engineSource = fs.readFileSync(path.join(ROOT, "lib", "backup", "engine.ts"), "utf-8");
    const blockMatch = engineSource.match(/export const CORE_BUSINESS_TABLES = \[([\s\S]*?)\] as const;/);
    assert.ok(blockMatch, "CORE_BUSINESS_TABLES declaration must exist");

    const engineTables = Array.from(blockMatch[1].matchAll(/"([a-z_]+)"/g)).map((m) => m[1]);
    assert.ok(engineTables.length >= 20, "Expected all core tables in backup list");

    for (const t of engineTables) {
      assert.ok(definedTables.has(t), `Backup table "${t}" does not exist in SQL migrations`);
    }
    for (const t of definedTables) {
      assert.ok(engineTables.includes(t), `SQL table "${t}" is missing from CORE_BUSINESS_TABLES`);
    }
  });

  it("public-catalog fallback image exists on disk and route contracts hold", () => {
    const catalogSrc = fs.readFileSync(path.join(ROOT, "lib", "actions", "public-catalog.ts"), "utf-8");
    assert.equal(catalogSrc.includes("placeholder-steel.jpg"), false, "Broken placeholder image path must be removed");
    assert.equal(fs.existsSync(path.join(ROOT, "public", "images", "products", "pipes.svg")), true);

    const signoutSrc = fs.readFileSync(path.join(ROOT, "app", "auth", "signout", "route.ts"), "utf-8");
    assert.equal(/export\s+async\s+function\s+GET/.test(signoutSrc), false, "Signout must be POST-only");

    const cronSrc = fs.readFileSync(path.join(ROOT, "app", "api", "cron", "backup", "route.ts"), "utf-8");
    assert.equal(cronSrc.includes("!cronSecret"), true, "Cron backup must fail closed when CRON_SECRET is missing");
    assert.equal(cronSrc.includes("timingSafeEqual"), true, "Cron backup must use constant-time comparison");

    const middlewareSrc = fs.readFileSync(path.join(ROOT, "lib", "supabase", "middleware.ts"), "utf-8");
    assert.equal(
      /if \(isProtectedAdminRoute && !user\)/.test(middlewareSrc),
      true,
      "Middleware must enforce authentication on protected admin routes"
    );

    const siteSrc = fs.readFileSync(path.join(ROOT, "lib", "config", "site.ts"), "utf-8");
    assert.equal(siteSrc.includes("/admin/orders"), false, "Dead /admin/orders route must be replaced");
  });

  it("middleware and server actions do not contain commented auth bypass or RLS admin escalation", () => {
    const billingSrc = fs.readFileSync(path.join(ROOT, "lib", "actions", "billing.ts"), "utf-8");
    assert.equal(billingSrc.includes("createAdminClient"), false);
    assert.equal(billingSrc.includes('session?.userId || "Admin"'), false);
    assert.equal(billingSrc.includes("list.length > 0 ? list : BASELINE_INVOICES"), false);

    const inventorySrc = fs.readFileSync(path.join(ROOT, "lib", "actions", "inventory.ts"), "utf-8");
    assert.equal(inventorySrc.includes("createAdminClient"), false);

    const paymentsSrc = fs.readFileSync(path.join(ROOT, "lib", "actions", "payments.ts"), "utf-8");
    assert.equal(paymentsSrc.includes("createAdminClient"), false);

    const productsSrc = fs.readFileSync(path.join(ROOT, "lib", "actions", "products.ts"), "utf-8");
    assert.equal(productsSrc.includes("return getProductsMaster();"), false);
  });
});

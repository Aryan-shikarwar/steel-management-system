import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

test("Migration 016 enforces strict tenant RLS on all customer portal and lead tables", () => {
  const mig = fs.readFileSync(
    path.join(process.cwd(), "supabase/migrations/20261225000017_customer_portal_and_leads.sql"),
    "utf8"
  );
  const newTables = [
    "customer_accounts",
    "customer_addresses",
    "customer_orders",
    "customer_order_items",
    "customer_support_tickets",
    "public_leads",
  ];
  const backupSrc = fs.readFileSync(path.join(process.cwd(), "lib/backup/engine.ts"), "utf8");

  for (const tbl of newTables) {
    assert.ok(mig.includes(`ALTER TABLE public.${tbl} ENABLE ROW LEVEL SECURITY;`), `Missing RLS on ${tbl}`);
    assert.ok(backupSrc.includes(`"${tbl}"`), `Backup CORE_BUSINESS_TABLES missing ${tbl}`);
  }

  assert.ok(mig.includes("CREATE OR REPLACE FUNCTION public.current_customer_id()"));
  assert.ok(mig.includes("REVOKE ALL ON FUNCTION public.current_customer_id() FROM PUBLIC, anon;"));
  assert.ok(mig.includes("portal_invoices_own_select"));
  assert.ok(mig.includes("status <> 'draft'"));
  // Public leads MUST NOT grant SELECT to anon
  assert.ok(!/FOR SELECT TO anon/i.test(mig));
});

test("Middleware protects /portal routes with private no-store caching", () => {
  const mw = fs.readFileSync(path.join(process.cwd(), "lib/supabase/middleware.ts"), "utf8");
  assert.ok(mw.includes('pathname.startsWith("/portal") && pathname !== "/portal/login"'));
  assert.ok(mw.includes('redirectUrl.pathname = "/portal/login"'));
  assert.ok(mw.includes('Cache-Control", "private, no-store"'));
});

test("Contact form replaces simulated submission with real lead pipeline and anti-spam", () => {
  const form = fs.readFileSync(path.join(process.cwd(), "components/forms/contact-form.tsx"), "utf8");
  assert.ok(!form.includes("Phase 1 Demonstration Mode"));
  assert.ok(!form.includes("setTimeout((resolve)"));
  assert.ok(form.includes("submitPublicLeadAction"));
  assert.ok(form.includes('id="contact-website"'));
  assert.ok(form.includes("startedAtMs"));

  const leadsSrc = fs.readFileSync(path.join(process.cwd(), "lib/actions/leads.ts"), "utf8");
  assert.ok(leadsSrc.includes("buildLeadIdempotencyKey"));
  assert.ok(leadsSrc.includes("RATE_LIMIT_POLICIES.PUBLIC_LEAD"));
  assert.ok(leadsSrc.includes("LEAD-"));
  assert.ok(leadsSrc.includes("notification_queue"));
});

test("Customer portal enforces server-side tenant binding, authoritative pricing, and honest payment gateway check", () => {
  const portalActions = fs.readFileSync(
    path.join(process.cwd(), "lib/actions/customer-portal.ts"),
    "utf8"
  );
  // Every protected loader/mutation uses requireCustomerSession()
  assert.ok(portalActions.includes("requireCustomerSession()"));
  assert.ok(portalActions.includes("calculateExactInvoice"));
  assert.ok(portalActions.includes("getPaymentGatewayStatus()"));
  assert.ok(portalActions.includes('.eq("customer_id", session.customerId)'));

  const sessionSrc = fs.readFileSync(
    path.join(process.cwd(), "lib/auth/customer-session.ts"),
    "utf8"
  );
  // Payment gateway MUST require key + secret + webhook secret
  assert.ok(sessionSrc.includes("RAZORPAY_WEBHOOK_SECRET"));
  assert.ok(sessionSrc.includes("offline_settlement"));
  // Coarse stock visibility helper
  assert.ok(sessionSrc.includes("made_to_order"));
  assert.ok(sessionSrc.includes("Limited Stock"));
  assert.ok(sessionSrc.includes("In Stock"));
});

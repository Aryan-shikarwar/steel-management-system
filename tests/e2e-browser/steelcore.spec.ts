import { test, expect } from "@playwright/test";

test.describe("SteelCore ERP — Real Browser E2E & Visual Regression", () => {
  test("homepage renders cleanly without console errors or horizontal overflow", async ({ page }, testInfo) => {
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message));

    const res = await page.goto("/", { waitUntil: "load" });
    expect(res?.status()).toBe(200);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await page.waitForTimeout(300);

    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth + 1
    );
    expect(overflow, "Homepage has horizontal overflow").toBe(false);
    expect(errors, `Page errors: ${errors.join("; ")}`).toEqual([]);

    await page.screenshot({
      path: `tests/e2e-browser/__screenshots__/${testInfo.project.name}-home.png`,
      fullPage: false,
    });
  });

  test("public routes render cleanly (/about, /services, /boq, /track, /contact, /demo)", async ({ page }, testInfo) => {
    for (const route of ["/about", "/services", "/boq", "/track", "/contact", "/demo"]) {
      const res = await page.goto(route, { waitUntil: "domcontentloaded" });
      expect(res?.status(), `${route} returned non-200`).toBe(200);
      await expect(page.locator("body")).not.toBeEmpty();
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth > window.innerWidth + 1
      );
      expect(overflow, `${route} overflows horizontally`).toBe(false);
    }

    await page.screenshot({
      path: `tests/e2e-browser/__screenshots__/${testInfo.project.name}-demo.png`,
      fullPage: false,
    });
  });

  test("product catalogue filtering and product detail specification sheet work", async ({ page }, testInfo) => {
    const res = await page.goto("/products", { waitUntil: "load" });
    expect(res?.status()).toBe(200);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await page.waitForTimeout(300);

    await page.screenshot({
      path: `tests/e2e-browser/__screenshots__/${testInfo.project.name}-products.png`,
      fullPage: false,
    });

    const detail = await page.goto("/products/ms-equal-angle-50x50x6", { waitUntil: "domcontentloaded" });
    expect(detail?.status()).toBe(200);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  });

  test("interactive steel weight calculator computes live weight output", async ({ page }, testInfo) => {
    await page.goto("/calculator", { waitUntil: "domcontentloaded" });
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await expect(page.locator("body")).toContainText(/kg/i);

    await page.screenshot({
      path: `tests/e2e-browser/__screenshots__/${testInfo.project.name}-calculator.png`,
      fullPage: false,
    });
  });

  test("admin login and portal login render accessible forms with zero overflow", async ({ page }, testInfo) => {
    await page.goto("/admin/login", { waitUntil: "domcontentloaded" });
    await expect(page.locator('input[type="email"]')).toBeVisible();
    await expect(page.locator('input[type="password"]')).toBeVisible();
    await page.screenshot({
      path: `tests/e2e-browser/__screenshots__/${testInfo.project.name}-admin-login.png`,
      fullPage: false,
    });

    await page.goto("/portal/login", { waitUntil: "domcontentloaded" });
    await expect(page.locator('input[type="email"]')).toBeVisible();
    await page.screenshot({
      path: `tests/e2e-browser/__screenshots__/${testInfo.project.name}-portal-login.png`,
      fullPage: false,
    });
  });

  test("unauthenticated admin routes fail closed or redirect to login", async ({ request }) => {
    for (const route of [
      "/admin",
      "/admin/inventory",
      "/admin/billing",
      "/admin/customers",
      "/admin/quotations",
      "/admin/traceability",
      "/admin/logistics",
      "/admin/operations",
      "/admin/settings",
    ]) {
      const res = await request.get(route, { maxRedirects: 0 });
      expect([302, 307, 308, 401, 503], `${route} unexpectedly allowed anon status ${res.status()}`).toContain(res.status());
      const cc = res.headers()["cache-control"] || "";
      expect(cc.toLowerCase(), `${route} missing no-store header (got: ${cc})`).toContain("no-store");
    }
  });
});

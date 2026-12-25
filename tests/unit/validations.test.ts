import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  isValidUuid,
  isValidGstin,
  isValidPan,
  isValidEmail,
  isValidPhone,
  sanitizePostgrestSearch,
  normalizeSafeRedirectPath,
  validateStorageFilePath,
  sanitizeImageUrl,
  validateImageUploadMeta,
  parseTaxRate,
  parseFinitePositiveNumber,
  parseFiniteNonNegativeNumber,
} from "../../lib/validations/schemas.ts";

describe("validation schemas", () => {
  it("validates UUIDs strictly", () => {
    assert.equal(isValidUuid("a0000000-0000-0000-0000-000000000001"), true);
    assert.equal(isValidUuid("not-a-uuid"), false);
    assert.equal(isValidUuid(""), false);
    assert.equal(isValidUuid(null), false);
  });

  it("validates Indian GSTIN and PAN formats", () => {
    assert.equal(isValidGstin("29ABCDE1234F1Z5"), true);
    assert.equal(isValidGstin("29abcde1234f1z5"), true);
    assert.equal(isValidGstin("INVALID"), false);
    assert.equal(isValidPan("ABCDE1234F"), true);
    assert.equal(isValidPan("12345ABCDE"), false);
  });

  it("validates phone numbers and rejects punctuation-only strings", () => {
    assert.equal(isValidPhone("+91 98765 43210"), true);
    assert.equal(isValidPhone("9876543210"), true);
    assert.equal(isValidPhone("--------"), false);
    assert.equal(isValidPhone("        "), false);
    assert.equal(isValidPhone("++++++++"), false);
    assert.equal(isValidPhone("12345"), false);
  });

  it("validates email addresses", () => {
    assert.equal(isValidEmail("sales@steelcore-erp.com"), true);
    assert.equal(isValidEmail("not-an-email"), false);
  });

  it("sanitizes PostgREST .or() search filters", () => {
    const injected = "foo%,id.not.is.null,name.ilike.%bar()\\\"'`*";
    const clean = sanitizePostgrestSearch(injected);
    assert.equal(clean.includes(","), false);
    assert.equal(clean.includes("("), false);
    assert.equal(clean.includes(")"), false);
    assert.equal(clean.includes("%"), false);
    assert.equal(clean.includes("*"), false);
    assert.equal(clean.includes("\\"), false);
    assert.ok(clean.length <= 100);
  });

  it("blocks open redirects in normalizeSafeRedirectPath", () => {
    assert.equal(normalizeSafeRedirectPath("/admin/billing"), "/admin/billing");
    assert.equal(normalizeSafeRedirectPath("/admin/billing?status=paid"), "/admin/billing?status=paid");
    assert.equal(normalizeSafeRedirectPath("https://evil.example"), "/admin");
    assert.equal(normalizeSafeRedirectPath("//evil.example"), "/admin");
    assert.equal(normalizeSafeRedirectPath("/\\evil.example"), "/admin");
    assert.equal(normalizeSafeRedirectPath("javascript:alert(1)"), "/admin");
    assert.equal(normalizeSafeRedirectPath(""), "/admin");
  });

  it("validates storage object paths and blocks traversal", () => {
    assert.equal(validateStorageFilePath("products/170000-angle.jpg"), "products/170000-angle.jpg");
    assert.equal(validateStorageFilePath("products/../secret.txt"), null);
    assert.equal(validateStorageFilePath("invoices/private.pdf"), null);
    assert.equal(validateStorageFilePath("products/sub/file.jpg"), null);
  });

  it("sanitizes image URLs to safe protocols", () => {
    assert.equal(sanitizeImageUrl("/images/products/pipes.svg", "/fallback.svg"), "/images/products/pipes.svg");
    assert.equal(sanitizeImageUrl("https://cdn.example.com/a.jpg", "/fallback.svg"), "https://cdn.example.com/a.jpg");
    assert.equal(sanitizeImageUrl("javascript:alert(1)", "/fallback.svg"), "/fallback.svg");
    assert.equal(sanitizeImageUrl("//evil.com/x.jpg", "/fallback.svg"), "/fallback.svg");
  });

  it("blocks SVG and oversized uploads in validateImageUploadMeta", () => {
    const ok = validateImageUploadMeta({ name: "MS Angle 50x50.jpg", type: "image/jpeg", size: 1024 });
    assert.equal(ok.valid, true);
    if (ok.valid) {
      assert.equal(ok.extension, "jpg");
      assert.equal(ok.baseName, "ms-angle-50x50");
    }

    const svg = validateImageUploadMeta({ name: "xss.svg", type: "image/svg+xml", size: 500 });
    assert.equal(svg.valid, false);

    const big = validateImageUploadMeta({ name: "huge.png", type: "image/png", size: 6 * 1024 * 1024 });
    assert.equal(big.valid, false);
  });

  it("parses numeric and tax rate bounds accurately including 0%", () => {
    assert.equal(parseTaxRate(0), 0);
    assert.equal(parseTaxRate(18), 18);
    assert.equal(parseTaxRate(101), null);
    assert.equal(parseTaxRate(-1), null);
    assert.equal(parseTaxRate(undefined, 18), 18);
    assert.equal(parseFinitePositiveNumber(0), null);
    assert.equal(parseFinitePositiveNumber(12.5), 12.5);
    assert.equal(parseFiniteNonNegativeNumber(0), 0);
    assert.equal(parseFiniteNonNegativeNumber(-5), null);
  });
});

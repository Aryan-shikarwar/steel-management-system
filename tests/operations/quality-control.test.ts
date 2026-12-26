import test from "node:test";
import assert from "node:assert/strict";
import {
  evaluateQualityInspection,
  validateCertificateDocumentBytes,
  validateQualityTransition,
} from "../../lib/operations/quality-control.ts";

test("Blocks approval when MTC is missing or unverified", () => {
  const missing = evaluateQualityInspection({
    dimensionPass: true,
    inspectedQty: 100,
    acceptedQty: 100,
    rejectedQty: 0,
    mtcRequired: true,
    mtcId: null,
    requestedDecision: "approved",
  });
  assert.equal(missing.allowed, false);
  assert.equal(missing.canReleaseToAvailableStock, false);
  assert.ok(missing.blockers.some((b) => /Mill Test Certificate/i.test(b)));

  const unverified = evaluateQualityInspection({
    dimensionPass: true,
    inspectedQty: 100,
    acceptedQty: 100,
    rejectedQty: 0,
    mtcRequired: true,
    mtcId: "mtc-123",
    mtcVerified: false,
    requestedDecision: "approved",
  });
  assert.equal(unverified.allowed, false);
  assert.ok(unverified.blockers.some((b) => /not yet verified/i.test(b)));
});

test("Blocks approval on grade mismatch, failed dimensions, or excess weight variance", () => {
  const res = evaluateQualityInspection({
    expectedGrade: "IS 2062 E250",
    observedGrade: "IS 2062 E150",
    dimensionPass: false,
    thicknessCheckPass: false,
    weightVariancePercent: 4.2,
    weightTolerancePercent: 2.5,
    inspectedQty: 50,
    acceptedQty: 50,
    rejectedQty: 0,
    mtcId: "mtc-123",
    mtcVerified: true,
    requestedDecision: "approved",
  });

  assert.equal(res.allowed, false);
  assert.equal(res.gradeMatched, false);
  assert.equal(res.canReleaseToAvailableStock, false);
  assert.ok(res.blockers.length >= 3);
});

test("Allows rejecting entire lot with mismatched quantities blocked", () => {
  const badQty = evaluateQualityInspection({
    dimensionPass: false,
    inspectedQty: 100,
    acceptedQty: 60,
    rejectedQty: 20, // sum 80 != 100
    requestedDecision: "rejected",
  });
  assert.equal(badQty.allowed, false);

  const okReject = evaluateQualityInspection({
    dimensionPass: false,
    inspectedQty: 100,
    acceptedQty: 0,
    rejectedQty: 100,
    surfaceDefects: ["severe pitting", "rust flaking"],
    requestedDecision: "rejected",
  });
  assert.equal(okReject.allowed, true);
  assert.equal(okReject.canReleaseToAvailableStock, false);
});

test("Enforces strict quality FSM and justification for quarantine release", () => {
  assert.equal(validateQualityTransition({ from: "RECEIVED", to: "APPROVED" }).allowed, false);
  assert.equal(validateQualityTransition({ from: "RECEIVED", to: "INSPECTION_PENDING" }).allowed, true);
  assert.equal(validateQualityTransition({ from: "QUARANTINED", to: "APPROVED" }).allowed, false);
  assert.equal(
    validateQualityTransition({
      from: "QUARANTINED",
      to: "APPROVED",
      releaseNote: "Verified supplemental mill lab report #442 and re-measured thickness.",
    }).allowed,
    true
  );
  assert.equal(validateQualityTransition({ from: "REJECTED", to: "APPROVED" }).allowed, false);
});

test("Validates actual certificate magic bytes and rejects disguised HTML/SVG/oversized files", () => {
  const validPdf = new Uint8Array([0x25, 0x50, 0x44, 0x46, 0x2d, 0x31, 0x2e, 0x37]);
  assert.equal(validateCertificateDocumentBytes({ fileName: "mtc-heat-44.pdf", bytes: validPdf }).valid, true);

  const fakePdfHtml = new TextEncoder().encode("<html><script>alert(1)</script></html>");
  assert.equal(validateCertificateDocumentBytes({ fileName: "evil.pdf", bytes: fakePdfHtml }).valid, false);

  const svg = new TextEncoder().encode("<svg onload=alert(1)></svg>");
  assert.equal(validateCertificateDocumentBytes({ fileName: "cert.svg", bytes: svg }).valid, false);

  const traversal = validateCertificateDocumentBytes({ fileName: "../secret.pdf", bytes: validPdf });
  assert.equal(traversal.valid, false);

  const tooBig = new Uint8Array(10 * 1024 * 1024 + 1);
  tooBig.set([0x25, 0x50, 0x44, 0x46, 0x2d]);
  assert.equal(validateCertificateDocumentBytes({ fileName: "huge.pdf", bytes: tooBig }).valid, false);
});

/**
 * Steel Material Quality Inspection & Certificate Verification Engine.
 * Enforces:
 *   - Strict FSM: RECEIVED -> INSPECTION_PENDING -> APPROVED | QUARANTINED | REJECTED
 *   - Controlled quarantine release (QUARANTINED -> APPROVED | REJECTED with justification)
 *   - Grade, dimension, weight discrepancy, and Mill Test Certificate (MTC) gates before APPROVED
 *   - Magic-byte document validation (PDF / PNG / JPEG only; blocks SVG, HTML, executables)
 *   - Never marks an unverified certificate as verified automatically
 */

export type QualityWorkflowState =
  | "RECEIVED"
  | "INSPECTION_PENDING"
  | "APPROVED"
  | "QUARANTINED"
  | "REJECTED";

export interface QualityEvaluationInput {
  expectedGrade?: string;
  observedGrade?: string;
  dimensionPass: boolean;
  thicknessCheckPass?: boolean;
  lengthCheckPass?: boolean;
  weightVariancePercent?: number;
  weightTolerancePercent?: number;
  surfaceDefects?: string[];
  inspectedQty: number;
  acceptedQty: number;
  rejectedQty: number;
  mtcRequired?: boolean;
  mtcId?: string | null;
  mtcVerified?: boolean;
  requestedDecision: "approved" | "quarantined" | "rejected";
}

export interface QualityEvaluationResult {
  allowed: boolean;
  blockers: string[];
  warnings: string[];
  gradeMatched: boolean;
  canReleaseToAvailableStock: boolean;
}

const TRANSITIONS: Record<QualityWorkflowState, QualityWorkflowState[]> = {
  RECEIVED: ["INSPECTION_PENDING"],
  INSPECTION_PENDING: ["APPROVED", "QUARANTINED", "REJECTED"],
  QUARANTINED: ["APPROVED", "REJECTED"], // Quarantine release requires explicit review + notes
  APPROVED: [],
  REJECTED: [],
};

function normGrade(g?: string): string {
  return (g || "").trim().toUpperCase().replace(/\s+/g, " ");
}

export function validateQualityTransition(params: {
  from: QualityWorkflowState;
  to: QualityWorkflowState;
  releaseNote?: string;
}): { allowed: boolean; reason?: string } {
  if (!TRANSITIONS[params.from]?.includes(params.to)) {
    return {
      allowed: false,
      reason: `Invalid quality state transition from ${params.from} to ${params.to}.`,
    };
  }
  if (params.from === "QUARANTINED" && (!params.releaseNote || params.releaseNote.trim().length < 10)) {
    return {
      allowed: false,
      reason: "Quarantine release requires a documented technical justification (at least 10 characters).",
    };
  }
  return { allowed: true };
}

export function evaluateQualityInspection(input: QualityEvaluationInput): QualityEvaluationResult {
  const blockers: string[] = [];
  const warnings: string[] = [];

  if (!Number.isFinite(input.inspectedQty) || input.inspectedQty <= 0) {
    blockers.push("Inspected quantity must be strictly positive.");
  }
  if (!Number.isFinite(input.acceptedQty) || input.acceptedQty < 0) {
    blockers.push("Accepted quantity cannot be negative.");
  }
  if (!Number.isFinite(input.rejectedQty) || input.rejectedQty < 0) {
    blockers.push("Rejected quantity cannot be negative.");
  }
  if (Math.abs(input.acceptedQty + input.rejectedQty - input.inspectedQty) > 0.001) {
    blockers.push("Accepted + Rejected quantity must equal Inspected quantity.");
  }

  let gradeMatched = true;
  if (input.expectedGrade && input.observedGrade) {
    gradeMatched = normGrade(input.expectedGrade) === normGrade(input.observedGrade);
    if (!gradeMatched) {
      warnings.push(
        `Material grade mismatch: expected ${input.expectedGrade}, observed ${input.observedGrade}.`
      );
    }
  }

  const allDimsPassed =
    input.dimensionPass &&
    input.thicknessCheckPass !== false &&
    input.lengthCheckPass !== false;

  const weightTol = input.weightTolerancePercent ?? 2.5;
  const weightFailed =
    input.weightVariancePercent !== undefined &&
    Math.abs(input.weightVariancePercent) > weightTol;

  if (weightFailed) {
    warnings.push(
      `Weight discrepancy (${input.weightVariancePercent}%) exceeds ±${weightTol}% tolerance.`
    );
  }
  if (input.surfaceDefects && input.surfaceDefects.length > 0) {
    warnings.push(`Surface defects recorded: ${input.surfaceDefects.join(", ")}.`);
  }

  if (input.requestedDecision === "approved") {
    if (!allDimsPassed) {
      blockers.push("Cannot approve inspection when dimensional, thickness, or length checks failed.");
    }
    if (!gradeMatched) {
      blockers.push("Cannot approve inspection with a material grade mismatch — quarantine or reject instead.");
    }
    if (weightFailed) {
      blockers.push("Cannot approve inspection when weight variance exceeds permitted tolerance — quarantine for review.");
    }
    if (input.mtcRequired !== false) {
      if (!input.mtcId) {
        blockers.push("Mill Test Certificate (MTC) association is required before approving material.");
      } else if (input.mtcVerified === false) {
        blockers.push("Attached Mill Test Certificate is not yet verified — cannot mark material approved.");
      }
    }
    if (input.rejectedQty > 0 && input.acceptedQty === 0) {
      blockers.push("Cannot mark inspection APPROVED when accepted quantity is 0.");
    }
  }

  const allowed = blockers.length === 0;
  return {
    allowed,
    blockers,
    warnings,
    gradeMatched,
    canReleaseToAvailableStock:
      allowed && input.requestedDecision === "approved" && input.acceptedQty > 0,
  };
}

export interface CertificateFileValidation {
  valid: boolean;
  detectedType?: "pdf" | "jpeg" | "png";
  error?: string;
}

const MAX_CERT_BYTES = 10 * 1024 * 1024; // 10 MB

/**
 * Validates actual file content (magic bytes), extension, and size for Mill Test Certificates.
 * Rejects SVG, HTML, scripts, and disguised executables even if renamed to `.pdf` or `.jpg`.
 */
export function validateCertificateDocumentBytes(params: {
  fileName: string;
  bytes: Uint8Array;
}): CertificateFileValidation {
  const name = params.fileName.trim().toLowerCase();
  if (!name || name.includes("..") || name.includes("/") || name.includes("\\")) {
    return { valid: false, error: "Invalid certificate filename." };
  }
  if (params.bytes.byteLength === 0) {
    return { valid: false, error: "Certificate file is empty." };
  }
  if (params.bytes.byteLength > MAX_CERT_BYTES) {
    return { valid: false, error: "Certificate exceeds maximum allowed size of 10 MB." };
  }

  const b = params.bytes;
  // PDF: %PDF- (25 50 44 46 2D)
  const isPdf = b.length >= 5 && b[0] === 0x25 && b[1] === 0x50 && b[2] === 0x44 && b[3] === 0x46 && b[4] === 0x2d;
  // PNG: 89 50 4E 47 0D 0A 1A 0A
  const isPng =
    b.length >= 8 &&
    b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47 &&
    b[4] === 0x0d && b[5] === 0x0a && b[6] === 0x1a && b[7] === 0x0a;
  // JPEG: FF D8 FF
  const isJpeg = b.length >= 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff;

  if (isPdf && name.endsWith(".pdf")) return { valid: true, detectedType: "pdf" };
  if (isPng && name.endsWith(".png")) return { valid: true, detectedType: "png" };
  if (isJpeg && (name.endsWith(".jpg") || name.endsWith(".jpeg"))) return { valid: true, detectedType: "jpeg" };

  return {
    valid: false,
    error: "Invalid certificate file content or extension. Only authentic PDF, PNG, and JPEG documents are permitted.",
  };
}

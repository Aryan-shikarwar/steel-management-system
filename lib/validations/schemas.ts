const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const GSTIN_REGEX = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/;
const PAN_REGEX = /^[A-Z]{5}[0-9]{4}[A-Z]{1}$/;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const STORAGE_PRODUCT_PATH_REGEX = /^products\/[a-zA-Z0-9._-]+$/;

export const ALLOWED_PRODUCT_IMAGE_MIME_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
] as const;

export const ALLOWED_PRODUCT_IMAGE_EXTENSIONS = [
  "jpg",
  "jpeg",
  "png",
  "webp",
] as const;

export const MAX_PRODUCT_IMAGE_BYTES = 5 * 1024 * 1024; // 5 MB

export function isValidUuid(value: unknown): value is string {
  return typeof value === "string" && UUID_REGEX.test(value.trim());
}

export function isValidGstin(value: string): boolean {
  return GSTIN_REGEX.test(value.trim().toUpperCase());
}

export function isValidPan(value: string): boolean {
  return PAN_REGEX.test(value.trim().toUpperCase());
}

export function isValidEmail(value: string): boolean {
  return EMAIL_REGEX.test(value.trim());
}

/**
 * Validates that a phone number contains at least 10 digits (and at most 15)
 * and only allowed phone characters. Rejects strings like "--------".
 */
export function isValidPhone(value: string): boolean {
  if (typeof value !== "string") return false;
  const trimmed = value.trim();
  if (!/^[0-9+\s()-]{8,20}$/.test(trimmed)) return false;
  const digits = trimmed.replace(/\D/g, "");
  return digits.length >= 10 && digits.length <= 15;
}

/**
 * Sanitizes user search text before interpolating into PostgREST `.or(...)` filter strings.
 * Strips filter-control characters (commas, parentheses, wildcards, backslashes, quotes).
 */
export function sanitizePostgrestSearch(value: unknown): string {
  if (typeof value !== "string") return "";
  return value
    .replace(/[,()%*\\"'`]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 100);
}

/**
 * Validates a post-authentication redirect path to prevent open redirects.
 * Only allows same-origin relative paths starting with a single "/".
 */
export function normalizeSafeRedirectPath(
  rawNext: string | null | undefined,
  fallback: string = "/admin"
): string {
  if (!rawNext || typeof rawNext !== "string") return fallback;
  const trimmed = rawNext.trim();
  if (!trimmed.startsWith("/")) return fallback;
  if (trimmed.startsWith("//") || trimmed.startsWith("/\\")) return fallback;
  if (trimmed.includes("\\") || trimmed.includes("\r") || trimmed.includes("\n")) {
    return fallback;
  }
  try {
    const parsed = new URL(trimmed, "http://localhost");
    if (parsed.origin !== "http://localhost") return fallback;
    return `${parsed.pathname}${parsed.search}${parsed.hash}`;
  } catch {
    return fallback;
  }
}

/**
 * Validates a relative storage object path inside the `product-images` bucket.
 * Enforces the `products/` prefix and rejects path traversal.
 */
export function validateStorageFilePath(filePath: unknown): string | null {
  if (typeof filePath !== "string") return null;
  const trimmed = filePath.trim();
  if (!trimmed || trimmed.includes("..") || trimmed.includes("\\")) return null;
  if (!STORAGE_PRODUCT_PATH_REGEX.test(trimmed)) return null;
  return trimmed;
}

/**
 * Validates a product image URL to allow only safe relative `/images/...` paths
 * or `https://` / `http://` URLs. Blocks `javascript:` / `data:` injection.
 */
export function sanitizeImageUrl(rawUrl: unknown, fallback: string): string {
  if (typeof rawUrl !== "string") return fallback;
  const trimmed = rawUrl.trim();
  if (!trimmed) return fallback;
  if (trimmed.startsWith("/") && !trimmed.startsWith("//")) return trimmed;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === "https:" || parsed.protocol === "http:") {
      return parsed.toString();
    }
    return fallback;
  } catch {
    return fallback;
  }
}

/**
 * Validates file metadata before uploading to the `product-images` storage bucket.
 * Explicitly blocks SVG and HTML uploads to prevent stored XSS.
 */
export function validateImageUploadMeta(meta: {
  name: string;
  type: string;
  size: number;
}): { valid: true; extension: string; baseName: string } | { valid: false; error: string } {
  const mime = (meta.type || "").toLowerCase().trim();
  if (
    !ALLOWED_PRODUCT_IMAGE_MIME_TYPES.includes(
      mime as (typeof ALLOWED_PRODUCT_IMAGE_MIME_TYPES)[number]
    )
  ) {
    return {
      valid: false,
      error: "Only JPG, PNG, and WebP images are permitted. SVG and executable files are blocked.",
    };
  }

  if (!Number.isFinite(meta.size) || meta.size <= 0) {
    return { valid: false, error: "Selected image file is empty." };
  }
  if (meta.size > MAX_PRODUCT_IMAGE_BYTES) {
    return { valid: false, error: "Image file exceeds the 5 MB upload limit." };
  }

  const rawName = (meta.name || "").trim();
  const lastDot = rawName.lastIndexOf(".");
  const ext = lastDot > -1 ? rawName.slice(lastDot + 1).toLowerCase() : "";
  const stem = lastDot > -1 ? rawName.slice(0, lastDot) : rawName;

  if (
    !ALLOWED_PRODUCT_IMAGE_EXTENSIONS.includes(
      ext as (typeof ALLOWED_PRODUCT_IMAGE_EXTENSIONS)[number]
    )
  ) {
    return {
      valid: false,
      error: "Invalid image file extension. Allowed extensions: .jpg, .jpeg, .png, .webp.",
    };
  }

  const baseName = stem
    .replace(/[^a-zA-Z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .toLowerCase()
    .slice(0, 60) || "image";

  return { valid: true, extension: ext, baseName };
}

export function parseFinitePositiveNumber(value: unknown): number | null {
  const num = Number(value);
  if (!Number.isFinite(num) || num <= 0) return null;
  return num;
}

export function parseFiniteNonNegativeNumber(value: unknown): number | null {
  const num = Number(value);
  if (!Number.isFinite(num) || num < 0) return null;
  return num;
}

export function parseTaxRate(value: unknown, defaultRate: number = 18): number | null {
  if (value === null || value === undefined || value === "") return defaultRate;
  const num = Number(value);
  if (!Number.isFinite(num) || num < 0 || num > 100) return null;
  return num;
}

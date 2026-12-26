/**
 * Pure TypeScript Barcode (Code-39 SVG) & QR Payload Encoder/Decoder.
 * Zero external dependencies — generates crisp printable vector SVGs for steel bundles,
 * pallets, heat tags, and warehouse bins.
 */

// Standard Code-39 patterns (n = narrow, w = wide; 9 bars/spaces alternating starting with bar)
const CODE39_PATTERNS: Record<string, string> = {
  "0": "nnnwwnwnn", "1": "wnnwnnnnw", "2": "nnwwnnnnw", "3": "wnwwnnnnn",
  "4": "nnnwwnnnw", "5": "wnnwwnnnn", "6": "nnwwwnnnn", "7": "nnnwnnwnw",
  "8": "wnnwnnwnn", "9": "nnwwnnwnn", "A": "wnnnnwnnw", "B": "nnwnnwnnw",
  "C": "wnwnnwnnn", "D": "nnnnwwnnw", "E": "wnnnwwnnn", "F": "nnwnwwnnn",
  "G": "nnnnnwwnw", "H": "wnnnnwwnn", "I": "nnwnnwwnn", "J": "nnnnwwwnn",
  "K": "wnnnnnnww", "L": "nnwnnnnww", "M": "wnwnnnnwn", "N": "nnnnwnnww",
  "O": "wnnnwnnwn", "P": "nnwnwnnwn", "Q": "nnnnnnwww", "R": "wnnnnnwwn",
  "S": "nnwnnnwwn", "T": "nnnnwnwwn", "U": "wwnnnnnnw", "V": "nwwnnnnnw",
  "W": "wwwnnnnnn", "X": "nwnnwnnnw", "Y": "wwnnwnnnn", "Z": "nwwnwnnnn",
  "-": "nwnnnnwnw", ".": "wwnnnnwnn", " ": "nwwnnnwnn", "$": "nwnwnwnnn",
  "/": "nwnwnnnwn", "+": "nwnnnwnwn", "%": "nnnwnwnwn", "*": "nwnnwnwnn",
};

export interface SteelQrPayload {
  sku: string;
  heatNumber?: string;
  batchCode?: string;
  locationCode?: string;
  quantity?: number;
  unit?: string;
}

export function sanitizeCode39Value(input: string): string {
  const upper = input.trim().toUpperCase().replace(/[^0-9A-Z\-. $/+%]/g, "-");
  if (!upper) {
    throw new Error("Barcode value cannot be empty after sanitization.");
  }
  if (upper.length > 48) {
    throw new Error("Barcode value exceeds Code-39 label limit (48 characters).");
  }
  return upper;
}

/**
 * Generates an accessible, self-contained Code-39 SVG string for label printing.
 */
export function generateCode39Svg(
  value: string,
  options?: { height?: number; narrowWidth?: number; includeText?: boolean }
): string {
  const safeValue = sanitizeCode39Value(value);
  const height = options?.height ?? 56;
  const narrow = options?.narrowWidth ?? 2;
  const wide = narrow * 2.5;
  const quietZone = narrow * 8;
  const includeText = options?.includeText ?? true;

  const fullText = `*${safeValue}*`;
  let x = quietZone;
  const rects: string[] = [];

  for (let c = 0; c < fullText.length; c++) {
    const ch = fullText[c];
    const pattern = CODE39_PATTERNS[ch];
    if (!pattern) continue;

    for (let i = 0; i < pattern.length; i++) {
      const w = pattern[i] === "w" ? wide : narrow;
      const isBar = i % 2 === 0;
      if (isBar) {
        rects.push(`<rect x="${x}" y="4" width="${w}" height="${height}" fill="#111820" />`);
      }
      x += w;
    }
    x += narrow; // inter-character gap
  }

  const totalWidth = Math.ceil(x + quietZone);
  const totalHeight = includeText ? height + 24 : height + 8;
  const escapedLabel = safeValue
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

  return [
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${totalWidth} ${totalHeight}" width="${totalWidth}" height="${totalHeight}" role="img" aria-label="Barcode ${escapedLabel}">`,
    `<rect width="100%" height="100%" fill="#FFFFFF" />`,
    ...rects,
    includeText
      ? `<text x="${totalWidth / 2}" y="${height + 18}" text-anchor="middle" font-family="monospace" font-size="11" fill="#111820" letter-spacing="1.5">${escapedLabel}</text>`
      : "",
    `</svg>`,
  ].join("");
}

/**
 * Formats a compact deterministic QR-scannable SteelCore identifier string.
 * Example: SC1|SKU=SHS-50X50|HEAT=HT-2026-01|BATCH=BCH-001|LOC=LAG-A|QTY=10|UNIT=bundle
 */
export function encodeSteelQrPayload(payload: SteelQrPayload): string {
  const clean = (v?: string) => (v ?? "").replace(/[|\r\n=]/g, "-").trim();
  const sku = clean(payload.sku);
  if (!sku) throw new Error("SKU is required for QR payload encoding.");

  const parts = [`SC1`, `SKU=${sku}`];
  if (payload.heatNumber) parts.push(`HEAT=${clean(payload.heatNumber)}`);
  if (payload.batchCode) parts.push(`BATCH=${clean(payload.batchCode)}`);
  if (payload.locationCode) parts.push(`LOC=${clean(payload.locationCode)}`);
  if (payload.quantity !== undefined && Number.isFinite(payload.quantity)) {
    parts.push(`QTY=${payload.quantity}`);
  }
  if (payload.unit) parts.push(`UNIT=${clean(payload.unit)}`);
  return parts.join("|");
}

/**
 * Parses either a SteelCore QR payload string or a raw SKU/barcode/heat-number scan.
 */
export function parseSteelScanCode(rawInput: string): {
  mode: "qr_structured" | "raw_code";
  raw: string;
  sku?: string;
  heatNumber?: string;
  batchCode?: string;
  locationCode?: string;
  quantity?: number;
  unit?: string;
} {
  const raw = rawInput.trim();
  if (!raw) throw new Error("Scan input cannot be empty.");
  if (raw.length > 256) throw new Error("Scan input exceeds maximum allowed length.");

  if (raw.startsWith("SC1|")) {
    const map: Record<string, string> = {};
    for (const token of raw.slice(4).split("|")) {
      const idx = token.indexOf("=");
      if (idx > 0) {
        map[token.slice(0, idx).toUpperCase()] = token.slice(idx + 1).trim();
      }
    }
    const qty = map.QTY ? Number(map.QTY) : undefined;
    return {
      mode: "qr_structured",
      raw,
      sku: map.SKU || undefined,
      heatNumber: map.HEAT || undefined,
      batchCode: map.BATCH || undefined,
      locationCode: map.LOC || undefined,
      quantity: qty !== undefined && Number.isFinite(qty) && qty >= 0 ? qty : undefined,
      unit: map.UNIT || undefined,
    };
  }

  return { mode: "raw_code", raw };
}

/**
 * Safe BOQ (Bill of Quantities) Document Parser & Mandatory Human Verification Gate.
 * Supports CSV, TSV, and plain-text steel take-off schedules with ZERO external deps.
 *
 * SAFETY:
 *   - Neutralizes CSV/spreadsheet formula injection (=, +, -, @, \t, \r prefixes).
 *   - Every parsed upload defaults to status = "awaiting_verification".
 *   - Conversion into a quotation is strictly blocked until a human reviewer verifies every line.
 */

export type BoqSourceFormat = "csv" | "tsv" | "text";

export interface CatalogSkuCandidate {
  variantId: string;
  sku: string;
  label: string;
  unitWeightKg?: number | null;
}

export interface ParsedBoqLine {
  lineNumber: number;
  rawText: string;
  sectionType: string;
  materialGrade: string | null;
  dimensionsText: string | null;
  quantity: number;
  unit: string;
  estimatedWeightKg: number | null;
  matchedVariantId: string | null;
  matchedSku: string | null;
  confidenceScore: number;
  humanVerified: false; // Always false until human explicitly approves
}

export interface BoqParseResult {
  format: BoqSourceFormat;
  lines: ParsedBoqLine[];
  totalEstimatedWeightKg: number;
  warnings: string[];
}

const MAX_BOQ_LINES = 500;
const MAX_BOQ_CHARS = 250_000;

/** Prevents spreadsheet formula execution when exporting/displaying untrusted BOQ cells */
export function neutralizeCsvCell(value: string): string {
  const trimmed = value.trim();
  if (/^[=+\-@\t\r]/.test(trimmed)) {
    return `'${trimmed}`;
  }
  return trimmed;
}

const UNIT_ALIASES: Record<string, string> = {
  pc: "piece",
  pcs: "piece",
  piece: "piece",
  pieces: "piece",
  no: "piece",
  nos: "piece",
  bdl: "bundle",
  bundle: "bundle",
  bundles: "bundle",
  m: "meter",
  mtr: "meter",
  meter: "meter",
  metre: "meter",
  meters: "meter",
  rmt: "meter",
  kg: "kg",
  kgs: "kg",
  kilogram: "kg",
  mt: "tonne",
  tonne: "tonne",
  tonnes: "tonne",
  ton: "tonne",
  tons: "tonne",
};

function normalizeUnit(raw: string | undefined): string {
  if (!raw) return "piece";
  const key = raw.toLowerCase().replace(/[^a-z]/g, "");
  return UNIT_ALIASES[key] ?? "piece";
}

function splitDelimitedLine(line: string, delimiter: string): string[] {
  const result: string[] = [];
  let current = "";
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === delimiter && !inQuotes) {
      result.push(current.trim());
      current = "";
    } else {
      current += ch;
    }
  }
  result.push(current.trim());
  return result;
}

function detectSectionType(text: string): string {
  const t = text.toLowerCase();
  if (/(ismb|i[- ]?beam|universal beam|ub\b|h[- ]?beam)/.test(t)) return "I-Beam";
  if (/(ismc|channel|u[- ]?channel)/.test(t)) return "Channel";
  if (/(angle|isa\b|l[- ]?section)/.test(t)) return "Angle";
  if (/(shs|square hollow|square tube|square pipe)/.test(t)) return "SHS Tube";
  if (/(rhs|rect.*hollow|rect.*tube|rect.*pipe)/.test(t)) return "RHS Tube";
  if (/(tmt|rebar|deformed|fe\s*500|fe\s*550)/.test(t)) return "TMT Rebar";
  if (/(chequer|checkered|tread plate)/.test(t)) return "Chequered Plate";
  if (/(pipe|chs|erw|seamless)/.test(t)) return "Circular Pipe";
  if (/(plate|sheet|coil|hr\b|cr\b|gp\b|gi\b)/.test(t)) return "Sheet / Plate";
  if (/(flat bar|flat\b)/.test(t)) return "Flat Bar";
  if (/(round bar|square bar|bright bar)/.test(t)) return "Bar";
  return "General Steel";
}

function detectGrade(text: string): string | null {
  const m = text.match(/\b(IS\s*2062(?:\s*E\d{3})?|Fe\s*500D?|Fe\s*550D?|SS\s*304|SS\s*316|ASTM\s*A\d+|E250|E350)\b/i);
  return m ? m[0].replace(/\s+/g, " ").toUpperCase() : null;
}

function detectDimensions(text: string): string | null {
  const m = text.match(/\b(\d+(?:\.\d+)?\s*[xX×]\s*\d+(?:\.\d+)?(?:\s*[xX×]\s*\d+(?:\.\d+)?)?(?:\s*mm)?|\d+(?:\.\d+)?\s*mm)\b/);
  return m ? m[0].trim() : null;
}

function matchCatalogCandidate(
  lineText: string,
  candidates: CatalogSkuCandidate[]
): { candidate: CatalogSkuCandidate | null; score: number } {
  if (!candidates.length) return { candidate: null, score: 0 };
  const hay = lineText.toLowerCase();
  const tokens = hay.split(/[^a-z0-9]+/).filter((t) => t.length >= 2);
  let best: CatalogSkuCandidate | null = null;
  let bestScore = 0;

  for (const c of candidates) {
    const label = `${c.sku} ${c.label}`.toLowerCase();
    if (hay.includes(c.sku.toLowerCase())) {
      return { candidate: c, score: 0.95 };
    }
    let hits = 0;
    for (const tok of tokens) {
      if (label.includes(tok)) hits++;
    }
    const score = tokens.length ? hits / tokens.length : 0;
    if (score > bestScore && score >= 0.35) {
      bestScore = score;
      best = c;
    }
  }
  return { candidate: best, score: Math.min(0.85, Math.round(bestScore * 100) / 100) };
}

export function parseBoqDocument(
  rawContent: string,
  format: BoqSourceFormat,
  candidates: CatalogSkuCandidate[] = []
): BoqParseResult {
  if (!rawContent || !rawContent.trim()) {
    throw new Error("BOQ content is empty.");
  }
  if (rawContent.length > MAX_BOQ_CHARS) {
    throw new Error(`BOQ content exceeds maximum size (${MAX_BOQ_CHARS.toLocaleString()} characters).`);
  }

  const rawLines = rawContent
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0);

  const warnings: string[] = [];
  if (rawLines.length > MAX_BOQ_LINES) {
    warnings.push(`Document truncated to first ${MAX_BOQ_LINES} lines for safety.`);
  }

  const slice = rawLines.slice(0, MAX_BOQ_LINES);
  const parsed: ParsedBoqLine[] = [];
  let totalWeight = 0;

  for (let i = 0; i < slice.length; i++) {
    const raw = slice[i];
    // Skip header rows
    if (i === 0 && /^(item|section|description|sl\.?\s*no|sr\.?\s*no)/i.test(raw)) {
      continue;
    }

    let sectionText = raw;
    let grade: string | null = null;
    let dims: string | null = null;
    let qty = 0;
    let unit = "piece";

    if (format === "csv" || format === "tsv") {
      const cols = splitDelimitedLine(raw, format === "csv" ? "," : "\t");
      sectionText = neutralizeCsvCell(cols[0] ?? raw);
      if (cols.length >= 5) {
        grade = neutralizeCsvCell(cols[1]) || null;
        dims = neutralizeCsvCell(cols[2]) || null;
        qty = parseFloat((cols[3] ?? "").replace(/,/g, ""));
        unit = normalizeUnit(cols[4]);
      } else if (cols.length >= 3) {
        qty = parseFloat((cols[1] ?? "").replace(/,/g, ""));
        unit = normalizeUnit(cols[2]);
      } else if (cols.length === 2) {
        qty = parseFloat((cols[1] ?? "").replace(/,/g, ""));
      }
    } else {
      // Free-form text extraction: "ISMB 200x100 IS 2062 12.5 MT"
      const qtyUnit = raw.match(/(\d+(?:,\d{3})*(?:\.\d+)?)\s*(mt|tonnes?|tons?|kgs?|pieces?|pcs|nos?|bundles?|bdl|meters?|metres?|mtr|rmt|m)\b/i);
      if (qtyUnit) {
        qty = parseFloat(qtyUnit[1].replace(/,/g, ""));
        unit = normalizeUnit(qtyUnit[2]);
      } else {
        const trailingNum = raw.match(/(\d+(?:\.\d+)?)\s*$/);
        if (trailingNum) qty = parseFloat(trailingNum[1]);
      }
    }

    if (!Number.isFinite(qty) || qty <= 0) {
      warnings.push(`Line ${i + 1} skipped: could not extract a positive quantity.`);
      continue;
    }

    const sectionType = detectSectionType(sectionText);
    const resolvedGrade = grade || detectGrade(raw);
    const resolvedDims = dims || detectDimensions(raw);
    const { candidate, score } = matchCatalogCandidate(
      `${sectionText} ${resolvedGrade ?? ""} ${resolvedDims ?? ""}`,
      candidates
    );

    let estWeightKg: number | null = null;
    if (unit === "kg") estWeightKg = Math.round(qty * 1000) / 1000;
    else if (unit === "tonne") estWeightKg = Math.round(qty * 1000 * 1000) / 1000;
    else if (candidate?.unitWeightKg && candidate.unitWeightKg > 0) {
      estWeightKg = Math.round(qty * candidate.unitWeightKg * 1000) / 1000;
    }

    if (estWeightKg !== null) totalWeight += estWeightKg;

    const confidence = Math.round(
      Math.min(
        0.95,
        Math.max(
          0.35,
          0.35 + (resolvedGrade ? 0.15 : 0) + (resolvedDims ? 0.15 : 0) + (score * 0.3)
        )
      ) * 100
    ) / 100;

    parsed.push({
      lineNumber: parsed.length + 1,
      rawText: neutralizeCsvCell(raw).slice(0, 400),
      sectionType,
      materialGrade: resolvedGrade,
      dimensionsText: resolvedDims,
      quantity: qty,
      unit,
      estimatedWeightKg: estWeightKg,
      matchedVariantId: candidate?.variantId ?? null,
      matchedSku: candidate?.sku ?? null,
      confidenceScore: confidence,
      humanVerified: false,
    });
  }

  if (parsed.length === 0) {
    warnings.push("No valid BOQ line items could be extracted. Verify formatting or add lines manually.");
  }

  return {
    format,
    lines: parsed,
    totalEstimatedWeightKg: Math.round(totalWeight * 1000) / 1000,
    warnings,
  };
}

/**
 * Mandatory human-verification gate before ANY BOQ can convert into a commercial quotation.
 */
export function assertBoqHumanVerified(params: {
  status: string;
  verifiedBy: string | null;
  verifiedAt: string | null;
  lines: Array<{ lineNumber: number; humanVerified: boolean }>;
}): { ok: true } | { ok: false; error: string } {
  if (params.status !== "verified") {
    return {
      ok: false,
      error: `BOQ status is "${params.status}". Mandatory human verification must be completed before quotation conversion.`,
    };
  }
  if (!params.verifiedBy || !params.verifiedAt) {
    return {
      ok: false,
      error: "BOQ is missing human reviewer attribution (verified_by / verified_at).",
    };
  }
  if (!params.lines.length) {
    return { ok: false, error: "BOQ contains zero extracted lines." };
  }
  const unverified = params.lines.filter((l) => !l.humanVerified).map((l) => l.lineNumber);
  if (unverified.length > 0) {
    return {
      ok: false,
      error: `Cannot convert: BOQ lines ${unverified.join(", ")} have not been verified by a human reviewer.`,
    };
  }
  return { ok: true };
}

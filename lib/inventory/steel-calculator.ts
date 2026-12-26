/**
 * Steel Theoretical Weight Calculation Engine (Metric SI Units).
 *
 * Explicit Material Densities (kg/m³):
 *   - Mild / Carbon Steel (IS 2062 / Fe 410 / Fe 500): 7,850 kg/m³
 *   - Stainless Steel 304: 7,930 kg/m³
 *   - Stainless Steel 316: 8,000 kg/m³
 *   - Galvanized Steel (base mild steel; zinc coating adds ~1–4% surface mass): 7,850 kg/m³
 *   - Aluminium (6061 / 6063): 2,700 kg/m³
 *
 * All linear dimensions are in millimetres (mm), lengths in metres (m), weights in kilograms (kg).
 * Cross-sectional area A (mm²) × length L (m) × density ρ (kg/m³) / 1,000,000 = mass (kg).
 *
 * Note: Sharp-corner geometric formulas do NOT subtract small mill root/corner fillets unless
 * explicitly modeled, so theoretical weight can differ slightly from actual weighbridge mass.
 */

export const STEEL_DENSITIES_KG_PER_M3 = {
  mild_steel: 7850,
  carbon_steel: 7850,
  galvanized_steel: 7850,
  stainless_304: 7930,
  stainless_316: 8000,
  aluminium: 2700,
} as const;

export type MaterialGradeKey = keyof typeof STEEL_DENSITIES_KG_PER_M3;

export interface TheoreticalWeightResult {
  section: string;
  material: MaterialGradeKey | "custom";
  densityKgPerM3: number;
  crossSectionAreaMm2: number;
  weightKgPerMeter: number;
  lengthMeters: number;
  quantity: number;
  unitWeightKg: number;
  totalTheoreticalWeightKg: number;
  assumptions: string[];
}

export interface ActualVsTheoreticalVariance {
  theoreticalWeightKg: number;
  actualWeightKg: number;
  varianceKg: number; // actual - theoretical
  variancePercent: number;
  tolerancePercent: number;
  withinTolerance: boolean;
}

function round3(value: number): number {
  return Math.round((value + Number.EPSILON) * 1000) / 1000;
}

function round4(value: number): number {
  return Math.round((value + Number.EPSILON) * 10000) / 10000;
}

function resolveDensity(material: MaterialGradeKey = "mild_steel", customDensity?: number): {
  material: MaterialGradeKey | "custom";
  densityKgPerM3: number;
} {
  if (customDensity !== undefined) {
    if (!Number.isFinite(customDensity) || customDensity <= 0) {
      throw new Error("Custom density must be a positive number (kg/m³).");
    }
    return { material: "custom", densityKgPerM3: customDensity };
  }
  return { material, densityKgPerM3: STEEL_DENSITIES_KG_PER_M3[material] };
}

function assertPositive(value: number, label: string) {
  if (!Number.isFinite(value) || value <= 0) {
    throw new Error(`${label} must be strictly positive.`);
  }
}

function buildResult(
  section: string,
  areaMm2: number,
  lengthMeters: number,
  quantity: number,
  material: MaterialGradeKey = "mild_steel",
  customDensity?: number,
  assumptions: string[] = []
): TheoreticalWeightResult {
  assertPositive(lengthMeters, "Length (m)");
  assertPositive(quantity, "Quantity");
  const dens = resolveDensity(material, customDensity);
  // A (mm²) * 1e-6 (m²/mm²) * L (m) * ρ (kg/m³)
  const weightPerMeter = (areaMm2 * dens.densityKgPerM3) / 1_000_000;
  const unitWeight = weightPerMeter * lengthMeters;
  const totalWeight = unitWeight * quantity;

  return {
    section,
    material: dens.material,
    densityKgPerM3: dens.densityKgPerM3,
    crossSectionAreaMm2: round3(areaMm2),
    weightKgPerMeter: round4(weightPerMeter),
    lengthMeters,
    quantity,
    unitWeightKg: round3(unitWeight),
    totalTheoreticalWeightKg: round3(totalWeight),
    assumptions: [
      `Density: ${dens.densityKgPerM3} kg/m³ (${dens.material}).`,
      ...assumptions,
    ],
  };
}

/** 1. Round Bar: A = π * d² / 4 */
export function calcRoundBarWeight(params: {
  diameterMm: number;
  lengthMeters: number;
  quantity?: number;
  material?: MaterialGradeKey;
  customDensityKgPerM3?: number;
}): TheoreticalWeightResult {
  assertPositive(params.diameterMm, "Diameter (mm)");
  const area = (Math.PI * params.diameterMm * params.diameterMm) / 4;
  return buildResult(
    "round_bar",
    area,
    params.lengthMeters,
    params.quantity ?? 1,
    params.material,
    params.customDensityKgPerM3,
    ["Solid circular cross-section; nominal rolling diameter assumed."]
  );
}

/** 2. Square Bar: A = side² */
export function calcSquareBarWeight(params: {
  sideMm: number;
  lengthMeters: number;
  quantity?: number;
  material?: MaterialGradeKey;
  customDensityKgPerM3?: number;
}): TheoreticalWeightResult {
  assertPositive(params.sideMm, "Side width (mm)");
  const area = params.sideMm * params.sideMm;
  return buildResult(
    "square_bar",
    area,
    params.lengthMeters,
    params.quantity ?? 1,
    params.material,
    params.customDensityKgPerM3,
    ["Solid square cross-section; sharp corners assumed (no corner radius deduction)."]
  );
}

/** 3. Rectangular Flat Bar: A = width * thickness */
export function calcFlatBarWeight(params: {
  widthMm: number;
  thicknessMm: number;
  lengthMeters: number;
  quantity?: number;
  material?: MaterialGradeKey;
  customDensityKgPerM3?: number;
}): TheoreticalWeightResult {
  assertPositive(params.widthMm, "Width (mm)");
  assertPositive(params.thicknessMm, "Thickness (mm)");
  const area = params.widthMm * params.thicknessMm;
  return buildResult(
    "flat_bar",
    area,
    params.lengthMeters,
    params.quantity ?? 1,
    params.material,
    params.customDensityKgPerM3,
    ["Solid rectangular cross-section; uniform thickness assumed."]
  );
}

/** 4. Angle (Equal or Unequal L-section): A = (legA + legB - t) * t */
export function calcAngleWeight(params: {
  legAMm: number;
  legBMm?: number; // defaults to legAMm (equal angle)
  thicknessMm: number;
  lengthMeters: number;
  quantity?: number;
  material?: MaterialGradeKey;
  customDensityKgPerM3?: number;
}): TheoreticalWeightResult {
  const legA = params.legAMm;
  const legB = params.legBMm ?? params.legAMm;
  const t = params.thicknessMm;
  assertPositive(legA, "Leg A (mm)");
  assertPositive(legB, "Leg B (mm)");
  assertPositive(t, "Thickness (mm)");
  if (t >= legA || t >= legB) {
    throw new Error("Angle thickness must be smaller than both leg lengths.");
  }
  const area = (legA + legB - t) * t;
  return buildResult(
    legA === legB ? "equal_angle" : "unequal_angle",
    area,
    params.lengthMeters,
    params.quantity ?? 1,
    params.material,
    params.customDensityKgPerM3,
    ["Idealized sharp-corner L-section: A = (legA + legB - t) × t; root/toe radii omitted."]
  );
}

/** 5. Channel (ISMC / U-section): A = h*tw + 2*(b - tw)*tf */
export function calcChannelWeight(params: {
  webHeightMm: number;
  flangeWidthMm: number;
  webThicknessMm: number;
  flangeThicknessMm?: number; // defaults to webThicknessMm
  lengthMeters: number;
  quantity?: number;
  material?: MaterialGradeKey;
  customDensityKgPerM3?: number;
}): TheoreticalWeightResult {
  const h = params.webHeightMm;
  const b = params.flangeWidthMm;
  const tw = params.webThicknessMm;
  const tf = params.flangeThicknessMm ?? params.webThicknessMm;
  assertPositive(h, "Web height (mm)");
  assertPositive(b, "Flange width (mm)");
  assertPositive(tw, "Web thickness (mm)");
  assertPositive(tf, "Flange thickness (mm)");
  if (tw >= b) {
    throw new Error("Web thickness must be smaller than flange width.");
  }
  if (2 * tf >= h) {
    throw new Error("Combined flange thickness must be smaller than web height.");
  }
  const area = h * tw + 2 * (b - tw) * tf;
  return buildResult(
    "channel",
    area,
    params.lengthMeters,
    params.quantity ?? 1,
    params.material,
    params.customDensityKgPerM3,
    ["Idealized parallel-flange channel: A = h·tw + 2·(b − tw)·tf; tapered ISMC fillets omitted."]
  );
}

/** 6. Square Hollow Section (SHS): A = side² - (side - 2t)² = 4t(side - t) */
export function calcShsWeight(params: {
  sideMm: number;
  thicknessMm: number;
  lengthMeters: number;
  quantity?: number;
  material?: MaterialGradeKey;
  customDensityKgPerM3?: number;
}): TheoreticalWeightResult {
  const s = params.sideMm;
  const t = params.thicknessMm;
  assertPositive(s, "Outer side (mm)");
  assertPositive(t, "Wall thickness (mm)");
  if (2 * t >= s) {
    throw new Error("Wall thickness must be less than half the outer side.");
  }
  const area = s * s - (s - 2 * t) * (s - 2 * t);
  return buildResult(
    "shs",
    area,
    params.lengthMeters,
    params.quantity ?? 1,
    params.material,
    params.customDensityKgPerM3,
    ["Sharp-corner hollow square approximation (IS 4923 corner radii omitted)."]
  );
}

/** 7. Rectangular Hollow Section (RHS): A = w*h - (w - 2t)*(h - 2t) */
export function calcRhsWeight(params: {
  widthMm: number;
  heightMm: number;
  thicknessMm: number;
  lengthMeters: number;
  quantity?: number;
  material?: MaterialGradeKey;
  customDensityKgPerM3?: number;
}): TheoreticalWeightResult {
  const w = params.widthMm;
  const h = params.heightMm;
  const t = params.thicknessMm;
  assertPositive(w, "Outer width (mm)");
  assertPositive(h, "Outer height (mm)");
  assertPositive(t, "Wall thickness (mm)");
  if (2 * t >= w || 2 * t >= h) {
    throw new Error("Wall thickness must be less than half of both width and height.");
  }
  const area = w * h - (w - 2 * t) * (h - 2 * t);
  return buildResult(
    "rhs",
    area,
    params.lengthMeters,
    params.quantity ?? 1,
    params.material,
    params.customDensityKgPerM3,
    ["Sharp-corner hollow rectangle approximation (IS 4923 corner radii omitted)."]
  );
}

/** 8. Circular Pipe (CHS): A = π * (OD - t) * t */
export function calcCircularPipeWeight(params: {
  outerDiameterMm: number;
  wallThicknessMm: number;
  lengthMeters: number;
  quantity?: number;
  material?: MaterialGradeKey;
  customDensityKgPerM3?: number;
}): TheoreticalWeightResult {
  const od = params.outerDiameterMm;
  const t = params.wallThicknessMm;
  assertPositive(od, "Outer diameter (mm)");
  assertPositive(t, "Wall thickness (mm)");
  if (2 * t >= od) {
    throw new Error("Wall thickness must be less than half the outer diameter.");
  }
  const area = Math.PI * (od - t) * t;
  return buildResult(
    "circular_pipe",
    area,
    params.lengthMeters,
    params.quantity ?? 1,
    params.material,
    params.customDensityKgPerM3,
    ["Seamless/ERW circular hollow section: A = π·(OD − t)·t."]
  );
}

/** 9. Sheet or Plate: mass = length(m) * width(m) * thickness(m) * density * qty */
export function calcSheetOrPlateWeight(params: {
  widthMm: number;
  lengthMm: number;
  thicknessMm: number;
  quantity?: number;
  material?: MaterialGradeKey;
  customDensityKgPerM3?: number;
}): TheoreticalWeightResult {
  assertPositive(params.widthMm, "Width (mm)");
  assertPositive(params.lengthMm, "Length (mm)");
  assertPositive(params.thicknessMm, "Thickness (mm)");
  const area = params.widthMm * params.thicknessMm;
  return buildResult(
    params.thicknessMm >= 6 ? "plate" : "sheet",
    area,
    params.lengthMm / 1000,
    params.quantity ?? 1,
    params.material,
    params.customDensityKgPerM3,
    ["Uniform flat sheet/plate; galvanized zinc mass not included unless custom density supplied."]
  );
}

/**
 * Compares weighbridge actual measured weight against theoretical calculated weight.
 */
export function compareActualVsTheoreticalWeight(
  theoreticalWeightKg: number,
  actualWeightKg: number,
  tolerancePercent: number = 2.5
): ActualVsTheoreticalVariance {
  assertPositive(theoreticalWeightKg, "Theoretical weight (kg)");
  if (!Number.isFinite(actualWeightKg) || actualWeightKg < 0) {
    throw new Error("Actual weight (kg) must be a non-negative number.");
  }
  const varianceKg = round3(actualWeightKg - theoreticalWeightKg);
  const variancePercent = round3(((actualWeightKg - theoreticalWeightKg) / theoreticalWeightKg) * 100);
  return {
    theoreticalWeightKg: round3(theoreticalWeightKg),
    actualWeightKg: round3(actualWeightKg),
    varianceKg,
    variancePercent,
    tolerancePercent,
    withinTolerance: Math.abs(variancePercent) <= tolerancePercent,
  };
}

/** 10. I-Beam / ISMB / Universal Beam: A = 2*b*tf + (h - 2*tf)*tw */
export function calcIBeamWeight(params: {
  heightMm: number;
  flangeWidthMm: number;
  webThicknessMm: number;
  flangeThicknessMm: number;
  lengthMeters: number;
  quantity?: number;
  material?: MaterialGradeKey;
  customDensityKgPerM3?: number;
}): TheoreticalWeightResult {
  const { heightMm: h, flangeWidthMm: b, webThicknessMm: tw, flangeThicknessMm: tf } = params;
  assertPositive(h, "Total depth (mm)");
  assertPositive(b, "Flange width (mm)");
  assertPositive(tw, "Web thickness (mm)");
  assertPositive(tf, "Flange thickness (mm)");
  if (tw >= b) throw new Error("Web thickness must be smaller than flange width.");
  if (2 * tf >= h) throw new Error("Combined flange thickness must be smaller than beam depth.");
  const area = 2 * b * tf + (h - 2 * tf) * tw;
  return buildResult(
    "i_beam",
    area,
    params.lengthMeters,
    params.quantity ?? 1,
    params.material,
    params.customDensityKgPerM3,
    ["Idealized parallel-flange I-beam: A = 2·b·tf + (h − 2·tf)·tw; root fillets omitted."]
  );
}

/** 11. T-Section: A = b*tf + (h - tf)*tw */
export function calcTSectionWeight(params: {
  heightMm: number;
  flangeWidthMm: number;
  webThicknessMm: number;
  flangeThicknessMm: number;
  lengthMeters: number;
  quantity?: number;
  material?: MaterialGradeKey;
  customDensityKgPerM3?: number;
}): TheoreticalWeightResult {
  const { heightMm: h, flangeWidthMm: b, webThicknessMm: tw, flangeThicknessMm: tf } = params;
  assertPositive(h, "Total height (mm)");
  assertPositive(b, "Flange width (mm)");
  assertPositive(tw, "Web thickness (mm)");
  assertPositive(tf, "Flange thickness (mm)");
  if (tw >= b) throw new Error("Web thickness must be smaller than flange width.");
  if (tf >= h) throw new Error("Flange thickness must be smaller than total height.");
  const area = b * tf + (h - tf) * tw;
  return buildResult(
    "t_section",
    area,
    params.lengthMeters,
    params.quantity ?? 1,
    params.material,
    params.customDensityKgPerM3,
    ["Idealized sharp-corner T-section: A = b·tf + (h − tf)·tw."]
  );
}

/** 12. Chequered / Tread Plate: base plate mass + ~1.5 kg/m² raised pattern allowance (configurable) */
export function calcChequeredPlateWeight(params: {
  widthMm: number;
  lengthMm: number;
  baseThicknessMm: number;
  patternAllowanceKgPerM2?: number;
  quantity?: number;
  material?: MaterialGradeKey;
  customDensityKgPerM3?: number;
}): TheoreticalWeightResult {
  const base = calcSheetOrPlateWeight({
    widthMm: params.widthMm,
    lengthMm: params.lengthMm,
    thicknessMm: params.baseThicknessMm,
    quantity: params.quantity ?? 1,
    material: params.material,
    customDensityKgPerM3: params.customDensityKgPerM3,
  });
  const patternKgPerM2 = params.patternAllowanceKgPerM2 ?? 1.5;
  if (!Number.isFinite(patternKgPerM2) || patternKgPerM2 < 0) {
    throw new Error("Pattern allowance must be a non-negative number (kg/m²).");
  }
  const areaPerPieceM2 = (params.widthMm / 1000) * (params.lengthMm / 1000);
  const patternUnitKg = areaPerPieceM2 * patternKgPerM2;
  const qty = params.quantity ?? 1;
  const unitWeight = base.unitWeightKg + patternUnitKg;
  const lengthM = params.lengthMm / 1000;
  return {
    ...base,
    section: "chequered_plate",
    weightKgPerMeter: round4(unitWeight / lengthM),
    unitWeightKg: round3(unitWeight),
    totalTheoreticalWeightKg: round3(unitWeight * qty),
    assumptions: [
      ...base.assumptions,
      `Includes raised tread pattern allowance of ${patternKgPerM2} kg/m².`,
    ],
  };
}

/** 13. TMT / Deformed Rebar (IS 1786 nominal formula: W = d² / 162.2 kg/m for 7850 kg/m³ mild steel) */
export function calcTmtRebarWeight(params: {
  diameterMm: number;
  lengthMeters: number;
  quantity?: number;
  material?: MaterialGradeKey;
  customDensityKgPerM3?: number;
}): TheoreticalWeightResult {
  assertPositive(params.diameterMm, "Bar diameter (mm)");
  const dens = resolveDensity(params.material ?? "mild_steel", params.customDensityKgPerM3);
  const densityRatio = dens.densityKgPerM3 / 7850;
  const weightPerMeter = ((params.diameterMm * params.diameterMm) / 162.2) * densityRatio;
  assertPositive(params.lengthMeters, "Length (m)");
  const qty = params.quantity ?? 1;
  assertPositive(qty, "Quantity");
  const unitWeight = weightPerMeter * params.lengthMeters;
  const areaMm2 = (Math.PI * params.diameterMm * params.diameterMm) / 4;
  return {
    section: "tmt_rebar",
    material: dens.material,
    densityKgPerM3: dens.densityKgPerM3,
    crossSectionAreaMm2: round3(areaMm2),
    weightKgPerMeter: round4(weightPerMeter),
    lengthMeters: params.lengthMeters,
    quantity: qty,
    unitWeightKg: round3(unitWeight),
    totalTheoreticalWeightKg: round3(unitWeight * qty),
    assumptions: [
      `Density: ${dens.densityKgPerM3} kg/m³ (${dens.material}).`,
      "Uses IS 1786 nominal rebar formula: d² / 162.2 kg/m scaled by material density.",
    ],
  };
}

/** Exterior painted/galvanized surface area estimate in m² for common profiles */
export function estimateSurfaceAreaM2(params: {
  section: string;
  lengthMeters: number;
  quantity: number;
  perimeterMm: number;
}): number {
  assertPositive(params.lengthMeters, "Length (m)");
  assertPositive(params.quantity, "Quantity");
  assertPositive(params.perimeterMm, "Outer perimeter (mm)");
  return round3((params.perimeterMm / 1000) * params.lengthMeters * params.quantity);
}

/**
 * Computes exact BigInt cut-list weight & cost summary (zero floating-point for INR currency).
 */
export function summarizeCutListWithCost(params: {
  items: Array<{ label: string; weightKg: number; surfaceAreaM2?: number }>;
  wastagePercent: number;
  ratePerKgPaise: bigint;
  gstPercent?: number;
}): {
  netWeightKg: number;
  wastageWeightKg: number;
  grossWeightKg: number;
  totalSurfaceAreaM2: number;
  subtotalPaise: bigint;
  gstPaise: bigint;
  grandTotalPaise: bigint;
} {
  if (!Number.isFinite(params.wastagePercent) || params.wastagePercent < 0 || params.wastagePercent > 50) {
    throw new Error("Wastage percentage must be between 0 and 50%.");
  }
  if (params.ratePerKgPaise < 0n) {
    throw new Error("Rate per kg cannot be negative.");
  }

  let netKg = 0;
  let areaM2 = 0;
  for (const item of params.items) {
    if (!Number.isFinite(item.weightKg) || item.weightKg < 0) {
      throw new Error(`Invalid weight for cut-list item "${item.label}".`);
    }
    netKg += item.weightKg;
    areaM2 += item.surfaceAreaM2 ?? 0;
  }

  const netWeightKg = round3(netKg);
  const wastageWeightKg = round3(netWeightKg * (params.wastagePercent / 100));
  const grossWeightKg = round3(netWeightKg + wastageWeightKg);

  // Convert grossWeightKg to milli-kg (integer) for exact BigInt money calculation
  const grossMilliKg = BigInt(Math.round(grossWeightKg * 1000));
  const rawSubtotal = grossMilliKg * params.ratePerKgPaise;
  const subtotalPaise = (rawSubtotal + 500n) / 1000n;

  const gstBps = BigInt(Math.round((params.gstPercent ?? 18) * 100));
  const rawGst = subtotalPaise * gstBps;
  const gstPaise = (rawGst + 5000n) / 10000n;

  return {
    netWeightKg,
    wastageWeightKg,
    grossWeightKg,
    totalSurfaceAreaM2: round3(areaM2),
    subtotalPaise,
    gstPaise,
    grandTotalPaise: subtotalPaise + gstPaise,
  };
}

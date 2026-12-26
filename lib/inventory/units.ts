/**
 * Multi-Unit Inventory Conversion Engine.
 * Supports: piece, bundle, meter (running metres), kg, tonne (metric tonnes).
 * All conversions use explicit variant-level conversion specs — never implicit guesses.
 */

export type InventoryUnit = "piece" | "bundle" | "meter" | "kg" | "tonne";

export interface VariantUnitSpec {
  lengthMetersPerPiece?: number;
  piecesPerBundle?: number;
  kgPerMeter?: number;
  kgPerPiece?: number;
}

function round3(value: number): number {
  return Math.round((value + Number.EPSILON) * 1000) / 1000;
}

export function resolveKgPerPiece(spec: VariantUnitSpec): number | null {
  if (spec.kgPerPiece && spec.kgPerPiece > 0) return spec.kgPerPiece;
  if (spec.kgPerMeter && spec.kgPerMeter > 0 && spec.lengthMetersPerPiece && spec.lengthMetersPerPiece > 0) {
    return spec.kgPerMeter * spec.lengthMetersPerPiece;
  }
  return null;
}

/**
 * Converts a quantity between any two supported steel ERP inventory units
 * using explicit variant conversion specifications.
 */
export function convertInventoryQuantity(
  quantity: number,
  fromUnit: InventoryUnit,
  toUnit: InventoryUnit,
  spec: VariantUnitSpec
): number {
  if (!Number.isFinite(quantity)) {
    throw new Error("Quantity must be a finite number.");
  }
  if (fromUnit === toUnit) return round3(quantity);

  // Convert source unit -> kilograms (common physical base) OR pieces when weight isn't specified
  const kgPerPiece = resolveKgPerPiece(spec);
  const lengthPerPiece = spec.lengthMetersPerPiece;
  const piecesPerBundle = spec.piecesPerBundle;

  // Direct pure-mass conversions (always exact, no variant spec needed)
  if (fromUnit === "kg" && toUnit === "tonne") return round3(quantity / 1000);
  if (fromUnit === "tonne" && toUnit === "kg") return round3(quantity * 1000);

  // Direct piece <-> bundle conversions
  if (fromUnit === "bundle" && toUnit === "piece") {
    if (!piecesPerBundle || piecesPerBundle <= 0) {
      throw new Error("piecesPerBundle is required to convert bundle to piece.");
    }
    return round3(quantity * piecesPerBundle);
  }
  if (fromUnit === "piece" && toUnit === "bundle") {
    if (!piecesPerBundle || piecesPerBundle <= 0) {
      throw new Error("piecesPerBundle is required to convert piece to bundle.");
    }
    return round3(quantity / piecesPerBundle);
  }

  // Direct piece <-> meter conversions
  if (fromUnit === "piece" && toUnit === "meter") {
    if (!lengthPerPiece || lengthPerPiece <= 0) {
      throw new Error("lengthMetersPerPiece is required to convert piece to meter.");
    }
    return round3(quantity * lengthPerPiece);
  }
  if (fromUnit === "meter" && toUnit === "piece") {
    if (!lengthPerPiece || lengthPerPiece <= 0) {
      throw new Error("lengthMetersPerPiece is required to convert meter to piece.");
    }
    return round3(quantity / lengthPerPiece);
  }

  // Bridge via piece for bundle <-> meter
  if (fromUnit === "bundle" && toUnit === "meter") {
    const pieces = convertInventoryQuantity(quantity, "bundle", "piece", spec);
    return convertInventoryQuantity(pieces, "piece", "meter", spec);
  }
  if (fromUnit === "meter" && toUnit === "bundle") {
    const pieces = convertInventoryQuantity(quantity, "meter", "piece", spec);
    return convertInventoryQuantity(pieces, "piece", "bundle", spec);
  }

  // Convert into kg
  let kgValue: number;
  switch (fromUnit) {
    case "kg":
      kgValue = quantity;
      break;
    case "tonne":
      kgValue = quantity * 1000;
      break;
    case "meter":
      if (spec.kgPerMeter && spec.kgPerMeter > 0) {
        kgValue = quantity * spec.kgPerMeter;
      } else if (kgPerPiece && lengthPerPiece && lengthPerPiece > 0) {
        kgValue = (quantity / lengthPerPiece) * kgPerPiece;
      } else {
        throw new Error("kgPerMeter (or kgPerPiece + lengthMetersPerPiece) required to convert meter to mass.");
      }
      break;
    case "piece":
      if (!kgPerPiece) {
        throw new Error("kgPerPiece (or kgPerMeter + lengthMetersPerPiece) required to convert piece to mass.");
      }
      kgValue = quantity * kgPerPiece;
      break;
    case "bundle": {
      if (!piecesPerBundle || piecesPerBundle <= 0 || !kgPerPiece) {
        throw new Error("piecesPerBundle and kgPerPiece required to convert bundle to mass.");
      }
      kgValue = quantity * piecesPerBundle * kgPerPiece;
      break;
    }
  }

  // Convert from kg -> target unit
  switch (toUnit) {
    case "kg":
      return round3(kgValue);
    case "tonne":
      return round3(kgValue / 1000);
    case "meter":
      if (spec.kgPerMeter && spec.kgPerMeter > 0) {
        return round3(kgValue / spec.kgPerMeter);
      }
      if (kgPerPiece && lengthPerPiece && lengthPerPiece > 0) {
        return round3((kgValue / kgPerPiece) * lengthPerPiece);
      }
      throw new Error("kgPerMeter required to convert mass to meter.");
    case "piece":
      if (!kgPerPiece) {
        throw new Error("kgPerPiece required to convert mass to piece.");
      }
      return round3(kgValue / kgPerPiece);
    case "bundle":
      if (!piecesPerBundle || piecesPerBundle <= 0 || !kgPerPiece) {
        throw new Error("piecesPerBundle and kgPerPiece required to convert mass to bundle.");
      }
      return round3(kgValue / (piecesPerBundle * kgPerPiece));
  }
}

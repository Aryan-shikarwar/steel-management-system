/**
 * Technical Material Catalogue Enrichment Adapter.
 * Uses the EXISTING tested `lib/inventory/steel-calculator.ts` engine exclusively —
 * NEVER introduces a second independent calculation formula.
 *
 * Unknown or unverified attributes are explicitly returned as "Unavailable".
 */

import type { ProductItem } from "./products";
import {
  calcAngleWeight,
  calcChannelWeight,
  calcFlatBarWeight,
  calcRoundBarWeight,
  calcSheetOrPlateWeight,
  calcShsWeight,
  calcSquareBarWeight,
} from "../inventory/steel-calculator.ts";

export interface TechnicalProductProfile {
  productCode: string;
  materialGrade: string;
  standardSpec: string;
  thicknessLabel: string;
  lengthLabel: string;
  finishLabel: string;
  availabilityClass: "Illustrative — Confirm Stock" | "Made-to-Order / Confirm Lead Time";
  theoreticalWeightPerMeterKg: number | null;
  theoreticalWeightPerPieceKg: number | null;
  weightBasisNote: string;
  documentation: Array<{ label: string; status: "Unavailable" | "Reference Only" }>;
}

const CODE_BY_SLUG: Record<string, string> = {
  "cr-square-hollow-pipe-50x50": "SC-SHS-50X50-20",
  "ms-equal-angle-50x50x6": "SC-ANG-50X50X6",
  "steel-channel-ismc-100": "SC-ISMC-100",
  "ms-solid-square-rod-16mm": "SC-SQB-16",
  "ms-flat-bar-50x8mm": "SC-FLT-50X8",
  "ms-bright-round-bar-25mm": "SC-RND-25",
  "bright-hexagonal-rod-19mm": "SC-HEX-19",
  "steel-window-section-f7d": "SC-WIN-F7D",
  "hot-rolled-steel-sheet-3mm": "SC-HRS-30",
  "galvanized-plain-gp-sheet-08mm": "SC-GPS-08",
};

const STANDARD_BY_SLUG: Record<string, string> = {
  "cr-square-hollow-pipe-50x50": "IS 4923",
  "ms-equal-angle-50x50x6": "IS 808 / IS 2062",
  "steel-channel-ismc-100": "IS 808 / IS 2062",
  "ms-solid-square-rod-16mm": "IS 2062",
  "ms-flat-bar-50x8mm": "IS 2062",
  "ms-bright-round-bar-25mm": "IS 2062 / EN 8",
  "bright-hexagonal-rod-19mm": "EN 1A",
  "steel-window-section-f7d": "IS 1038",
  "hot-rolled-steel-sheet-3mm": "IS 2062",
  "galvanized-plain-gp-sheet-08mm": "IS 277 / ASTM A653",
};

const THICKNESS_BY_SLUG: Record<string, string> = {
  "cr-square-hollow-pipe-50x50": "2.0 mm (1.6–3.2 mm range)",
  "ms-equal-angle-50x50x6": "6.0 mm",
  "steel-channel-ismc-100": "5.0 mm web / 7.5 mm flange",
  "ms-solid-square-rod-16mm": "16.0 mm solid",
  "ms-flat-bar-50x8mm": "8.0 mm",
  "ms-bright-round-bar-25mm": "25.0 mm solid dia.",
  "bright-hexagonal-rod-19mm": "19.0 mm A/F",
  "steel-window-section-f7d": "1.2–1.6 mm gauge",
  "hot-rolled-steel-sheet-3mm": "3.0 mm",
  "galvanized-plain-gp-sheet-08mm": "0.80 mm",
};

const FINISH_BY_SLUG: Record<string, string> = {
  "cr-square-hollow-pipe-50x50": "Mill Finish / Oil Coated",
  "ms-equal-angle-50x50x6": "Hot-Rolled Black",
  "steel-channel-ismc-100": "Hot-Rolled Black",
  "ms-solid-square-rod-16mm": "Hot-Rolled Black",
  "ms-flat-bar-50x8mm": "Hot-Rolled Black",
  "ms-bright-round-bar-25mm": "Bright Cold-Drawn",
  "bright-hexagonal-rod-19mm": "Bright Cold-Drawn",
  "steel-window-section-f7d": "Cold-Roll Formed",
  "hot-rolled-steel-sheet-3mm": "Hot-Rolled Mill Finish",
  "galvanized-plain-gp-sheet-08mm": "Zinc Coated / Chromated",
};

function computeFromCanonicalEngine(slug: string): {
  perMeterKg: number | null;
  perPieceKg: number | null;
  note: string;
} {
  try {
    switch (slug) {
      case "cr-square-hollow-pipe-50x50": {
        const r = calcShsWeight({ sideMm: 50, thicknessMm: 2.0, lengthMeters: 6, quantity: 1 });
        return {
          perMeterKg: r.weightKgPerMeter,
          perPieceKg: r.unitWeightKg,
          note: "Theoretical estimate via steel-calculator.ts (SHS 50×50×2.0 mm, 6 m, 7,850 kg/m³). Not actual measured weight.",
        };
      }
      case "ms-equal-angle-50x50x6": {
        const r = calcAngleWeight({ legAMm: 50, legBMm: 50, thicknessMm: 6, lengthMeters: 6, quantity: 1 });
        return {
          perMeterKg: r.weightKgPerMeter,
          perPieceKg: r.unitWeightKg,
          note: "Theoretical sharp-corner estimate via steel-calculator.ts (50×50×6 mm, 6 m, 7,850 kg/m³). Mill radii omitted; not actual weight.",
        };
      }
      case "steel-channel-ismc-100": {
        const r = calcChannelWeight({ webHeightMm: 100, flangeWidthMm: 50, webThicknessMm: 5, flangeThicknessMm: 7.5, lengthMeters: 6, quantity: 1 });
        return {
          perMeterKg: r.weightKgPerMeter,
          perPieceKg: r.unitWeightKg,
          note: "Theoretical parallel-flange estimate via steel-calculator.ts (100×50×5/7.5 mm, 6 m, 7,850 kg/m³). Not actual measured weight.",
        };
      }
      case "ms-solid-square-rod-16mm": {
        const r = calcSquareBarWeight({ sideMm: 16, lengthMeters: 6, quantity: 1 });
        return {
          perMeterKg: r.weightKgPerMeter,
          perPieceKg: r.unitWeightKg,
          note: "Theoretical estimate via steel-calculator.ts (16 mm solid square, 6 m, 7,850 kg/m³). Not actual measured weight.",
        };
      }
      case "ms-flat-bar-50x8mm": {
        const r = calcFlatBarWeight({ widthMm: 50, thicknessMm: 8, lengthMeters: 6, quantity: 1 });
        return {
          perMeterKg: r.weightKgPerMeter,
          perPieceKg: r.unitWeightKg,
          note: "Theoretical estimate via steel-calculator.ts (50×8 mm flat, 6 m, 7,850 kg/m³). Not actual measured weight.",
        };
      }
      case "ms-bright-round-bar-25mm": {
        const r = calcRoundBarWeight({ diameterMm: 25, lengthMeters: 6, quantity: 1 });
        return {
          perMeterKg: r.weightKgPerMeter,
          perPieceKg: r.unitWeightKg,
          note: "Theoretical estimate via steel-calculator.ts (25 mm solid round, 6 m, 7,850 kg/m³). Not actual measured weight.",
        };
      }
      case "hot-rolled-steel-sheet-3mm": {
        const r = calcSheetOrPlateWeight({ widthMm: 1250, lengthMm: 2500, thicknessMm: 3.0, quantity: 1 });
        return {
          perMeterKg: r.weightKgPerMeter,
          perPieceKg: r.unitWeightKg,
          note: "Theoretical estimate via steel-calculator.ts (1250×2500×3.0 mm sheet, 7,850 kg/m³). Not actual measured weight.",
        };
      }
      case "galvanized-plain-gp-sheet-08mm": {
        const r = calcSheetOrPlateWeight({
          widthMm: 1220,
          lengthMm: 2440,
          thicknessMm: 0.8,
          quantity: 1,
          material: "galvanized_steel",
        });
        return {
          perMeterKg: r.weightKgPerMeter,
          perPieceKg: r.unitWeightKg,
          note: "Theoretical base-steel estimate via steel-calculator.ts (1220×2440×0.80 mm; zinc coating mass excluded). Not actual weight.",
        };
      }
      default:
        // Hexagonal bar & proprietary F7D window sash profiles are not modeled in steel-calculator.ts
        return {
          perMeterKg: null,
          perPieceKg: null,
          note: "Profile formula not modeled in steel-calculator.ts — confirm theoretical/actual weight from mill sheet.",
        };
    }
  } catch {
    return {
      perMeterKg: null,
      perPieceKg: null,
      note: "Unavailable — confirm via mill specification sheet.",
    };
  }
}

export function getTechnicalProfile(product: ProductItem): TechnicalProductProfile {
  const calc = computeFromCanonicalEngine(product.slug);
  return {
    productCode: CODE_BY_SLUG[product.slug] || `SC-${product.id.slice(-6).toUpperCase()}`,
    materialGrade: product.grade || "Unavailable",
    standardSpec: STANDARD_BY_SLUG[product.slug] || "Unavailable",
    thicknessLabel: THICKNESS_BY_SLUG[product.slug] || "Unavailable",
    lengthLabel: product.standardLength || "Unavailable",
    finishLabel: FINISH_BY_SLUG[product.slug] || "Unavailable",
    availabilityClass: calc.perMeterKg !== null ? "Illustrative — Confirm Stock" : "Made-to-Order / Confirm Lead Time",
    theoreticalWeightPerMeterKg: calc.perMeterKg,
    theoreticalWeightPerPieceKg: calc.perPieceKg,
    weightBasisNote: calc.note,
    documentation: [
      { label: "Mill Test Certificate (MTC / EN 10204 3.1)", status: "Unavailable" },
      { label: "Dimension Tolerance Datasheet", status: "Unavailable" },
      { label: "Chemical & Mechanical Composition Sheet", status: "Unavailable" },
    ],
  };
}

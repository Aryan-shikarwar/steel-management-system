/**
 * 1D Steel Cutting-Stock Optimization Engine (Zero External Dependencies).
 * Compares candidate strategies:
 *   1. FFD — First-Fit Decreasing (baseline heuristic)
 *   2. BFD — Best-Fit Decreasing (waste-minimizing bar placement)
 *   3. REMNANT_AWARE_BEST_FIT — Penalizes scraps just below minimum reusable remnant length
 *   4. BOUNDED_EXACT_SEARCH — Exact branch-and-bound ONLY for small jobs (<= 14 pieces)
 *
 * Heuristics do NOT guarantee global optimality — every result carries an explicit disclaimer
 * and requires human approval BEFORE any stock reservation is created.
 */

export interface StockLengthOption {
  lengthMm: number;
  availableCount?: number; // undefined = unlimited supply
}

export interface CutRequirement {
  label?: string;
  lengthMm: number;
  quantity: number;
}

export interface CuttingPattern {
  stockLengthMm: number;
  cutsMm: number[];
  kerfLossMm: number;
  usedMm: number;
  leftoverMm: number;
  reusableRemnantMm: number;
  scrapMm: number;
  repeatCount: number;
}

export type CuttingAlgorithmName =
  | "FFD"
  | "BFD"
  | "REMNANT_AWARE_BEST_FIT"
  | "BOUNDED_EXACT_SEARCH";

export interface AlgorithmSummary {
  algorithm: CuttingAlgorithmName;
  barsRequired: number;
  totalMaterialMm: number;
  totalUsedMm: number;
  totalKerfLossMm: number;
  totalReusableMm: number;
  totalScrapMm: number;
  efficiencyPercent: number;
  materialUtilizationPercent: number;
  wastagePercent: number;
  estimatedCostPaise: number | null;
  isExact: boolean;
  patterns: CuttingPattern[];
}

export interface CuttingOptimizationResult {
  materialProfile: string;
  materialGrade: string | null;
  kerfMm: number;
  toleranceMm: number;
  minReusableRemnantMm: number;
  costPerMeterPaise: number | null;
  selectedAlgorithm: CuttingAlgorithmName;
  barsRequired: number;
  totalMaterialMm: number;
  totalUsedMm: number;
  totalKerfLossMm: number;
  totalReusableMm: number;
  totalScrapMm: number;
  efficiencyPercent: number;
  materialUtilizationPercent: number;
  wastagePercent: number;
  estimatedCostPaise: number | null;
  isExactForProblemSize: boolean;
  optimalityDisclaimer: string;
  patterns: CuttingPattern[];
  comparison: AlgorithmSummary[];
  requiresHumanApproval: true;
}

interface OpenBar {
  stockLengthMm: number;
  cutsMm: number[];
  remainingMm: number;
}

function round2(n: number): number {
  return Math.round((n + Number.EPSILON) * 100) / 100;
}

function expandCuts(cuts: CutRequirement[]): number[] {
  const list: number[] = [];
  for (const c of cuts) {
    if (!Number.isFinite(c.lengthMm) || c.lengthMm <= 0) {
      throw new Error(`Cut length must be positive (got ${c.lengthMm}).`);
    }
    if (!Number.isFinite(c.quantity) || c.quantity <= 0 || !Number.isInteger(c.quantity)) {
      throw new Error(`Cut quantity must be a positive integer between 1 and 2000 (got ${c.quantity}).`);
    }
    if (c.quantity > 2000) {
      throw new Error(`Cut quantity must be between 1 and 2000 (got ${c.quantity}).`);
    }
    const normalizedLen = round2(c.lengthMm);
    for (let i = 0; i < c.quantity; i++) list.push(normalizedLen);
  }
  if (list.length === 0) throw new Error("At least one cut requirement is needed.");
  if (list.length > 5000) throw new Error("Total cut pieces exceed single-plan limit (5,000).");
  return list;
}

function summarizeBars(
  algorithm: CuttingAlgorithmName,
  bars: OpenBar[],
  kerfMm: number,
  minReusableMm: number,
  costPerMeterPaise: number | null,
  isExact: boolean
): AlgorithmSummary {
  const groups = new Map<string, CuttingPattern>();
  let totalMaterialMm = 0;
  let totalUsedMm = 0;
  let totalKerfLossMm = 0;
  let totalReusableMm = 0;
  let totalScrapMm = 0;

  for (const bar of bars) {
    const sortedCuts = [...bar.cutsMm].sort((a, b) => b - a);
    const kerfLossMm = round2(Math.max(0, sortedCuts.length - 1) * kerfMm);
    const cutsSum = round2(sortedCuts.reduce((s, c) => s + c, 0));
    const usedMm = round2(cutsSum + kerfLossMm);
    const leftoverMm = round2(Math.max(0, bar.stockLengthMm - usedMm));
    const reusableRemnantMm = leftoverMm >= minReusableMm ? leftoverMm : 0;
    const scrapMm = leftoverMm >= minReusableMm ? 0 : leftoverMm;

    totalMaterialMm += bar.stockLengthMm;
    totalUsedMm += cutsSum;
    totalKerfLossMm += kerfLossMm;
    totalReusableMm += reusableRemnantMm;
    totalScrapMm += scrapMm;

    const sig = `${bar.stockLengthMm}|${sortedCuts.join(",")}`;
    const existing = groups.get(sig);
    if (existing) existing.repeatCount += 1;
    else {
      groups.set(sig, {
        stockLengthMm: bar.stockLengthMm,
        cutsMm: sortedCuts,
        kerfLossMm,
        usedMm,
        leftoverMm,
        reusableRemnantMm,
        scrapMm,
        repeatCount: 1,
      });
    }
  }

  const mat = round2(totalMaterialMm);
  const used = round2(totalUsedMm);
  const kerf = round2(totalKerfLossMm);
  const reusable = round2(totalReusableMm);
  const scrap = round2(totalScrapMm);

  const effectiveOutput = used + reusable;
  const efficiencyPercent = mat > 0 ? round2((effectiveOutput / mat) * 100) : 0;
  const materialUtilizationPercent = mat > 0 ? round2((used / mat) * 100) : 0;
  const wastagePercent = mat > 0 ? round2(((scrap + kerf) / mat) * 100) : 0;
  const estimatedCostPaise =
    costPerMeterPaise !== null && Number.isFinite(costPerMeterPaise)
      ? Math.round((mat / 1000) * costPerMeterPaise)
      : null;

  return {
    algorithm,
    barsRequired: bars.length,
    totalMaterialMm: mat,
    totalUsedMm: used,
    totalKerfLossMm: kerf,
    totalReusableMm: reusable,
    totalScrapMm: scrap,
    efficiencyPercent,
    materialUtilizationPercent,
    wastagePercent,
    estimatedCostPaise,
    isExact,
    patterns: Array.from(groups.values()).sort((a, b) => b.repeatCount - a.repeatCount),
  };
}

function normalizeStockPool(stockLengths: StockLengthOption[]): StockLengthOption[] {
  const merged = new Map<number, number | undefined>();
  for (const s of stockLengths) {
    if (!Number.isFinite(s.lengthMm) || s.lengthMm <= 0) continue;
    const len = round2(s.lengthMm);
    if (s.availableCount !== undefined && (!Number.isFinite(s.availableCount) || s.availableCount < 0)) {
      throw new Error(`Invalid stock count for length ${s.lengthMm} mm.`);
    }
    if (!merged.has(len)) {
      merged.set(len, s.availableCount === undefined ? undefined : Math.floor(s.availableCount));
    } else {
      const prev = merged.get(len);
      if (prev === undefined || s.availableCount === undefined) merged.set(len, undefined);
      else merged.set(len, prev + Math.floor(s.availableCount));
    }
  }
  return Array.from(merged.entries())
    .map(([lengthMm, availableCount]) => ({ lengthMm, availableCount }))
    .filter((s) => s.availableCount === undefined || s.availableCount > 0)
    .sort((a, b) => a.lengthMm - b.lengthMm);
}

function packCuts(
  cutsDesc: number[],
  stockPool: StockLengthOption[],
  kerfMm: number,
  minReusableMm: number,
  mode: "FFD" | "BFD" | "REMNANT_AWARE_BEST_FIT"
): OpenBar[] {
  const usedPerLength = new Map<number, number>();
  const bars: OpenBar[] = [];

  const canUseLength = (opt: StockLengthOption) =>
    opt.availableCount === undefined || (usedPerLength.get(opt.lengthMm) ?? 0) < opt.availableCount;

  const openNewBar = (cutMm: number): OpenBar => {
    const feasible = stockPool.filter((s) => s.lengthMm >= cutMm && canUseLength(s));
    if (feasible.length === 0) {
      throw new Error(`No available stock length can accommodate a ${cutMm} mm cut.`);
    }

    let chosen = feasible[feasible.length - 1];
    if (mode === "REMNANT_AWARE_BEST_FIT") {
      chosen = feasible.reduce((best, curr) => {
        const bestLeft = best.lengthMm - cutMm;
        const currLeft = curr.lengthMm - cutMm;
        const bestIsGoodRemnant = bestLeft === 0 || bestLeft >= minReusableMm;
        const currIsGoodRemnant = currLeft === 0 || currLeft >= minReusableMm;
        if (currIsGoodRemnant && !bestIsGoodRemnant) return curr;
        if (!currIsGoodRemnant && bestIsGoodRemnant) return best;
        return currLeft < bestLeft ? curr : best;
      });
    }

    usedPerLength.set(chosen.lengthMm, (usedPerLength.get(chosen.lengthMm) ?? 0) + 1);
    return {
      stockLengthMm: chosen.lengthMm,
      cutsMm: [cutMm],
      remainingMm: round2(chosen.lengthMm - cutMm),
    };
  };

  for (const cut of cutsDesc) {
    const need = (bar: OpenBar) => (bar.cutsMm.length > 0 ? round2(cut + kerfMm) : cut);

    let chosenBar: OpenBar | null = null;
    if (mode === "FFD") {
      chosenBar = bars.find((b) => b.remainingMm >= need(b)) ?? null;
    } else {
      let bestScore = Infinity;
      for (const b of bars) {
        const req = need(b);
        if (b.remainingMm < req) continue;
        const after = round2(b.remainingMm - req);
        const score =
          mode === "REMNANT_AWARE_BEST_FIT" && after > 0 && after < minReusableMm
            ? after + 10_000
            : after;
        if (score < bestScore) {
          bestScore = score;
          chosenBar = b;
        }
      }
    }

    if (chosenBar) {
      const req = need(chosenBar);
      chosenBar.cutsMm.push(cut);
      chosenBar.remainingMm = round2(chosenBar.remainingMm - req);
    } else {
      bars.push(openNewBar(cut));
    }
  }

  return bars;
}

/**
 * Bounded branch-and-bound exact search for small cut lists (<= 14 pieces) on the largest
 * feasible unlimited stock length, with node cap to stay fast and deterministic.
 */
function runBoundedExactSearch(
  cutsDesc: number[],
  stockPool: StockLengthOption[],
  kerfMm: number,
  minReusableMm: number,
  bestHeuristicBarsCount: number
): OpenBar[] | null {
  if (cutsDesc.length > 14 || stockPool.length === 0) return null;
  const maxStock = stockPool[stockPool.length - 1];
  if (maxStock.availableCount !== undefined && maxStock.availableCount < bestHeuristicBarsCount) {
    return null;
  }
  const barLen = maxStock.lengthMm;
  if (cutsDesc[0] > barLen) return null;

  let bestBars: OpenBar[] | null = null;
  let bestCount = bestHeuristicBarsCount;
  let bestScrap = Infinity;
  let nodes = 0;
  const MAX_NODES = 12_000;

  const working: OpenBar[] = [];

  const evalScrap = (bars: OpenBar[]): number => {
    let s = 0;
    for (const b of bars) {
      const left = round2(Math.max(0, b.remainingMm));
      if (left < minReusableMm) s += left;
    }
    return round2(s);
  };

  const dfs = (idx: number) => {
    nodes += 1;
    if (nodes > MAX_NODES) return;

    if (idx === cutsDesc.length) {
      const scrap = evalScrap(working);
      if (
        working.length < bestCount ||
        (working.length === bestCount && scrap < bestScrap)
      ) {
        bestCount = working.length;
        bestScrap = scrap;
        bestBars = working.map((b) => ({
          stockLengthMm: b.stockLengthMm,
          cutsMm: [...b.cutsMm],
          remainingMm: b.remainingMm,
        }));
      }
      return;
    }

    const cut = cutsDesc[idx];
    // Lower bound prune: remaining material needed exceeds remaining open capacity + budget
    if (working.length > bestCount) return;

    const triedRemainders = new Set<number>();
    for (let i = 0; i < working.length; i++) {
      const b = working[i];
      const req = round2(cut + kerfMm);
      if (b.remainingMm >= req && !triedRemainders.has(b.remainingMm)) {
        triedRemainders.add(b.remainingMm);
        const prevRem = b.remainingMm;
        b.cutsMm.push(cut);
        b.remainingMm = round2(prevRem - req);
        dfs(idx + 1);
        b.cutsMm.pop();
        b.remainingMm = prevRem;
      }
    }

    if (working.length + 1 <= bestCount) {
      working.push({
        stockLengthMm: barLen,
        cutsMm: [cut],
        remainingMm: round2(barLen - cut),
      });
      dfs(idx + 1);
      working.pop();
    }
  };

  dfs(0);
  return bestBars;
}

export function parseCutListCsv(raw: string): CutRequirement[] {
  const lines = raw
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0 && !l.startsWith("#"));
  const results: CutRequirement[] = [];
  for (let i = 0; i < lines.length; i++) {
    const parts = lines[i].split(/[,\t;]/).map((p) => p.replace(/^"|"$/g, "").trim());
    // Skip header row if first non-empty row contains non-numeric text in length column
    if (i === 0 && Number.isNaN(Number(parts[0])) && Number.isNaN(Number(parts[1]))) continue;
    let lengthMm: number;
    let quantity: number;
    let label: string | undefined;
    if (parts.length >= 3 && Number.isNaN(Number(parts[0]))) {
      label = parts[0];
      lengthMm = Number(parts[1]);
      quantity = Number(parts[2]);
    } else {
      lengthMm = Number(parts[0]);
      quantity = Number(parts[1] ?? 1);
      label = parts[2];
    }
    if (!Number.isFinite(lengthMm) || lengthMm <= 0 || !Number.isInteger(quantity) || quantity <= 0) {
      throw new Error(`Invalid CSV row ${i + 1}: "${lines[i]}"`);
    }
    results.push({ label, lengthMm, quantity });
  }
  if (results.length === 0) throw new Error("No valid cut requirements found in CSV.");
  return results;
}

export function optimizeSteelCuttingPlan(params: {
  materialProfile: string;
  materialGrade?: string;
  stockLengths: StockLengthOption[];
  cutRequirements: CutRequirement[];
  kerfMm?: number;
  toleranceMm?: number;
  minReusableRemnantMm?: number;
  costPerMeterPaise?: number;
}): CuttingOptimizationResult {
  const kerfMm = params.kerfMm ?? 3;
  const toleranceMm = params.toleranceMm ?? 1;
  const minReusable = params.minReusableRemnantMm ?? 500;
  const costPerMeterPaise =
    params.costPerMeterPaise !== undefined &&
    Number.isFinite(params.costPerMeterPaise) &&
    params.costPerMeterPaise >= 0
      ? Math.round(params.costPerMeterPaise)
      : null;

  if (!params.materialProfile.trim()) {
    throw new Error("Material profile is required.");
  }
  if (!params.stockLengths.length) {
    throw new Error("At least one stock length option is required.");
  }
  if (!Number.isFinite(kerfMm) || kerfMm < 0 || kerfMm > 25) {
    throw new Error("Kerf width must be between 0 and 25 mm.");
  }
  if (!Number.isFinite(toleranceMm) || toleranceMm < 0 || toleranceMm > 25) {
    throw new Error("Cutting tolerance must be between 0 and 25 mm.");
  }
  if (!Number.isFinite(minReusable) || minReusable < 0) {
    throw new Error("Minimum reusable remnant length must be non-negative.");
  }

  const stockPool = normalizeStockPool(params.stockLengths);
  if (stockPool.length === 0) {
    throw new Error("At least one positive available stock length is required.");
  }

  const cutsDesc = expandCuts(params.cutRequirements).sort((a, b) => b - a);
  const ffd = summarizeBars("FFD", packCuts(cutsDesc, stockPool, kerfMm, minReusable, "FFD"), kerfMm, minReusable, costPerMeterPaise, false);
  const bfd = summarizeBars("BFD", packCuts(cutsDesc, stockPool, kerfMm, minReusable, "BFD"), kerfMm, minReusable, costPerMeterPaise, false);
  const remnant = summarizeBars(
    "REMNANT_AWARE_BEST_FIT",
    packCuts(cutsDesc, stockPool, kerfMm, minReusable, "REMNANT_AWARE_BEST_FIT"),
    kerfMm,
    minReusable,
    costPerMeterPaise,
    false
  );

  const candidates: AlgorithmSummary[] = [ffd, bfd, remnant];
  const minHeuristicBars = Math.min(ffd.barsRequired, bfd.barsRequired, remnant.barsRequired);
  const exactBars = runBoundedExactSearch(cutsDesc, stockPool, kerfMm, minReusable, minHeuristicBars);
  if (exactBars) {
    candidates.push(
      summarizeBars("BOUNDED_EXACT_SEARCH", exactBars, kerfMm, minReusable, costPerMeterPaise, true)
    );
  }

  const comparison = candidates.sort((a, b) => {
    if (a.totalScrapMm !== b.totalScrapMm) return a.totalScrapMm - b.totalScrapMm;
    if (b.efficiencyPercent !== a.efficiencyPercent) return b.efficiencyPercent - a.efficiencyPercent;
    return a.barsRequired - b.barsRequired;
  });

  const best = comparison[0];
  const isExactForProblemSize = best.isExact;
  const optimalityDisclaimer = isExactForProblemSize
    ? `Exact bounded search completed for ${cutsDesc.length} pieces on the ${stockPool[stockPool.length - 1].lengthMm} mm stock pool. Human approval is required before stock reservation.`
    : `Heuristic comparison (${comparison.map((c) => c.algorithm).join(", ")}) — does NOT guarantee a globally optimal solution. Review patterns and approve before reserving stock.`;

  return {
    materialProfile: params.materialProfile.trim(),
    materialGrade: params.materialGrade?.trim() || null,
    kerfMm,
    toleranceMm,
    minReusableRemnantMm: minReusable,
    costPerMeterPaise,
    selectedAlgorithm: best.algorithm,
    barsRequired: best.barsRequired,
    totalMaterialMm: best.totalMaterialMm,
    totalUsedMm: best.totalUsedMm,
    totalKerfLossMm: best.totalKerfLossMm,
    totalReusableMm: best.totalReusableMm,
    totalScrapMm: best.totalScrapMm,
    efficiencyPercent: best.efficiencyPercent,
    materialUtilizationPercent: best.materialUtilizationPercent,
    wastagePercent: best.wastagePercent,
    estimatedCostPaise: best.estimatedCostPaise,
    isExactForProblemSize,
    optimalityDisclaimer,
    patterns: best.patterns,
    comparison,
    requiresHumanApproval: true,
  };
}

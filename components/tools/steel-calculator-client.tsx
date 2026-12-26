"use client";

import React, { useMemo, useState } from "react";
import { Calculator, Info, Scale, CheckCircle2, AlertTriangle } from "lucide-react";
import {
  calcAngleWeight,
  calcChannelWeight,
  calcChequeredPlateWeight,
  calcCircularPipeWeight,
  calcFlatBarWeight,
  calcIBeamWeight,
  calcRhsWeight,
  calcRoundBarWeight,
  calcSheetOrPlateWeight,
  calcShsWeight,
  calcSquareBarWeight,
  calcTmtRebarWeight,
  calcTSectionWeight,
  compareActualVsTheoreticalWeight,
  STEEL_DENSITIES_KG_PER_M3,
  summarizeCutListWithCost,
  type MaterialGradeKey,
  type TheoreticalWeightResult,
} from "@/lib/inventory/steel-calculator";
import { formatPaise, toPaise } from "@/lib/finance/decimal";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { SteelProfileDiagram } from "@/components/tools/steel-profile-diagram";
import { cn } from "@/lib/utils";

type SectionKey =
  | "round_bar"
  | "square_bar"
  | "flat_bar"
  | "angle"
  | "channel"
  | "i_beam"
  | "t_section"
  | "shs"
  | "rhs"
  | "circular_pipe"
  | "tmt_rebar"
  | "sheet_plate"
  | "chequered_plate";

const SECTION_TABS: Array<{ key: SectionKey; label: string; formula: string }> = [
  { key: "round_bar", label: "Round Bar", formula: "π·d²/4 · L · ρ" },
  { key: "square_bar", label: "Square Bar", formula: "s² · L · ρ" },
  { key: "flat_bar", label: "Flat Bar", formula: "w·t · L · ρ" },
  { key: "angle", label: "Angle (L)", formula: "(A+B−t)·t · L · ρ" },
  { key: "channel", label: "Channel", formula: "[h·tw + 2(b−tw)tf] · L · ρ" },
  { key: "i_beam", label: "I-Beam (ISMB)", formula: "[2b·tf + (h−2tf)tw] · L · ρ" },
  { key: "t_section", label: "T-Section", formula: "[b·tf + (h−tf)tw] · L · ρ" },
  { key: "shs", label: "SHS", formula: "[s² − (s−2t)²] · L · ρ" },
  { key: "rhs", label: "RHS", formula: "[wh − (w−2t)(h−2t)] · L · ρ" },
  { key: "circular_pipe", label: "Circular Pipe", formula: "π·(OD−t)·t · L · ρ" },
  { key: "tmt_rebar", label: "TMT Rebar", formula: "d² / 162.2 kg/m" },
  { key: "sheet_plate", label: "Sheet / Plate", formula: "w · L · t · ρ" },
  { key: "chequered_plate", label: "Chequered Plate", formula: "w·L·t·ρ + pattern" },
];

const MATERIAL_OPTIONS: Array<{ label: string; value: MaterialGradeKey }> = [
  { label: `Mild / Carbon Steel (${STEEL_DENSITIES_KG_PER_M3.mild_steel} kg/m³)`, value: "mild_steel" },
  { label: `Galvanized Base Steel (${STEEL_DENSITIES_KG_PER_M3.galvanized_steel} kg/m³)`, value: "galvanized_steel" },
  { label: `Stainless Steel 304 (${STEEL_DENSITIES_KG_PER_M3.stainless_304} kg/m³)`, value: "stainless_304" },
  { label: `Stainless Steel 316 (${STEEL_DENSITIES_KG_PER_M3.stainless_316} kg/m³)`, value: "stainless_316" },
  { label: `Aluminium 6061/6063 (${STEEL_DENSITIES_KG_PER_M3.aluminium} kg/m³)`, value: "aluminium" },
];

export function SteelCalculatorClient() {
  const [section, setSection] = useState<SectionKey>("shs");
  const [material, setMaterial] = useState<MaterialGradeKey>("mild_steel");
  const [customDensity, setCustomDensity] = useState("");
  const [lengthM, setLengthM] = useState("6");
  const [quantity, setQuantity] = useState("1");

  // Dimensional inputs (mm)
  const [d, setD] = useState("20");
  const [side, setSide] = useState("50");
  const [width, setWidth] = useState("80");
  const [height, setHeight] = useState("40");
  const [thickness, setThickness] = useState("2.5");
  const [legA, setLegA] = useState("50");
  const [legB, setLegB] = useState("50");
  const [webH, setWebH] = useState("100");
  const [flangeW, setFlangeW] = useState("50");
  const [webT, setWebT] = useState("4.7");
  const [flangeT, setFlangeT] = useState("7.5");
  const [od, setOd] = useState("48.3");
  const [sheetW, setSheetW] = useState("1250");
  const [sheetL, setSheetL] = useState("2500");

  // Weighbridge comparison
  const [actualWeight, setActualWeight] = useState("");
  const [tolerance, setTolerance] = useState("2.5");
  // Cut-list & cost estimator
  const [cutList, setCutList] = useState<Array<{ id: string; label: string; weightKg: number }>>([]);
  const [wastagePct, setWastagePct] = useState("3");
  const [ratePerKg, setRatePerKg] = useState("64");

  const calculation = useMemo<{ result: TheoreticalWeightResult | null; error: string | null }>(() => {
    try {
      const qty = parseFloat(quantity);
      const len = parseFloat(lengthM);
      const customRho = customDensity.trim() ? parseFloat(customDensity) : undefined;
      const common = { material, customDensityKgPerM3: customRho, quantity: qty };

      switch (section) {
        case "round_bar":
          return { result: calcRoundBarWeight({ diameterMm: parseFloat(d), lengthMeters: len, ...common }), error: null };
        case "square_bar":
          return { result: calcSquareBarWeight({ sideMm: parseFloat(side), lengthMeters: len, ...common }), error: null };
        case "flat_bar":
          return { result: calcFlatBarWeight({ widthMm: parseFloat(width), thicknessMm: parseFloat(thickness), lengthMeters: len, ...common }), error: null };
        case "angle":
          return { result: calcAngleWeight({ legAMm: parseFloat(legA), legBMm: parseFloat(legB), thicknessMm: parseFloat(thickness), lengthMeters: len, ...common }), error: null };
        case "channel":
          return { result: calcChannelWeight({ webHeightMm: parseFloat(webH), flangeWidthMm: parseFloat(flangeW), webThicknessMm: parseFloat(webT), flangeThicknessMm: parseFloat(flangeT), lengthMeters: len, ...common }), error: null };
        case "i_beam":
          return { result: calcIBeamWeight({ heightMm: parseFloat(webH), flangeWidthMm: parseFloat(flangeW), webThicknessMm: parseFloat(webT), flangeThicknessMm: parseFloat(flangeT), lengthMeters: len, ...common }), error: null };
        case "t_section":
          return { result: calcTSectionWeight({ heightMm: parseFloat(webH), flangeWidthMm: parseFloat(flangeW), webThicknessMm: parseFloat(webT), flangeThicknessMm: parseFloat(flangeT), lengthMeters: len, ...common }), error: null };
        case "shs":
          return { result: calcShsWeight({ sideMm: parseFloat(side), thicknessMm: parseFloat(thickness), lengthMeters: len, ...common }), error: null };
        case "rhs":
          return { result: calcRhsWeight({ widthMm: parseFloat(width), heightMm: parseFloat(height), thicknessMm: parseFloat(thickness), lengthMeters: len, ...common }), error: null };
        case "circular_pipe":
          return { result: calcCircularPipeWeight({ outerDiameterMm: parseFloat(od), wallThicknessMm: parseFloat(thickness), lengthMeters: len, ...common }), error: null };
        case "tmt_rebar":
          return { result: calcTmtRebarWeight({ diameterMm: parseFloat(d), lengthMeters: len, ...common }), error: null };
        case "sheet_plate":
          return { result: calcSheetOrPlateWeight({ widthMm: parseFloat(sheetW), lengthMm: parseFloat(sheetL), thicknessMm: parseFloat(thickness), ...common }), error: null };
        case "chequered_plate":
          return { result: calcChequeredPlateWeight({ widthMm: parseFloat(sheetW), lengthMm: parseFloat(sheetL), baseThicknessMm: parseFloat(thickness), ...common }), error: null };
      }
    } catch (err) {
      return {
        result: null,
        error: err instanceof Error ? err.message : "Invalid dimensional input.",
      };
    }
  }, [section, material, customDensity, lengthM, quantity, d, side, width, height, thickness, legA, legB, webH, flangeW, webT, flangeT, od, sheetW, sheetL]);

  const cutListSummary = useMemo(() => {
    if (cutList.length === 0) return null;
    try {
      return summarizeCutListWithCost({
        items: cutList,
        wastagePercent: parseFloat(wastagePct) || 0,
        ratePerKgPaise: toPaise(ratePerKg || "0"),
        gstPercent: 18,
      });
    } catch {
      return null;
    }
  }, [cutList, wastagePct, ratePerKg]);

  const variance = useMemo(() => {
    if (!calculation.result || !actualWeight.trim()) return null;
    try {
      return compareActualVsTheoreticalWeight(
        calculation.result.totalTheoreticalWeightKg,
        parseFloat(actualWeight),
        parseFloat(tolerance) || 2.5
      );
    } catch {
      return null;
    }
  }, [calculation.result, actualWeight, tolerance]);

  const activeTab = SECTION_TABS.find((t) => t.key === section)!;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
      {/* Left: Inputs */}
      <div className="lg:col-span-7 bg-white border border-mist-border rounded-sm shadow-elevation-1 overflow-hidden">
        <div className="px-6 py-4 bg-graphite text-white flex items-center justify-between border-b border-steelblue/60">
          <div className="flex items-center gap-2.5">
            <Calculator className="w-4 h-4 text-copper-light" />
            <h2 className="font-heading text-sm font-bold uppercase tracking-wider">
              Section Geometry &amp; Material
            </h2>
          </div>
          <span className="font-mono text-[11px] text-copper-light">{activeTab.formula}</span>
        </div>

        <div className="p-6 space-y-6">
          {/* Section selector tabs */}
          <div className="space-y-2">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-steelblue">
              Steel Section Profile
            </p>
            <div className="grid grid-cols-3 sm:grid-cols-3 gap-2">
              {SECTION_TABS.map((tab) => (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setSection(tab.key)}
                  className={cn(
                    "px-3 py-2 rounded-sm text-xs font-semibold border transition-colors text-left",
                    section === tab.key
                      ? "bg-graphite text-white border-graphite"
                      : "bg-mist-soft text-steelblue border-mist-border hover:border-steelblue hover:text-graphite"
                  )}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          {/* Dynamic technical cross-section schematic */}
          <div key={section} className="sc-fade-in">
            <SteelProfileDiagram
              section={section}
              dimensions={{
                d,
                s: side,
                w: section === "sheet_plate" || section === "chequered_plate" ? sheetW : width,
                h: section === "channel" || section === "i_beam" || section === "t_section" ? webH : height,
                t: thickness,
                A: legA,
                B: legB,
                b: flangeW,
                tw: webT,
                tf: flangeT,
                od,
                L: sheetL,
              }}
            />
          </div>

          {/* Material */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4 border-t border-mist-border">
            <Select
              label="Material Grade & Density"
              value={material}
              onChange={(e) => setMaterial(e.target.value as MaterialGradeKey)}
              options={MATERIAL_OPTIONS}
            />
            <Input
              label="Custom Density Override (kg/m³)"
              type="number"
              step="1"
              placeholder="Optional (e.g. 7850)"
              value={customDensity}
              onChange={(e) => setCustomDensity(e.target.value)}
            />
          </div>

          {/* Dynamic section inputs */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4 border-t border-mist-border">
            {(section === "round_bar" || section === "tmt_rebar") && (
              <Input label="Diameter d (mm)" type="number" step="0.1" value={d} onChange={(e) => setD(e.target.value)} />
            )}
            {(section === "square_bar" || section === "shs") && (
              <Input label="Outer Side s (mm)" type="number" step="0.1" value={side} onChange={(e) => setSide(e.target.value)} />
            )}
            {(section === "flat_bar" || section === "rhs") && (
              <Input label="Width w (mm)" type="number" step="0.1" value={width} onChange={(e) => setWidth(e.target.value)} />
            )}
            {section === "rhs" && (
              <Input label="Height h (mm)" type="number" step="0.1" value={height} onChange={(e) => setHeight(e.target.value)} />
            )}
            {section === "angle" && (
              <>
                <Input label="Leg A (mm)" type="number" step="0.1" value={legA} onChange={(e) => setLegA(e.target.value)} />
                <Input label="Leg B (mm)" type="number" step="0.1" value={legB} onChange={(e) => setLegB(e.target.value)} />
              </>
            )}
            {(section === "channel" || section === "i_beam" || section === "t_section") && (
              <>
                <Input label="Web Height h (mm)" type="number" step="0.1" value={webH} onChange={(e) => setWebH(e.target.value)} />
                <Input label="Flange Width b (mm)" type="number" step="0.1" value={flangeW} onChange={(e) => setFlangeW(e.target.value)} />
                <Input label="Web Thickness tw (mm)" type="number" step="0.1" value={webT} onChange={(e) => setWebT(e.target.value)} />
                <Input label="Flange Thickness tf (mm)" type="number" step="0.1" value={flangeT} onChange={(e) => setFlangeT(e.target.value)} />
              </>
            )}
            {section === "circular_pipe" && (
              <Input label="Outer Diameter OD (mm)" type="number" step="0.1" value={od} onChange={(e) => setOd(e.target.value)} />
            )}
            {(section === "sheet_plate" || section === "chequered_plate") && (
              <>
                <Input label="Width (mm)" type="number" step="1" value={sheetW} onChange={(e) => setSheetW(e.target.value)} />
                <Input label="Length (mm)" type="number" step="1" value={sheetL} onChange={(e) => setSheetL(e.target.value)} />
              </>
            )}
            {section !== "round_bar" && section !== "tmt_rebar" && section !== "square_bar" && section !== "channel" && section !== "i_beam" && section !== "t_section" && (
              <Input label="Thickness t (mm)" type="number" step="0.1" value={thickness} onChange={(e) => setThickness(e.target.value)} />
            )}
            {section !== "sheet_plate" && section !== "chequered_plate" && (
              <Input label="Length per Piece (m)" type="number" step="0.1" value={lengthM} onChange={(e) => setLengthM(e.target.value)} />
            )}
            <Input label="Quantity (pieces / sheets)" type="number" step="1" min="1" value={quantity} onChange={(e) => setQuantity(e.target.value)} />
          </div>

          {/* Optional Actual vs Theoretical Check */}
          <div className="pt-4 border-t border-mist-border space-y-3">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-steelblue">
              <Scale className="w-3.5 h-3.5 text-copper-dark" />
              <span>Actual Weighbridge Reconciliation (Optional)</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Input
                label="Actual Measured Weight (kg)"
                type="number"
                step="0.01"
                placeholder="e.g. 22.80"
                value={actualWeight}
                onChange={(e) => setActualWeight(e.target.value)}
              />
              <Input
                label="Rolling Tolerance (±%)"
                type="number"
                step="0.5"
                value={tolerance}
                onChange={(e) => setTolerance(e.target.value)}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Right: Results */}
      <div className="lg:col-span-5 space-y-5">
        <div className="bg-graphite text-white border border-steelblue/70 rounded-sm shadow-elevation-2 overflow-hidden">
          <div className="px-6 py-4 border-b border-steelblue/60 flex items-center justify-between">
            <span className="font-mono text-[11px] uppercase tracking-[0.14em] text-slate-300">
              Theoretical Output
            </span>
            <Badge variant="copper" className="bg-copper/20 text-copper-light border-copper/40">
              SI Metric
            </Badge>
          </div>

          <div className="p-6 space-y-6">
            {calculation.error ? (
              <div className="p-4 bg-red-950/60 border border-red-700 rounded-sm text-xs text-red-200 flex items-start gap-2.5">
                <AlertTriangle className="w-4 h-4 flex-shrink-0 mt-0.5 text-red-400" />
                <span>{calculation.error}</span>
              </div>
            ) : calculation.result ? (
              <>
                <div className="pb-5 border-b border-steelblue/50">
                  <p className="font-mono text-[11px] uppercase tracking-wider text-slate-400">
                    Total Theoretical Weight
                  </p>
                  <p className="font-mono text-4xl font-bold text-white tabular-nums mt-1">
                    {calculation.result.totalTheoreticalWeightKg.toLocaleString("en-IN", { minimumFractionDigits: 3 })}
                    <span className="text-lg text-copper-light ml-2">kg</span>
                  </p>
                  <p className="font-mono text-xs text-slate-400 mt-1 tabular-nums">
                    {(calculation.result.totalTheoreticalWeightKg / 1000).toFixed(4)} metric tonnes
                  </p>
                </div>

                <dl className="grid grid-cols-2 gap-4 text-xs">
                  <div>
                    <dt className="font-mono text-[10px] uppercase tracking-wider text-slate-400">Unit Weight</dt>
                    <dd className="font-mono text-base font-bold text-white tabular-nums mt-0.5">
                      {calculation.result.unitWeightKg.toFixed(3)} kg
                    </dd>
                  </div>
                  <div>
                    <dt className="font-mono text-[10px] uppercase tracking-wider text-slate-400">Linear Mass</dt>
                    <dd className="font-mono text-base font-bold text-white tabular-nums mt-0.5">
                      {calculation.result.weightKgPerMeter.toFixed(4)} kg/m
                    </dd>
                  </div>
                  <div>
                    <dt className="font-mono text-[10px] uppercase tracking-wider text-slate-400">Cross-Section Area</dt>
                    <dd className="font-mono text-sm font-semibold text-slate-200 tabular-nums mt-0.5">
                      {calculation.result.crossSectionAreaMm2.toFixed(3)} mm²
                    </dd>
                  </div>
                  <div>
                    <dt className="font-mono text-[10px] uppercase tracking-wider text-slate-400">Density (ρ)</dt>
                    <dd className="font-mono text-sm font-semibold text-slate-200 tabular-nums mt-0.5">
                      {calculation.result.densityKgPerM3.toLocaleString("en-IN")} kg/m³
                    </dd>
                  </div>
                </dl>

                {variance && (
                  <div
                    className={cn(
                      "p-4 rounded-sm border text-xs space-y-1.5",
                      variance.withinTolerance
                        ? "bg-emerald-950/50 border-emerald-700 text-emerald-100"
                        : "bg-amber-950/60 border-amber-600 text-amber-100"
                    )}
                  >
                    <div className="flex items-center justify-between font-semibold">
                      <span className="inline-flex items-center gap-1.5">
                        {variance.withinTolerance ? (
                          <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                        ) : (
                          <AlertTriangle className="w-4 h-4 text-amber-400" />
                        )}
                        {variance.withinTolerance ? "Within Rolling Tolerance" : "Outside Tolerance"}
                      </span>
                      <span className="font-mono tabular-nums">
                        {variance.variancePercent > 0 ? "+" : ""}
                        {variance.variancePercent}%
                      </span>
                    </div>
                    <p className="font-mono text-[11px] opacity-90">
                      Actual Weighbridge {variance.actualWeightKg} kg vs Theoretical {variance.theoreticalWeightKg} kg (Δ{" "}
                      {variance.varianceKg > 0 ? "+" : ""}
                      {variance.varianceKg} kg)
                    </p>
                  </div>
                )}

                <div className="pt-4 border-t border-steelblue/50 space-y-2">
                  <div className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-wider text-slate-400">
                    <Info className="w-3.5 h-3.5" />
                    <span>Assumptions</span>
                  </div>
                  <ul className="space-y-1 text-[11px] text-slate-300 leading-relaxed">
                    {calculation.result.assumptions.map((a) => (
                      <li key={a}>• {a}</li>
                    ))}
                  </ul>
                </div>

                <Button
                  type="button"
                  size="sm"
                  className="w-full"
                  onClick={() => {
                    if (!calculation.result) return;
                    setCutList((prev) => [
                      ...prev,
                      {
                        id: `cut-${Date.now()}`,
                        label: `${activeTab.label} × ${calculation.result!.quantity}`,
                        weightKg: calculation.result!.totalTheoreticalWeightKg,
                      },
                    ]);
                  }}
                >
                  + Add Line to Cut-List &amp; Cost Estimate
                </Button>
              </>
            ) : null}
          </div>
        </div>

        {cutList.length > 0 && (
          <div className="bg-white border border-mist-border rounded-sm p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-heading text-xs font-bold uppercase tracking-wider text-graphite">
                Cut-List Summary ({cutList.length} lines)
              </h3>
              <button
                type="button"
                className="text-[11px] text-red-600 font-semibold"
                onClick={() => setCutList([])}
              >
                Clear
              </button>
            </div>
            <ul className="divide-y divide-mist-border text-xs font-mono">
              {cutList.map((item) => (
                <li key={item.id} className="py-1.5 flex justify-between">
                  <span className="truncate">{item.label}</span>
                  <span>{item.weightKg.toFixed(3)} kg</span>
                </li>
              ))}
            </ul>
            <div className="grid grid-cols-2 gap-3 pt-2 border-t border-mist-border">
              <Input label="Wastage (%)" type="number" step="0.5" value={wastagePct} onChange={(e) => setWastagePct(e.target.value)} />
              <Input label="Steel Rate (₹/kg)" type="number" step="1" value={ratePerKg} onChange={(e) => setRatePerKg(e.target.value)} />
            </div>
            {cutListSummary && (
              <div className="p-3 bg-mist-soft border border-mist-border rounded-sm font-mono text-[11px] space-y-1">
                <div className="flex justify-between"><span>Gross Wt (incl. wastage):</span><strong>{cutListSummary.grossWeightKg.toFixed(3)} kg</strong></div>
                <div className="flex justify-between"><span>Ex-Tax Estimate:</span><strong>₹{formatPaise(cutListSummary.subtotalPaise)}</strong></div>
                <div className="flex justify-between"><span>Total incl. 18% GST:</span><strong className="text-copper-dark">₹{formatPaise(cutListSummary.grandTotalPaise)}</strong></div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

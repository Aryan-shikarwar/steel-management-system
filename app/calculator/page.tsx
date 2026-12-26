import type { Metadata } from "next";
import { SteelCalculatorClient } from "@/components/tools/steel-calculator-client";

export const metadata: Metadata = {
  title: "Steel Weight Calculator",
  description:
    "SI-unit Theoretical Weight calculator for round bars, square bars, flats, angles, channels, SHS, RHS, circular pipes, beams, rebar, and plates with Actual Weighbridge Weight comparison.",
};

export default function CalculatorPage() {
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-16 space-y-8">
      <div className="space-y-2 border-b border-concrete pb-6">
        <p className="font-mono text-[11px] font-medium uppercase tracking-[0.14em] text-oxide-text">
          Engineering Tool · SI Metric
        </p>
        <h1 className="font-heading text-3xl sm:text-4xl font-bold text-ink">
          Steel Weight Calculator
        </h1>
        <p className="text-sm text-muted max-w-2xl leading-relaxed">
          Select a section profile, confirm the Material Grade density, and enter cross-section dimensions in millimetres. Compare the resulting Theoretical Weight against an Actual Weighbridge Weight before inward receipt or Dispatch.
        </p>
      </div>

      <SteelCalculatorClient />
    </div>
  );
}

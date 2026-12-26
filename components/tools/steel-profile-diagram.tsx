import React from "react";

export type SteelDiagramSection =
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

const INK = "#14213D";
const STEEL_FILL = "#EBF0F7";
const FOREST = "#2B4C7E";
const OXIDE = "#9A5B00";
const GUIDE = "#64748B";

/**
 * Clean vector cross-section diagrams with dimensional notation for the calculator.
 * Intentionally used for engineering reference only — never as substitutes for product photography.
 */
export function SteelProfileDiagram({
  section,
  dimensions,
}: {
  section: SteelDiagramSection;
  dimensions?: Record<string, string>;
}) {
  const lbl = (key: string, fallback: string) =>
    dimensions?.[key] ? `${fallback} = ${dimensions[key]}` : fallback;

  return (
    <figure className="border border-concrete bg-paper p-3 rounded-sm">
      <svg
        viewBox="0 0 260 150"
        role="img"
        aria-label={`Technical cross-section diagram for ${section.replace(/_/g, " ")}`}
        className="w-full h-36 block"
        fontFamily="var(--font-ibm-plex-mono), monospace"
        fontSize="10"
      >
        {/* Subtle blueprint axes */}
        <line x1="12" y1="75" x2="248" y2="75" stroke="#E2DDD3" strokeWidth="1" strokeDasharray="3 3" />
        <line x1="130" y1="10" x2="130" y2="140" stroke="#E2DDD3" strokeWidth="1" strokeDasharray="3 3" />

        {section === "round_bar" && (
          <g>
            <circle cx="130" cy="75" r="38" fill={STEEL_FILL} stroke={INK} strokeWidth="2" />
            <line x1="92" y1="26" x2="168" y2="26" stroke={OXIDE} strokeWidth="1.2" />
            <line x1="92" y1="22" x2="92" y2="70" stroke={GUIDE} strokeWidth="0.8" strokeDasharray="2 2" />
            <line x1="168" y1="22" x2="168" y2="70" stroke={GUIDE} strokeWidth="0.8" strokeDasharray="2 2" />
            <text x="130" y="20" textAnchor="middle" fill={OXIDE} fontWeight="600">{lbl("d", "d (mm)")}</text>
          </g>
        )}

        {section === "tmt_rebar" && (
          <g>
            <circle cx="130" cy="75" r="34" fill={STEEL_FILL} stroke={INK} strokeWidth="2" />
            <circle cx="130" cy="75" r="39" fill="none" stroke={FOREST} strokeWidth="2" strokeDasharray="5 4" />
            <line x1="96" y1="24" x2="164" y2="24" stroke={OXIDE} strokeWidth="1.2" />
            <text x="130" y="18" textAnchor="middle" fill={OXIDE} fontWeight="600">{lbl("d", "d (mm)")}</text>
            <text x="130" y="136" textAnchor="middle" fill={GUIDE} fontSize="9">IS 1786 nominal ribbed bar</text>
          </g>
        )}

        {section === "square_bar" && (
          <g>
            <rect x="92" y="37" width="76" height="76" fill={STEEL_FILL} stroke={INK} strokeWidth="2" />
            <line x1="92" y1="24" x2="168" y2="24" stroke={OXIDE} strokeWidth="1.2" />
            <text x="130" y="18" textAnchor="middle" fill={OXIDE} fontWeight="600">{lbl("s", "s (mm)")}</text>
            <line x1="184" y1="37" x2="184" y2="113" stroke={OXIDE} strokeWidth="1.2" />
            <text x="191" y="79" fill={OXIDE} fontWeight="600">{lbl("s", "s")}</text>
          </g>
        )}

        {section === "flat_bar" && (
          <g>
            <rect x="55" y="61" width="150" height="28" fill={STEEL_FILL} stroke={INK} strokeWidth="2" />
            <line x1="55" y1="45" x2="205" y2="45" stroke={OXIDE} strokeWidth="1.2" />
            <text x="130" y="39" textAnchor="middle" fill={OXIDE} fontWeight="600">{lbl("w", "w (mm)")}</text>
            <line x1="218" y1="61" x2="218" y2="89" stroke={OXIDE} strokeWidth="1.2" />
            <text x="224" y="79" fill={OXIDE} fontWeight="600">{lbl("t", "t")}</text>
          </g>
        )}

        {section === "angle" && (
          <g>
            <path d="M85,28 H103 V97 H175 V115 H85 Z" fill={STEEL_FILL} stroke={INK} strokeWidth="2" />
            <line x1="68" y1="28" x2="68" y2="115" stroke={OXIDE} strokeWidth="1.2" />
            <text x="62" y="74" textAnchor="end" fill={OXIDE} fontWeight="600">{lbl("A", "A")}</text>
            <line x1="85" y1="130" x2="175" y2="130" stroke={OXIDE} strokeWidth="1.2" />
            <text x="130" y="142" textAnchor="middle" fill={OXIDE} fontWeight="600">{lbl("B", "B")}</text>
            <text x="111" y="54" fill={FOREST} fontWeight="600">{lbl("t", "t")}</text>
          </g>
        )}

        {section === "channel" && (
          <g>
            <path d="M90,26 H165 V42 H106 V108 H165 V124 H90 Z" fill={STEEL_FILL} stroke={INK} strokeWidth="2" />
            <line x1="72" y1="26" x2="72" y2="124" stroke={OXIDE} strokeWidth="1.2" />
            <text x="66" y="78" textAnchor="end" fill={OXIDE} fontWeight="600">{lbl("h", "h")}</text>
            <line x1="90" y1="16" x2="165" y2="16" stroke={OXIDE} strokeWidth="1.2" />
            <text x="128" y="12" textAnchor="middle" fill={OXIDE} fontWeight="600">{lbl("b", "b")}</text>
            <text x="172" y="37" fill={FOREST} fontWeight="600">{lbl("tf", "tf")}</text>
            <text x="114" y="79" fill={FOREST} fontWeight="600">{lbl("tw", "tw")}</text>
          </g>
        )}

        {section === "i_beam" && (
          <g>
            <path d="M82,25 H178 V41 H139 V109 H178 V125 H82 V109 H121 V41 H82 Z" fill={STEEL_FILL} stroke={INK} strokeWidth="2" />
            <line x1="65" y1="25" x2="65" y2="125" stroke={OXIDE} strokeWidth="1.2" />
            <text x="59" y="78" textAnchor="end" fill={OXIDE} fontWeight="600">{lbl("h", "h")}</text>
            <line x1="82" y1="15" x2="178" y2="15" stroke={OXIDE} strokeWidth="1.2" />
            <text x="130" y="11" textAnchor="middle" fill={OXIDE} fontWeight="600">{lbl("b", "b")}</text>
            <text x="184" y="37" fill={FOREST} fontWeight="600">{lbl("tf", "tf")}</text>
            <text x="145" y="79" fill={FOREST} fontWeight="600">{lbl("tw", "tw")}</text>
          </g>
        )}

        {section === "t_section" && (
          <g>
            <path d="M76,32 H184 V50 H139 V120 H121 V50 H76 Z" fill={STEEL_FILL} stroke={INK} strokeWidth="2" />
            <line x1="76" y1="20" x2="184" y2="20" stroke={OXIDE} strokeWidth="1.2" />
            <text x="130" y="15" textAnchor="middle" fill={OXIDE} fontWeight="600">{lbl("b", "b")}</text>
            <line x1="60" y1="32" x2="60" y2="120" stroke={OXIDE} strokeWidth="1.2" />
            <text x="54" y="79" textAnchor="end" fill={OXIDE} fontWeight="600">{lbl("h", "h")}</text>
            <text x="145" y="92" fill={FOREST} fontWeight="600">{lbl("tw", "tw")}</text>
          </g>
        )}

        {section === "shs" && (
          <g>
            <rect x="90" y="35" width="80" height="80" fill={STEEL_FILL} stroke={INK} strokeWidth="2" />
            <rect x="102" y="47" width="56" height="56" fill="#FFFFFF" stroke={INK} strokeWidth="1.5" />
            <line x1="90" y1="22" x2="170" y2="22" stroke={OXIDE} strokeWidth="1.2" />
            <text x="130" y="16" textAnchor="middle" fill={OXIDE} fontWeight="600">{lbl("s", "s (mm)")}</text>
            <text x="178" y="78" fill={FOREST} fontWeight="600">{lbl("t", "t")}</text>
          </g>
        )}

        {section === "rhs" && (
          <g>
            <rect x="65" y="42" width="130" height="66" fill={STEEL_FILL} stroke={INK} strokeWidth="2" />
            <rect x="76" y="53" width="108" height="44" fill="#FFFFFF" stroke={INK} strokeWidth="1.5" />
            <line x1="65" y1="28" x2="195" y2="28" stroke={OXIDE} strokeWidth="1.2" />
            <text x="130" y="22" textAnchor="middle" fill={OXIDE} fontWeight="600">{lbl("w", "w (mm)")}</text>
            <line x1="50" y1="42" x2="50" y2="108" stroke={OXIDE} strokeWidth="1.2" />
            <text x="44" y="79" textAnchor="end" fill={OXIDE} fontWeight="600">{lbl("h", "h")}</text>
            <text x="202" y="79" fill={FOREST} fontWeight="600">{lbl("t", "t")}</text>
          </g>
        )}

        {section === "circular_pipe" && (
          <g>
            <circle cx="130" cy="75" r="42" fill={STEEL_FILL} stroke={INK} strokeWidth="2" />
            <circle cx="130" cy="75" r="31" fill="#FFFFFF" stroke={INK} strokeWidth="1.5" />
            <line x1="88" y1="22" x2="172" y2="22" stroke={OXIDE} strokeWidth="1.2" />
            <text x="130" y="16" textAnchor="middle" fill={OXIDE} fontWeight="600">{lbl("od", "OD (mm)")}</text>
            <line x1="161" y1="75" x2="172" y2="75" stroke={FOREST} strokeWidth="2" />
            <text x="178" y="79" fill={FOREST} fontWeight="600">{lbl("t", "t")}</text>
          </g>
        )}

        {(section === "sheet_plate" || section === "chequered_plate") && (
          <g>
            <polygon points="52,88 188,88 214,62 78,62" fill={STEEL_FILL} stroke={INK} strokeWidth="1.8" />
            <polygon points="52,88 188,88 188,100 52,100" fill="#CFD5CE" stroke={INK} strokeWidth="1.8" />
            <polygon points="188,88 214,62 214,74 188,100" fill="#BDC4BC" stroke={INK} strokeWidth="1.8" />
            {section === "chequered_plate" && (
              <g stroke={FOREST} strokeWidth="1.4" opacity="0.8">
                <line x1="92" y1="75" x2="104" y2="70" />
                <line x1="126" y1="75" x2="138" y2="70" />
                <line x1="160" y1="75" x2="172" y2="70" />
                <line x1="112" y1="82" x2="122" y2="78" />
                <line x1="146" y1="82" x2="156" y2="78" />
              </g>
            )}
            <line x1="52" y1="116" x2="188" y2="116" stroke={OXIDE} strokeWidth="1.2" />
            <text x="120" y="129" textAnchor="middle" fill={OXIDE} fontWeight="600">{lbl("w", "w (mm)")}</text>
            <text x="206" y="100" fill={FOREST} fontWeight="600">{lbl("t", "t")}</text>
            <text x="150" y="53" textAnchor="middle" fill={OXIDE} fontWeight="600">{lbl("L", "L (mm)")}</text>
          </g>
        )}
      </svg>
      <figcaption className="mt-1.5 pt-1.5 border-t border-concrete/70 font-mono text-[10px] uppercase tracking-[0.06em] text-muted flex justify-between">
        <span>Cross-section schematic (not to scale)</span>
        <span>SI · mm</span>
      </figcaption>
    </figure>
  );
}

import React from "react";
import Link from "next/link";
import { ArrowUpRight, Calculator, ClipboardList, Layers, LayoutDashboard } from "lucide-react";

const TOOLS = [
  {
    title: "Steel weight calculator",
    href: "/calculator",
    icon: Calculator,
    description: "Calculate theoretical weights across 13 profiles, build multi-line cut-lists, estimate GST material costs, and reconcile weighbridge readings.",
    cta: "Launch calculator",
  },
  {
    title: "BOQ builder",
    href: "/boq",
    icon: ClipboardList,
    description: "Assemble structured multi-line steel Bills of Quantities with grades, sections, and units, then export clean CSV schedules.",
    cta: "Open BOQ builder",
  },
  {
    title: "Product catalogue",
    href: "/products",
    icon: Layers,
    description: "Inspect demonstration IS-code product specifications across 10 steel categories with section sizes and unit-basis metadata.",
    cta: "Browse catalogue",
  },
  {
    title: "Demo workspace",
    href: "/demo",
    icon: LayoutDashboard,
    description: "Walk through the isolated 10-step guided demo covering inventory, procurement, quoting, invoicing, payments, dispatch, and RBAC.",
    cta: "Launch guided demo",
  },
];

export function InteractiveTools() {
  return (
    <section className="py-20 lg:py-24 surface-industrial-light border-b border-silver">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="space-y-2">
            <p className="text-sm font-medium text-copper-dark">Interactive tools</p>
            <h2 className="font-heading text-display-md font-normal text-gunmetal">
              Try the engineering &amp; ERP <em className="italic">modules directly.</em>
            </h2>
          </div>
          <div className="flex gap-5 text-sm font-medium">
            <Link href="/track" className="text-steel hover:text-copper-dark border-b border-steel/40 hover:border-copper-dark transition-colors">
              Public tracker
            </Link>
            <Link href="/portal/login" prefetch={false} className="text-steel hover:text-copper-dark border-b border-steel/40 hover:border-copper-dark transition-colors">
              Customer portal
            </Link>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {TOOLS.map((tool) => {
            const Icon = tool.icon;
            return (
              <Link
                key={tool.href}
                href={tool.href}
                className="group rounded-2xl bg-mist hover:bg-white border border-silver hover:border-steel/40 p-6 flex flex-col justify-between gap-6 shadow-elevation-1 hover:shadow-elevation-2 transition-all duration-[180ms]"
              >
                <div className="space-y-3">
                  <div className="w-10 h-10 rounded-xl bg-white border border-silver flex items-center justify-center group-hover:bg-steel-soft group-hover:border-steel/30 transition-colors">
                    <Icon className="w-4 h-4 text-steel stroke-[1.75]" />
                  </div>
                  <h3 className="font-heading text-editorial-sm font-medium text-gunmetal group-hover:text-steel transition-colors">
                    {tool.title}
                  </h3>
                  <p className="text-sm text-ink-muted leading-relaxed">{tool.description}</p>
                </div>
                <span className="inline-flex items-center gap-1.5 text-sm font-medium text-steel group-hover:text-copper-dark pt-3 border-t border-silver-light transition-colors">
                  <span>{tool.cta}</span>
                  <ArrowUpRight className="w-4 h-4" />
                </span>
              </Link>
            );
          })}
        </div>
      </div>
    </section>
  );
}

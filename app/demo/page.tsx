"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowRight, CheckCircle2, Lock, ShieldCheck, XCircle } from "lucide-react";
import {
  DEMO_AUDIT_LOGS,
  DEMO_BATCHES,
  DEMO_CUSTOMERS,
  DEMO_DISPATCHES,
  DEMO_INVOICES,
  DEMO_MOVEMENTS,
  DEMO_PAYMENTS,
  DEMO_PRODUCTS,
  DEMO_PURCHASES,
  DEMO_QUOTATIONS,
  DEMO_WAREHOUSES,
  GUIDED_TOUR_STEPS,
  RECRUITER_ARCHITECTURE,
} from "@/lib/demo/dataset";
import { CANONICAL_ROLE_PERMISSIONS } from "@/lib/auth/roles";
import type { CanonicalUserRoleType } from "@/types/database.types";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

const ROLE_KEYS: CanonicalUserRoleType[] = [
  "owner",
  "manager",
  "accountant",
  "inventory_manager",
  "sales_executive",
  "warehouse_staff",
  "auditor",
];

export default function GuidedDemoPage() {
  const [stepIdx, setStepIdx] = useState(0);
  const [selectedRole, setSelectedRole] = useState<CanonicalUserRoleType>("manager");

  const step = GUIDED_TOUR_STEPS[stepIdx];
  const roleDef = CANONICAL_ROLE_PERMISSIONS[selectedRole];

  const totalInventoryValue = DEMO_PRODUCTS.reduce((s, p) => s + p.stock * p.unitCost, 0);
  const totalOutstanding = DEMO_INVOICES.reduce((s, i) => s + i.balance, 0);
  const totalPhysical = DEMO_WAREHOUSES.reduce((s, w) => s + w.physicalUnits, 0);
  const totalAvailable = DEMO_WAREHOUSES.reduce((s, w) => s + w.availableUnits, 0);

  const renderStepContent = () => {
    switch (step.id) {
      case 1:
        return (
          <div className="overflow-x-auto">
            <table className="w-full text-xs font-mono border border-mineral-border border-collapse">
              <thead className="bg-mineral-deep text-left text-[10px] uppercase text-slag">
                <tr><th className="p-2.5 border border-mineral-border">SKU</th><th className="p-2.5 border border-mineral-border">Product</th><th className="p-2.5 border border-mineral-border">Grade</th><th className="p-2.5 border border-mineral-border text-right">Stock</th><th className="p-2.5 border border-mineral-border text-right">Indicative Rate</th></tr>
              </thead>
              <tbody>
                {DEMO_PRODUCTS.map((p) => (
                  <tr key={p.sku}>
                    <td className="p-2.5 border border-mineral-border font-semibold">{p.sku}</td>
                    <td className="p-2.5 border border-mineral-border font-sans">{p.name}</td>
                    <td className="p-2.5 border border-mineral-border text-slag">{p.grade}</td>
                    <td className="p-2.5 border border-mineral-border text-right">{p.stock} {p.unit}</td>
                    <td className="p-2.5 border border-mineral-border text-right">₹{p.unitPrice.toLocaleString("en-IN")}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        );
      case 2:
        return (
          <div className="space-y-2 font-mono text-xs">
            {DEMO_PURCHASES.map((po) => (
              <div key={po.ref} className="p-3 border border-mineral-border bg-mineral flex flex-wrap justify-between gap-2">
                <span><strong>{po.ref}</strong> · {po.supplier} · {po.item}</span>
                <span className="flex items-center gap-2">₹{po.amount.toLocaleString("en-IN")} <Badge variant={po.status === "received" ? "success" : "warning"}>{po.status}</Badge></span>
              </div>
            ))}
          </div>
        );
      case 3:
        return (
          <div className="space-y-2 font-mono text-xs">
            {DEMO_MOVEMENTS.map((m) => (
              <div key={m.ref} className="p-3 border border-mineral-border bg-mineral flex flex-wrap justify-between gap-2">
                <span><strong>{m.ref}</strong> · {m.sku} · {m.yard}</span>
                <span className="text-pine font-semibold">{m.type}: {m.qty}</span>
              </div>
            ))}
          </div>
        );
      case 4:
      case 5:
        return (
          <div className="space-y-2 font-mono text-xs">
            {DEMO_QUOTATIONS.map((q) => (
              <div key={q.ref} className="p-3 border border-mineral-border bg-mineral flex flex-wrap justify-between gap-2 items-center">
                <span><strong>{q.ref}</strong> · {q.customer} · ₹{q.subtotal.toLocaleString("en-IN")} (disc {q.discountPct}%)</span>
                <Badge variant={q.status === "approved" ? "success" : "warning"}>{q.approver}</Badge>
              </div>
            ))}
          </div>
        );
      case 6:
        return (
          <div className="space-y-2 font-mono text-xs">
            {DEMO_INVOICES.map((i) => (
              <div key={i.ref} className="p-3 border border-mineral-border bg-mineral flex flex-wrap justify-between gap-2 items-center">
                <span><strong>{i.ref}</strong> · Taxable ₹{i.taxable.toLocaleString("en-IN")} + GST ₹{i.gst18.toLocaleString("en-IN")} = <strong>₹{i.total.toLocaleString("en-IN")}</strong></span>
                <Badge variant={i.status === "partially_paid" ? "warning" : "default"}>{i.status}</Badge>
              </div>
            ))}
          </div>
        );
      case 7:
        return (
          <div className="space-y-2 font-mono text-xs">
            {DEMO_PAYMENTS.map((p) => (
              <div key={p.ref} className="p-3 border border-mineral-border bg-mineral flex flex-wrap justify-between gap-2">
                <span><strong>{p.ref}</strong> → {p.invoice} ({p.mode} · {p.utr})</span>
                <strong className="text-pine">₹{p.amount.toLocaleString("en-IN")}</strong>
              </div>
            ))}
            <p className="text-[11px] text-slag font-sans">Remaining across fictional customers: ₹{totalOutstanding.toLocaleString("en-IN")}</p>
          </div>
        );
      case 8:
        return (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 font-mono text-xs">
            {DEMO_WAREHOUSES.map((w) => (
              <div key={w.code} className="p-3 border border-mineral-border bg-mineral space-y-1">
                <p className="font-semibold text-basalt">{w.code}</p>
                <p className="font-sans text-[11px] text-slag">{w.name}</p>
                <p>{w.availableUnits} avail / {w.physicalUnits} phys units</p>
              </div>
            ))}
          </div>
        );
      case 9:
        return (
          <div className="space-y-2 font-mono text-xs">
            {DEMO_DISPATCHES.map((d) => (
              <div key={d.ref} className="p-3 border border-mineral-border bg-mineral flex flex-wrap justify-between gap-2 items-center">
                <span><strong>{d.ref}</strong> · {d.vehicle} · {d.loadedKg.toLocaleString("en-IN")} kg · <span className="text-oxide-dark">{d.tracking}</span></span>
                <Badge variant="default">{d.state}</Badge>
              </div>
            ))}
            <div className="pt-2 text-[11px] font-sans text-slag">
              Linked Heat Batches: {DEMO_BATCHES.map((b) => `${b.heatNumber} (${b.mtcStatus})`).join(" · ")}
            </div>
          </div>
        );
      default:
        return (
          <div className="space-y-2 font-mono text-[11px]">
            {DEMO_AUDIT_LOGS.map((a, i) => (
              <div key={i} className="p-3 border border-mineral-border bg-mineral space-y-0.5">
                <div className="flex flex-wrap justify-between gap-2">
                  <strong className="text-basalt">{a.action}</strong>
                  <span className="text-slag">{a.ts}</span>
                </div>
                <p className="text-slag">{a.actor} → {a.resource} · <span className="text-oxide-dark">{a.meta}</span></p>
              </div>
            ))}
          </div>
        );
    }
  };

  const permChecks = [
    { label: "Record Stock Movement", allowed: roleDef.canRecordStockMovement },
    { label: "Override Negative Stock", allowed: roleDef.canOverrideNegativeStock },
    { label: "Approve Discounts", allowed: roleDef.canApproveDiscount },
    { label: "Create Tax Invoice", allowed: roleDef.canCreateInvoice },
    { label: "Record Payment", allowed: roleDef.canRecordPayment },
    { label: "Manage Users & Roles", allowed: roleDef.canManageUsers },
    { label: "View Audit Logs", allowed: roleDef.canViewAuditLogs },
    { label: "Manage Backups", allowed: roleDef.canManageBackups },
  ];

  return (
    <div className="bg-mineral min-h-screen py-10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
        {/* Strict Isolation Banner */}
        <div className="bg-basalt text-mineral border border-basalt-700 px-5 py-3 flex flex-wrap items-center justify-between gap-3 font-mono text-[11px]">
          <span className="inline-flex items-center gap-2">
            <Lock className="w-3.5 h-3.5 text-oxide-light" />
            <span>ISOLATED READ-ONLY SANDBOX — Fictional demo data · Zero database writes · No auth bypass</span>
          </span>
          <Link href="/" className="text-oxide-light hover:underline uppercase tracking-wider">
            ← Back to Showcase
          </Link>
        </div>

        {/* Header */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 border-b border-basalt pb-5">
          <div>
            <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-oxide-dark">
              Recruiter &amp; Technical Reviewer Walkthrough
            </p>
            <h1 className="font-heading text-display-lg font-normal text-gunmetal leading-tight mt-1">
              SteelCore ERP — Guided Interactive Demo
            </h1>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link href="/demo/admin"><Button variant="copper" size="sm">Open Admin Panel Demo</Button></Link>
            <Link href="/architecture"><Button variant="outline" size="sm">Architecture Docs</Button></Link>
            <Link href="/calculator"><Button variant="outline" size="sm">Live Weight Calculator</Button></Link>
            <Link href="/products"><Button variant="primary" size="sm">Technical Catalogue</Button></Link>
          </div>
        </div>

        {/* Dynamic Sandbox KPIs */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-px bg-mineral-border border border-mineral-border">
          {[
            { label: "Fictional Stock Value", value: `₹${Math.round(totalInventoryValue).toLocaleString("en-IN")}`, note: `${DEMO_PRODUCTS.length} demo SKUs` },
            { label: "Physical / Available", value: `${totalPhysical} / ${totalAvailable}`, note: `${DEMO_WAREHOUSES.length} demo yards` },
            { label: "Open AR (Demo)", value: `₹${Math.round(totalOutstanding).toLocaleString("en-IN")}`, note: `${DEMO_CUSTOMERS.length} fictional accounts` },
            { label: "Active Dispatches", value: String(DEMO_DISPATCHES.length), note: `${DEMO_BATCHES.length} heat batches` },
          ].map((k) => (
            <div key={k.label} className="bg-mineral-surface p-5">
              <p className="font-mono text-[10px] uppercase tracking-wider text-slag">{k.label}</p>
              <p className="font-mono text-2xl font-semibold text-basalt tabular-nums mt-1">{k.value}</p>
              <p className="text-[11px] text-slag-muted mt-0.5">{k.note}</p>
            </div>
          ))}
        </div>

        {/* 10-Step Guided Product Tour */}
        <section className="bg-mineral-surface border border-basalt">
          <div className="px-5 py-3 bg-mineral-deep border-b border-mineral-border flex flex-wrap items-center justify-between gap-2">
            <span className="font-mono text-[11px] uppercase tracking-wider text-basalt font-semibold">
              Guided Tour · Step {step.id} of {GUIDED_TOUR_STEPS.length} — {step.module}
            </span>
            <div className="flex items-center gap-2">
              <Button size="sm" variant="outline" disabled={stepIdx === 0} onClick={() => setStepIdx((i) => Math.max(0, i - 1))}>
                <ArrowLeft className="w-3.5 h-3.5" /> Prev
              </Button>
              <Button size="sm" variant="primary" disabled={stepIdx === GUIDED_TOUR_STEPS.length - 1} onClick={() => setStepIdx((i) => Math.min(GUIDED_TOUR_STEPS.length - 1, i + 1))}>
                Next <ArrowRight className="w-3.5 h-3.5" />
              </Button>
            </div>
          </div>

          {/* Step selector rail */}
          <div className="flex overflow-x-auto border-b border-mineral-border divide-x divide-mineral-border bg-mineral">
            {GUIDED_TOUR_STEPS.map((s, idx) => (
              <button
                key={s.id}
                type="button"
                onClick={() => setStepIdx(idx)}
                className={`px-3.5 py-2.5 text-[10px] font-mono uppercase tracking-wider whitespace-nowrap transition-colors ${
                  idx === stepIdx ? "bg-pine text-mineral-surface font-semibold" : "text-slag hover:text-basalt"
                }`}
              >
                {String(s.id).padStart(2, "0")} {s.shortLabel}
              </button>
            ))}
          </div>

          <div className="p-6 space-y-5">
            <div className="space-y-1.5">
              <h2 className="font-heading text-2xl font-medium text-gunmetal">
                {String(step.id).padStart(2, "0")} — {step.title}
              </h2>
              <p className="text-sm text-slag leading-relaxed max-w-3xl">{step.explain}</p>
            </div>
            {renderStepContent()}
          </div>
        </section>

        {/* Interactive Read-Only RBAC Matrix Explorer (reads real CANONICAL_ROLE_PERMISSIONS) */}
        <section className="bg-mineral-surface border border-mineral-border p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-mineral-border pb-3">
            <div>
              <h2 className="font-heading text-2xl font-medium text-gunmetal flex items-center gap-2">
                <ShieldCheck className="w-5 h-5 text-pine" /> Live RBAC Permission Explorer
              </h2>
              <p className="text-xs text-slag">Backed directly by <code className="font-mono">lib/auth/roles.ts</code> (read-only simulation — grants zero real access).</p>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {ROLE_KEYS.map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => setSelectedRole(r)}
                  className={`px-2.5 py-1 text-[10px] font-mono uppercase border rounded-sm ${
                    selectedRole === r ? "bg-basalt text-mineral-surface border-basalt" : "bg-mineral text-slag border-mineral-border"
                  }`}
                >
                  {r.replace(/_/g, " ")}
                </button>
              ))}
            </div>
          </div>

          <p className="text-xs text-slag">
            <strong className="text-basalt">{roleDef.name}:</strong> {roleDef.description} (Max Discount Cap: <strong className="font-mono">{roleDef.maxDiscountPercent}%</strong>)
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2 text-xs">
            {permChecks.map((pc) => (
              <div key={pc.label} className="p-3 border border-mineral-border bg-mineral flex items-center justify-between">
                <span className="font-medium text-basalt">{pc.label}</span>
                {pc.allowed ? (
                  <CheckCircle2 className="w-4 h-4 text-pine flex-shrink-0" />
                ) : (
                  <XCircle className="w-4 h-4 text-oxide-dark flex-shrink-0" />
                )}
              </div>
            ))}
          </div>
        </section>

        {/* Recruiter Architecture Deep-Dive */}
        <section className="space-y-4">
          <h2 className="font-heading text-2xl font-medium text-gunmetal border-b border-silver pb-3">
            Technical Architecture Reference
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-px bg-mineral-border border border-mineral-border">
            {RECRUITER_ARCHITECTURE.map((item) => (
              <div key={item.title} className="bg-mineral-surface p-5 space-y-2">
                <h3 className="font-heading text-lg font-medium text-gunmetal">{item.title}</h3>
                <p className="text-xs text-slag leading-relaxed">{item.summary}</p>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}

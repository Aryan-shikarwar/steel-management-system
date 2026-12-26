"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  LayoutDashboard,
  Boxes,
  Package,
  ShoppingBag,
  ArrowLeftRight,
  FileText,
  Users,
  Receipt,
  CreditCard,
  QrCode,
  Truck,
  CheckSquare,
  ShieldCheck,
  History,
  Menu,
  X,
  PanelLeftClose,
  PanelLeftOpen,
  Search,
  Bell,
  Sun,
  Moon,
  RotateCcw,
  ArrowLeft,
  CheckCircle2,
  XCircle,
  Sparkles,
  Info,
} from "lucide-react";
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
  DEMO_SUPPLIERS,
  DEMO_WAREHOUSES,
} from "@/lib/demo/dataset";
import { CANONICAL_ROLE_PERMISSIONS } from "@/lib/auth/roles";
import type { CanonicalUserRoleType } from "@/types/database.types";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";

type ModuleKey =
  | "overview"
  | "products"
  | "inventory"
  | "movements"
  | "purchases"
  | "quotations"
  | "approvals"
  | "customers"
  | "billing"
  | "payments"
  | "traceability"
  | "logistics"
  | "suppliers"
  | "audit"
  | "rbac";

const NAV_GROUPS: Array<{
  label: string;
  items: Array<{ key: ModuleKey; title: string; icon: React.ComponentType<{ className?: string }> }>;
}> = [
  {
    label: "Inventory & Yards",
    items: [
      { key: "overview", title: "Overview", icon: LayoutDashboard },
      { key: "products", title: "Products & SKUs", icon: Boxes },
      { key: "inventory", title: "Inventory & Yards", icon: Package },
      { key: "movements", title: "Stock Movements", icon: ArrowLeftRight },
      { key: "purchases", title: "Purchases (GRN)", icon: ShoppingBag },
      { key: "traceability", title: "Traceability & MTC", icon: QrCode },
      { key: "logistics", title: "Fleet & Dispatch", icon: Truck },
      { key: "suppliers", title: "Suppliers & Mills", icon: Truck },
    ],
  },
  {
    label: "Commercial & Billing",
    items: [
      { key: "quotations", title: "Quotations", icon: FileText },
      { key: "approvals", title: "Approvals Queue", icon: CheckSquare },
      { key: "customers", title: "Customers", icon: Users },
      { key: "billing", title: "Invoices & Billing", icon: Receipt },
      { key: "payments", title: "Payments & AR", icon: CreditCard },
    ],
  },
  {
    label: "Governance & Security",
    items: [
      { key: "audit", title: "Audit History", icon: History },
      { key: "rbac", title: "Role Permissions", icon: ShieldCheck },
    ],
  },
];

const ALL_MODULES = NAV_GROUPS.flatMap((g) => g.items);

const MONTHLY_FLOW = [
  { month: "Jul", inward: 62, outward: 48 },
  { month: "Aug", inward: 74, outward: 59 },
  { month: "Sep", inward: 51, outward: 64 },
  { month: "Oct", inward: 88, outward: 71 },
  { month: "Nov", inward: 79, outward: 66 },
  { month: "Dec", inward: 94, outward: 76 },
];

const DISPATCH_SEQUENCE = ["READY_FOR_LOADING", "LOADED", "DISPATCHED", "DELIVERED"] as const;
const ROLE_KEYS: CanonicalUserRoleType[] = [
  "super_admin",
  "owner",
  "manager",
  "accountant",
  "inventory_manager",
  "sales_executive",
  "warehouse_staff",
  "auditor",
];

function formatINR(value: number): string {
  return `₹${Math.round(value).toLocaleString("en-IN")}`;
}

export default function DemoAdminConsolePage() {
  const [active, setActive] = useState<ModuleKey>("overview");
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const [dark, setDark] = useState(false);
  const [search, setSearch] = useState("");
  const [toast, setToast] = useState<string | null>(null);
  const [selectedRole, setSelectedRole] = useState<CanonicalUserRoleType>("manager");

  // Isolated in-memory fictional state — zero DB reads/writes
  const [products, setProducts] = useState(() => DEMO_PRODUCTS.map((p) => ({ ...p })));
  const [warehouses, setWarehouses] = useState(() => DEMO_WAREHOUSES.map((w) => ({ ...w })));
  const [purchases, setPurchases] = useState(() => DEMO_PURCHASES.map((p) => ({ ...p })));
  const [movements, setMovements] = useState(() => DEMO_MOVEMENTS.map((m) => ({ ...m })));
  const [quotations, setQuotations] = useState(() => DEMO_QUOTATIONS.map((q) => ({ ...q })));
  const [invoices, setInvoices] = useState(() => DEMO_INVOICES.map((i) => ({ ...i })));
  const [payments, setPayments] = useState(() => DEMO_PAYMENTS.map((p) => ({ ...p })));
  const [batches, setBatches] = useState(() => DEMO_BATCHES.map((b) => ({ ...b })));
  const [dispatches, setDispatches] = useState(() => DEMO_DISPATCHES.map((d) => ({ ...d })));
  const [auditLogs, setAuditLogs] = useState(() => DEMO_AUDIT_LOGS.map((a) => ({ ...a })));

  const notify = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast((cur) => (cur === msg ? null : cur)), 3800);
  };

  const logDemoEvent = (action: string, resource: string, meta: string) => {
    const ts = `${new Date().toISOString().slice(0, 16).replace("T", " ")} UTC`;
    setAuditLogs((prev) => [{ ts, actor: "demo.viewer@local", action, resource, meta }, ...prev]);
  };

  const resetDemo = () => {
    setProducts(DEMO_PRODUCTS.map((p) => ({ ...p })));
    setWarehouses(DEMO_WAREHOUSES.map((w) => ({ ...w })));
    setPurchases(DEMO_PURCHASES.map((p) => ({ ...p })));
    setMovements(DEMO_MOVEMENTS.map((m) => ({ ...m })));
    setQuotations(DEMO_QUOTATIONS.map((q) => ({ ...q })));
    setInvoices(DEMO_INVOICES.map((i) => ({ ...i })));
    setPayments(DEMO_PAYMENTS.map((p) => ({ ...p })));
    setBatches(DEMO_BATCHES.map((b) => ({ ...b })));
    setDispatches(DEMO_DISPATCHES.map((d) => ({ ...d })));
    setAuditLogs(DEMO_AUDIT_LOGS.map((a) => ({ ...a })));
    setSearch("");
    notify("Demo workspace reset to initial fictional snapshot.");
  };

  const approveQuotation = (ref: string) => {
    setQuotations((prev) =>
      prev.map((q) =>
        q.ref === ref ? { ...q, status: "approved", approver: "Demo Manager (SoD preview)" } : q
      )
    );
    logDemoEvent("quotation.approved", `quotations/${ref}`, "demo_sandbox=true, sod_check=simulated");
    notify(`Approved ${ref} locally (demo sandbox — no database write).`);
  };

  const receivePurchaseOrder = (ref: string) => {
    setPurchases((prev) => prev.map((p) => (p.ref === ref ? { ...p, status: "received" } : p)));
    setProducts((prev) =>
      prev.map((p) => (p.sku === "DM-SHS-50X50-25" ? { ...p, stock: p.stock + 120 } : p))
    );
    setMovements((prev) => [
      {
        ref: `DM-MOV-${411 + prev.length}`,
        sku: "DM-SHS-50X50-25",
        type: "purchase_receipt",
        qty: "+120 piece",
        yard: "DM-YARD-N",
        note: `Against ${ref} (demo GRN)`,
      },
      ...prev,
    ]);
    logDemoEvent("purchase.received_grn", `purchases/${ref}`, "qty=+120, demo_sandbox=true");
    notify(`Marked ${ref} received & posted +120 pcs to the demo stock ledger.`);
  };

  const recordSamplePayment = (invoiceRef: string) => {
    const target = invoices.find((i) => i.ref === invoiceRef);
    if (!target || target.balance <= 0) return;
    const payAmt = Math.min(25000, target.balance);
    setInvoices((prev) =>
      prev.map((i) => {
        if (i.ref !== invoiceRef) return i;
        const paid = i.paid + payAmt;
        const balance = Math.max(0, i.total - paid);
        return { ...i, paid, balance, status: balance === 0 ? "paid" : "partially_paid" };
      })
    );
    setPayments((prev) => [
      {
        ref: `DM-PAY-2026-0${93 + prev.length}`,
        invoice: invoiceRef,
        mode: "NEFT",
        utr: `DEMO-UTR-${Math.floor(100000 + Math.random() * 899999)}`,
        amount: payAmt,
        date: new Date().toISOString().slice(0, 10),
      },
      ...prev,
    ]);
    logDemoEvent("payment.recorded", `invoices/${invoiceRef}`, `amount=${payAmt}, demo_sandbox=true`);
    notify(`Recorded ${formatINR(payAmt)} demo payment against ${invoiceRef}.`);
  };

  const verifyBatchMtc = (batchCode: string) => {
    setBatches((prev) => prev.map((b) => (b.batchCode === batchCode ? { ...b, mtcStatus: "verified" } : b)));
    logDemoEvent("mtc.verified", `steel_batches/${batchCode}`, "demo_sandbox=true");
    notify(`Marked MTC verified for batch ${batchCode} in demo preview.`);
  };

  const advanceDispatch = (ref: string) => {
    const d = dispatches.find((x) => x.ref === ref);
    if (!d) return;
    const idx = DISPATCH_SEQUENCE.indexOf(d.state as (typeof DISPATCH_SEQUENCE)[number]);
    if (idx < 0 || idx >= DISPATCH_SEQUENCE.length - 1) return;
    const nextState = DISPATCH_SEQUENCE[idx + 1];
    setDispatches((prev) => prev.map((x) => (x.ref === ref ? { ...x, state: nextState } : x)));
    logDemoEvent("dispatch.transition", `dispatches/${ref}`, `${d.state} -> ${nextState}`);
    notify(`Dispatch ${ref} moved to ${nextState} (demo sandbox).`);
  };

  const transferSampleStock = () => {
    setWarehouses((prev) =>
      prev.map((w) => {
        if (w.code === "DM-YARD-N") return { ...w, physicalUnits: Math.max(0, w.physicalUnits - 20), availableUnits: Math.max(0, w.availableUnits - 20) };
        if (w.code === "DM-SHED-B") return { ...w, physicalUnits: w.physicalUnits + 20, availableUnits: w.availableUnits + 20 };
        return w;
      })
    );
    setMovements((prev) => [
      {
        ref: `DM-MOV-${411 + prev.length}`,
        sku: "DM-ANG-50X50X6",
        type: "warehouse_transfer",
        qty: "−20 / +20 piece",
        yard: "DM-YARD-N → DM-SHED-B",
        note: "Demo balanced inter-warehouse transfer",
      },
      ...prev,
    ]);
    logDemoEvent("stock.transferred", "warehouses/DM-YARD-N->DM-SHED-B", "qty=20, conserved=true");
    notify("Transferred 20 pcs from North Main Yard to Bay B Shed in demo memory.");
  };

  const totalValue = useMemo(() => products.reduce((s, p) => s + p.stock * p.unitCost, 0), [products]);
  const totalPhysical = useMemo(() => warehouses.reduce((s, w) => s + w.physicalUnits, 0), [warehouses]);
  const totalAvailable = useMemo(() => warehouses.reduce((s, w) => s + w.availableUnits, 0), [warehouses]);
  const totalOutstanding = useMemo(() => invoices.reduce((s, i) => s + i.balance, 0), [invoices]);
  const pendingApprovals = useMemo(() => quotations.filter((q) => q.status === "pending_approval").length, [quotations]);
  const pendingMtcs = useMemo(() => batches.filter((b) => b.mtcStatus === "pending").length, [batches]);
  const lowStockCount = useMemo(() => products.filter((p) => p.stock < 90).length, [products]);
  const qLower = search.trim().toLowerCase();

  const currentModule = ALL_MODULES.find((m) => m.key === active) || ALL_MODULES[0];
  const currentGroup = NAV_GROUPS.find((g) => g.items.some((i) => i.key === active));
  const roleDef = CANONICAL_ROLE_PERMISSIONS[selectedRole];

  return (
    <div className={cn(dark && "dark")}>
      <div className="min-h-screen bg-[#F3F6FA] dark:bg-[#0F172A] text-[#1E293B] dark:text-[#F1F5F9] flex flex-col md:flex-row font-sans">
        {sidebarOpen && (
          <div
            className="fixed inset-0 z-40 bg-slate-900/35 backdrop-blur-[2px] md:hidden"
            onClick={() => setSidebarOpen(false)}
            aria-hidden="true"
          />
        )}

        {/* Fresh Light Porcelain Sidebar (soft slate in dark mode) */}
        <aside
          aria-label="Demo ERP navigation sidebar"
          className={cn(
            "fixed inset-y-0 left-0 z-50 bg-white dark:bg-[#1E293B] text-[#475569] dark:text-[#CBD5E1] flex flex-col justify-between border-r border-[#E2E8F0] dark:border-[#334155] transition-all duration-[180ms] md:static md:translate-x-0",
            sidebarOpen ? "translate-x-0" : "-translate-x-full",
            collapsed ? "w-64 md:w-[68px]" : "w-64"
          )}
        >
          <div className="flex flex-col min-h-0 flex-1">
            <div className="h-16 px-4 border-b border-[#E2E8F0] dark:border-[#334155] flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => setActive("overview")}
                className="flex items-center gap-2.5 min-w-0 text-left"
              >
                <div className="w-8 h-8 rounded-lg bg-[#2563EB] text-white font-heading font-semibold flex items-center justify-center text-sm shadow-sm flex-shrink-0">
                  SC
                </div>
                {!collapsed && (
                  <div className="truncate">
                    <p className="font-heading text-xl font-medium text-[#1E293B] dark:text-white leading-none">
                      SteelCore
                    </p>
                    <p className="text-[10px] font-medium text-[#2563EB] dark:text-[#60A5FA] mt-0.5">
                      Interactive Demo
                    </p>
                  </div>
                )}
              </button>
              <button
                type="button"
                onClick={() => setSidebarOpen(false)}
                aria-label="Close demo menu"
                className="md:hidden p-1.5 text-[#64748B] hover:text-[#1E293B] rounded-md"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <nav className="flex-1 overflow-y-auto px-2.5 py-3 space-y-4">
              {NAV_GROUPS.map((group) => (
                <div key={group.label} className="space-y-0.5">
                  {!collapsed && (
                    <p className="px-2.5 pb-1 text-[10px] font-semibold tracking-wider uppercase text-[#64748B] dark:text-[#94A3B8]">
                      {group.label}
                    </p>
                  )}
                  {group.items.map((item) => {
                    const Icon = item.icon;
                    const isActive = active === item.key;
                    const badgeCount =
                      item.key === "approvals"
                        ? pendingApprovals
                        : item.key === "traceability"
                          ? pendingMtcs
                          : 0;
                    return (
                      <button
                        key={item.key}
                        type="button"
                        onClick={() => {
                          setActive(item.key);
                          setSidebarOpen(false);
                        }}
                        title={collapsed ? item.title : undefined}
                        aria-current={isActive ? "page" : undefined}
                        className={cn(
                          "w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg text-[13px] font-medium transition-colors",
                          collapsed && "md:justify-center",
                          isActive
                            ? "bg-[#EFF6FF] dark:bg-[#2563EB]/20 text-[#1D4ED8] dark:text-[#93C5FD]"
                            : "text-[#475569] dark:text-[#CBD5E1] hover:bg-[#F1F5F9] dark:hover:bg-white/[0.06] hover:text-[#1E293B] dark:hover:text-white"
                        )}
                      >
                        <span className="flex items-center gap-2.5 min-w-0">
                          <Icon className={cn("w-4 h-4 flex-shrink-0 stroke-[1.75]", isActive ? "text-[#2563EB] dark:text-[#60A5FA]" : "text-[#64748B] dark:text-[#94A3B8]")} />
                          {!collapsed && <span className="truncate">{item.title}</span>}
                        </span>
                        {!collapsed && badgeCount > 0 && (
                          <span className="px-1.5 py-0.5 rounded-full bg-[#FEF3C7] dark:bg-[#D97706]/30 text-[#B45309] dark:text-[#FCD34D] text-[10px] font-mono font-semibold leading-none">
                            {badgeCount}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              ))}
            </nav>
          </div>

          <div className="p-2.5 border-t border-[#E2E8F0] dark:border-[#334155] space-y-1">
            <button
              type="button"
              onClick={() => setCollapsed((v) => !v)}
              aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
              className={cn(
                "hidden md:flex w-full items-center gap-2 px-2.5 py-2 rounded-lg text-xs font-medium text-[#64748B] dark:text-[#94A3B8] hover:text-[#1E293B] dark:hover:text-white hover:bg-[#F1F5F9] dark:hover:bg-white/[0.06] transition-colors",
                collapsed && "justify-center"
              )}
            >
              {collapsed ? <PanelLeftOpen className="w-4 h-4" /> : <><PanelLeftClose className="w-4 h-4" /><span>Collapse sidebar</span></>}
            </button>
            <Link
              href="/"
              className={cn(
                "flex items-center gap-2 px-2.5 py-2 rounded-lg text-xs font-medium text-[#475569] dark:text-[#CBD5E1] hover:text-[#1E293B] dark:hover:text-white hover:bg-[#F1F5F9] dark:hover:bg-white/[0.06] transition-colors",
                collapsed && "md:justify-center"
              )}
            >
              <ArrowLeft className="w-4 h-4 flex-shrink-0" />
              {!collapsed && <span>Back to website</span>}
            </Link>
          </div>
        </aside>

        {/* Main Workspace */}
        <div className="flex-1 flex flex-col min-w-0">
          {/* Bright Soft Sky-Tint Demo Disclosure Strip */}
          <div className="bg-[#EFF6FF] dark:bg-[#1E3A5F]/55 border-b border-[#BFDBFE] dark:border-[#2563EB]/35 px-4 sm:px-6 py-2 flex flex-wrap items-center justify-between gap-2 text-xs text-[#1E40AF] dark:text-[#BFDBFE]">
            <div className="flex items-center gap-2">
              <Sparkles className="w-3.5 h-3.5 flex-shrink-0 text-[#2563EB] dark:text-[#60A5FA]" />
              <span>
                <strong>Interactive demo mode</strong> — Sample fictional dataset ({products.length} SKUs, {warehouses.length} yards, {invoices.length} invoices) running locally in your browser. Zero real database connection.
              </span>
            </div>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={resetDemo}
                className="inline-flex items-center gap-1 font-medium hover:underline"
              >
                <RotateCcw className="w-3 h-3" /> Reset demo
              </button>
              <Link href="/admin/login" prefetch={false} className="font-semibold hover:underline">
                Staff sign-in →
              </Link>
            </div>
          </div>

          {/* Crisp Frosted Topbar */}
          <header className="sticky top-0 z-30 h-16 bg-white/85 dark:bg-[#1E293B]/85 backdrop-blur-md border-b border-[#E2E8F0] dark:border-[#334155] px-4 sm:px-6 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={() => setSidebarOpen(true)}
                aria-label="Open demo menu"
                className="md:hidden p-2 rounded-lg border border-[#E2E8F0] dark:border-[#334155] text-[#1E293B] dark:text-white"
              >
                <Menu className="w-4 h-4" />
              </button>
              <div className="min-w-0">
                <p className="hidden sm:block text-[11px] font-medium text-[#64748B] dark:text-[#94A3B8]">
                  Demo ERP · {currentGroup?.label}
                </p>
                <h1 className="font-heading text-xl font-medium text-[#1E293B] dark:text-white leading-tight truncate">
                  {currentModule.title}
                </h1>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <div className="hidden lg:flex items-center relative">
                <Search className="w-3.5 h-3.5 text-[#64748B] absolute left-3 pointer-events-none" />
                <input
                  type="search"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Filter SKUs, invoices, quotes..."
                  aria-label="Filter demo tables"
                  className="h-9 pl-8 pr-3 w-60 rounded-full border border-[#E2E8F0] dark:border-[#334155] bg-[#F8FAFC] dark:bg-[#0F172A] text-xs text-[#1E293B] dark:text-white placeholder:text-[#64748B] focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
                />
              </div>

              <button
                type="button"
                onClick={() => setActive(pendingApprovals > 0 ? "approvals" : "traceability")}
                aria-label="Pending demo actions"
                className="relative h-9 w-9 inline-flex items-center justify-center rounded-full border border-[#E2E8F0] dark:border-[#334155] bg-white dark:bg-[#0F172A] text-[#475569] dark:text-[#CBD5E1] hover:border-[#2563EB] hover:text-[#2563EB] transition-colors"
              >
                <Bell className="w-4 h-4" />
                {pendingApprovals + pendingMtcs > 0 && (
                  <span className="absolute -top-0.5 -right-0.5 w-4 h-4 rounded-full bg-[#B45309] text-white text-[9px] font-mono flex items-center justify-center">
                    {pendingApprovals + pendingMtcs}
                  </span>
                )}
              </button>

              <button
                type="button"
                onClick={() => setDark((d) => !d)}
                aria-label={dark ? "Switch to light mode" : "Switch to dark mode"}
                className="h-9 w-9 inline-flex items-center justify-center rounded-full border border-[#E2E8F0] dark:border-[#334155] bg-white dark:bg-[#0F172A] text-[#475569] dark:text-[#CBD5E1] hover:border-[#2563EB] hover:text-[#2563EB] transition-colors"
              >
                {dark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
              </button>

              <span className="hidden sm:inline-flex items-center gap-2 h-9 px-3.5 rounded-full bg-[#EFF6FF] dark:bg-[#2563EB]/20 border border-[#BFDBFE] dark:border-[#2563EB]/40 text-[#1D4ED8] dark:text-[#93C5FD] text-xs font-medium">
                <span className="w-2 h-2 rounded-full bg-[#0D9488]" aria-hidden="true" />
                Client Demo View
              </span>
            </div>
          </header>

          {toast && (
            <div role="status" className="mx-4 sm:mx-6 mt-4 px-4 py-2.5 rounded-xl bg-[#F0FDFA] dark:bg-[#0F766E]/25 border border-[#99F6E4] dark:border-[#14B8A6]/40 text-[#0F766E] dark:text-[#5EEAD4] text-xs flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
              <span>{toast}</span>
            </div>
          )}

          {/* Main Dashboard & Module Views */}
          <main className="flex-1 p-4 sm:p-6 max-w-[1440px] w-full mx-auto space-y-6">
            {active === "overview" && (
              <>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  <div className="rounded-xl bg-white dark:bg-[#1E293B] border border-[#E5EAF0] dark:border-[#334155] border-t-2 border-t-[#2563EB] p-5 shadow-sm">
                    <p className="text-xs font-medium text-[#64748B] dark:text-[#94A3B8]">Inventory valuation</p>
                    <p className="font-mono text-2xl font-medium text-[#1E293B] dark:text-white mt-1.5">{formatINR(totalValue)}</p>
                    <p className="text-xs text-[#475569] dark:text-[#CBD5E1] mt-1">{products.length} active SKUs across 8 categories</p>
                  </div>
                  <div className="rounded-xl bg-white dark:bg-[#1E293B] border border-[#E5EAF0] dark:border-[#334155] border-t-2 border-t-[#0D9488] p-5 shadow-sm">
                    <p className="text-xs font-medium text-[#64748B] dark:text-[#94A3B8]">Physical / available units</p>
                    <p className="font-mono text-2xl font-medium text-[#0F766E] dark:text-[#2DD4BF] mt-1.5">{totalPhysical.toLocaleString("en-IN")} / {totalAvailable.toLocaleString("en-IN")}</p>
                    <p className="text-xs text-[#475569] dark:text-[#CBD5E1] mt-1">{warehouses.length} yards · {totalPhysical - totalAvailable} reserved</p>
                  </div>
                  <div className="rounded-xl bg-white dark:bg-[#1E293B] border border-[#E5EAF0] dark:border-[#334155] border-t-2 border-t-[#D97706] p-5 shadow-sm">
                    <p className="text-xs font-medium text-[#64748B] dark:text-[#94A3B8]">Outstanding receivables</p>
                    <p className="font-mono text-2xl font-medium text-[#B45309] dark:text-[#FBBF24] mt-1.5">{formatINR(totalOutstanding)}</p>
                    <p className="text-xs text-[#475569] dark:text-[#CBD5E1] mt-1">{invoices.filter((i) => i.balance > 0).length} open GST invoices</p>
                  </div>
                  <div className="rounded-xl bg-white dark:bg-[#1E293B] border border-[#E5EAF0] dark:border-[#334155] border-t-2 border-t-[#6366F1] p-5 shadow-sm">
                    <p className="text-xs font-medium text-[#64748B] dark:text-[#94A3B8]">Action queue</p>
                    <p className="font-mono text-2xl font-medium text-[#4338CA] dark:text-[#A5B4FC] mt-1.5">{pendingApprovals + pendingMtcs}</p>
                    <p className="text-xs text-[#475569] dark:text-[#CBD5E1] mt-1">{pendingApprovals} approvals · {pendingMtcs} MTC · {lowStockCount} low stock</p>
                  </div>
                </div>

                {/* Charts Row */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                  <div className="lg:col-span-7 rounded-2xl bg-white dark:bg-[#1E293B] border border-[#E5EAF0] dark:border-[#334155] p-6 shadow-sm space-y-4">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <h2 className="font-heading text-xl font-medium text-[#1E293B] dark:text-white">Inward vs. outward tonnage (illustrative)</h2>
                        <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">Sample 6-month yard movement profile (MT)</p>
                      </div>
                      <div className="flex items-center gap-4 text-xs text-[#475569] dark:text-[#CBD5E1]">
                        <span className="inline-flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-sm bg-[#2563EB]" />Inward</span>
                        <span className="inline-flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-sm bg-[#0D9488]" />Outward</span>
                      </div>
                    </div>
                    <div className="h-52 grid grid-cols-6 gap-3 items-end pt-4 border-b border-[#E5EAF0] dark:border-[#334155] pb-2">
                      {MONTHLY_FLOW.map((row) => (
                        <div key={row.month} className="flex flex-col items-center gap-2 h-full justify-end">
                          <div className="w-full flex items-end justify-center gap-1.5 flex-1">
                            <div
                              className="w-5 sm:w-7 rounded-t-md bg-[#3B82F6] transition-all duration-300"
                              style={{ height: `${row.inward}%` }}
                              title={`Inward: ${row.inward} MT`}
                            />
                            <div
                              className="w-5 sm:w-7 rounded-t-md bg-[#14B8A6] transition-all duration-300"
                              style={{ height: `${row.outward}%` }}
                              title={`Outward: ${row.outward} MT`}
                            />
                          </div>
                          <span className="text-[11px] font-mono text-[#64748B] dark:text-[#94A3B8]">{row.month}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="lg:col-span-5 rounded-2xl bg-white dark:bg-[#1E293B] border border-[#E5EAF0] dark:border-[#334155] p-6 shadow-sm space-y-4">
                    <div className="flex items-center justify-between gap-2">
                      <h2 className="font-heading text-xl font-medium text-[#1E293B] dark:text-white">Warehouse utilization</h2>
                      <button type="button" onClick={transferSampleStock} className="text-xs font-medium text-[#2563EB] dark:text-[#60A5FA] hover:underline">
                        Demo transfer +20
                      </button>
                    </div>
                    <div className="space-y-3.5">
                      {warehouses.map((w, idx) => {
                        const pct = Math.min(100, Math.round((w.physicalUnits / w.capacityMt) * 100));
                        const barColors = ["bg-[#2563EB]", "bg-[#0D9488]", "bg-[#6366F1]", "bg-[#D97706]", "bg-[#0EA5E9]"];
                        return (
                          <div key={w.code} className="space-y-1">
                            <div className="flex justify-between text-xs">
                              <span className="font-medium text-[#1E293B] dark:text-white truncate">{w.name}</span>
                              <span className="font-mono text-[#64748B] dark:text-[#94A3B8] flex-shrink-0">{w.physicalUnits} / {w.capacityMt} ({pct}%)</span>
                            </div>
                            <div className="h-2 rounded-full bg-[#E2E8F0] dark:bg-[#334155] overflow-hidden">
                              <div className={cn("h-full rounded-full transition-all duration-300", barColors[idx % barColors.length])} style={{ width: `${pct}%` }} />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>

                {/* Recent Ledger & Live Demo Actions */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                  <div className="lg:col-span-7 rounded-2xl bg-white dark:bg-[#1E293B] border border-[#E5EAF0] dark:border-[#334155] overflow-hidden shadow-sm">
                    <div className="px-5 py-4 border-b border-[#E5EAF0] dark:border-[#334155] flex items-center justify-between">
                      <h2 className="font-heading text-lg font-medium text-[#1E293B] dark:text-white">Recent stock ledger</h2>
                      <button type="button" onClick={() => setActive("movements")} className="text-xs font-medium text-[#2563EB] dark:text-[#60A5FA] hover:underline">
                        View all ({movements.length}) →
                      </button>
                    </div>
                    <div className="overflow-x-auto">
                      <table className="w-full text-xs">
                        <thead className="bg-[#F8FAFC] dark:bg-[#0F172A] text-[#64748B] dark:text-[#94A3B8] text-left">
                          <tr>
                            <th className="px-4 py-2.5 font-medium">Ref</th>
                            <th className="px-4 py-2.5 font-medium">SKU</th>
                            <th className="px-4 py-2.5 font-medium">Type</th>
                            <th className="px-4 py-2.5 font-medium text-right">Quantity</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#F1F5F9] dark:divide-[#334155]">
                          {movements.slice(0, 6).map((m) => (
                            <tr key={m.ref} className="hover:bg-[#F8FAFC] dark:hover:bg-white/[0.03]">
                              <td className="px-4 py-3 font-mono font-medium">{m.ref}</td>
                              <td className="px-4 py-3 font-mono">{m.sku}</td>
                              <td className="px-4 py-3">
                                <span className={cn(
                                  "inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-medium",
                                  m.type === "purchase_receipt" && "bg-[#F0FDFA] text-[#0F766E] dark:bg-[#0D9488]/20 dark:text-[#5EEAD4]",
                                  m.type === "warehouse_transfer" && "bg-[#EFF6FF] text-[#1D4ED8] dark:bg-[#2563EB]/20 dark:text-[#93C5FD]",
                                  m.type === "sales_deduction" && "bg-[#FFFBEB] text-[#B45309] dark:bg-[#D97706]/20 dark:text-[#FCD34D]",
                                  m.type === "adjustment" && "bg-[#EEF2FF] text-[#4338CA] dark:bg-[#6366F1]/20 dark:text-[#C7D2FE]"
                                )}>
                                  {m.type.replace(/_/g, " ")}
                                </span>
                              </td>
                              <td className="px-4 py-3 text-right font-mono">{m.qty}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>

                  <div className="lg:col-span-5 rounded-2xl bg-white dark:bg-[#1E293B] border border-[#E5EAF0] dark:border-[#334155] p-5 shadow-sm space-y-3">
                    <div className="flex items-center justify-between">
                      <h2 className="font-heading text-lg font-medium text-[#1E293B] dark:text-white">Try live demo actions</h2>
                      <Info className="w-4 h-4 text-[#64748B]" />
                    </div>
                    <div className="space-y-2.5 text-xs">
                      {quotations.filter((q) => q.status === "pending_approval").slice(0, 2).map((q) => (
                        <div key={q.ref} className="p-3 rounded-xl bg-[#FFFBEB] dark:bg-[#78350F]/25 border border-[#FDE68A] dark:border-[#D97706]/40 flex items-center justify-between gap-2">
                          <div>
                            <p className="font-mono font-semibold text-[#1E293B] dark:text-white">{q.ref}</p>
                            <p className="text-[#92400E] dark:text-[#FCD34D]">{q.discountPct}% discount awaiting approval</p>
                          </div>
                          <button type="button" onClick={() => approveQuotation(q.ref)} className="h-8 px-3 rounded-lg bg-[#B45309] hover:bg-[#92400E] text-white font-medium transition-colors">
                            Approve
                          </button>
                        </div>
                      ))}
                      {invoices.filter((i) => i.balance > 0).slice(0, 1).map((i) => (
                        <div key={i.ref} className="p-3 rounded-xl bg-[#EFF6FF] dark:bg-[#1E3A8A]/25 border border-[#BFDBFE] dark:border-[#2563EB]/40 flex items-center justify-between gap-2">
                          <div>
                            <p className="font-mono font-semibold text-[#1E293B] dark:text-white">{i.ref}</p>
                            <p className="text-[#1D4ED8] dark:text-[#93C5FD]">Balance {formatINR(i.balance)}</p>
                          </div>
                          <button type="button" onClick={() => recordSamplePayment(i.ref)} className="h-8 px-3 rounded-lg bg-[#2563EB] hover:bg-[#1D4ED8] text-white font-medium transition-colors">
                            Pay ₹25k
                          </button>
                        </div>
                      ))}
                      {batches.filter((b) => b.mtcStatus === "pending").slice(0, 1).map((b) => (
                        <div key={b.batchCode} className="p-3 rounded-xl bg-[#F0FDFA] dark:bg-[#134E4A]/30 border border-[#99F6E4] dark:border-[#0D9488]/40 flex items-center justify-between gap-2">
                          <div>
                            <p className="font-mono font-semibold text-[#1E293B] dark:text-white">{b.batchCode} · {b.heatNumber}</p>
                            <p className="text-[#0F766E] dark:text-[#5EEAD4]">Mill Test Certificate pending review</p>
                          </div>
                          <button type="button" onClick={() => verifyBatchMtc(b.batchCode)} className="h-8 px-3 rounded-lg bg-[#0F766E] hover:bg-[#115E59] text-white font-medium transition-colors">
                            Verify MTC
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </>
            )}

            {active === "products" && (
              <div className="rounded-2xl bg-white dark:bg-[#1E293B] border border-[#E5EAF0] dark:border-[#334155] overflow-hidden shadow-sm overflow-x-auto">
                <table className="w-full text-xs">
                  <thead className="bg-[#F8FAFC] dark:bg-[#0F172A] text-[#64748B] dark:text-[#94A3B8] text-left">
                    <tr><th className="p-3.5">SKU</th><th className="p-3.5">Product</th><th className="p-3.5">Category</th><th className="p-3.5">Grade</th><th className="p-3.5 text-right">Stock</th><th className="p-3.5 text-right">Cost</th><th className="p-3.5 text-right">Rate</th></tr>
                  </thead>
                  <tbody className="divide-y divide-[#F1F5F9] dark:divide-[#334155]">
                    {products.filter((p) => !qLower || `${p.sku} ${p.name} ${p.grade} ${p.category}`.toLowerCase().includes(qLower)).map((p) => (
                      <tr key={p.sku} className="hover:bg-[#F8FAFC] dark:hover:bg-white/[0.03]">
                        <td className="p-3.5 font-mono font-medium text-[#2563EB] dark:text-[#60A5FA]">{p.sku}</td>
                        <td className="p-3.5 font-medium">{p.name}</td>
                        <td className="p-3.5 text-[#475569] dark:text-[#CBD5E1]">{p.category}</td>
                        <td className="p-3.5 font-mono">{p.grade}</td>
                        <td className="p-3.5 text-right font-mono">{p.stock} {p.unit}</td>
                        <td className="p-3.5 text-right font-mono text-[#64748B] dark:text-[#94A3B8]">{formatINR(p.unitCost)}</td>
                        <td className="p-3.5 text-right font-mono font-medium">{formatINR(p.unitPrice)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {active === "inventory" && (
              <div className="space-y-4">
                <div className="flex justify-end">
                  <button type="button" onClick={transferSampleStock} className="inline-flex items-center gap-2 h-9 px-4 rounded-lg bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-xs font-medium transition-colors">
                    <ArrowLeftRight className="w-3.5 h-3.5" /> Demo transfer 20 pcs (North → Bay B)
                  </button>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {warehouses.map((w) => {
                    const pct = Math.min(100, Math.round((w.physicalUnits / w.capacityMt) * 100));
                    return (
                      <div key={w.code} className="rounded-2xl bg-white dark:bg-[#1E293B] border border-[#E5EAF0] dark:border-[#334155] p-5 shadow-sm space-y-3">
                        <div className="flex justify-between items-center">
                          <p className="font-mono text-xs text-[#2563EB] dark:text-[#60A5FA]">{w.code}</p>
                          <Badge variant="info">{pct}% full</Badge>
                        </div>
                        <h3 className="font-heading text-xl font-medium text-[#1E293B] dark:text-white">{w.name}</h3>
                        <div className="h-2 rounded-full bg-[#E2E8F0] dark:bg-[#334155] overflow-hidden">
                          <div className="h-full rounded-full bg-[#0D9488]" style={{ width: `${pct}%` }} />
                        </div>
                        <div className="grid grid-cols-2 gap-3 text-xs font-mono">
                          <div><span className="text-[#64748B] block">Physical</span><strong>{w.physicalUnits} units</strong></div>
                          <div><span className="text-[#64748B] block">Available</span><strong>{w.availableUnits} units</strong></div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {active === "movements" && (
              <div className="rounded-2xl bg-white dark:bg-[#1E293B] border border-[#E5EAF0] dark:border-[#334155] overflow-hidden shadow-sm overflow-x-auto">
                <table className="w-full text-xs">
                  <thead className="bg-[#F8FAFC] dark:bg-[#0F172A] text-[#64748B] dark:text-[#94A3B8] text-left">
                    <tr><th className="p-3.5">Ref</th><th className="p-3.5">SKU</th><th className="p-3.5">Type</th><th className="p-3.5">Yard</th><th className="p-3.5 text-right">Qty</th><th className="p-3.5">Note</th></tr>
                  </thead>
                  <tbody className="divide-y divide-[#F1F5F9] dark:divide-[#334155]">
                    {movements.map((m) => (
                      <tr key={m.ref} className="hover:bg-[#F8FAFC] dark:hover:bg-white/[0.03]">
                        <td className="p-3.5 font-mono font-medium">{m.ref}</td>
                        <td className="p-3.5 font-mono">{m.sku}</td>
                        <td className="p-3.5"><Badge variant={m.type === "purchase_receipt" ? "success" : m.type === "warehouse_transfer" ? "info" : "warning"}>{m.type}</Badge></td>
                        <td className="p-3.5 font-mono">{m.yard}</td>
                        <td className="p-3.5 text-right font-mono">{m.qty}</td>
                        <td className="p-3.5 text-[#475569] dark:text-[#CBD5E1]">{m.note}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {active === "purchases" && (
              <div className="rounded-2xl bg-white dark:bg-[#1E293B] border border-[#E5EAF0] dark:border-[#334155] overflow-hidden shadow-sm overflow-x-auto">
                <table className="w-full text-xs">
                  <thead className="bg-[#F8FAFC] dark:bg-[#0F172A] text-[#64748B] dark:text-[#94A3B8] text-left">
                    <tr><th className="p-3.5">PO #</th><th className="p-3.5">Supplier</th><th className="p-3.5">Material</th><th className="p-3.5">Date</th><th className="p-3.5 text-right">Amount</th><th className="p-3.5">Status</th><th className="p-3.5 text-right">Action</th></tr>
                  </thead>
                  <tbody className="divide-y divide-[#F1F5F9] dark:divide-[#334155]">
                    {purchases.map((po) => (
                      <tr key={po.ref} className="hover:bg-[#F8FAFC] dark:hover:bg-white/[0.03]">
                        <td className="p-3.5 font-mono font-medium">{po.ref}</td>
                        <td className="p-3.5">{po.supplier}</td>
                        <td className="p-3.5 font-mono">{po.item}</td>
                        <td className="p-3.5 font-mono text-[#64748B]">{po.date}</td>
                        <td className="p-3.5 text-right font-mono">{formatINR(po.amount)}</td>
                        <td className="p-3.5"><Badge variant={po.status === "received" ? "success" : po.status === "in_transit" ? "info" : "warning"}>{po.status}</Badge></td>
                        <td className="p-3.5 text-right">
                          {po.status !== "received" ? (
                            <button type="button" onClick={() => receivePurchaseOrder(po.ref)} className="h-8 px-3 rounded-lg bg-[#2563EB] hover:bg-[#1D4ED8] text-white font-medium">Mark received</button>
                          ) : <span className="text-[#0F766E] dark:text-[#5EEAD4] font-medium">Posted</span>}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {(active === "quotations" || active === "approvals") && (
              <div className="rounded-2xl bg-white dark:bg-[#1E293B] border border-[#E5EAF0] dark:border-[#334155] overflow-hidden shadow-sm overflow-x-auto">
                <table className="w-full text-xs">
                  <thead className="bg-[#F8FAFC] dark:bg-[#0F172A] text-[#64748B] dark:text-[#94A3B8] text-left">
                    <tr><th className="p-3.5">Quote #</th><th className="p-3.5">Customer</th><th className="p-3.5 text-right">Subtotal</th><th className="p-3.5 text-right">Discount</th><th className="p-3.5">Status</th><th className="p-3.5 text-right">Action</th></tr>
                  </thead>
                  <tbody className="divide-y divide-[#F1F5F9] dark:divide-[#334155]">
                    {quotations.filter((q) => active === "quotations" || q.status === "pending_approval").map((q) => (
                      <tr key={q.ref} className="hover:bg-[#F8FAFC] dark:hover:bg-white/[0.03]">
                        <td className="p-3.5 font-mono font-medium">{q.ref}</td>
                        <td className="p-3.5">{q.customer}</td>
                        <td className="p-3.5 text-right font-mono">{formatINR(q.subtotal)}</td>
                        <td className="p-3.5 text-right font-mono">{q.discountPct}%</td>
                        <td className="p-3.5"><Badge variant={q.status === "approved" ? "success" : q.status === "pending_approval" ? "warning" : "info"}>{q.status}</Badge></td>
                        <td className="p-3.5 text-right">
                          {q.status === "pending_approval" ? (
                            <button type="button" onClick={() => approveQuotation(q.ref)} className="h-8 px-3 rounded-lg bg-[#B45309] hover:bg-[#92400E] text-white font-medium">Approve (SoD)</button>
                          ) : <span className="text-[#64748B]">{q.approver}</span>}
                        </td>
                      </tr>
                    ))}
                    {active === "approvals" && quotations.every((q) => q.status !== "pending_approval") && (
                      <tr><td colSpan={6} className="p-8 text-center text-[#64748B]">All demo approval requests have been reviewed.</td></tr>
                    )}
                  </tbody>
                </table>
              </div>
            )}

            {active === "customers" && (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {DEMO_CUSTOMERS.map((c) => {
                  const usedPct = Math.round((c.outstanding / c.creditLimit) * 100);
                  return (
                    <div key={c.code} className="rounded-2xl bg-white dark:bg-[#1E293B] border border-[#E5EAF0] dark:border-[#334155] p-5 shadow-sm space-y-3">
                      <div className="flex justify-between items-start gap-2">
                        <div>
                          <p className="font-mono text-xs text-[#2563EB] dark:text-[#60A5FA]">{c.code}</p>
                          <h3 className="font-heading text-lg font-medium text-[#1E293B] dark:text-white leading-snug">{c.name}</h3>
                          <p className="font-mono text-[11px] text-[#64748B] mt-0.5">GSTIN: {c.gstin}</p>
                        </div>
                        <Badge variant={usedPct >= 80 ? "danger" : usedPct >= 40 ? "warning" : "success"}>{usedPct}%</Badge>
                      </div>
                      <div className="h-2 rounded-full bg-[#E2E8F0] dark:bg-[#334155] overflow-hidden">
                        <div className={cn("h-full rounded-full", usedPct >= 80 ? "bg-[#DC2626]" : usedPct >= 40 ? "bg-[#D97706]" : "bg-[#0D9488]")} style={{ width: `${usedPct}%` }} />
                      </div>
                      <div className="flex justify-between text-xs font-mono">
                        <span>Due: <strong>{formatINR(c.outstanding)}</strong></span>
                        <span className="text-[#64748B]">Limit: {formatINR(c.creditLimit)}</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {active === "billing" && (
              <div className="rounded-2xl bg-white dark:bg-[#1E293B] border border-[#E5EAF0] dark:border-[#334155] overflow-hidden shadow-sm overflow-x-auto">
                <table className="w-full text-xs">
                  <thead className="bg-[#F8FAFC] dark:bg-[#0F172A] text-[#64748B] dark:text-[#94A3B8] text-left">
                    <tr><th className="p-3.5">Invoice #</th><th className="p-3.5">Customer</th><th className="p-3.5 text-right">Taxable</th><th className="p-3.5 text-right">GST 18%</th><th className="p-3.5 text-right">Total</th><th className="p-3.5 text-right">Balance</th><th className="p-3.5">Status</th><th className="p-3.5 text-right">Action</th></tr>
                  </thead>
                  <tbody className="divide-y divide-[#F1F5F9] dark:divide-[#334155]">
                    {invoices.map((i) => (
                      <tr key={i.ref} className="hover:bg-[#F8FAFC] dark:hover:bg-white/[0.03]">
                        <td className="p-3.5 font-mono font-medium">{i.ref}</td>
                        <td className="p-3.5">{i.customer}</td>
                        <td className="p-3.5 text-right font-mono">{formatINR(i.taxable)}</td>
                        <td className="p-3.5 text-right font-mono">{formatINR(i.gst18)}</td>
                        <td className="p-3.5 text-right font-mono font-medium">{formatINR(i.total)}</td>
                        <td className="p-3.5 text-right font-mono text-[#B45309] dark:text-[#FBBF24]">{formatINR(i.balance)}</td>
                        <td className="p-3.5"><Badge variant={i.status === "paid" ? "success" : i.status === "overdue" ? "danger" : i.status === "partially_paid" ? "warning" : "info"}>{i.status}</Badge></td>
                        <td className="p-3.5 text-right">
                          {i.balance > 0 ? (
                            <button type="button" onClick={() => recordSamplePayment(i.ref)} className="h-8 px-3 rounded-lg bg-[#2563EB] hover:bg-[#1D4ED8] text-white font-medium">Pay ₹25k</button>
                          ) : <span className="text-[#0F766E] dark:text-[#5EEAD4] font-medium">Settled</span>}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {active === "payments" && (
              <div className="rounded-2xl bg-white dark:bg-[#1E293B] border border-[#E5EAF0] dark:border-[#334155] overflow-hidden shadow-sm overflow-x-auto">
                <table className="w-full text-xs">
                  <thead className="bg-[#F8FAFC] dark:bg-[#0F172A] text-[#64748B] dark:text-[#94A3B8] text-left">
                    <tr><th className="p-3.5">Payment #</th><th className="p-3.5">Invoice</th><th className="p-3.5">Mode</th><th className="p-3.5">UTR</th><th className="p-3.5">Date</th><th className="p-3.5 text-right">Amount</th></tr>
                  </thead>
                  <tbody className="divide-y divide-[#F1F5F9] dark:divide-[#334155]">
                    {payments.map((p) => (
                      <tr key={p.ref} className="hover:bg-[#F8FAFC] dark:hover:bg-white/[0.03]">
                        <td className="p-3.5 font-mono font-medium">{p.ref}</td>
                        <td className="p-3.5 font-mono">{p.invoice}</td>
                        <td className="p-3.5">{p.mode}</td>
                        <td className="p-3.5 font-mono">{p.utr}</td>
                        <td className="p-3.5 font-mono">{p.date}</td>
                        <td className="p-3.5 text-right font-mono font-semibold text-[#0F766E] dark:text-[#5EEAD4]">{formatINR(p.amount)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {active === "traceability" && (
              <div className="rounded-2xl bg-white dark:bg-[#1E293B] border border-[#E5EAF0] dark:border-[#334155] overflow-hidden shadow-sm overflow-x-auto">
                <table className="w-full text-xs">
                  <thead className="bg-[#F8FAFC] dark:bg-[#0F172A] text-[#64748B] dark:text-[#94A3B8] text-left">
                    <tr><th className="p-3.5">Batch</th><th className="p-3.5">Heat #</th><th className="p-3.5">SKU</th><th className="p-3.5">Mill</th><th className="p-3.5 text-right">Weight (kg)</th><th className="p-3.5">MTC</th><th className="p-3.5 text-right">Action</th></tr>
                  </thead>
                  <tbody className="divide-y divide-[#F1F5F9] dark:divide-[#334155]">
                    {batches.map((b) => (
                      <tr key={b.batchCode} className="hover:bg-[#F8FAFC] dark:hover:bg-white/[0.03]">
                        <td className="p-3.5 font-mono font-medium">{b.batchCode}</td>
                        <td className="p-3.5 font-mono">{b.heatNumber}</td>
                        <td className="p-3.5 font-mono">{b.sku}</td>
                        <td className="p-3.5">{b.mill}</td>
                        <td className="p-3.5 text-right font-mono">{b.weightKg.toFixed(1)}</td>
                        <td className="p-3.5"><Badge variant={b.mtcStatus === "verified" ? "success" : "warning"}>{b.mtcStatus}</Badge></td>
                        <td className="p-3.5 text-right">
                          {b.mtcStatus === "pending" ? (
                            <button type="button" onClick={() => verifyBatchMtc(b.batchCode)} className="h-8 px-3 rounded-lg bg-[#0F766E] hover:bg-[#115E59] text-white font-medium">Verify MTC</button>
                          ) : <span className="text-[#0F766E] dark:text-[#5EEAD4] font-medium">Verified</span>}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {active === "logistics" && (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {dispatches.map((d) => (
                  <div key={d.ref} className="rounded-2xl bg-white dark:bg-[#1E293B] border border-[#E5EAF0] dark:border-[#334155] p-5 shadow-sm space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="font-mono text-xs font-medium text-[#2563EB] dark:text-[#60A5FA]">{d.ref}</p>
                        <p className="text-sm font-medium text-[#1E293B] dark:text-white mt-0.5">{d.destination}</p>
                        <p className="text-xs text-[#64748B]">{d.vehicle} · {d.loadedKg.toLocaleString("en-IN")} kg</p>
                      </div>
                      <Badge variant={d.state === "DELIVERED" ? "success" : d.state === "DISPATCHED" ? "info" : "warning"}>{d.state}</Badge>
                    </div>
                    <div className="flex items-center justify-between pt-2.5 border-t border-[#F1F5F9] dark:border-[#334155] text-xs">
                      <span className="font-mono text-[#64748B]">{d.tracking}</span>
                      {d.state !== "DELIVERED" && (
                        <button type="button" onClick={() => advanceDispatch(d.ref)} className="h-8 px-3 rounded-lg bg-[#2563EB] hover:bg-[#1D4ED8] text-white font-medium">Advance →</button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}

            {active === "suppliers" && (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {DEMO_SUPPLIERS.map((s) => (
                  <div key={s.code} className="rounded-2xl bg-white dark:bg-[#1E293B] border border-[#E5EAF0] dark:border-[#334155] p-5 shadow-sm space-y-2.5">
                    <p className="font-mono text-xs text-[#2563EB] dark:text-[#60A5FA]">{s.code}</p>
                    <h3 className="font-heading text-xl font-medium text-[#1E293B] dark:text-white">{s.name}</h3>
                    <p className="text-xs text-[#475569] dark:text-[#CBD5E1]">Grades: {s.grade} · Lead time: {s.leadDays} days</p>
                    <div className="pt-1 space-y-1">
                      <div className="flex justify-between text-xs font-mono"><span>On-time score</span><span>{s.rating}%</span></div>
                      <div className="h-2 rounded-full bg-[#E2E8F0] dark:bg-[#334155] overflow-hidden">
                        <div className="h-full bg-[#0D9488] rounded-full" style={{ width: `${s.rating}%` }} />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {active === "audit" && (
              <div className="rounded-2xl bg-white dark:bg-[#1E293B] border border-[#E5EAF0] dark:border-[#334155] overflow-hidden shadow-sm overflow-x-auto">
                <table className="w-full text-xs">
                  <thead className="bg-[#F8FAFC] dark:bg-[#0F172A] text-[#64748B] dark:text-[#94A3B8] text-left">
                    <tr><th className="p-3.5">Timestamp</th><th className="p-3.5">Actor</th><th className="p-3.5">Action</th><th className="p-3.5">Resource</th><th className="p-3.5">Metadata</th></tr>
                  </thead>
                  <tbody className="divide-y divide-[#F1F5F9] dark:divide-[#334155] font-mono">
                    {auditLogs.map((a, idx) => (
                      <tr key={idx} className="hover:bg-[#F8FAFC] dark:hover:bg-white/[0.03]">
                        <td className="p-3.5 whitespace-nowrap text-[#64748B]">{a.ts}</td>
                        <td className="p-3.5">{a.actor}</td>
                        <td className="p-3.5 text-[#2563EB] dark:text-[#60A5FA]">{a.action}</td>
                        <td className="p-3.5">{a.resource}</td>
                        <td className="p-3.5 text-[#475569] dark:text-[#CBD5E1]">{a.meta}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {active === "rbac" && (
              <div className="space-y-4">
                <div className="flex flex-wrap gap-2">
                  {ROLE_KEYS.map((r) => (
                    <button
                      key={r}
                      type="button"
                      onClick={() => setSelectedRole(r)}
                      className={cn(
                        "px-3.5 py-1.5 rounded-full text-xs font-medium border transition-colors",
                        selectedRole === r
                          ? "bg-[#2563EB] text-white border-[#2563EB]"
                          : "bg-white dark:bg-[#1E293B] text-[#475569] dark:text-[#CBD5E1] border-[#E2E8F0] dark:border-[#334155]"
                      )}
                    >
                      {r.replace(/_/g, " ")}
                    </button>
                  ))}
                </div>
                <div className="rounded-2xl bg-white dark:bg-[#1E293B] border border-[#E5EAF0] dark:border-[#334155] p-6 shadow-sm grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 text-xs">
                  {Object.entries(roleDef).map(([perm, val]) => (
                    <div key={perm} className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-[#F8FAFC] dark:bg-[#0F172A] border border-[#E5EAF0] dark:border-[#334155]">
                      <span className="font-mono text-[11px] truncate">{perm}</span>
                      {typeof val === "boolean" ? (
                        val ? <CheckCircle2 className="w-4 h-4 text-[#0D9488] flex-shrink-0" /> : <XCircle className="w-4 h-4 text-[#CBD5E1] dark:text-[#475569] flex-shrink-0" />
                      ) : (
                        <span className="font-mono text-[11px] text-[#2563EB] dark:text-[#60A5FA] font-semibold">{String(val)}</span>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </main>
        </div>
      </div>
    </div>
  );
}

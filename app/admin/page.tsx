"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Plus,
  RefreshCw,
  Truck,
  AlertCircle,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { DataTable, type DataTableColumn } from "@/components/admin/data-table";
import {
  getInventoryDashboardStats,
  getPurchases,
  type InventoryStats,
} from "@/lib/actions/inventory";
import { getQuotations } from "@/lib/actions/quotations";
import { getOutstandingInvoices } from "@/lib/actions/payments";
import { getDispatches } from "@/lib/actions/logistics";

interface MovementRow {
  id: string;
  sku: string;
  productName: string;
  movementType: string;
  quantity: number;
  unit: string;
  locationName: string;
  reason: string;
  createdAt: string;
}

type PeriodKey = "7d" | "30d" | "90d" | "all";

function formatInr(amount: number): string {
  return `₹${Math.round(amount).toLocaleString("en-IN")}`;
}

export default function AdminDashboardPage() {
  const [period, setPeriod] = useState<PeriodKey>("30d");
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [stats, setStats] = useState<InventoryStats | null>(null);
  const [pendingPoCount, setPendingPoCount] = useState(0);
  const [pendingQuotesCount, setPendingQuotesCount] = useState(0);
  const [awaitingDispatchCount, setAwaitingDispatchCount] = useState(0);
  const [outstandingTotal, setOutstandingTotal] = useState(0);
  const [paymentsReceivedTotal, setPaymentsReceivedTotal] = useState(0);
  const [outstandingCount, setOutstandingCount] = useState(0);

  const loadAll = async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const [invStats, purchasesRes, quotesRes, outstandingRes, dispatchesRes] =
        await Promise.allSettled([
          getInventoryDashboardStats(),
          getPurchases(),
          getQuotations(),
          getOutstandingInvoices(),
          getDispatches(),
        ]);

      if (invStats.status === "fulfilled") setStats(invStats.value);
      if (purchasesRes.status === "fulfilled") {
        const list = purchasesRes.value.purchases || [];
        setPendingPoCount(list.filter((p) => p.status !== "received" && p.status !== "cancelled").length);
      }
      if (quotesRes.status === "fulfilled") {
        const list = quotesRes.value.quotations || [];
        setPendingQuotesCount(
          list.filter((q) => q.status === "draft" || q.status === "submitted" || q.status === "priced").length
        );
      }
      if (outstandingRes.status === "fulfilled") {
        const list = outstandingRes.value.invoices || [];
        setOutstandingCount(list.length);
        setOutstandingTotal(list.reduce((sum, inv) => sum + Number(inv.balance_amount || 0), 0));
        setPaymentsReceivedTotal(list.reduce((sum, inv) => sum + Number(inv.paid_amount || 0), 0));
      }
      if (dispatchesRes.status === "fulfilled") {
        setAwaitingDispatchCount(
          dispatchesRes.value.filter((d) => d.status === "draft" || d.status === "loading").length
        );
      }
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : "Failed to load operational metrics.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const warehouseBars = stats?.warehouseBreakdown || [];
  const totalPhysical = warehouseBars.reduce((s, w) => s + w.physicalStock, 0);
  const totalAvailable = warehouseBars.reduce((s, w) => s + w.availableStock, 0);
  const totalReserved = Math.max(0, totalPhysical - totalAvailable);
  const maxWarehouse = Math.max(1, ...warehouseBars.map((w) => w.physicalStock));

  const cutoffMs =
    period === "all"
      ? 0
      : Date.now() - (period === "7d" ? 7 : period === "30d" ? 30 : 90) * 86_400_000;

  const movementRows: MovementRow[] = (stats?.recentMovements || [])
    .filter((m) => cutoffMs === 0 || new Date(m.created_at).getTime() >= cutoffMs)
    .map((m, i) => ({
      id: m.id || `mov-${i}`,
      sku: m.sku,
      productName: m.product_name,
      movementType: m.movement_type,
      quantity: m.quantity,
      unit: m.unit,
      locationName: m.location_name,
      reason: m.reason,
      createdAt: m.created_at,
    }));

  const inwardTotal = movementRows
    .filter((r) => r.quantity > 0)
    .reduce((sum, r) => sum + r.quantity, 0);
  const outwardTotal = movementRows
    .filter((r) => r.quantity < 0)
    .reduce((sum, r) => sum + Math.abs(r.quantity), 0);
  const flowMax = Math.max(1, inwardTotal, outwardTotal);

  const movementColumns: DataTableColumn<MovementRow>[] = [
    {
      key: "sku",
      header: "SKU",
      mono: true,
      sortable: true,
      render: (r) => <span className="font-semibold text-basalt dark:text-mineral-surface">{r.sku}</span>,
    },
    {
      key: "productName",
      header: "Material",
      sortable: true,
      render: (r) => <span className="truncate block max-w-[200px]">{r.productName}</span>,
    },
    {
      key: "movementType",
      header: "Direction / Type",
      sortable: true,
      render: (r) => (
        <Badge variant={r.quantity > 0 ? "success" : "copper"}>
          {r.movementType.replace(/_/g, " ")}
        </Badge>
      ),
    },
    {
      key: "locationName",
      header: "Warehouse",
      sortable: true,
      render: (r) => r.locationName,
    },
    {
      key: "reason",
      header: "Reference / Reason",
      defaultHidden: true,
      render: (r) => <span className="text-slag truncate block max-w-[200px]">{r.reason || "—"}</span>,
    },
    {
      key: "quantity",
      header: "Quantity",
      align: "right",
      mono: true,
      sortable: true,
      sortValue: (r) => r.quantity,
      render: (r) => (
        <span className={r.quantity > 0 ? "text-pine dark:text-[#CBE0D5] font-semibold" : "text-oxide-dark dark:text-oxide-light font-semibold"}>
          {r.quantity > 0 ? "+" : ""}
          {r.quantity.toLocaleString("en-IN")} {r.unit}
        </span>
      ),
    },
  ];

  // Calm warm-neutral 10-KPI ledger strip + Stock Movement History table (#11)
  const stockMetrics = [
    {
      label: "Inventory Valuation",
      value: loading ? "Loading…" : formatInr(stats?.totalValuationInr ?? 0),
      note: stats?.isConfigured ? "Live weighted balance" : "Preview baseline",
    },
    {
      label: "Physical Stock",
      value: loading ? "Loading…" : totalPhysical.toLocaleString("en-IN"),
      note: "All yards combined",
    },
    {
      label: "Available Stock",
      value: loading ? "Loading…" : totalAvailable.toLocaleString("en-IN"),
      note: "Unreserved units",
    },
    {
      label: "Reserved Stock",
      value: loading ? "Loading…" : totalReserved.toLocaleString("en-IN"),
      note: "Allocated to orders",
    },
    {
      label: "Low / Out of Stock",
      value: loading ? "Loading…" : `${(stats?.lowStockCount ?? 0) + (stats?.outOfStockCount ?? 0)}`,
      note: `${stats?.outOfStockCount ?? 0} out · ${stats?.lowStockCount ?? 0} reorder`,
      href: "/admin/inventory/low-stock",
    },
  ];

  const commercialMetrics = [
    {
      label: "Pending Purchase Orders",
      value: loading ? "Loading…" : String(pendingPoCount),
      note: pendingPoCount === 0 ? "None open in DB" : "Awaiting receipt",
      href: "/admin/inventory/purchases",
    },
    {
      label: "Pending Quotations",
      value: loading ? "Loading…" : String(pendingQuotesCount),
      note: pendingQuotesCount === 0 ? "Queue clear" : "Draft / submitted",
      href: "/admin/quotations",
    },
    {
      label: "Orders Awaiting Fulfilment",
      value: loading ? "Loading…" : String(awaitingDispatchCount),
      note: awaitingDispatchCount === 0 ? "No pending manifests" : "Draft / loading",
      href: "/admin/logistics",
    },
    {
      label: "Outstanding Invoices",
      value: loading ? "Loading…" : formatInr(outstandingTotal),
      note: `${outstandingCount} open invoice${outstandingCount === 1 ? "" : "s"}`,
      href: "/admin/billing/payments",
    },
    {
      label: "Payments Received (Open)",
      value: loading ? "Loading…" : formatInr(paymentsReceivedTotal),
      note: "Partial settlements",
      href: "/admin/billing/payments",
    },
  ];

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Operational Header + Period Filter */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 border-b border-basalt pb-5">
        <div className="space-y-1">
          <div className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.1em]">
            <Badge variant={stats?.isConfigured ? "success" : "copper"}>
              {stats?.isConfigured ? "Live PostgreSQL" : "Database Unconfigured — Preview"}
            </Badge>
            <span className="text-slag">No invented financial statistics</span>
          </div>
          <h2 className="font-heading text-3xl font-bold uppercase text-basalt dark:text-mineral-surface leading-none pt-1">
            Operations Overview
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex border border-mineral-border-strong bg-mineral-surface dark:bg-basalt-900 dark:border-basalt-700" role="group" aria-label="Movement period filter">
            {(["7d", "30d", "90d", "all"] as PeriodKey[]).map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => setPeriod(p)}
                className={`px-3 h-8 font-mono text-[10px] uppercase tracking-wider transition-colors ${
                  period === p
                    ? "bg-pine text-mineral-surface"
                    : "text-slag hover:text-basalt dark:text-mineral/70"
                }`}
              >
                {p === "all" ? "All" : p}
              </button>
            ))}
          </div>
          <Button variant="outline" size="sm" onClick={loadAll} isLoading={loading}>
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Refresh</span>
          </Button>
          <Link href="/admin/inventory/purchases/new">
            <Button variant="secondary" size="sm">
              <Truck className="w-3.5 h-3.5" />
              <span>Receive PO</span>
            </Button>
          </Link>
          <Link href="/admin/billing/new">
            <Button variant="primary" size="sm">
              <Plus className="w-3.5 h-3.5" />
              <span>New Invoice</span>
            </Button>
          </Link>
        </div>
      </div>

      {loadError && (
        <div role="alert" className="p-4 bg-[#F7E6E4] border border-[#C98A84] text-xs text-[#7D241C] flex items-center justify-between gap-3">
          <span className="inline-flex items-center gap-2">
            <AlertCircle className="w-4 h-4 flex-shrink-0" />
            <span>{loadError}</span>
          </span>
          <button type="button" onClick={loadAll} className="font-semibold underline">
            Retry
          </button>
        </div>
      )}

      {/* Calm Hairline-Ruled Stock Metrics Strip (1–5) */}
      <div className="space-y-2">
        <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-slag">
          Stock Position
        </p>
        <div className="grid grid-cols-2 md:grid-cols-5 gap-px bg-mineral-border dark:bg-basalt-700 border border-mineral-border dark:border-basalt-700">
          {stockMetrics.map((m) => {
            const inner = (
              <div className="p-4 bg-mineral-surface dark:bg-basalt-900 h-full hover:bg-mineral dark:hover:bg-basalt-800 transition-colors">
                <p className="font-mono text-[10px] uppercase tracking-[0.06em] text-slag">
                  {m.label}
                </p>
                <p className="font-mono text-xl font-semibold text-basalt dark:text-mineral-surface tabular-nums mt-1.5">
                  {m.value}
                </p>
                <p className="text-[11px] text-slag-muted mt-1">{m.note}</p>
              </div>
            );
            return m.href ? (
              <Link key={m.label} href={m.href}>{inner}</Link>
            ) : (
              <div key={m.label}>{inner}</div>
            );
          })}
        </div>
      </div>

      {/* Calm Hairline-Ruled Commercial Metrics Strip (6–10) */}
      <div className="space-y-2">
        <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-slag">
          Commercial &amp; Fulfilment Queue
        </p>
        <div className="grid grid-cols-2 md:grid-cols-5 gap-px bg-mineral-border dark:bg-basalt-700 border border-mineral-border dark:border-basalt-700">
          {commercialMetrics.map((m) => (
            <Link key={m.label} href={m.href} className="p-4 bg-mineral-surface dark:bg-basalt-900 hover:bg-mineral dark:hover:bg-basalt-800 transition-colors">
              <p className="font-mono text-[10px] uppercase tracking-[0.06em] text-slag">
                {m.label}
              </p>
              <p className="font-mono text-xl font-semibold text-basalt dark:text-mineral-surface tabular-nums mt-1.5">
                {m.value}
              </p>
              <p className="text-[11px] text-slag-muted mt-1">{m.note}</p>
            </Link>
          ))}
        </div>
      </div>

      {/* Warehouse Distribution Bar Chart (Meaningful Single-Purpose Chart) */}
      <section className="bg-mineral-surface dark:bg-basalt-900 border border-mineral-border dark:border-basalt-700 p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-mineral-border dark:border-basalt-700 pb-3">
          <div>
            <h3 className="font-heading text-lg font-bold uppercase text-basalt dark:text-mineral-surface">
              Warehouse Physical vs. Available Stock
            </h3>
            <p className="text-[11px] text-slag">
              Physical vs. available balances (after Stock Reservations) grouped by warehouse location code
            </p>
          </div>
          <Link href="/admin/inventory" className="font-mono text-[11px] uppercase tracking-wider text-pine hover:text-oxide-dark inline-flex items-center gap-1">
            <span>Full Inventory</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        {warehouseBars.length === 0 ? (
          <div className="py-8 text-center space-y-3">
            <p className="text-xs text-slag">
              No warehouse stock balances recorded yet. Add a product and post opening stock or a Goods Receipt Note.
            </p>
            <Link href="/admin/inventory/adjust">
              <Button size="sm" variant="primary">Record First Stock Movement</Button>
            </Link>
          </div>
        ) : (
          <div className="space-y-3.5">
            {warehouseBars.map((w) => {
              const physPct = Math.max(2, Math.round((w.physicalStock / maxWarehouse) * 100));
              const availPct = Math.max(0, Math.round((w.availableStock / maxWarehouse) * 100));
              return (
                <div key={w.locationId} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-basalt dark:text-mineral">
                      <span className="font-mono text-[10px] text-oxide-dark mr-2">{w.locationCode}</span>
                      {w.locationName}
                    </span>
                    <span className="font-mono text-[11px] tabular-nums text-slag">
                      {w.availableStock.toLocaleString("en-IN")} avail · {w.physicalStock.toLocaleString("en-IN")} phys
                    </span>
                  </div>
                  <div className="relative h-2.5 bg-mineral-deep dark:bg-basalt-800 overflow-hidden">
                    <div className="h-full bg-mineral-border-strong dark:bg-basalt-600" style={{ width: `${physPct}%` }} />
                    <div className="absolute inset-y-0 left-0 bg-pine" style={{ width: `${availPct}%` }} />
                  </div>
                </div>
              );
            })}
            <div className="flex items-center gap-5 pt-2 font-mono text-[10px] uppercase tracking-wider text-slag">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 bg-pine" /> Available
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 bg-mineral-border-strong" /> Physical Total
              </span>
            </div>
          </div>
        )}
      </section>

      {/* 11. Stock Movement History & Real-Data Flow Summary */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="font-heading text-lg font-bold uppercase text-basalt dark:text-mineral-surface">
            Stock Movement History ({period === "all" ? "All Time" : `Last ${period}`})
          </h3>
          <Link href="/admin/inventory/movements" className="font-mono text-[11px] uppercase tracking-wider text-pine hover:text-oxide-dark">
            Full Ledger →
          </Link>
        </div>

        {movementRows.length > 0 && (
          <div className="bg-paper dark:bg-basalt-900 border border-concrete dark:border-basalt-700 p-4 grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <div className="space-y-1.5">
              <div className="flex justify-between font-mono text-[11px]">
                <span className="uppercase text-ink-muted">Inward Volume (Recorded)</span>
                <span className="font-semibold text-forest dark:text-[#CBE0D5] tabular-nums">
                  +{inwardTotal.toLocaleString("en-IN")} units
                </span>
              </div>
              <div className="h-2 bg-mineral-deep dark:bg-basalt-800 overflow-hidden">
                <div className="h-full bg-forest" style={{ width: `${Math.round((inwardTotal / flowMax) * 100)}%` }} />
              </div>
            </div>
            <div className="space-y-1.5">
              <div className="flex justify-between font-mono text-[11px]">
                <span className="uppercase text-ink-muted">Outward Volume (Recorded)</span>
                <span className="font-semibold text-oxide-dark dark:text-oxide-light tabular-nums">
                  −{outwardTotal.toLocaleString("en-IN")} units
                </span>
              </div>
              <div className="h-2 bg-mineral-deep dark:bg-basalt-800 overflow-hidden">
                <div className="h-full bg-oxide" style={{ width: `${Math.round((outwardTotal / flowMax) * 100)}%` }} />
              </div>
            </div>
          </div>
        )}

        <DataTable
          data={movementRows}
          columns={movementColumns}
          loading={loading}
          canExport
          exportFilename={`steelcore-movements-${period}.csv`}
          searchPlaceholder="Filter SKU, material, or yard..."
          searchFilter={(row, q) =>
            row.sku.toLowerCase().includes(q) ||
            row.productName.toLowerCase().includes(q) ||
            row.locationName.toLowerCase().includes(q) ||
            row.movementType.toLowerCase().includes(q)
          }
          emptyTitle="No movements in this period"
          emptyMessage="No stock ledger entries fall within the selected date window. Try expanding the period filter or recording a stock movement."
          emptyAction={
            <Link href="/admin/inventory/adjust">
              <Button size="sm" variant="primary">Record Stock Movement</Button>
            </Link>
          }
          pageSize={8}
        />
      </section>
    </div>
  );
}

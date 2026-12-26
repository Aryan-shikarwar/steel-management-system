"use client";

import React, { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Search,
  LayoutDashboard,
  Boxes,
  Package,
  FileText,
  Users,
  Receipt,
  CreditCard,
  Truck,
  HardDrive,
  Settings,
  Calculator,
  ClipboardList,
  Plus,
  Moon,
  ArrowRight,
  X,
  QrCode,
  Tag,
  CheckSquare,
  BarChart3,
  FileSpreadsheet,
  Loader2,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { globalCommandSearch, type GlobalSearchHit } from "@/lib/actions/search";

interface CommandItem {
  id: string;
  label: string;
  group: string;
  hint?: string;
  href?: string;
  action?: () => void;
  icon: React.ComponentType<{ className?: string }>;
}

export function CommandPalette({
  open,
  onClose,
  onToggleTheme,
}: {
  open: boolean;
  onClose: () => void;
  onToggleTheme: () => void;
}) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);
  const [liveHits, setLiveHits] = useState<GlobalSearchHit[]>([]);
  const [searching, setSearching] = useState(false);

  const staticCommands: CommandItem[] = useMemo(
    () => [
      { id: "dash", label: "Dashboard Overview", group: "Navigation", href: "/admin", icon: LayoutDashboard },
      { id: "prods", label: "Products & SKUs", group: "Navigation", href: "/admin/inventory/products", icon: Boxes },
      { id: "inv", label: "Inventory Ledger", group: "Navigation", href: "/admin/inventory", icon: Package },
      { id: "trace", label: "Heat / Batch, MTC & Barcode Scan", group: "Distribution", href: "/admin/traceability", icon: QrCode },
      { id: "price", label: "Customer Pricing & Margin Guard", group: "Distribution", href: "/admin/pricing", icon: Tag },
      { id: "appr", label: "Approval Workflows Queue", group: "Distribution", href: "/admin/approvals", icon: CheckSquare },
      { id: "boq-adm", label: "BOQ Upload & Verification", group: "Distribution", href: "/admin/boq", icon: FileSpreadsheet },
      { id: "logi", label: "Fleet, Dispatch & Notifications", group: "Distribution", href: "/admin/logistics", icon: Truck },
      { id: "anly", label: "Valuation, Margins & Reorder", group: "Reports", href: "/admin/analytics", icon: BarChart3 },
      { id: "po-list", label: "Purchases & GRNs", group: "Navigation", href: "/admin/inventory/purchases", icon: Package },
      { id: "movs", label: "Stock Movements Ledger", group: "Navigation", href: "/admin/inventory/movements", icon: Package },
      { id: "lowstk", label: "Low Stock Alerts", group: "Navigation", href: "/admin/inventory/low-stock", icon: Package },
      { id: "invrep", label: "Inventory Reports", group: "Reports", href: "/admin/inventory/reports", icon: BarChart3 },
      { id: "ops", label: "Operations Suite", group: "Distribution", href: "/admin/operations", icon: Boxes },
      { id: "quotes", label: "Quotations & Enquiries", group: "Commercial", href: "/admin/quotations", icon: FileText },
      { id: "cust", label: "Customers & Accounts", group: "Commercial", href: "/admin/customers", icon: Users },
      { id: "bills", label: "Invoices & Billing", group: "Commercial", href: "/admin/billing", icon: Receipt },
      { id: "pay", label: "Pending Payments", group: "Commercial", href: "/admin/billing/payments", icon: CreditCard },
      { id: "sup", label: "Suppliers & Mills", group: "Navigation", href: "/admin/suppliers", icon: Truck },
      { id: "store", label: "Storage & Backups", group: "System", href: "/admin/storage", icon: HardDrive },
      { id: "set", label: "Organization Settings", group: "System", href: "/admin/settings", icon: Settings },
      { id: "new-inv", label: "Create Tax Invoice", group: "Quick Actions", hint: "New", href: "/admin/billing/new", icon: Plus },
      { id: "new-po", label: "Record Purchase Receipt", group: "Quick Actions", hint: "Inward", href: "/admin/inventory/purchases/new", icon: Plus },
      { id: "adj", label: "Stock Movement / Transfer", group: "Quick Actions", hint: "Ledger", href: "/admin/inventory/adjust", icon: Plus },
      { id: "calc", label: "Steel Weight Calculator", group: "Engineering Tools", href: "/calculator", icon: Calculator },
      { id: "boq", label: "Public BOQ Builder", group: "Engineering Tools", href: "/boq", icon: ClipboardList },
      { id: "track", label: "Public Delivery Tracker", group: "Engineering Tools", href: "/track", icon: Truck },
      { id: "theme", label: "Toggle Dark / Light Mode", group: "Appearance", action: onToggleTheme, icon: Moon },
    ],
    [onToggleTheme]
  );

  // Debounced live cross-entity search against RBAC-filtered server action
  useEffect(() => {
    if (!open) return;
    const trimmed = query.trim();
    if (trimmed.length < 2) {
      setLiveHits([]);
      setSearching(false);
      return;
    }
    setSearching(true);
    const timer = setTimeout(async () => {
      try {
        const res = await globalCommandSearch(trimmed);
        setLiveHits(res);
      } catch {
        setLiveHits([]);
      } finally {
        setSearching(false);
      }
    }, 220);
    return () => clearTimeout(timer);
  }, [query, open]);

  const combined: CommandItem[] = useMemo(() => {
    const q = query.trim().toLowerCase();
    const matchedStatic = !q
      ? staticCommands
      : staticCommands.filter(
          (c) =>
            c.label.toLowerCase().includes(q) ||
            c.group.toLowerCase().includes(q) ||
            (c.hint && c.hint.toLowerCase().includes(q))
        );

    const liveItems: CommandItem[] = liveHits.map((h) => ({
      id: `live-${h.id}`,
      label: h.title,
      group: h.group,
      hint: h.subtitle,
      href: h.href,
      icon: Search,
    }));

    return [...liveItems, ...matchedStatic];
  }, [staticCommands, liveHits, query]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query, open, liveHits.length]);

  useEffect(() => {
    if (!open) return;
    const prevFocus = document.activeElement as HTMLElement | null;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onClose();
      } else if (e.key === "ArrowDown") {
        e.preventDefault();
        setActiveIndex((i) => (combined.length ? (i + 1) % combined.length : 0));
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        setActiveIndex((i) => (combined.length ? (i - 1 + combined.length) % combined.length : 0));
      } else if (e.key === "Enter" && combined[activeIndex]) {
        e.preventDefault();
        const item = combined[activeIndex];
        if (item.href) router.push(item.href);
        if (item.action) item.action();
        onClose();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown);
      if (prevFocus && typeof prevFocus.focus === "function") prevFocus.focus();
    };
  }, [open, combined, activeIndex, router, onClose]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center pt-[10vh] px-4">
      <div
        className="fixed inset-0 bg-graphite/70 backdrop-blur-[2px]"
        onClick={onClose}
        aria-hidden="true"
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Global command palette"
        className="relative w-full max-w-2xl bg-white dark:bg-graphite-900 border border-mist-border dark:border-graphite-700 rounded-sm shadow-elevation-3 overflow-hidden z-10 animate-panel-in"
      >
        <div className="flex items-center gap-3 px-4 h-12 border-b border-mist-border dark:border-graphite-700">
          {searching ? (
            <Loader2 className="w-4 h-4 text-copper animate-spin flex-shrink-0" />
          ) : (
            <Search className="w-4 h-4 text-slate-400 flex-shrink-0" />
          )}
          <input
            autoFocus
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search SKUs, heat #, customers, invoices, dispatches, or commands..."
            aria-label="Search commands and records"
            className="flex-1 bg-transparent text-sm text-graphite dark:text-mist placeholder:text-slate-400 focus:outline-none"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="Close command palette"
            className="p-1 text-slate-400 hover:text-graphite dark:hover:text-white rounded-sm"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="max-h-96 overflow-y-auto py-2">
          {combined.length === 0 ? (
            <p className="px-4 py-8 text-center text-xs text-slate-500">
              No matching records or commands found.
            </p>
          ) : (
            combined.map((item, idx) => {
              const Icon = item.icon;
              const active = idx === activeIndex;
              return (
                <button
                  key={item.id}
                  type="button"
                  onMouseEnter={() => setActiveIndex(idx)}
                  onClick={() => {
                    if (item.href) router.push(item.href);
                    if (item.action) item.action();
                    onClose();
                  }}
                  className={cn(
                    "w-full px-4 py-2.5 flex items-center justify-between gap-4 text-left text-xs transition-colors",
                    active
                      ? "bg-mist dark:bg-graphite-800 text-graphite dark:text-white"
                      : "text-steelblue dark:text-slate-300"
                  )}
                >
                  <span className="flex items-center gap-3 min-w-0">
                    <Icon className={cn("w-4 h-4 flex-shrink-0", active ? "text-copper-dark dark:text-copper-light" : "text-slate-400")} />
                    <span className="font-semibold truncate">{item.label}</span>
                    <span className="font-mono text-[10px] uppercase tracking-wider text-slate-400 flex-shrink-0">
                      {item.group}
                    </span>
                  </span>
                  <span className="flex items-center gap-2 flex-shrink-0">
                    {item.hint && (
                      <span className="font-mono text-[10px] max-w-[160px] truncate px-1.5 py-0.5 bg-copper-subtle dark:bg-copper/20 text-copper-dark dark:text-copper-light rounded-xs">
                        {item.hint}
                      </span>
                    )}
                    <ArrowRight className="w-3.5 h-3.5 text-slate-400" />
                  </span>
                </button>
              );
            })
          )}
        </div>

        <div className="px-4 py-2 border-t border-mist-border dark:border-graphite-700 bg-mist-soft dark:bg-graphite-950 flex items-center justify-between font-mono text-[10px] text-slate-500">
          <span>↑↓ Navigate · ↵ Open · Esc Close · Live RBAC Search (2+ chars)</span>
          <span>⌘K</span>
        </div>
      </div>
    </div>
  );
}

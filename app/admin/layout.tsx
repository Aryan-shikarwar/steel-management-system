"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard,
  Package,
  Boxes,
  FileText,
  Users,
  Receipt,
  Truck,
  Settings,
  ArrowLeft,
  Menu,
  X,
  LogOut,
  CreditCard,
  HardDrive,
  Search,
  PanelLeftClose,
  PanelLeftOpen,
  UserCircle2,
  QrCode,
  Tag,
  CheckSquare,
  FileSpreadsheet,
  BarChart3,
  Compass,
  ShoppingBag,
  ArrowLeftRight,
  AlertTriangle,
  FileBarChart,
  Plus,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { createClient } from "@/lib/supabase/client";
import { logoutSessionAction } from "@/lib/actions/auth";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { CommandPalette } from "@/components/admin/command-palette";
import { NotificationCenter } from "@/components/admin/notification-center";
import { ThemeToggle, useAdminTheme } from "@/components/admin/theme-toggle";
import { Breadcrumbs } from "@/components/ui/breadcrumb";
import { Menu as ActionMenu } from "@/components/ui/menu";

interface NavGroup {
  label: string;
  items: Array<{
    title: string;
    href: string;
    icon: React.ComponentType<{ className?: string }>;
  }>;
}

const NAV_GROUPS: NavGroup[] = [
  {
    label: "Inventory & Yards",
    items: [
      { title: "Overview", href: "/admin", icon: LayoutDashboard },
      { title: "Products & SKUs", href: "/admin/inventory/products", icon: Boxes },
      { title: "Inventory Balances", href: "/admin/inventory", icon: Package },
      { title: "Purchases (GRN)", href: "/admin/inventory/purchases", icon: ShoppingBag },
      { title: "Stock Movements", href: "/admin/inventory/movements", icon: ArrowLeftRight },
      { title: "Low Stock Alerts", href: "/admin/inventory/low-stock", icon: AlertTriangle },
      { title: "Inventory Reports", href: "/admin/inventory/reports", icon: FileBarChart },
      { title: "Operations Suite", href: "/admin/operations", icon: Compass },
      { title: "Traceability & MTC", href: "/admin/traceability", icon: QrCode },
      { title: "Fleet & Dispatch", href: "/admin/logistics", icon: Truck },
      { title: "Suppliers & Mills", href: "/admin/suppliers", icon: Truck },
    ],
  },
  {
    label: "Commercial & Billing",
    items: [
      { title: "Quotations", href: "/admin/quotations", icon: FileText },
      { title: "BOQ Verification", href: "/admin/boq", icon: FileSpreadsheet },
      { title: "Dynamic Pricing", href: "/admin/pricing", icon: Tag },
      { title: "Approvals Queue", href: "/admin/approvals", icon: CheckSquare },
      { title: "Customers", href: "/admin/customers", icon: Users },
      { title: "Invoices & Billing", href: "/admin/billing", icon: Receipt },
      { title: "Payments & AR", href: "/admin/billing/payments", icon: CreditCard },
    ],
  },
  {
    label: "Reports & System",
    items: [
      { title: "Valuation & Reorder", href: "/admin/analytics", icon: BarChart3 },
      { title: "Storage & Backups", href: "/admin/storage", icon: HardDrive },
      { title: "Organization Settings", href: "/admin/settings", icon: Settings },
    ],
  },
];

const ALL_NAV_ITEMS = NAV_GROUPS.flatMap((g) => g.items);

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const { dark, toggle: toggleTheme } = useAdminTheme();

  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [userEmail, setUserEmail] = useState<string | null>(null);

  useEffect(() => {
    try {
      setCollapsed(window.localStorage.getItem("steelcore-sidebar-collapsed") === "true");
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setPaletteOpen((v) => !v);
      } else if (e.key === "Escape" && sidebarOpen) {
        setSidebarOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [sidebarOpen]);

  useEffect(() => {
    if (!isSupabaseConfigured()) return;
    try {
      const supabase = createClient();
      const getSession = async () => {
        const {
          data: { user },
        } = await supabase.auth.getUser();
        if (user) {
          setUserEmail(user.email || "Authorized Staff");
        }
      };
      getSession();

      const {
        data: { subscription },
      } = supabase.auth.onAuthStateChange((_event, session) => {
        setUserEmail(session?.user?.email || null);
      });

      return () => {
        subscription.unsubscribe();
      };
    } catch (err) {
      console.warn("Supabase auth state observation skipped:", err);
    }
  }, []);

  const toggleCollapse = () => {
    setCollapsed((prev) => {
      const next = !prev;
      try {
        window.localStorage.setItem("steelcore-sidebar-collapsed", String(next));
      } catch {
        // ignore
      }
      return next;
    });
  };

  const handleSignOut = async () => {
    if (isSupabaseConfigured()) {
      try {
        await logoutSessionAction();
      } catch (err) {
        console.error("Signout error:", err);
        try {
          const supabase = createClient();
          await supabase.auth.signOut({ scope: "global" });
        } catch {
          // ignore
        }
      }
    }
    setUserEmail(null);
    router.push("/admin/login");
  };

  if (pathname === "/admin/login") {
    return <>{children}</>;
  }

  const activeNav = ALL_NAV_ITEMS
    .filter((n) =>
      n.href === "/admin"
        ? pathname === "/admin"
        : pathname === n.href || pathname.startsWith(`${n.href}/`)
    )
    .sort((a, b) => b.href.length - a.href.length)[0];

  const activeGroup = NAV_GROUPS.find((g) =>
    g.items.some((i) => i.href === activeNav?.href)
  );

  const quickCreateItems = [
    { id: "new-sku", label: "New Product / SKU", onSelect: () => router.push("/admin/inventory/products/new") },
    { id: "new-po", label: "New Purchase Order", onSelect: () => router.push("/admin/inventory/purchases/new") },
    { id: "stock-adj", label: "Record Stock Movement", onSelect: () => router.push("/admin/inventory/adjust") },
    { id: "new-inv", label: "New Tax Invoice", onSelect: () => router.push("/admin/billing/new") },
  ];

  const userMenuItems = [
    { id: "settings", label: "Organization Settings", onSelect: () => router.push("/admin/settings") },
    { id: "storage", label: "Storage & Backups", onSelect: () => router.push("/admin/storage") },
    { id: "site", label: "Public Website", onSelect: () => router.push("/") },
    { id: "signout", label: "Sign Out", danger: true, onSelect: handleSignOut },
  ];

  return (
    <div className="min-h-screen bg-[#F3F6FA] dark:bg-[#0F172A] flex flex-col md:flex-row font-sans text-[#1E293B] dark:text-[#F1F5F9]">
      {/* Mobile Backdrop */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-slate-900/35 backdrop-blur-[2px] md:hidden print:hidden"
          onClick={() => setSidebarOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* Collapsible Fresh Light Porcelain Sidebar (soft slate in dark mode) */}
      <aside
        aria-label="ERP navigation sidebar"
        className={cn(
          "fixed inset-y-0 left-0 z-50 bg-white dark:bg-[#1E293B] text-[#475569] dark:text-[#CBD5E1] flex flex-col justify-between border-r border-[#E2E8F0] dark:border-[#334155] transition-all duration-[180ms] md:static md:translate-x-0 print:hidden",
          sidebarOpen ? "translate-x-0" : "-translate-x-full",
          collapsed ? "w-64 md:w-[68px]" : "w-64"
        )}
      >
        <div className="flex flex-col min-h-0 flex-1">
          <div className="h-16 px-4 border-b border-[#E2E8F0] dark:border-[#334155] flex items-center justify-between gap-2">
            <Link href="/admin" className="flex items-center gap-2.5 min-w-0">
              <div className="w-8 h-8 rounded-lg bg-[#2563EB] text-white font-heading font-semibold flex items-center justify-center text-sm shadow-sm flex-shrink-0">
                SC
              </div>
              {!collapsed && (
                <div className="truncate">
                  <p className="font-heading text-xl font-medium text-[#1E293B] dark:text-white leading-none">
                    SteelCore
                  </p>
                  <p className="text-[10px] text-[#2563EB] dark:text-[#60A5FA] mt-0.5">
                    Operations ledger
                  </p>
                </div>
              )}
            </Link>
            <button
              type="button"
              onClick={() => setSidebarOpen(false)}
              aria-label="Close ERP menu"
              className="md:hidden p-1.5 text-[#64748B] hover:text-[#1E293B] rounded-md"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <nav className="flex-1 overflow-y-auto px-2.5 py-3 space-y-4">
            {NAV_GROUPS.map((group) => (
              <div key={group.label} className="space-y-0.5">
                {!collapsed && (
                  <p className="px-2.5 pb-1 text-[10px] font-semibold uppercase tracking-wider text-[#64748B] dark:text-[#94A3B8]">
                    {group.label}
                  </p>
                )}
                {group.items.map((item) => {
                  const Icon = item.icon;
                  const isActive = activeNav?.href === item.href;
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={() => setSidebarOpen(false)}
                      title={collapsed ? item.title : undefined}
                      aria-current={isActive ? "page" : undefined}
                      className={cn(
                        "flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-[13px] font-medium transition-colors duration-[140ms]",
                        collapsed && "md:justify-center",
                        isActive
                          ? "bg-[#EFF6FF] dark:bg-[#2563EB]/20 text-[#1D4ED8] dark:text-[#93C5FD]"
                          : "text-[#475569] dark:text-[#CBD5E1] hover:bg-[#F1F5F9] dark:hover:bg-white/[0.06] hover:text-[#1E293B] dark:hover:text-white"
                      )}
                    >
                      <Icon
                        className={cn(
                          "w-4 h-4 flex-shrink-0 stroke-[1.75]",
                          isActive ? "text-[#2563EB] dark:text-[#60A5FA]" : "text-[#64748B] dark:text-[#94A3B8]"
                        )}
                      />
                      {!collapsed && <span className="truncate">{item.title}</span>}
                    </Link>
                  );
                })}
              </div>
            ))}
          </nav>
        </div>

        <div className="p-2.5 border-t border-[#E2E8F0] dark:border-[#334155] space-y-1">
          <button
            type="button"
            onClick={toggleCollapse}
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            className={cn(
              "hidden md:flex w-full items-center gap-2 px-2.5 py-2 rounded-lg text-xs font-medium text-[#64748B] dark:text-[#94A3B8] hover:text-[#1E293B] dark:hover:text-white hover:bg-[#F1F5F9] dark:hover:bg-white/[0.06] transition-colors",
              collapsed && "justify-center"
            )}
          >
            {collapsed ? (
              <PanelLeftOpen className="w-4 h-4" />
            ) : (
              <>
                <PanelLeftClose className="w-4 h-4" />
                <span>Collapse Sidebar</span>
              </>
            )}
          </button>

          <Link
            href="/"
            className={cn(
              "flex items-center gap-2 px-2.5 py-2 rounded-lg text-xs font-medium text-[#475569] dark:text-[#CBD5E1] hover:text-[#1E293B] dark:hover:text-white hover:bg-[#F1F5F9] dark:hover:bg-white/[0.06] transition-colors",
              collapsed && "md:justify-center"
            )}
          >
            <ArrowLeft className="w-4 h-4 flex-shrink-0" />
            {!collapsed && <span>Public Website</span>}
          </Link>
        </div>
      </aside>

      <div className="flex-1 flex flex-col min-w-0 overflow-y-auto print:overflow-visible">
        <header className="sticky top-0 z-30 h-16 bg-white/85 dark:bg-[#1E293B]/85 backdrop-blur-md border-b border-[#E2E8F0] dark:border-[#334155] px-4 sm:px-6 flex items-center justify-between gap-4 print:hidden">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open ERP menu"
              className="md:hidden p-2 rounded-sm border border-concrete dark:border-basalt-700 text-ink dark:text-mineral"
            >
              <Menu className="w-4 h-4" />
            </button>
            <div className="min-w-0 space-y-0.5">
              <Breadcrumbs
                className="hidden sm:flex text-[10px]"
                items={[
                  { label: "ERP", href: "/admin" },
                  { label: activeGroup?.label || "System" },
                  { label: activeNav?.title || "Overview" },
                ]}
              />
              <h1 className="font-heading text-xl font-medium text-gunmetal dark:text-paper leading-tight truncate">
                {activeNav?.title || "Administration"}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setPaletteOpen(true)}
              className="hidden lg:inline-flex items-center gap-2.5 h-9 px-3 rounded-sm border border-concrete dark:border-basalt-700 bg-mineral dark:bg-basalt-950 text-xs text-ink-muted dark:text-mineral/65 hover:border-ink transition-colors"
            >
              <Search className="w-3.5 h-3.5" />
              <span>Search modules &amp; SKUs...</span>
              <kbd className="font-mono text-[10px] px-1.5 py-0.5 bg-paper dark:bg-basalt-800 border border-concrete dark:border-basalt-700 rounded-xs">
                ⌘K
              </kbd>
            </button>

            <ActionMenu
              ariaLabel="Quick create actions"
              trigger={
                <span className="inline-flex items-center gap-1 h-9 px-3 rounded-lg bg-[#2563EB] text-white hover:bg-[#1D4ED8] text-xs font-medium transition-colors">
                  <Plus className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Create</span>
                </span>
              }
              items={quickCreateItems}
            />

            <ThemeToggle dark={dark} onToggle={toggleTheme} />
            <NotificationCenter />

            <div className="h-6 w-px bg-concrete dark:bg-basalt-700 mx-0.5 hidden sm:block" />

            {userEmail ? (
              <ActionMenu
                ariaLabel="Staff account menu"
                trigger={
                  <span className="inline-flex items-center gap-1.5 h-9 px-3 rounded-sm border border-concrete dark:border-basalt-700 bg-mineral dark:bg-basalt-950 text-xs font-medium text-ink dark:text-mineral hover:border-ink transition-colors">
                    <UserCircle2 className="w-3.5 h-3.5 text-forest dark:text-oxide-light" />
                    <span className="hidden md:inline font-mono text-[11px] truncate max-w-[140px]">
                      {userEmail}
                    </span>
                  </span>
                }
                items={userMenuItems}
              />
            ) : (
              <Link
                href="/admin/login"
                className="inline-flex items-center gap-1.5 h-9 px-3 rounded-sm bg-forest text-paper text-xs font-semibold hover:bg-forest-hover transition-colors"
              >
                <LogOut className="w-3.5 h-3.5 rotate-180" />
                <span>Sign In</span>
              </Link>
            )}
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 max-w-[1440px] w-full mx-auto print:p-0 print:max-w-none">
          {children}
        </main>
      </div>

      <CommandPalette
        open={paletteOpen}
        onClose={() => setPaletteOpen(false)}
        onToggleTheme={toggleTheme}
      />
    </div>
  );
}

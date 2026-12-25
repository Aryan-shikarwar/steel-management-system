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
  CreditCard,
  HardDrive,
  ExternalLink,
  Menu,
  X,
  LogOut,
  UserCheck,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { createClient } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/env";

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [userEmail, setUserEmail] = useState<string | null>(null);

  useEffect(() => {
    if (!isSupabaseConfigured()) return;
    try {
      const supabase = createClient();
      supabase.auth.getUser().then(({ data }) => {
        if (data?.user?.email) {
          setUserEmail(data.user.email);
        }
      });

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

  const handleSignOut = async () => {
    if (isSupabaseConfigured()) {
      try {
        const supabase = createClient();
        await supabase.auth.signOut();
      } catch (err) {
        console.error("Signout error:", err);
      }
    }
    setUserEmail(null);
    router.push("/admin/login");
  };

  // If on login page, render clean without admin sidebar
  if (pathname === "/admin/login") {
    return <>{children}</>;
  }

  const erpNavItems = [
    { title: "Dashboard Overview", href: "/admin", icon: LayoutDashboard },
    { title: "Products & Items", href: "/admin/inventory/products", icon: Boxes },
    { title: "Inventory & Stock", href: "/admin/inventory", icon: Package },
    { title: "Quotations & Enquiries", href: "/admin/quotations", icon: FileText },
    { title: "Customers & Accounts", href: "/admin/customers", icon: Users },
    { title: "Invoices & Billing", href: "/admin/billing", icon: Receipt },
    { title: "Pending Payments", href: "/admin/billing/payments", icon: CreditCard },
    { title: "Suppliers & Mills", href: "/admin/suppliers", icon: Truck },
    { title: "Storage Management", href: "/admin/storage", icon: HardDrive },
    { title: "GST & System Settings", href: "/admin/settings", icon: Settings },
  ];

  return (
    <div className="min-h-screen bg-slate-100 flex flex-col md:flex-row font-sans">
      {/* Mobile Top Header for Admin */}
      <div className="md:hidden print:hidden bg-steel-navy text-white p-4 flex items-center justify-between border-b border-steel-graphite">
        <div className="flex items-center space-x-2">
          <div className="w-8 h-8 rounded bg-steel-yellow text-steel-navy font-bold flex items-center justify-center text-sm">
            SC
          </div>
          <span className="font-bold text-sm tracking-wide">
            SteelCore ERP
          </span>
        </div>
        <button
          onClick={() => setSidebarOpen(!sidebarOpen)}
          className="p-1.5 rounded text-slate-300 hover:text-white hover:bg-steel-graphite"
          aria-label="Toggle ERP menu"
        >
          {sidebarOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
        </button>
      </div>

      {/* Admin Sidebar Navigation */}
      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-50 w-64 bg-steel-navy text-slate-300 flex flex-col justify-between border-r border-steel-graphite transition-transform duration-200 md:static md:translate-x-0 print:hidden",
          sidebarOpen ? "translate-x-0" : "-translate-x-full"
        )}
      >
        <div>
          {/* Brand & ERP Badge */}
          <div className="p-6 border-b border-steel-graphite/80 flex items-center justify-between">
            <div>
              <Link href="/admin" className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded bg-steel-yellow text-steel-navy font-extrabold flex items-center justify-center text-sm shadow">
                  SC
                </div>
                <div>
                  <h2 className="text-sm font-extrabold text-white uppercase tracking-tight">
                    SteelCore
                  </h2>
                  <span className="text-[10px] font-bold text-steel-yellow uppercase tracking-widest block">
                    Enterprise ERP
                  </span>
                </div>
              </Link>
            </div>
            <button
              onClick={() => setSidebarOpen(false)}
              className="md:hidden text-slate-400 hover:text-white"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Navigation Items */}
          <div className="px-3 py-6 space-y-1">
            <span className="px-3 text-[10px] font-bold text-slate-400 uppercase tracking-widest block mb-2">
              ERP Modules (Supabase RLS Protected)
            </span>
            {erpNavItems.map((item) => {
              const Icon = item.icon;
              const isActive = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setSidebarOpen(false)}
                  className={cn(
                    "flex items-center gap-3 px-3.5 py-2.5 rounded-sm text-xs font-semibold tracking-wide transition-all",
                    isActive
                      ? "bg-steel-yellow text-steel-navy font-bold shadow-sm"
                      : "text-slate-300 hover:text-white hover:bg-steel-graphite/60"
                  )}
                >
                  <Icon className="w-4 h-4 flex-shrink-0" />
                  <span>{item.title}</span>
                </Link>
              );
            })}
          </div>
        </div>

        {/* Sidebar Footer */}
        <div className="p-4 border-t border-steel-graphite/80 space-y-3 bg-steel-navy-dark">
          {userEmail && (
            <div className="px-2 py-1.5 bg-steel-graphite/60 rounded text-[11px] text-slate-300 flex items-center gap-2 truncate">
              <UserCheck className="w-3.5 h-3.5 text-steel-yellow flex-shrink-0" />
              <span className="truncate">{userEmail}</span>
            </div>
          )}

          <Link
            href="/"
            className="flex items-center justify-between text-xs font-semibold text-steel-yellow hover:text-white transition-colors p-2 rounded bg-steel-graphite/40"
          >
            <span>Return to Public Site</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </Link>
        </div>
      </aside>

      {/* Main Admin Content Container */}
      <div className="flex-1 flex flex-col min-w-0 overflow-y-auto print:overflow-visible">
        {/* Top Admin Bar */}
        <header className="bg-white border-b border-slate-200 px-6 py-4 flex items-center justify-between print:hidden">
          <div className="flex items-center gap-3">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
              Module:
            </span>
            <span className="text-sm font-extrabold text-steel-navy">
              {erpNavItems
                .filter((n) => (n.href === "/admin" ? pathname === "/admin" : pathname === n.href || pathname.startsWith(`${n.href}/`)))
                .sort((a, b) => b.href.length - a.href.length)[0]?.title || "Administration"}
            </span>
          </div>

          <div className="flex items-center space-x-4 text-xs">
            {userEmail ? (
              <div className="flex items-center gap-3">
                <span className="hidden sm:inline-block text-[11px] text-slate-500 font-medium">
                  Signed in as <strong className="text-steel-navy">{userEmail}</strong>
                </span>
                <button
                  onClick={handleSignOut}
                  className="flex items-center gap-1.5 text-slate-600 hover:text-red-600 font-semibold"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>Sign Out</span>
                </button>
              </div>
            ) : (
              <Link
                href="/admin/login"
                className="flex items-center gap-1.5 text-slate-600 hover:text-steel-navy font-semibold"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Staff Login</span>
              </Link>
            )}
          </div>
        </header>

        {/* Content Body */}
        <main className="flex-1 p-6 sm:p-8 bg-slate-50">{children}</main>
      </div>
    </div>
  );
}

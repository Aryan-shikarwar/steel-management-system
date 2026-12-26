"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Bell, ShieldCheck, AlertTriangle, Database } from "lucide-react";

export function NotificationCenter() {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onClick);
    window.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onClick);
      window.removeEventListener("keydown", onKey);
    };
  }, []);

  const items = [
    {
      id: "n-1",
      icon: ShieldCheck,
      title: "Pending Migrations (013–018)",
      detail: "Verify a database backup before applying migrations 013–018 on staging.",
      href: "/admin/storage",
      tone: "text-status-success",
    },
    {
      id: "n-2",
      icon: AlertTriangle,
      title: "Low-Stock Monitor",
      detail: "Review SKUs at or below reorder threshold in Inventory.",
      href: "/admin/inventory/low-stock",
      tone: "text-status-warning",
    },
    {
      id: "n-3",
      icon: Database,
      title: "Backup Configuration",
      detail: "Confirm storage vault credentials & CRON_SECRET in environment.",
      href: "/admin/settings",
      tone: "text-status-info",
    },
  ];

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label="Open notifications"
        aria-expanded={open}
        className="relative h-9 w-9 inline-flex items-center justify-center rounded-sm border border-concrete dark:border-basalt-700 bg-paper dark:bg-basalt-900 text-ink-muted dark:text-mineral/75 hover:border-ink hover:text-ink transition-colors"
      >
        <Bell className="w-4 h-4" />
        <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-oxide" />
      </button>

      {open && (
        <div
          role="region"
          aria-label="Notifications"
          className="sc-popover-in absolute right-0 mt-2 w-80 bg-paper dark:bg-basalt-900 border border-concrete dark:border-basalt-700 rounded-sm shadow-elevation-3 z-50 overflow-hidden"
        >
          <div className="px-4 py-2.5 bg-ink text-paper border-b border-basalt-700 flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider font-heading">
              Operational Notices
            </span>
            <span className="font-mono text-[10px] text-oxide-light">SYSTEM</span>
          </div>
          <ul className="divide-y divide-mist-border dark:divide-graphite-700">
            {items.map((item) => {
              const Icon = item.icon;
              return (
                <li key={item.id}>
                  <Link
                    href={item.href}
                    onClick={() => setOpen(false)}
                    className="flex items-start gap-3 px-4 py-3 hover:bg-mist-soft dark:hover:bg-graphite-800 transition-colors"
                  >
                    <Icon className={`w-4 h-4 flex-shrink-0 mt-0.5 ${item.tone}`} />
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-graphite dark:text-mist">
                        {item.title}
                      </p>
                      <p className="text-[11px] text-slate-600 dark:text-slate-400 mt-0.5 leading-relaxed">
                        {item.detail}
                      </p>
                    </div>
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </div>
  );
}

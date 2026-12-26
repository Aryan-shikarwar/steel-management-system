"use client";

import React, { useEffect, useId, useRef } from "react";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";

export interface DrawerProps {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  side?: "right" | "left";
  children: React.ReactNode;
  className?: string;
}

export function Drawer({
  open,
  onClose,
  title,
  description,
  side = "right",
  children,
  className,
}: DrawerProps) {
  const titleId = useId();
  const closeRef = useRef<HTMLButtonElement>(null);
  const triggerRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!open) return;
    triggerRef.current = document.activeElement as HTMLElement | null;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeRef.current?.focus();

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKeyDown);

    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = prevOverflow;
      triggerRef.current?.focus();
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex">
      <div
        className="sc-backdrop-in fixed inset-0 bg-ink/45"
        aria-hidden="true"
        onClick={onClose}
      />
      <aside
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className={cn(
          "relative z-10 w-full max-w-md h-full bg-paper border-concrete flex flex-col dark:bg-basalt-900 dark:border-basalt-700",
          side === "right" ? "ml-auto border-l sc-drawer-right-in" : "mr-auto border-r sc-drawer-left-in",
          className
        )}
      >
        <div className="px-5 py-4 border-b border-concrete flex items-start justify-between gap-3 dark:border-basalt-700">
          <div className="min-w-0">
            <h2 id={titleId} className="font-heading text-lg font-semibold text-ink dark:text-mineral">
              {title}
            </h2>
            {description && (
              <p className="text-xs text-ink-muted mt-0.5 dark:text-mineral/70">{description}</p>
            )}
          </div>
          <button
            ref={closeRef}
            type="button"
            aria-label="Close drawer"
            onClick={onClose}
            className="p-1.5 text-ink-muted hover:text-ink hover:bg-mineral-deep rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-oxide"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto p-5">{children}</div>
      </aside>
    </div>
  );
}

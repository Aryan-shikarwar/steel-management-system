"use client";

import React from "react";
import { cn } from "@/lib/utils";

export interface TabItem<T extends string = string> {
  value: T;
  label: string;
  count?: number;
  disabled?: boolean;
}

export interface TabsProps<T extends string = string> {
  items: readonly TabItem<T>[];
  value: T;
  onChange: (value: T) => void;
  ariaLabel?: string;
  className?: string;
}

export function Tabs<T extends string = string>({
  items,
  value,
  onChange,
  ariaLabel = "Section tabs",
  className,
}: TabsProps<T>) {
  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    const enabled = items.filter((i) => !i.disabled);
    const idx = enabled.findIndex((i) => i.value === value);
    if (idx === -1 || enabled.length === 0) return;

    if (e.key === "ArrowRight") {
      e.preventDefault();
      onChange(enabled[(idx + 1) % enabled.length].value);
    } else if (e.key === "ArrowLeft") {
      e.preventDefault();
      onChange(enabled[(idx - 1 + enabled.length) % enabled.length].value);
    } else if (e.key === "Home") {
      e.preventDefault();
      onChange(enabled[0].value);
    } else if (e.key === "End") {
      e.preventDefault();
      onChange(enabled[enabled.length - 1].value);
    }
  };

  return (
    <div
      role="tablist"
      aria-label={ariaLabel}
      onKeyDown={handleKeyDown}
      className={cn(
        "flex items-center gap-1 overflow-x-auto border-b border-concrete dark:border-basalt-700",
        className
      )}
    >
      {items.map((item) => {
        const active = item.value === value;
        return (
          <button
            key={item.value}
            type="button"
            role="tab"
            aria-selected={active}
            tabIndex={active ? 0 : -1}
            disabled={item.disabled}
            onClick={() => onChange(item.value)}
            className={cn(
              "px-3.5 py-2.5 text-xs font-semibold tracking-[0.02em] whitespace-nowrap border-b-2 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-oxide disabled:opacity-40 disabled:cursor-not-allowed",
              active
                ? "border-forest text-ink dark:border-oxide-light dark:text-mineral"
                : "border-transparent text-ink-muted hover:text-ink hover:border-concrete-strong dark:text-mineral/70 dark:hover:text-mineral"
            )}
          >
            <span>{item.label}</span>
            {typeof item.count === "number" && (
              <span className="ml-1.5 font-mono text-[10px] text-ink-subtle tabular-nums">
                {item.count}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}

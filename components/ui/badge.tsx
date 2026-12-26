import React from "react";
import { cn } from "@/lib/utils";

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: "default" | "graphite" | "steelblue" | "copper" | "success" | "warning" | "danger" | "info";
}

export function Badge({
  className,
  variant = "default",
  children,
  ...props
}: BadgeProps) {
  const variants = {
    default:
      "bg-mineral-deep text-basalt border border-mineral-border-strong dark:bg-basalt-800 dark:text-mineral dark:border-basalt-700",
    graphite: "bg-basalt text-mineral-surface border border-basalt",
    steelblue: "bg-pine text-mineral-surface border border-pine",
    copper:
      "bg-oxide-soft text-oxide-dark border border-oxide/35 dark:bg-oxide/20 dark:text-oxide-light dark:border-oxide/45",
    success:
      "bg-pine-soft text-pine-dark border border-pine/30 dark:bg-pine/30 dark:text-[#CBE0D5] dark:border-pine/60",
    warning:
      "bg-[#F6EFE1] text-[#6B4A14] border border-[#C9A86A] dark:bg-[#3A2D15] dark:text-[#EED3A1] dark:border-[#6B5328]",
    danger:
      "bg-[#F7E6E4] text-[#7D241C] border border-[#C98A84] dark:bg-[#3B1C19] dark:text-[#F0B4AE] dark:border-[#7A352E]",
    info:
      "bg-[#E7EEF0] text-[#2A424A] border border-[#A8BDC4] dark:bg-[#1B2B30] dark:text-[#BBD3DA] dark:border-[#39555F]",
  };

  return (
    <span
      className={cn(
        "inline-flex items-center px-2 py-0.5 font-mono text-[10px] font-medium tracking-[0.06em] rounded-xs leading-none uppercase",
        variants[variant],
        className
      )}
      {...props}
    >
      {children}
    </span>
  );
}

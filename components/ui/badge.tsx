import React from "react";
import { cn } from "@/lib/utils";

interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: "yellow" | "navy" | "graphite" | "outline" | "demo" | "success";
}

export function Badge({
  className,
  variant = "graphite",
  children,
  ...props
}: BadgeProps) {
  const variants = {
    yellow: "bg-steel-yellow text-steel-navy font-semibold",
    navy: "bg-steel-navy text-white",
    graphite: "bg-steel-graphite text-steel-off-white",
    outline: "border border-steel-graphite text-steel-graphite bg-transparent",
    demo: "bg-amber-100 text-amber-900 border border-amber-300 font-medium",
    success: "bg-emerald-100 text-emerald-800 border border-emerald-300",
  };

  return (
    <span
      className={cn(
        "inline-flex items-center px-2.5 py-0.5 rounded-sm text-xs tracking-wider uppercase font-medium",
        variants[variant],
        className
      )}
      {...props}
    >
      {children}
    </span>
  );
}


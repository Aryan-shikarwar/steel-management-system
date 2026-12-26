import React from "react";
import { cn } from "@/lib/utils";

export interface PageContainerProps extends React.HTMLAttributes<HTMLDivElement> {
  width?: "marketing" | "editorial" | "erp" | "narrow";
}

const WIDTH_CLASSES = {
  marketing: "max-w-[1280px]",
  editorial: "max-w-[1120px]",
  erp: "max-w-[1440px]",
  narrow: "max-w-[760px]",
} as const;

export function PageContainer({
  width = "marketing",
  className,
  ...props
}: PageContainerProps) {
  return (
    <div
      className={cn("w-full mx-auto px-4 sm:px-6 lg:px-8", WIDTH_CLASSES[width], className)}
      {...props}
    />
  );
}

export interface EditorialGridProps extends React.HTMLAttributes<HTMLDivElement> {
  ratio?: "equal" | "7/5" | "5/7" | "8/4" | "4/8" | "12";
  gap?: "tight" | "normal" | "wide";
}

const GAP_CLASSES = {
  tight: "gap-4",
  normal: "gap-6 lg:gap-8",
  wide: "gap-8 lg:gap-12",
} as const;

export function EditorialGrid({
  ratio = "12",
  gap = "normal",
  className,
  children,
  ...props
}: EditorialGridProps) {
  const layout = {
    "12": "grid-cols-1 lg:grid-cols-12",
    equal: "grid-cols-1 md:grid-cols-2",
    "7/5": "grid-cols-1 lg:grid-cols-[7fr_5fr]",
    "5/7": "grid-cols-1 lg:grid-cols-[5fr_7fr]",
    "8/4": "grid-cols-1 lg:grid-cols-[8fr_4fr]",
    "4/8": "grid-cols-1 lg:grid-cols-[4fr_8fr]",
  }[ratio];

  return (
    <div className={cn("grid items-start", layout, GAP_CLASSES[gap], className)} {...props}>
      {children}
    </div>
  );
}

export interface SectionRuleProps extends React.HTMLAttributes<HTMLDivElement> {
  index?: string;
  label?: string;
  meta?: string;
}

export function SectionRule({ index, label, meta, className, ...props }: SectionRuleProps) {
  return (
    <div
      className={cn(
        "flex items-baseline justify-between gap-4 border-b border-concrete pb-2.5",
        className
      )}
      {...props}
    >
      <div className="flex items-baseline gap-2.5 min-w-0">
        {index && (
          <span className="font-mono text-[11px] font-medium text-oxide-dark tracking-[0.1em]">
            {index}
          </span>
        )}
        {label && (
          <span className="font-mono text-[11px] uppercase tracking-[0.12em] text-ink-muted truncate">
            {label}
          </span>
        )}
      </div>
      {meta && (
        <span className="hidden sm:inline font-mono text-[10px] uppercase tracking-[0.12em] text-ink-subtle whitespace-nowrap">
          {meta}
        </span>
      )}
    </div>
  );
}

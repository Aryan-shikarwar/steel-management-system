import React from "react";
import Link from "next/link";
import { AlertCircle, ChevronRight, Inbox, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

/** Editorial breadcrumb trail with crisp hairline separators */
export function Breadcrumbs({
  items,
  className,
}: {
  items: Array<{ label: string; href?: string }>;
  className?: string;
}) {
  return (
    <nav aria-label="Breadcrumb" className={cn("flex items-center flex-wrap gap-1.5 text-xs text-slag", className)}>
      {items.map((item, idx) => {
        const isLast = idx === items.length - 1;
        return (
          <React.Fragment key={`${item.label}-${idx}`}>
            {idx > 0 && <ChevronRight className="w-3.5 h-3.5 text-slag-light flex-shrink-0" />}
            {item.href && !isLast ? (
              <Link href={item.href} className="hover:text-basalt transition-colors">
                {item.label}
              </Link>
            ) : (
              <span className={cn(isLast && "text-basalt font-semibold")} aria-current={isLast ? "page" : undefined}>
                {item.label}
              </span>
            )}
          </React.Fragment>
        );
      })}
    </nav>
  );
}

export function EmptyState({
  title,
  description,
  action,
  className,
}: {
  title: string;
  description: string;
  action?: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "border border-mineral-border bg-mineral-surface dark:bg-basalt-900 dark:border-basalt-700 px-6 py-12 text-center space-y-2.5",
        className
      )}
    >
      <Inbox className="w-6 h-6 text-slag mx-auto stroke-[1.5]" />
      <p className="font-heading text-lg font-bold uppercase tracking-wide text-basalt dark:text-mineral">
        {title}
      </p>
      <p className="text-xs text-slag dark:text-mineral/70 max-w-md mx-auto leading-relaxed">
        {description}
      </p>
      {action && <div className="pt-2">{action}</div>}
    </div>
  );
}

export function LoadingState({
  label = "Loading records…",
  className,
}: {
  label?: string;
  className?: string;
}) {
  return (
    <div
      role="status"
      aria-live="polite"
      className={cn(
        "border border-mineral-border bg-mineral-surface dark:bg-basalt-900 dark:border-basalt-700 px-6 py-10 flex items-center justify-center gap-2.5 text-xs font-mono text-slag",
        className
      )}
    >
      <Loader2 className="w-4 h-4 animate-spin text-pine dark:text-oxide-light" />
      <span>{label}</span>
    </div>
  );
}

export function ErrorState({
  title = "Unable to load data",
  message,
  action,
  className,
}: {
  title?: string;
  message: string;
  action?: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      role="alert"
      className={cn(
        "border border-[#C98A84] bg-[#F7E6E4] dark:bg-[#3B1C19] dark:border-[#7A352E] px-5 py-4 text-xs text-[#7D241C] dark:text-[#F0B4AE] flex items-start gap-3",
        className
      )}
    >
      <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
      <div className="space-y-1">
        <p className="font-bold uppercase tracking-wide text-[11px]">{title}</p>
        <p className="leading-relaxed">{message}</p>
        {action && <div className="pt-2">{action}</div>}
      </div>
    </div>
  );
}

/** Lightweight CSS-only accessible tooltip (zero JS bundle cost) */
export function Tooltip({
  text,
  children,
}: {
  text: string;
  children: React.ReactNode;
}) {
  return (
    <span className="relative inline-flex group/tip">
      {children}
      <span
        role="tooltip"
        className="pointer-events-none absolute bottom-full left-1/2 -translate-x-1/2 mb-1.5 px-2 py-1 bg-basalt text-mineral-surface font-mono text-[10px] whitespace-nowrap opacity-0 group-hover/tip:opacity-100 group-focus-within/tip:opacity-100 transition-opacity z-30"
      >
        {text}
      </span>
    </span>
  );
}

import React from "react";
import { AlertCircle, CheckCircle2, Info, ShieldAlert } from "lucide-react";
import { cn } from "@/lib/utils";

export interface AlertProps extends React.HTMLAttributes<HTMLDivElement> {
  variant?: "neutral" | "info" | "success" | "warning" | "error";
  title?: string;
}

const ALERT_STYLES = {
  neutral:
    "bg-paper border-concrete text-ink border-l-2 border-l-ink dark:bg-basalt-900 dark:border-basalt-700 dark:text-mineral",
  info:
    "bg-status-info-bg border-status-info-border text-status-info border-l-2 border-l-status-info dark:bg-[#1B2B36] dark:border-[#365063] dark:text-[#BBD3E2]",
  success:
    "bg-status-success-bg border-status-success-border text-status-success border-l-2 border-l-status-success dark:bg-[#1F3328] dark:border-[#3B5C49] dark:text-[#B8DAC7]",
  warning:
    "bg-status-warning-bg border-status-warning-border text-status-warning border-l-2 border-l-status-warning dark:bg-[#362A15] dark:border-[#634E27] dark:text-[#EED3A1]",
  error:
    "bg-status-error-bg border-status-error-border text-status-error border-l-2 border-l-status-error dark:bg-[#391D1A] dark:border-[#733630] dark:text-[#F0B4AE]",
} as const;

const ALERT_ICONS = {
  neutral: Info,
  info: Info,
  success: CheckCircle2,
  warning: AlertCircle,
  error: ShieldAlert,
} as const;

export function Alert({
  variant = "neutral",
  title,
  children,
  className,
  ...props
}: AlertProps) {
  const Icon = ALERT_ICONS[variant];
  return (
    <div
      role={variant === "error" ? "alert" : "status"}
      className={cn(
        "sc-fade-in flex items-start gap-3 px-4 py-3 border rounded-sm text-xs leading-relaxed",
        ALERT_STYLES[variant],
        className
      )}
      {...props}
    >
      <Icon className="w-4 h-4 flex-shrink-0 mt-0.5 stroke-[1.75]" aria-hidden="true" />
      <div className="min-w-0 space-y-0.5">
        {title && <p className="font-semibold tracking-[0.01em]">{title}</p>}
        <div>{children}</div>
      </div>
    </div>
  );
}

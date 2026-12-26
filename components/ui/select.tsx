import React from "react";
import { cn } from "@/lib/utils";

export interface SelectProps extends React.SelectHTMLAttributes<HTMLSelectElement> {
  label?: string;
  error?: string;
  helperText?: string;
  options: { label: string; value: string }[];
}

export const Select = React.forwardRef<HTMLSelectElement, SelectProps>(
  ({ className, label, error, helperText, id, options, required, ...props }, ref) => {
    const generatedId = React.useId();
    const cleanLabel = label ? label.replace(/\s*\*+$/, "").trim() : "";
    const selectId = id || generatedId;
    const errorId = error ? `${selectId}-error` : undefined;
    const helperId = helperText && !error ? `${selectId}-helper` : undefined;

    return (
      <div className="w-full space-y-1.5 text-left">
        {cleanLabel && (
          <label
            htmlFor={selectId}
            className="block text-[11px] font-semibold uppercase tracking-wider text-steelblue dark:text-slate-300"
          >
            {cleanLabel}
            {required && <span className="text-copper-dark dark:text-copper-light ml-1">*</span>}
          </label>
        )}
        <select
          id={selectId}
          ref={ref}
          required={required}
          aria-invalid={Boolean(error)}
          aria-describedby={errorId || helperId}
          className={cn(
            "w-full h-10 px-3 bg-white border border-mist-border rounded-sm text-sm text-graphite transition-colors",
            "focus:outline-none focus:ring-2 focus:ring-copper/70 focus:border-copper",
            "dark:bg-graphite-900 dark:border-graphite-700 dark:text-mist",
            error && "border-red-600 focus:ring-red-500 focus:border-red-600",
            className
          )}
          {...props}
        >
          {options.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
        {error && (
          <p id={errorId} className="text-xs text-red-700 dark:text-red-400 font-medium">
            {error}
          </p>
        )}
        {helperText && !error && (
          <p id={helperId} className="text-xs text-slate-600 dark:text-slate-400">
            {helperText}
          </p>
        )}
      </div>
    );
  }
);

Select.displayName = "Select";

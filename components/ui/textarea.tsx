import React from "react";
import { cn } from "@/lib/utils";

export interface TextareaProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string;
  error?: string;
  helperText?: string;
}

export const Textarea = React.forwardRef<HTMLTextAreaElement, TextareaProps>(
  ({ className, label, error, helperText, id, required, ...props }, ref) => {
    const generatedId = React.useId();
    const cleanLabel = label ? label.replace(/\s*\*+$/, "").trim() : "";
    const inputId = id || generatedId;
    const errorId = error ? `${inputId}-error` : undefined;
    const helperId = helperText && !error ? `${inputId}-helper` : undefined;

    return (
      <div className="w-full space-y-1.5 text-left">
        {cleanLabel && (
          <label
            htmlFor={inputId}
            className="block text-[11px] font-semibold uppercase tracking-wider text-steelblue dark:text-slate-300"
          >
            {cleanLabel}
            {required && <span className="text-copper-dark dark:text-copper-light ml-1">*</span>}
          </label>
        )}
        <textarea
          id={inputId}
          ref={ref}
          required={required}
          aria-invalid={Boolean(error)}
          aria-describedby={errorId || helperId}
          className={cn(
            "w-full min-h-[96px] p-3 bg-white border border-mist-border rounded-sm text-sm text-graphite placeholder:text-slate-400 transition-colors",
            "focus:outline-none focus:ring-2 focus:ring-copper/70 focus:border-copper",
            "dark:bg-graphite-900 dark:border-graphite-700 dark:text-mist dark:placeholder:text-slate-500",
            error && "border-red-600 focus:ring-red-500 focus:border-red-600",
            className
          )}
          {...props}
        />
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

Textarea.displayName = "Textarea";

import React from "react";
import { cn } from "@/lib/utils";

export interface TextareaProps
  extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string;
  error?: string;
  helperText?: string;
}

export const Textarea = React.forwardRef<HTMLTextAreaElement, TextareaProps>(
  ({ className, label, error, helperText, id, required, ...props }, ref) => {
    const cleanLabel = label ? label.replace(/\s*\*+$/, "").trim() : "";
    const inputId = id || (cleanLabel ? cleanLabel.toLowerCase().replace(/[^a-z0-9]/g, "-") : undefined);

    return (
      <div className="w-full space-y-1.5 text-left">
        {cleanLabel && (
          <label
            htmlFor={inputId}
            className="block text-xs font-bold uppercase tracking-wider text-steel-navy"
          >
            {cleanLabel}
            {required && <span className="text-red-500 font-bold ml-1">*</span>}
          </label>
        )}
        <textarea
          id={inputId}
          ref={ref}
          required={required}
          className={cn(
            "w-full px-4 py-2.5 bg-white border border-slate-300 rounded-sm text-steel-navy placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-steel-yellow focus:border-steel-navy transition-all text-sm min-h-[100px] resize-y",
            error && "border-red-500 focus:ring-red-400",
            className
          )}
          {...props}
        />
        {helperText && !error && (
          <p className="text-xs text-slate-500">{helperText}</p>
        )}
        {error && <p className="text-xs text-red-600 font-medium">{error}</p>}
      </div>
    );
  }
);

Textarea.displayName = "Textarea";

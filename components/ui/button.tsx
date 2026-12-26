import React from "react";
import { cn } from "@/lib/utils";
import { Loader2 } from "lucide-react";

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "secondary" | "outline" | "ghost" | "danger" | "copper" | "navy";
  size?: "sm" | "md" | "lg";
  isLoading?: boolean;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      className,
      variant = "primary",
      size = "md",
      isLoading = false,
      disabled,
      children,
      ...props
    },
    ref
  ) => {
    const baseStyles =
      "inline-flex items-center justify-center font-medium transition-[background-color,border-color,color,transform,box-shadow] duration-[140ms] ease-[cubic-bezier(0.22,1,0.36,1)] active:translate-y-[0.5px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-copper focus-visible:ring-offset-2 focus-visible:ring-offset-mist disabled:opacity-50 disabled:cursor-not-allowed disabled:active:translate-y-0 select-none rounded-lg whitespace-nowrap";

    const variants = {
      primary:
        "bg-steel text-white hover:bg-steel-hover active:bg-steel-dark border border-steel shadow-elevation-1",
      copper:
        "bg-[#9A5B00] text-white hover:bg-[#824C00] active:bg-[#6E4000] border border-[#824C00] shadow-elevation-1",
      secondary:
        "bg-gunmetal text-[#F8F9FC] hover:bg-gunmetal-700 active:bg-gunmetal-950 border border-gunmetal dark:bg-steel dark:hover:bg-steel-hover",
      navy:
        "bg-gunmetal text-[#F8F9FC] hover:bg-gunmetal-700 active:bg-gunmetal-950 border border-gunmetal dark:bg-steel dark:hover:bg-steel-hover",
      outline:
        "bg-white text-gunmetal border border-mist-border-strong hover:border-gunmetal hover:bg-mist-deep active:bg-silver-light dark:bg-gunmetal-900 dark:text-[#F8F9FC] dark:border-gunmetal-700 dark:hover:bg-gunmetal-800",
      ghost:
        "bg-transparent text-ink-muted hover:bg-mist-deep hover:text-gunmetal active:bg-silver-light dark:text-[#CBD5E1] dark:hover:bg-gunmetal-800 dark:hover:text-[#F8F9FC]",
      danger:
        "bg-[#9B2C2C] text-white hover:bg-[#822222] active:bg-[#6A1B1B] border border-[#822222]",
    };

    const sizes = {
      sm: "h-9 px-3.5 text-xs gap-1.5",
      md: "h-10 px-4.5 text-sm gap-2",
      lg: "h-12 px-6 text-sm gap-2 font-semibold",
    };

    return (
      <button
        ref={ref}
        disabled={disabled || isLoading}
        aria-busy={isLoading || undefined}
        className={cn(baseStyles, variants[variant], sizes[size], className)}
        {...props}
      >
        {isLoading && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
        {children}
      </button>
    );
  }
);

Button.displayName = "Button";

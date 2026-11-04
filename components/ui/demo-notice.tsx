import React from "react";
import { Info } from "lucide-react";
import { cn } from "@/lib/utils";

interface DemoNoticeProps {
  title?: string;
  message?: string;
  className?: string;
}

export function DemoNotice({
  title = "Phase 1 Demonstration Mode",
  message = "This interface represents the frontend architecture for Sri Jenukal Steel & Hardware. Form submissions and specifications are in demonstration mode until client verification and ERP backend integration.",
  className,
}: DemoNoticeProps) {
  return (
    <div
      className={cn(
        "rounded border border-amber-300 bg-amber-50/90 p-3.5 text-amber-900 text-xs flex items-start gap-3",
        className
      )}
    >
      <Info className="w-4 h-4 text-amber-700 flex-shrink-0 mt-0.5" />
      <div>
        <p className="font-bold text-amber-950 uppercase tracking-wider text-[11px]">
          {title}
        </p>
        <p className="mt-0.5 leading-relaxed text-amber-900/90">{message}</p>
      </div>
    </div>
  );
}


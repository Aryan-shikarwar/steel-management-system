import React from "react";
import Link from "next/link";

export function TopBar() {
  return (
    <div className="surface-gunmetal text-[#CBD5E1] border-b border-white/10 text-xs">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-9 flex items-center justify-between gap-4">
        <div className="flex items-center gap-2.5 min-w-0 truncate">
          <span className="inline-flex items-center gap-1.5 text-copper-light font-medium">
            <span className="w-1.5 h-1.5 rounded-full bg-copper-light" aria-hidden="true" />
            Demo build
          </span>
          <span className="hidden md:inline text-white/25">·</span>
          <span className="hidden md:inline truncate text-[#CBD5E1]/90">
            Steel distribution &amp; inventory ERP using illustrative sample data
          </span>
        </div>
        <div className="flex items-center gap-4 flex-shrink-0">
          <Link
            href="/demo/admin"
            className="text-copper-light hover:text-white transition-colors font-medium"
          >
            Admin demo
          </Link>
          <span className="hidden sm:inline text-white/25">·</span>
          <Link
            href="/demo"
            className="hidden sm:inline text-[#F8F9FC] hover:text-copper-light transition-colors font-medium"
          >
            Guided tour
          </Link>
          <span className="hidden sm:inline text-white/25">·</span>
          <Link
            href="/admin"
            prefetch={false}
            className="hidden sm:inline text-[#CBD5E1] hover:text-copper-light font-medium transition-colors"
          >
            ERP console
          </Link>
        </div>
      </div>
    </div>
  );
}

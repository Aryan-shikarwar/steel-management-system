import React from "react";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { siteConfig } from "@/lib/config/site";

export function Footer() {
  const year = new Date().getFullYear();

  return (
    <footer className="surface-gunmetal text-[#CBD5E1] border-t border-white/10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-10">
          <div className="lg:col-span-5 space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-[#9A5B00] text-white font-heading font-semibold text-base flex items-center justify-center border border-white/15">
                {siteConfig.initials}
              </div>
              <div>
                <p className="font-heading text-2xl font-medium text-[#F8F9FC] leading-none">
                  SteelCore ERP
                </p>
                <p className="text-xs text-[#94A3B8] mt-1">
                  Steel distribution &amp; operations platform
                </p>
              </div>
            </div>
            <p className="text-sm leading-relaxed text-[#CBD5E1]/90 max-w-md">
              Software platform showcase demonstrating steel inventory ledgers, theoretical section weight calculations, BOQ verification workflows, GST billing, heat and batch traceability, and dispatch tracking.
            </p>
            <p className="text-xs font-medium text-copper-light">
              Demonstration build — not an operating steel supplier.
            </p>
          </div>

          <div className="lg:col-span-2 space-y-3">
            <h3 className="font-sans text-xs font-semibold tracking-wide text-[#F8F9FC]">
              Navigation
            </h3>
            <ul className="space-y-2.5 text-sm text-[#CBD5E1]/85">
              <li><Link href="/" className="hover:text-white transition-colors">Overview</Link></li>
              <li><Link href="/#platform" className="hover:text-white transition-colors">Platform modules</Link></li>
              <li><Link href="/products" className="hover:text-white transition-colors">Demo catalogue</Link></li>
              <li><Link href="/services" className="hover:text-white transition-colors">Fulfillment modes</Link></li>
              <li><Link href="/about" className="hover:text-white transition-colors">About project</Link></li>
              <li><Link href="/contact" className="hover:text-white transition-colors">Enquiry form</Link></li>
            </ul>
          </div>

          <div className="lg:col-span-3 space-y-3">
            <h3 className="font-sans text-xs font-semibold tracking-wide text-[#F8F9FC]">
              Tools &amp; documentation
            </h3>
            <ul className="space-y-2.5 text-sm text-[#CBD5E1]/85">
              <li><Link href="/calculator" className="hover:text-white transition-colors">Steel weight calculator</Link></li>
              <li><Link href="/boq" className="hover:text-white transition-colors">BOQ enquiry builder</Link></li>
              <li><Link href="/track" className="hover:text-white transition-colors">Public delivery tracker</Link></li>
              <li><Link href="/admin/analytics" prefetch={false} className="hover:text-white transition-colors">Analytics &amp; reorder advisory</Link></li>
              <li><Link href="/architecture" className="hover:text-white transition-colors">Engineering architecture</Link></li>
              <li><Link href="/demo" className="hover:text-white transition-colors">Guided demo sandbox</Link></li>
            </ul>
          </div>

          <div className="lg:col-span-2 space-y-3">
            <h3 className="font-sans text-xs font-semibold tracking-wide text-[#F8F9FC]">
              Demo access
            </h3>
            <ul className="space-y-2.5 text-sm">
              <li>
                <Link href="/admin" prefetch={false} className="inline-flex items-center gap-1 text-[#F8F9FC] hover:text-copper-light font-medium transition-colors">
                  <span>ERP console</span>
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </Link>
              </li>
              <li>
                <Link href="/portal/login" prefetch={false} className="inline-flex items-center gap-1 text-[#CBD5E1] hover:text-copper-light transition-colors">
                  <span>Customer portal</span>
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </Link>
              </li>
              <li>
                <Link href="/admin/login" prefetch={false} className="inline-flex items-center gap-1 text-[#CBD5E1]/80 hover:text-white transition-colors">
                  <span>Staff sign-in</span>
                  <ArrowUpRight className="w-3 h-3" />
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-12 pt-6 border-t border-white/10 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#94A3B8]">
          <span>© {year} SteelCore ERP — Software showcase &amp; reference architecture</span>
          <span>Illustrative sample data only · No fabricated business metrics</span>
        </div>
      </div>
    </footer>
  );
}

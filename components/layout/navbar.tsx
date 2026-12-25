"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, X, ShieldAlert, ArrowRight, Layers } from "lucide-react";
import { siteConfig } from "@/lib/config/site";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import { QuoteForm } from "@/components/forms/quote-form";
import { cn } from "@/lib/utils";

export function Navbar() {
  const pathname = usePathname();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [quoteModalOpen, setQuoteModalOpen] = useState(false);

  // Close mobile nav when clicking a link
  const closeMobile = () => setMobileMenuOpen(false);

  return (
    <>
      <header className="sticky top-0 z-40 bg-steel-navy border-b border-steel-graphite/50 shadow-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-20">
            {/* Brand Logo & Wordmark */}
            <Link
              href="/"
              className="flex items-center space-x-3 group text-left focus:outline-none"
              onClick={closeMobile}
            >
              <div className="w-11 h-11 bg-steel-yellow rounded flex items-center justify-center font-black text-steel-navy text-xl shadow-md group-hover:scale-105 transition-transform">
                <span className="tracking-tighter">{siteConfig.initials}</span>
              </div>
              <div className="flex flex-col">
                <span className="text-xl font-extrabold tracking-tight text-white uppercase font-sans">
                  {siteConfig.shortName}
                </span>
                <span className="text-[11px] font-semibold tracking-widest text-slate-300 uppercase">
                  Steel &amp; Hardware Management
                </span>
              </div>
            </Link>

            {/* Desktop Navigation */}
            <nav className="hidden lg:flex items-center space-x-1 xl:space-x-2">
              {siteConfig.navigation.map((item) => {
                const isActive =
                  item.href === "/"
                    ? pathname === "/"
                    : pathname === item.href || pathname.startsWith(`${item.href}/`);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={cn(
                      "px-3.5 py-2 rounded-sm text-sm font-semibold tracking-wide transition-all duration-150",
                      isActive
                        ? "text-steel-yellow bg-steel-graphite/60 shadow-inner"
                        : "text-slate-200 hover:text-white hover:bg-steel-graphite/30"
                    )}
                  >
                    {item.title}
                  </Link>
                );
              })}
            </nav>

            {/* Action Buttons */}
            <div className="hidden sm:flex items-center space-x-3">
              <Button
                variant="primary"
                size="md"
                onClick={() => setQuoteModalOpen(true)}
              >
                <span>Get a Quote</span>
                <ArrowRight className="w-4 h-4 ml-1.5" />
              </Button>
            </div>

            {/* Mobile Hamburger Button */}
            <div className="flex items-center sm:hidden space-x-2">
              <Button
                variant="primary"
                size="sm"
                onClick={() => setQuoteModalOpen(true)}
                className="text-xs px-2.5 py-1.5"
              >
                Quote
              </Button>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                className="p-2 rounded-sm text-slate-200 hover:text-white hover:bg-steel-graphite focus:outline-none"
                aria-label="Toggle navigation menu"
              >
                {mobileMenuOpen ? (
                  <X className="w-6 h-6" />
                ) : (
                  <Menu className="w-6 h-6" />
                )}
              </button>
            </div>
          </div>
        </div>

        {/* Mobile Navigation Drawer */}
        {mobileMenuOpen && (
          <div className="lg:hidden bg-steel-navy-dark border-t border-steel-graphite/60 px-4 pt-4 pb-6 space-y-3 animate-in fade-in slide-in-from-top-2">
            <div className="space-y-1">
              {siteConfig.navigation.map((item) => {
                const isActive =
                  item.href === "/"
                    ? pathname === "/"
                    : pathname === item.href || pathname.startsWith(`${item.href}/`);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={closeMobile}
                    className={cn(
                      "block px-4 py-3 rounded text-base font-semibold transition-colors",
                      isActive
                        ? "text-steel-yellow bg-steel-graphite text-left font-bold"
                        : "text-slate-200 hover:text-white hover:bg-steel-graphite/40 text-left"
                    )}
                  >
                    {item.title}
                  </Link>
                );
              })}
            </div>

            <div className="pt-4 border-t border-steel-graphite space-y-3">
              <Button
                variant="primary"
                size="md"
                className="w-full justify-center"
                onClick={() => {
                  closeMobile();
                  setQuoteModalOpen(true);
                }}
              >
                <span>Request Instant Quotation</span>
                <ArrowRight className="w-4 h-4 ml-2" />
              </Button>

              <div className="text-xs text-slate-400 px-2 pt-2 flex flex-col gap-1">
                <span>📍 {siteConfig.contact.address.line1}</span>
                <a
                  href={siteConfig.contact.phone.link}
                  className="text-steel-yellow font-bold"
                >
                  📞 {siteConfig.contact.phone.display}
                </a>
              </div>
            </div>
          </div>
        )}
      </header>

      {/* Global Quotation Request Modal */}
      <Modal
        isOpen={quoteModalOpen}
        onClose={() => setQuoteModalOpen(false)}
        title="Request a Material Quotation"
        subtitle={`Specify product sizes, quantities, and delivery requirements for ${siteConfig.name}.`}
      >
        <QuoteForm onSuccess={() => setQuoteModalOpen(false)} />
      </Modal>
    </>
  );
}


"use client";

import React, { useState, useEffect, useRef, useCallback } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, X, ArrowRight, Calculator } from "lucide-react";
import { siteConfig } from "@/lib/config/site";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export function Navbar() {
  const pathname = usePathname();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [indicator, setIndicator] = useState<{ left: number; width: number; ready: boolean }>({
    left: 0,
    width: 0,
    ready: false,
  });

  const navRef = useRef<HTMLElement>(null);
  const linkRefs = useRef<Record<string, HTMLAnchorElement | null>>({});
  const menuBtnRef = useRef<HTMLButtonElement>(null);
  const drawerRef = useRef<HTMLDivElement>(null);

  const activeHref =
    siteConfig.navigation.find((item) =>
      item.href === "/"
        ? pathname === "/"
        : pathname === item.href || pathname.startsWith(`${item.href}/`)
    )?.href ?? null;

  const updateIndicator = useCallback(() => {
    const navEl = navRef.current;
    const activeEl = activeHref ? linkRefs.current[activeHref] : null;
    if (!navEl || !activeEl) {
      setIndicator((prev) => (prev.ready ? { ...prev, ready: false } : prev));
      return;
    }
    setIndicator({
      left: activeEl.offsetLeft,
      width: activeEl.offsetWidth,
      ready: true,
    });
  }, [activeHref]);

  useEffect(() => {
    updateIndicator();
    const navEl = navRef.current;
    if (!navEl || typeof ResizeObserver === "undefined") {
      window.addEventListener("resize", updateIndicator);
      return () => window.removeEventListener("resize", updateIndicator);
    }
    const ro = new ResizeObserver(updateIndicator);
    ro.observe(navEl);
    window.addEventListener("resize", updateIndicator);
    return () => {
      ro.disconnect();
      window.removeEventListener("resize", updateIndicator);
    };
  }, [updateIndicator, scrolled]);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 36);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    if (!mobileMenuOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setMobileMenuOpen(false);
        menuBtnRef.current?.focus();
      }
    };
    const onPointerDown = (e: MouseEvent) => {
      const target = e.target as Node;
      if (
        drawerRef.current &&
        !drawerRef.current.contains(target) &&
        menuBtnRef.current &&
        !menuBtnRef.current.contains(target)
      ) {
        setMobileMenuOpen(false);
      }
    };
    window.addEventListener("keydown", onKey);
    document.addEventListener("mousedown", onPointerDown);
    return () => {
      window.removeEventListener("keydown", onKey);
      document.removeEventListener("mousedown", onPointerDown);
    };
  }, [mobileMenuOpen]);

  const closeMobile = () => setMobileMenuOpen(false);

  return (
    <header className="sticky top-0 z-40 h-[76px] flex items-center pointer-events-none">
      <div className="w-full max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 pointer-events-auto">
        <div
          className={cn(
            "liquid-glass rounded-full flex items-center justify-between gap-2 sm:gap-4 transition-all duration-[180ms]",
            scrolled
              ? "liquid-glass-scrolled h-[54px] px-3.5 sm:px-4"
              : "h-[60px] px-4 sm:px-5"
          )}
        >
          {/* Brand wordmark */}
          <Link
            href="/"
            onClick={closeMobile}
            className="flex items-center gap-2.5 flex-shrink-0 rounded-full pr-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-copper"
          >
            <span className="w-8 h-8 rounded-full surface-gunmetal text-copper-light font-heading font-semibold text-base flex items-center justify-center border border-white/15 shadow-elevation-1">
              {siteConfig.initials}
            </span>
            <span className="flex flex-col leading-none">
              <span className="font-heading text-[20px] font-medium tracking-[-0.02em] text-gunmetal">
                SteelCore
              </span>
              <span className="font-sans text-[10px] text-ink-subtle hidden sm:block mt-0.5">
                Distribution ERP
              </span>
            </span>
          </Link>

          {/* Desktop links with smooth sliding Midnight Navy pill */}
          <nav
            ref={navRef}
            aria-label="Primary navigation"
            className="hidden lg:flex relative items-center gap-0.5 p-1 rounded-full bg-gunmetal/[0.045]"
          >
            <span
              aria-hidden="true"
              className={cn(
                "pointer-events-none absolute top-1 bottom-1 left-0 rounded-full bg-gunmetal shadow-elevation-1 transition-[transform,width,opacity] duration-[240ms] ease-[cubic-bezier(0.22,1,0.36,1)]",
                indicator.ready ? "opacity-100" : "opacity-0"
              )}
              style={{
                width: `${indicator.width}px`,
                transform: `translateX(${indicator.left}px)`,
              }}
            />

            {siteConfig.navigation.map((item) => {
              const isActive = activeHref === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  ref={(el) => {
                    linkRefs.current[item.href] = el;
                  }}
                  aria-current={isActive ? "page" : undefined}
                  className={cn(
                    "relative z-10 px-3.5 py-1.5 rounded-full text-[13px] font-medium whitespace-nowrap transition-colors duration-[150ms] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-copper",
                    isActive
                      ? "text-[#F8F9FC]"
                      : "text-ink-muted hover:text-gunmetal hover:bg-white/70"
                  )}
                >
                  {item.title}
                </Link>
              );
            })}
          </nav>

          {/* Right actions */}
          <div className="hidden lg:flex items-center gap-2 flex-shrink-0">
            <Link
              href="/portal/login"
              prefetch={false}
              className="px-3.5 py-1.5 rounded-full text-[13px] font-medium text-ink-muted hover:text-gunmetal hover:bg-mist-deep/70 transition-colors"
            >
              Portal
            </Link>
            <Link
              href="/boq"
              className="inline-flex items-center gap-1.5 h-9 px-4 rounded-full bg-steel text-white hover:bg-steel-hover active:bg-steel-dark text-[13px] font-medium shadow-elevation-1 transition-colors duration-[140ms]"
            >
              <span>Request BOQ</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          {/* Mobile trigger */}
          <button
            ref={menuBtnRef}
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            aria-label={mobileMenuOpen ? "Close menu" : "Open menu"}
            aria-expanded={mobileMenuOpen}
            aria-controls="mobile-primary-nav"
            className="lg:hidden h-10 w-10 inline-flex items-center justify-center rounded-full bg-white/90 border border-silver text-gunmetal hover:bg-white active:scale-[0.97] shadow-elevation-1 transition-all duration-[140ms] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-copper"
          >
            {mobileMenuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
          </button>
        </div>

        {/* Floating mobile drawer */}
        {mobileMenuOpen && (
          <div
            ref={drawerRef}
            id="mobile-primary-nav"
            className="lg:hidden sc-popover-in absolute top-[calc(100%+2px)] left-3 right-3 sm:left-6 sm:right-6 z-50 liquid-glass bg-white/95 rounded-2xl p-3.5 space-y-2.5 shadow-elevation-3 max-h-[calc(100vh-120px)] overflow-y-auto"
          >
            <nav aria-label="Mobile navigation" className="space-y-0.5">
              {siteConfig.navigation.map((item) => {
                const isActive = activeHref === item.href;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={closeMobile}
                    aria-current={isActive ? "page" : undefined}
                    className={cn(
                      "flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors duration-[140ms]",
                      isActive
                        ? "bg-gunmetal text-[#F8F9FC]"
                        : "text-ink-muted hover:bg-mist hover:text-gunmetal"
                    )}
                  >
                    <span>{item.title}</span>
                    {isActive && (
                      <span className="w-1.5 h-1.5 rounded-full bg-copper-light" aria-hidden="true" />
                    )}
                  </Link>
                );
              })}
            </nav>

            <div className="pt-2.5 border-t border-silver grid grid-cols-1 sm:grid-cols-2 gap-2">
              <Link href="/calculator" onClick={closeMobile}>
                <Button variant="outline" size="sm" className="w-full justify-center rounded-full">
                  <Calculator className="w-3.5 h-3.5" />
                  <span>Weight calculator</span>
                </Button>
              </Link>
              <Link href="/boq" onClick={closeMobile}>
                <Button variant="primary" size="sm" className="w-full justify-center rounded-full">
                  <span>Submit BOQ enquiry</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Button>
              </Link>
            </div>

            <div className="flex items-center justify-between px-2 pt-1 text-xs text-ink-subtle font-medium">
              <Link href="/portal/login" prefetch={false} onClick={closeMobile} className="hover:text-gunmetal">
                Customer portal
              </Link>
              <Link href="/admin" prefetch={false} onClick={closeMobile} className="text-copper-dark hover:text-gunmetal">
                ERP console
              </Link>
            </div>
          </div>
        )}
      </div>
    </header>
  );
}

import React from "react";
import Link from "next/link";
import {
  MapPin,
  Phone,
  Mail,
  Clock,
  ArrowRight,
  ShieldCheck,
  Building2,
  ExternalLink,
} from "lucide-react";
import { siteConfig } from "@/lib/config/site";
import { PRODUCT_CATEGORIES } from "@/lib/data/products";

export function Footer() {
  const currentYear = 2026;

  return (
    <footer className="bg-steel-navy text-slate-300 border-t-4 border-steel-yellow">
      {/* Main Footer Container */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-16 pb-12">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-10">
          {/* Brand Col (2 cols wide on desktop) */}
          <div className="lg:col-span-2 space-y-5">
            <Link href="/" className="flex items-center space-x-3 group">
              <div className="w-10 h-10 bg-steel-yellow rounded flex items-center justify-center font-black text-steel-navy text-lg shadow">
                <span>SJ</span>
              </div>
              <div>
                <span className="text-xl font-black tracking-tight text-white uppercase font-sans">
                  Sri Jenukal
                </span>
                <span className="block text-[11px] font-semibold tracking-widest text-steel-yellow uppercase">
                  Steel & Hardware • Bengaluru
                </span>
              </div>
            </Link>

            <p className="text-sm text-slate-300 leading-relaxed max-w-sm">
              Supplying premium structural steel, pipes, plates, channels, and industrial hardware for commercial construction, fabrication workshops, and infrastructure projects across Bengaluru and Karnataka.
            </p>

            <div className="pt-2 text-xs text-slate-400 space-y-1">
              <p className="font-semibold text-white uppercase tracking-wider text-[11px]">
                Business Location:
              </p>
              <p className="flex items-start gap-2">
                <MapPin className="w-4 h-4 text-steel-yellow flex-shrink-0 mt-0.5" />
                <span>{siteConfig.contact.address.display}</span>
              </p>
            </div>
          </div>

          {/* Quick Links */}
          <div className="space-y-4">
            <h3 className="text-xs font-bold uppercase tracking-widest text-steel-yellow border-b border-steel-graphite pb-2">
              Navigation
            </h3>
            <ul className="space-y-2.5 text-sm">
              {siteConfig.navigation.map((item) => (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    className="hover:text-steel-yellow transition-colors flex items-center group"
                  >
                    <ArrowRight className="w-3 h-3 text-steel-yellow mr-2 opacity-0 group-hover:opacity-100 transition-opacity" />
                    <span>{item.title}</span>
                  </Link>
                </li>
              ))}
              <li>
                <Link
                  href="/admin"
                  className="hover:text-steel-yellow transition-colors flex items-center group text-slate-400"
                >
                  <ArrowRight className="w-3 h-3 text-steel-yellow mr-2 opacity-0 group-hover:opacity-100 transition-opacity" />
                  <span>ERP Admin Portal</span>
                </Link>
              </li>
            </ul>
          </div>

          {/* Product Categories */}
          <div className="space-y-4">
            <h3 className="text-xs font-bold uppercase tracking-widest text-steel-yellow border-b border-steel-graphite pb-2">
              Product Categories
            </h3>
            <ul className="space-y-2 text-xs">
              {PRODUCT_CATEGORIES.slice(0, 7).map((cat) => (
                <li key={cat.id}>
                  <Link
                    href={`/products?category=${cat.slug}`}
                    className="hover:text-white transition-colors block text-slate-300 hover:translate-x-1 duration-150"
                  >
                    {cat.name}
                  </Link>
                </li>
              ))}
              <li>
                <Link
                  href="/products"
                  className="text-steel-yellow hover:underline font-semibold block pt-1"
                >
                  View All 10 Categories →
                </Link>
              </li>
            </ul>
          </div>

          {/* Contact & Hours */}
          <div className="space-y-4">
            <h3 className="text-xs font-bold uppercase tracking-widest text-steel-yellow border-b border-steel-graphite pb-2">
              Contact & Hours
            </h3>
            <ul className="space-y-3 text-xs">
              <li>
                <span className="block text-slate-400 text-[11px] uppercase">Phone Enquiries:</span>
                <a
                  href={siteConfig.contact.phone.link}
                  className="text-white font-bold hover:text-steel-yellow transition-colors text-sm"
                >
                  {siteConfig.contact.phone.display}
                </a>
              </li>
              <li>
                <span className="block text-slate-400 text-[11px] uppercase">WhatsApp Orders:</span>
                <a
                  href={siteConfig.contact.whatsapp.link}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-steel-yellow font-bold hover:underline"
                >
                  Chat with Sales Desk
                </a>
              </li>
              <li>
                <span className="block text-slate-400 text-[11px] uppercase">Email:</span>
                <a
                  href={`mailto:${siteConfig.contact.email.primary}`}
                  className="hover:text-white transition-colors"
                >
                  {siteConfig.contact.email.primary}
                </a>
              </li>
              <li className="pt-1">
                <span className="block text-slate-400 text-[11px] uppercase">Hours:</span>
                <p className="text-slate-300">{siteConfig.contact.timings.weekdays}</p>
                <p className="text-slate-400">{siteConfig.contact.timings.sunday}</p>
              </li>
            </ul>
          </div>
        </div>

        {/* Bottom Bar */}
        <div className="mt-12 pt-8 border-t border-steel-graphite/80 flex flex-col sm:flex-row items-center justify-between text-xs text-slate-400 gap-4">
          <p>
            © {currentYear} Sri Jenukal Steel & Hardware. All rights reserved. Laggere, Bengaluru, Karnataka.
          </p>
          <div className="flex items-center space-x-6 text-[11px]">
            <span>Bengaluru Steel & Hardware Depot</span>
            <span>•</span>
            <Link href="/admin" className="text-slate-400 hover:text-white transition-colors">
              Staff Portal
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}


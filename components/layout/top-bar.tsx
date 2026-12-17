import React from "react";
import Link from "next/link";
import { Phone, Mail, MapPin, Clock } from "lucide-react";
import { siteConfig } from "@/lib/config/site";

export function TopBar() {
  return (
    <div className="bg-steel-navy-dark text-slate-300 text-xs border-b border-steel-graphite/40 py-2 hidden md:block">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex items-center justify-between">
        {/* Left: Location & Hours */}
        <div className="flex items-center space-x-6">
          <div className="flex items-center space-x-1.5">
            <MapPin className="w-3.5 h-3.5 text-steel-yellow" />
            <span>{siteConfig.businessDetails.location}</span>
          </div>
          <div className="flex items-center space-x-1.5">
            <Clock className="w-3.5 h-3.5 text-steel-yellow" />
            <span>Mon–Sat: 8:30 AM – 8:00 PM</span>
          </div>
        </div>

        {/* Right: Phone & Email */}
        <div className="flex items-center space-x-6">
          <a
            href={siteConfig.contact.phone.link}
            className="flex items-center space-x-1.5 hover:text-steel-yellow transition-colors"
          >
            <Phone className="w-3.5 h-3.5 text-steel-yellow" />
            <span className="font-semibold">{siteConfig.contact.phone.display}</span>
          </a>
          <a
            href={`mailto:${siteConfig.contact.email.primary}`}
            className="flex items-center space-x-1.5 hover:text-steel-yellow transition-colors"
          >
            <Mail className="w-3.5 h-3.5 text-steel-yellow" />
            <span>{siteConfig.contact.email.primary}</span>
          </a>
          <Link
            href="/admin"
            className="text-[11px] text-slate-400 hover:text-white uppercase tracking-wider font-medium border-l border-slate-700 pl-4 transition-colors"
          >
            Staff Portal
          </Link>
        </div>
      </div>
    </div>
  );
}


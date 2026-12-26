"use client";

import React from "react";
import { MessageCircle } from "lucide-react";
import { siteConfig } from "@/lib/config/site";

export function WhatsAppFloat() {
  const message = encodeURIComponent(
    `Hello ${siteConfig.name}, I would like to request steel product availability and quotation.`
  );

  return (
    <a
      href={`https://wa.me/${siteConfig.contact.whatsapp.number}?text=${message}`}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Contact Steel Desk via WhatsApp"
      className="fixed bottom-5 right-5 z-40 inline-flex items-center gap-2 h-11 px-4 rounded-sm bg-emerald-800 text-white border border-emerald-700 shadow-elevation-3 hover:bg-emerald-900 transition-colors text-xs font-semibold uppercase tracking-wider"
    >
      <MessageCircle className="w-4 h-4" />
      <span className="hidden sm:inline">WhatsApp Desk</span>
    </a>
  );
}

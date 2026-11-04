"use client";

import React from "react";
import { MessageSquare } from "lucide-react";
import { siteConfig } from "@/lib/config/site";
import { formatWhatsAppMessage } from "@/lib/utils";

export function WhatsAppFloat() {
  const whatsappUrl = `https://wa.me/${siteConfig.contact.whatsapp.number}?text=${formatWhatsAppMessage()}`;

  return (
    <aside aria-label="Quick contact" className="fixed bottom-6 right-6 z-40">
      <a
        href={whatsappUrl}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Direct WhatsApp inquiry with Sri Jenukal Steel & Hardware"
        className="group flex items-center bg-[#25D366] text-white p-3.5 rounded-full shadow-2xl hover:scale-105 transition-all duration-200 border-2 border-white/80 focus:outline-none focus:ring-4 focus:ring-green-400"
      >
        <MessageSquare className="w-6 h-6 fill-current" />
        <span className="max-w-0 overflow-hidden whitespace-nowrap group-hover:max-w-xs transition-all duration-300 ease-in-out font-bold text-xs uppercase tracking-wider px-0 group-hover:px-2">
          WhatsApp Order Desk
        </span>
      </a>
    </aside>
  );
}


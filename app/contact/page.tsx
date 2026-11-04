import React from "react";
import { Metadata } from "next";
import { Phone, Mail, MapPin, Clock, MessageSquare } from "lucide-react";
import { siteConfig } from "@/lib/config/site";
import { ContactForm } from "@/components/forms/contact-form";
import { DemoNotice } from "@/components/ui/demo-notice";

export const metadata: Metadata = {
  title: "Contact & Location | Sri Jenukal Steel & Hardware",
  description:
    "Get in touch with Sri Jenukal Steel & Hardware in Laggere, Bengaluru. Direct telephone, WhatsApp sales desk, address and quotation forms.",
};

export default function ContactPage() {
  return (
    <div className="bg-steel-off-white min-h-screen py-12">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
        {/* Header */}
        <div className="space-y-2">
          <span className="text-xs font-bold uppercase tracking-widest text-amber-700">
            Reach Our Laggere Yard
          </span>
          <h1 className="text-3xl sm:text-4xl font-black tracking-tight text-steel-navy">
            Contact & Depot Location
          </h1>
          <p className="text-sm text-slate-600 max-w-2xl">
            Connect directly with our sales desk for price inquiries, order pick-up scheduling, or delivery coordination across Bengaluru.
          </p>
        </div>

        <DemoNotice
          title="Configurable Contact Placeholders"
          message="Phone numbers, emails, and exact yard coordinate embeds shown below are based on centralized site configuration (lib/config/site.ts) and will link to client-verified lines upon handover."
        />

        {/* Contact Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* Left Column: Direct channels & Address */}
          <div className="lg:col-span-5 space-y-6">
            <div className="bg-white p-6 rounded-sm border border-slate-200 shadow-sm space-y-6">
              <h2 className="text-lg font-bold text-steel-navy border-b border-slate-200 pb-3">
                Direct Contact Information
              </h2>

              <div className="space-y-4 text-sm">
                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 rounded bg-steel-navy text-steel-yellow flex items-center justify-center flex-shrink-0">
                    <MapPin className="w-5 h-5" />
                  </div>
                  <div>
                    <span className="text-xs font-bold uppercase text-slate-500 block">
                      Physical Yard Address
                    </span>
                    <p className="font-semibold text-steel-navy mt-0.5">
                      {siteConfig.contact.address.display}
                    </p>
                    <p className="text-xs text-slate-500 mt-1">
                      Accessible via Outer Ring Road, Bengaluru
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 rounded bg-steel-navy text-steel-yellow flex items-center justify-center flex-shrink-0">
                    <Phone className="w-5 h-5" />
                  </div>
                  <div>
                    <span className="text-xs font-bold uppercase text-slate-500 block">
                      Sales Desk Telephone
                    </span>
                    <a
                      href={siteConfig.contact.phone.link}
                      className="font-bold text-base text-steel-navy hover:text-amber-600 transition-colors block mt-0.5"
                    >
                      {siteConfig.contact.phone.display}
                    </a>
                    <span className="text-xs text-slate-500">
                      Direct click-to-call active
                    </span>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 rounded bg-emerald-600 text-white flex items-center justify-center flex-shrink-0">
                    <MessageSquare className="w-5 h-5" />
                  </div>
                  <div>
                    <span className="text-xs font-bold uppercase text-slate-500 block">
                      WhatsApp Commercial Desk
                    </span>
                    <a
                      href={siteConfig.contact.whatsapp.link}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-bold text-emerald-700 hover:underline block mt-0.5"
                    >
                      Chat on WhatsApp (+91 98450 00000)
                    </a>
                    <span className="text-xs text-slate-500">
                      Send drawings or material lists
                    </span>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 rounded bg-steel-navy text-steel-yellow flex items-center justify-center flex-shrink-0">
                    <Mail className="w-5 h-5" />
                  </div>
                  <div>
                    <span className="text-xs font-bold uppercase text-slate-500 block">
                      Email Inquiries
                    </span>
                    <a
                      href={`mailto:${siteConfig.contact.email.primary}`}
                      className="font-semibold text-steel-navy hover:text-amber-600 transition-colors block mt-0.5"
                    >
                      {siteConfig.contact.email.primary}
                    </a>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 rounded bg-steel-navy text-steel-yellow flex items-center justify-center flex-shrink-0">
                    <Clock className="w-5 h-5" />
                  </div>
                  <div>
                    <span className="text-xs font-bold uppercase text-slate-500 block">
                      Operating Timings
                    </span>
                    <p className="text-slate-700 mt-0.5 text-xs font-medium">
                      {siteConfig.contact.timings.weekdays}
                    </p>
                    <p className="text-slate-500 text-xs">
                      {siteConfig.contact.timings.sunday}
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Google Map */}
            <div className="bg-white rounded-sm border border-slate-200 overflow-hidden shadow-sm text-left">
              <div className="p-3 bg-steel-navy text-white text-xs font-bold flex justify-between items-center">
                <span>Google Maps Depot Locality (Laggere)</span>
                <span className="text-steel-yellow text-[11px]">Bengaluru</span>
              </div>
              <iframe
                title="Sri Jenukal Steel and Hardware Map"
                src={siteConfig.contact.googleMaps.embedUrl}
                width="100%"
                height="280"
                style={{ border: 0 }}
                allowFullScreen={false}
                loading="lazy"
              />
              <div className="p-3 bg-slate-50 border-t border-slate-200 text-xs text-slate-500">
                <p>{siteConfig.contact.googleMaps.disclaimer}</p>
              </div>
            </div>
          </div>

          {/* Right Column: Contact Inquiry Form */}
          <div className="lg:col-span-7 bg-white p-8 rounded-sm border border-slate-200 shadow-sm space-y-6">
            <div className="border-b border-slate-200 pb-4 space-y-1">
              <h2 className="text-xl font-bold text-steel-navy">
                Send an Inquiry to Sales
              </h2>
              <p className="text-xs text-slate-600">
                Submit your inquiry below. Our team verifies stock availability and returns accurate pricing.
              </p>
            </div>

            <ContactForm />
          </div>
        </div>
      </div>
    </div>
  );
}


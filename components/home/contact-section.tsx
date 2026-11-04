import React from "react";
import { Phone, Mail, MapPin, Clock, MessageSquare, ExternalLink, Info } from "lucide-react";
import { siteConfig } from "@/lib/config/site";
import { ContactForm } from "@/components/forms/contact-form";

export function ContactSection() {
  return (
    <section className="py-20 bg-white text-steel-navy relative border-t border-slate-200" id="contact-overview">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-2xl mx-auto mb-16 space-y-3">
          <span className="text-xs font-extrabold uppercase tracking-widest text-amber-600">
            Laggere Depot & Sales
          </span>
          <h2 className="text-3xl sm:text-4xl font-extrabold text-steel-navy tracking-tight">
            Connect With Our Sales Desk
          </h2>
          <p className="text-sm sm:text-base text-slate-600">
            Have questions about grade availability, section dimensions, or delivery to your Bengaluru site? Contact our team directly.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
          {/* Left Column: Configurable Contact Information Cards & Map */}
          <div className="lg:col-span-5 space-y-6">
            <div className="bg-steel-off-white p-6 rounded-sm border border-slate-200 space-y-6 text-left">
              <h3 className="font-bold text-lg text-steel-navy border-b border-slate-200 pb-3">
                Yard & Office Contact Details
              </h3>

              <div className="space-y-5 text-sm">
                {/* Address */}
                <div className="flex items-start gap-3">
                  <div className="w-9 h-9 rounded bg-steel-navy text-steel-yellow flex items-center justify-center flex-shrink-0 mt-0.5">
                    <MapPin className="w-4 h-4" />
                  </div>
                  <div>
                    <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
                      Physical Depot
                    </p>
                    <p className="font-semibold text-steel-navy mt-0.5">
                      {siteConfig.contact.address.display}
                    </p>
                    <p className="text-xs text-slate-500 mt-0.5">
                      (Near Outer Ring Road junction)
                    </p>
                  </div>
                </div>

                {/* Phone */}
                <div className="flex items-start gap-3">
                  <div className="w-9 h-9 rounded bg-steel-navy text-steel-yellow flex items-center justify-center flex-shrink-0 mt-0.5">
                    <Phone className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
                        Sales Desk Telephone
                      </p>
                      <span className="text-[10px] bg-slate-200 text-slate-700 px-1.5 py-0.2 rounded font-medium">
                        Configurable
                      </span>
                    </div>
                    <a
                      href={siteConfig.contact.phone.link}
                      className="font-bold text-steel-navy hover:text-amber-600 transition-colors block mt-0.5"
                    >
                      {siteConfig.contact.phone.display}
                    </a>
                    <span className="text-xs text-slate-500">Click to call direct</span>
                  </div>
                </div>

                {/* WhatsApp */}
                <div className="flex items-start gap-3">
                  <div className="w-9 h-9 rounded bg-emerald-600 text-white flex items-center justify-center flex-shrink-0 mt-0.5">
                    <MessageSquare className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
                        WhatsApp Quick Channel
                      </p>
                      <span className="text-[10px] bg-slate-200 text-slate-700 px-1.5 py-0.2 rounded font-medium">
                        Configurable
                      </span>
                    </div>
                    <a
                      href={siteConfig.contact.whatsapp.link}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-bold text-emerald-700 hover:underline block mt-0.5"
                    >
                      Chat on WhatsApp ({siteConfig.contact.whatsapp.display})
                    </a>
                    <span className="text-xs text-slate-500">Share material specs or photos</span>
                  </div>
                </div>

                {/* Email */}
                <div className="flex items-start gap-3">
                  <div className="w-9 h-9 rounded bg-steel-navy text-steel-yellow flex items-center justify-center flex-shrink-0 mt-0.5">
                    <Mail className="w-4 h-4" />
                  </div>
                  <div>
                    <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
                      Official Email
                    </p>
                    <a
                      href={`mailto:${siteConfig.contact.email.primary}`}
                      className="font-semibold text-steel-navy hover:text-amber-600 transition-colors block mt-0.5"
                    >
                      {siteConfig.contact.email.primary}
                    </a>
                  </div>
                </div>

                {/* Timings */}
                <div className="flex items-start gap-3">
                  <div className="w-9 h-9 rounded bg-steel-navy text-steel-yellow flex items-center justify-center flex-shrink-0 mt-0.5">
                    <Clock className="w-4 h-4" />
                  </div>
                  <div>
                    <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
                      Yard Operating Hours
                    </p>
                    <p className="text-xs text-slate-700 font-medium mt-0.5">
                      {siteConfig.contact.timings.weekdays}
                    </p>
                    <p className="text-xs text-slate-600">
                      {siteConfig.contact.timings.sunday}
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Google Maps Location Embed Container */}
            <div className="rounded-sm overflow-hidden border border-slate-300 shadow-sm bg-slate-100 text-left">
              <div className="p-3 bg-steel-navy text-white text-xs font-bold flex items-center justify-between">
                <span>Google Maps Depot Locality (Laggere)</span>
                <span className="text-[10px] text-steel-yellow">General Locality View</span>
              </div>
              <iframe
                title="Sri Jenukal Steel and Hardware Locality Map"
                src={siteConfig.contact.googleMaps.embedUrl}
                width="100%"
                height="220"
                style={{ border: 0 }}
                allowFullScreen={false}
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
              />
              <div className="p-2.5 bg-slate-50 border-t border-slate-200 text-[11px] text-slate-500 flex items-start gap-1.5">
                <Info className="w-3.5 h-3.5 text-slate-400 flex-shrink-0 mt-0.5" />
                <span>{siteConfig.contact.googleMaps.disclaimer}</span>
              </div>
            </div>
          </div>

          {/* Right Column: Contact Inquiry Form */}
          <div className="lg:col-span-7 bg-white p-6 sm:p-8 rounded-sm border border-slate-200 shadow-sm text-left">
            <div className="mb-6 space-y-1">
              <h3 className="text-xl font-bold text-steel-navy">
                Send an Online Inquiry
              </h3>
              <p className="text-xs text-slate-600">
                Fill out the form below. Required fields are marked with an asterisk (*).
              </p>
            </div>

            <ContactForm />
          </div>
        </div>
      </div>
    </section>
  );
}

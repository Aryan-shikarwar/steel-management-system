import React from "react";
import { Metadata } from "next";
import { Phone, Mail, MapPin, Clock, MessageSquare } from "lucide-react";
import { siteConfig } from "@/lib/config/site";
import { ContactForm } from "@/components/forms/contact-form";
import { DemoNotice } from "@/components/ui/demo-notice";

export const metadata: Metadata = {
  title: "Contact & Enquiry Form",
  description:
    "Submit a lead enquiry to test the SteelCore ERP intake pipeline. Contact lines and map embed shown here are configurable deployment templates.",
};

export default function ContactPage() {
  return (
    <div className="bg-mineral min-h-screen py-12">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
        {/* Header */}
        <div className="space-y-2 border-b border-concrete pb-6">
          <span className="font-mono text-xs font-medium uppercase tracking-widest text-oxide-text">
            Lead Intake Demonstration
          </span>
          <h1 className="font-heading text-3xl sm:text-4xl font-bold tracking-tight text-ink">
            Contact &amp; Enquiry Desk
          </h1>
          <p className="text-sm text-muted max-w-2xl">
            Test the public enquiry workflow that validates inputs, blocks spam honeypots, deduplicates submissions, and writes leads to PostgreSQL with a reference number.
          </p>
        </div>

        <DemoNotice
          title="Configurable Template Contact Details"
          message="Telephone numbers, email addresses, schedules, and map previews below come from lib/config/site.ts as placeholder templates. SteelCore ERP does not operate a live steel depot at these details."
        />

        {/* Contact Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* Left Column: Configurable contact templates */}
          <div className="lg:col-span-5 space-y-6">
            <div className="bg-paper p-6 rounded-sm border border-concrete space-y-6">
              <h2 className="font-heading text-lg font-bold text-ink border-b border-concrete pb-3">
                Template Contact Fields
              </h2>

              <div className="space-y-4 text-sm">
                <div className="flex items-start gap-3">
                  <div className="w-9 h-9 rounded-sm bg-ink text-paper flex items-center justify-center flex-shrink-0">
                    <MapPin className="w-4 h-4" />
                  </div>
                  <div>
                    <span className="font-mono text-[10px] uppercase tracking-wider text-muted block">
                      Depot Address Field
                    </span>
                    <p className="font-medium text-ink mt-0.5 text-xs">
                      {siteConfig.contact.address.display}
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <div className="w-9 h-9 rounded-sm bg-ink text-paper flex items-center justify-center flex-shrink-0">
                    <Phone className="w-4 h-4" />
                  </div>
                  <div>
                    <span className="font-mono text-[10px] uppercase tracking-wider text-muted block">
                      Telephone Field
                    </span>
                    <a
                      href={siteConfig.contact.phone.link}
                      className="font-mono font-semibold text-sm text-ink hover:text-oxide-text transition-colors block mt-0.5"
                    >
                      {siteConfig.contact.phone.display}
                    </a>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <div className="w-9 h-9 rounded-sm bg-forest text-paper flex items-center justify-center flex-shrink-0">
                    <MessageSquare className="w-4 h-4" />
                  </div>
                  <div>
                    <span className="font-mono text-[10px] uppercase tracking-wider text-muted block">
                      WhatsApp Desk Field
                    </span>
                    <a
                      href={siteConfig.contact.whatsapp.link}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-medium text-xs text-forest hover:underline block mt-0.5"
                    >
                      Template link ({siteConfig.contact.whatsapp.display})
                    </a>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <div className="w-9 h-9 rounded-sm bg-ink text-paper flex items-center justify-center flex-shrink-0">
                    <Mail className="w-4 h-4" />
                  </div>
                  <div>
                    <span className="font-mono text-[10px] uppercase tracking-wider text-muted block">
                      Email Field
                    </span>
                    <a
                      href={`mailto:${siteConfig.contact.email.primary}`}
                      className="font-mono text-xs font-medium text-ink hover:text-oxide-text transition-colors block mt-0.5"
                    >
                      {siteConfig.contact.email.primary}
                    </a>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <div className="w-9 h-9 rounded-sm bg-ink text-paper flex items-center justify-center flex-shrink-0">
                    <Clock className="w-4 h-4" />
                  </div>
                  <div>
                    <span className="font-mono text-[10px] uppercase tracking-wider text-muted block">
                      Operating Hours Field
                    </span>
                    <p className="text-ink mt-0.5 text-xs">
                      {siteConfig.contact.timings.weekdays}
                    </p>
                    <p className="text-muted text-xs">
                      {siteConfig.contact.timings.sunday}
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Map preview */}
            <div className="bg-paper rounded-sm border border-concrete overflow-hidden text-left">
              <div className="px-4 py-2.5 bg-ink text-paper font-mono text-[10px] uppercase tracking-wider flex justify-between items-center">
                <span>Map Preview (Placeholder)</span>
                <span className="text-oxide-light">Configurable</span>
              </div>
              <iframe
                title="Placeholder depot locality map"
                src={siteConfig.contact.googleMaps.embedUrl}
                width="100%"
                height="260"
                style={{ border: 0 }}
                allowFullScreen={false}
                loading="lazy"
              />
              <div className="p-3 bg-mineral-deep border-t border-concrete text-xs text-muted">
                <p>{siteConfig.contact.googleMaps.disclaimer}</p>
              </div>
            </div>
          </div>

          {/* Right Column: Lead Intake Form */}
          <div className="lg:col-span-7 bg-paper p-6 sm:p-8 rounded-sm border border-concrete space-y-6">
            <div className="border-b border-concrete pb-4 space-y-1">
              <h2 className="font-heading text-xl font-bold text-ink">
                Submit a Material or Software Enquiry
              </h2>
              <p className="text-xs text-muted">
                When Supabase is configured, submissions create a database lead record with a generated reference number and alert authorized staff.
              </p>
            </div>

            <ContactForm />
          </div>
        </div>
      </div>
    </div>
  );
}


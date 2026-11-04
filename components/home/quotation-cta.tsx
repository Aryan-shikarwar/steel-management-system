"use client";

import React, { useState } from "react";
import { ArrowRight, PhoneCall, FileText, MessageSquare, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import { QuoteForm } from "@/components/forms/quote-form";
import { siteConfig } from "@/lib/config/site";

export function QuotationCTA() {
  const [modalOpen, setModalOpen] = useState(false);

  return (
    <section className="py-20 bg-gradient-to-br from-steel-graphite-dark via-steel-navy to-steel-navy-dark text-white relative border-y border-steel-yellow/30 overflow-hidden">
      <div className="absolute inset-0 bg-grid-pattern-dark opacity-25" />
      
      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="bg-steel-navy-light/60 border border-steel-graphite rounded-sm p-8 sm:p-12 lg:p-16 flex flex-col lg:flex-row items-center justify-between gap-10 shadow-2xl">
          {/* Left Text */}
          <div className="max-w-2xl space-y-4 text-center lg:text-left">
            <div className="inline-flex items-center gap-2 px-3 py-1 bg-steel-graphite rounded-sm text-steel-yellow text-xs font-bold tracking-wider">
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>Project &amp; Commercial Bidding Assistance</span>
            </div>

            <h2 className="text-3xl sm:text-4xl lg:text-5xl font-black tracking-tight text-white">
              Planning a Major Project or Need a Bulk Quote?
            </h2>

            <p className="text-sm sm:text-base text-slate-300 leading-relaxed">
              Send us your Bill of Quantities (BOQ), structural schedule, or estimated tonnage. Our sales desk will prepare a competitive, itemized price proposal tailored to current market rates.
            </p>

            <div className="flex flex-wrap items-center justify-center lg:justify-start gap-5 pt-2 text-xs text-slate-300">
              <div className="flex items-center gap-1.5 font-medium">
                <span className="text-steel-yellow font-bold">✓</span>
                <span>Fast Quote Turnaround</span>
              </div>
              <div className="flex items-center gap-1.5 font-medium">
                <span className="text-steel-yellow font-bold">✓</span>
                <span>Bengaluru Yard Dispatch</span>
              </div>
              <div className="flex items-center gap-1.5 font-medium">
                <span className="text-steel-yellow font-bold">✓</span>
                <span>Verified Mill Weights</span>
              </div>
            </div>
          </div>

          {/* Right Action Buttons */}
          <div className="flex flex-col sm:flex-row lg:flex-col gap-4 w-full sm:w-auto flex-shrink-0">
            <Button
              variant="primary"
              size="lg"
              onClick={() => setModalOpen(true)}
              className="text-base px-8 py-4 justify-center"
            >
              <FileText className="w-5 h-5 mr-2" />
              <span>Request Instant Quote</span>
            </Button>

            <a
              href={siteConfig.contact.whatsapp.link}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full sm:w-auto"
            >
              <Button
                variant="outline"
                size="lg"
                className="w-full justify-center border-emerald-500 text-emerald-400 hover:bg-emerald-600 hover:text-white px-8 py-4"
              >
                <MessageSquare className="w-5 h-5 mr-2" />
                <span>WhatsApp BOQ / List</span>
              </Button>
            </a>
          </div>
        </div>
      </div>

      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Request Commercial Bulk Quotation"
        subtitle="Submit itemized quantities for fast processing by Sri Jenukal Steel & Hardware."
      >
        <QuoteForm onSuccess={() => setModalOpen(false)} />
      </Modal>
    </section>
  );
}


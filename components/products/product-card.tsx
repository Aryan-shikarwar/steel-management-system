"use client";

import React, { useState } from "react";
import Link from "next/link";
import { MessageSquare, ArrowRight, FileText } from "lucide-react";
import { ProductItem } from "@/lib/data/products";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import { QuoteForm } from "@/components/forms/quote-form";
import { IndustrialImage } from "@/components/ui/industrial-image";
import { siteConfig } from "@/lib/config/site";
import { formatWhatsAppMessage } from "@/lib/utils";

interface ProductCardProps {
  product: ProductItem;
}

export function ProductCard({ product }: ProductCardProps) {
  const [isQuoteOpen, setIsQuoteOpen] = useState(false);

  const whatsappUrl = `https://wa.me/${siteConfig.contact.whatsapp.number}?text=${formatWhatsAppMessage(
    product.name,
    product.category
  )}`;

  return (
    <>
      <div className="h-full flex flex-col justify-between bg-white border border-slate-200 rounded-sm overflow-hidden hover:shadow-card-hover transition-all duration-200 group text-left">
        {/* Top & Middle Content Container */}
        <div className="flex-1 flex flex-col">
          {/* Uniform Product Image Container */}
          <div className="relative h-52 w-full overflow-hidden bg-steel-navy">
            <IndustrialImage
              src={product.image}
              fallbackSrc={product.fallbackImage}
              alt={product.name}
              overlay={false}
              className="group-hover:scale-105 transition-transform duration-300"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-steel-navy/70 via-transparent to-transparent pointer-events-none" />

            {/* Product Category Pill */}
            <div className="absolute top-3 left-3 z-10">
              <span className="bg-steel-navy/95 text-white text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-sm border border-steel-graphite">
                {product.category}
              </span>
            </div>

            {/* Demonstration Notice Badge */}
            {product.isDemonstration && (
              <div className="absolute top-3 right-3 z-10">
                <span className="bg-steel-yellow text-steel-navy text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-sm shadow-sm">
                  Demo Spec
                </span>
              </div>
            )}

            {/* Grade Indicator Tag Inside Image */}
            <div className="absolute bottom-2.5 left-3 right-3 flex justify-between items-center text-white z-10 pointer-events-none">
              <span className="text-xs font-bold text-steel-yellow">
                Grade: {product.grade}
              </span>
            </div>
          </div>

          {/* Details Body */}
          <div className="p-5 flex-1 flex flex-col space-y-3">
            {/* Product Title (Constrained to 2 lines for vertical alignment) */}
            <h3 className="font-bold text-base text-steel-navy group-hover:text-amber-600 transition-colors line-clamp-2 min-h-[3rem]">
              <Link href={`/products/${product.slug}`} className="hover:underline">
                {product.name}
              </Link>
            </h3>

            {/* Short Description (Constrained to 2 lines for uniform card baseline) */}
            <p className="text-xs text-slate-600 line-clamp-2 leading-relaxed min-h-[2.5rem]">
              {product.shortDescription}
            </p>

            {/* Structured Specifications Matrix Box */}
            <div className="mt-auto bg-steel-off-white/90 p-3 rounded-sm space-y-1.5 text-xs text-slate-700 border border-slate-200/80">
              <div className="flex justify-between items-center">
                <span className="text-slate-500 font-medium">Size / Profile:</span>
                <span className="font-bold text-steel-navy text-right truncate max-w-[150px]">
                  {product.size}
                </span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-slate-500 font-medium">Supply Unit:</span>
                <span className="font-semibold text-steel-navy text-right truncate max-w-[150px]">
                  {product.availableUnits}
                </span>
              </div>
              {product.weightEst && (
                <div className="flex justify-between items-center">
                  <span className="text-slate-500 font-medium">Est. Weight:</span>
                  <span className="font-mono font-semibold text-steel-navy text-right">
                    {product.weightEst}
                  </span>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Bottom Aligned Action Controls */}
        <div className="p-5 pt-0 mt-auto space-y-2.5">
          <div className="grid grid-cols-2 gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setIsQuoteOpen(true)}
              className="w-full h-10 text-xs font-bold justify-center border-slate-300 hover:border-steel-navy"
            >
              <FileText className="w-3.5 h-3.5 mr-1.5" />
              <span>Quote</span>
            </Button>

            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center font-bold rounded-sm text-xs bg-emerald-600 hover:bg-emerald-700 text-white h-10 px-3 transition-colors shadow-sm"
              aria-label={`Enquire about ${product.name} on WhatsApp`}
            >
              <MessageSquare className="w-3.5 h-3.5 mr-1.5" />
              <span>WhatsApp</span>
            </a>
          </div>

          <Link
            href={`/products/${product.slug}`}
            className="w-full inline-flex items-center justify-center text-xs font-bold text-steel-navy hover:text-amber-600 py-1 transition-colors group-hover:underline"
          >
            <span>View Full Specifications</span>
            <ArrowRight className="w-3 h-3 ml-1" />
          </Link>
        </div>
      </div>

      {/* Quote Request Modal */}
      <Modal
        isOpen={isQuoteOpen}
        onClose={() => setIsQuoteOpen(false)}
        title={`Enquiry for ${product.name}`}
        subtitle={`Category: ${product.category} • Grade: ${product.grade}`}
      >
        <QuoteForm
          defaultCategory={product.categorySlug}
          defaultProduct={product.name}
          onSuccess={() => setIsQuoteOpen(false)}
        />
      </Modal>
    </>
  );
}

import React from "react";
import { Hero } from "@/components/home/hero";
import { AboutSection } from "@/components/home/about-section";
import { CategoryGrid } from "@/components/home/category-grid";
import { FeaturedProducts } from "@/components/home/featured-products";
import { WhyChooseUs } from "@/components/home/why-choose-us";
import { ServicesSection } from "@/components/home/services-section";
import { QuotationCTA } from "@/components/home/quotation-cta";
import { ContactSection } from "@/components/home/contact-section";

export default function HomePage() {
  return (
    <>
      {/* 1. Hero Section */}
      <Hero />

      {/* 2. About Section Preview */}
      <AboutSection />

      {/* 3. Product Categories Grid (10 categories required) */}
      <CategoryGrid />

      {/* 4. Featured Reusable Products with Specification Modals */}
      <FeaturedProducts />

      {/* 5. Why Choose Us (Authentic business strengths) */}
      <WhyChooseUs />

      {/* 6. Services (Retail, Wholesale, Bulk) */}
      <ServicesSection />

      {/* 7. High-Conversion Bulk Quotation CTA */}
      <QuotationCTA />

      {/* 8. Contact & Map Location Section */}
      <ContactSection />
    </>
  );
}


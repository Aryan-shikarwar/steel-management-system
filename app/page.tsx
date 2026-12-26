import React from "react";
import { HeroShowcase } from "@/components/showcase/hero-showcase";
import { ProductIntro } from "@/components/showcase/product-intro";
import { WorkflowStory } from "@/components/showcase/workflow-story";
import {
  InventorySpotlight,
  ProcurementSpotlight,
  CalculationsSpotlight,
  CommercialSpotlight,
  TraceabilitySpotlight,
} from "@/components/showcase/module-spotlights";
import { ProductPreview } from "@/components/showcase/product-preview";
import { EngineeringDifferentiators } from "@/components/showcase/engineering-differentiators";
import { InteractiveTools } from "@/components/showcase/interactive-tools";
import { FinalCta } from "@/components/showcase/final-cta";

import { ScrollReveal } from "@/components/ui/scroll-reveal";

export default function HomePage() {
  return (
    <>
      {/* 1. Split Editorial Hero — Dark Gunmetal + Technical Grid */}
      <HeroShowcase />

      {/* 2. Product Introduction — Light Industrial */}
      <ScrollReveal>
        <ProductIntro />
      </ScrollReveal>

      {/* 3. Operational Workflow — Brushed Steel */}
      <ScrollReveal>
        <WorkflowStory />
      </ScrollReveal>

      {/* 4. Inventory & Warehouse Management — Satin Silver */}
      <ScrollReveal>
        <InventorySpotlight />
      </ScrollReveal>

      {/* 5. Procurement & Supplier Operations — Dark Gunmetal */}
      <ScrollReveal>
        <ProcurementSpotlight />
      </ScrollReveal>

      {/* 6. Steel Calculations — Light Industrial + Technical Grid */}
      <ScrollReveal>
        <CalculationsSpotlight />
      </ScrollReveal>

      {/* 7. Quotations & GST Billing — Brushed Steel */}
      <ScrollReveal>
        <CommercialSpotlight />
      </ScrollReveal>

      {/* 8. Traceability & Dispatch — Light Industrial */}
      <ScrollReveal>
        <TraceabilitySpotlight />
      </ScrollReveal>

      {/* 9. Actual Product Screenshots — Interactive Gallery (Satin Silver) */}
      <ScrollReveal>
        <ProductPreview />
      </ScrollReveal>

      {/* 10. Technical Architecture Highlights — Dark Gunmetal */}
      <ScrollReveal>
        <EngineeringDifferentiators />
      </ScrollReveal>

      {/* 11. Interactive Tool Previews — Light Industrial */}
      <ScrollReveal>
        <InteractiveTools />
      </ScrollReveal>

      {/* 12. Final Demo Invitation — Brushed Steel */}
      <ScrollReveal>
        <FinalCta />
      </ScrollReveal>
    </>
  );
}

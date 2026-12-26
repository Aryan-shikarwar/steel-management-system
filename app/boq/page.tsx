import type { Metadata } from "next";
import { BoqEnquiryForm } from "@/components/forms/boq-enquiry-form";

export const metadata: Metadata = {
  title: "BOQ Enquiry",
  description:
    "Build a structured multi-line steel Bill of Quantities (BOQ) schedule, export CSV, or prepare a quotation request.",
};

export default function BoqPage({
  searchParams,
}: {
  searchParams: { item?: string };
}) {
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-16 space-y-8">
      <div className="space-y-2 border-b border-concrete pb-6">
        <p className="font-mono text-[11px] font-medium uppercase tracking-[0.14em] text-oxide-text">
          BOQ Preparation Tool
        </p>
        <h1 className="font-heading text-3xl sm:text-4xl font-bold text-ink">
          Bill of Quantities (BOQ) Builder
        </h1>
        <p className="text-sm text-muted max-w-2xl leading-relaxed">
          Enter each required section, Material Grade, dimensions, quantity, and unit basis. Export the schedule as CSV for internal review or import into the ERP BOQ verification queue.
        </p>
      </div>

      <BoqEnquiryForm defaultItem={searchParams?.item} />
    </div>
  );
}

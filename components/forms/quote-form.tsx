"use client";

import React, { useState } from "react";
import { Send, CheckCircle2, AlertCircle, MessageSquare } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select } from "@/components/ui/select";
import { DemoNotice } from "@/components/ui/demo-notice";
import { PRODUCT_CATEGORIES } from "@/lib/data/products";
import { siteConfig } from "@/lib/config/site";
import { isValidEmail, isValidPhone } from "@/lib/validations/schemas";

interface QuoteFormProps {
  defaultCategory?: string;
  defaultProduct?: string;
  onSuccess?: () => void;
}

export function QuoteForm({
  defaultCategory,
  defaultProduct,
  onSuccess,
}: QuoteFormProps) {
  const [formData, setFormData] = useState({
    fullName: "",
    phone: "",
    email: "",
    companyName: "",
    category: defaultCategory || "cr-hr-pipes",
    productName: defaultProduct || "",
    quantity: "",
    expectedPricePerUnit: "",
    deliveryLocation: "Industrial Sector 4",
    notes: "",
  });

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitStatus, setSubmitStatus] = useState<"idle" | "demo_success" | "error">("idle");

  const categoryOptions = [
    { label: "Select a Category", value: "" },
    ...PRODUCT_CATEGORIES.map((cat) => ({
      label: cat.name,
      value: cat.slug,
    })),
    { label: "Multiple Categories / Full Hardware Bill", value: "multiple" },
  ];

  const validate = () => {
    const errs: Record<string, string> = {};
    if (!formData.fullName.trim()) errs.fullName = "Full name is required.";
    if (!formData.phone.trim()) {
      errs.phone = "Phone number is required.";
    } else if (!isValidPhone(formData.phone)) {
      errs.phone = "Please enter a valid 10-digit phone number.";
    }
    if (formData.email && !isValidEmail(formData.email)) {
      errs.email = "Please enter a valid email address.";
    }
    if (!formData.quantity.trim()) {
      errs.quantity = "Please indicate approximate quantity or tonnage.";
    }
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;

    setIsSubmitting(true);
    setSubmitStatus("idle");

    // Realistic API interaction simulation
    await new Promise((resolve) => setTimeout(resolve, 800));

    setIsSubmitting(false);
    setSubmitStatus("demo_success");
  };

  const handleWhatsAppDirect = () => {
    const text = encodeURIComponent(
      `Hello ${siteConfig.name},\n\nI would like to request a quotation:\n- Name: ${formData.fullName || "Enquirer"}\n- Company: ${formData.companyName || "N/A"}\n- Category: ${formData.category}\n- Product/Size: ${formData.productName || "Standard"}\n- Quantity: ${formData.quantity || "To be discussed"}\n- Expected Price: ${formData.expectedPricePerUnit ? `₹${formData.expectedPricePerUnit}/unit` : "Market Standard"}\n- Location: ${formData.deliveryLocation}\n- Notes: ${formData.notes || "None"}`
    );
    window.open(
      `https://wa.me/${siteConfig.contact.whatsapp.number}?text=${text}`,
      "_blank",
      "noopener,noreferrer"
    );
  };

  return (
    <div className="space-y-5">
      <DemoNotice
        title="Phase 1 Frontend Demonstration"
        message="Quotation submissions will be tied to the Phase 2 ERP Quotation Engine. You can test form validation below or use the direct WhatsApp link to send this enquiry immediately."
      />

      {submitStatus === "demo_success" ? (
        <div className="p-5 bg-emerald-50 border border-emerald-200 rounded-sm text-steel-navy space-y-4">
          <div className="flex items-start gap-3">
            <CheckCircle2 className="w-6 h-6 text-emerald-600 flex-shrink-0 mt-0.5" />
            <div>
              <h4 className="font-bold text-base text-emerald-950">
                Quotation Request Recorded (Frontend Prototype)
              </h4>
              <p className="text-xs text-slate-700 mt-1 leading-relaxed">
                Thank you, <strong>{formData.fullName}</strong>. The validation check passed. In Phase 2, this request will generate an automated inquiry in the ERP system.
              </p>
            </div>
          </div>

          <div className="bg-white p-3.5 rounded border border-slate-200 text-xs space-y-1">
            <p className="font-bold text-steel-navy">Submitted Enquiry Summary:</p>
            <p><strong>Category:</strong> {formData.category}</p>
            <p><strong>Quantity:</strong> {formData.quantity}</p>
            {formData.expectedPricePerUnit && (
              <p><strong>Expected Target Rate:</strong> ₹{formData.expectedPricePerUnit} / unit</p>
            )}
            <p><strong>Location:</strong> {formData.deliveryLocation}</p>
          </div>

          <div className="flex flex-col sm:flex-row gap-3 pt-2">
            <Button
              type="button"
              variant="primary"
              size="sm"
              onClick={handleWhatsAppDirect}
              className="flex-1 justify-center bg-emerald-600 text-white hover:bg-emerald-700 border-none"
            >
              <MessageSquare className="w-4 h-4 mr-2" />
              Send to WhatsApp Now
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => {
                setSubmitStatus("idle");
                if (onSuccess) onSuccess();
              }}
              className="flex-1 justify-center"
            >
              Submit Another Inquiry
            </Button>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="Full Name"
              placeholder="e.g. Vikram Sharma"
              required
              value={formData.fullName}
              onChange={(e) =>
                setFormData({ ...formData, fullName: e.target.value })
              }
              error={errors.fullName}
            />

            <Input
              label="Phone Number"
              placeholder="e.g. 90000 12345"
              required
              value={formData.phone}
              onChange={(e) =>
                setFormData({ ...formData, phone: e.target.value })
              }
              error={errors.phone}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="Email Address (Optional)"
              type="email"
              placeholder="e.g. contact@company.com"
              value={formData.email}
              onChange={(e) =>
                setFormData({ ...formData, email: e.target.value })
              }
              error={errors.email}
            />

            <Input
              label="Company / Project Name"
              placeholder="e.g. Kumar Builders / Self"
              value={formData.companyName}
              onChange={(e) =>
                setFormData({ ...formData, companyName: e.target.value })
              }
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Select
              label="Product Category"
              required
              options={categoryOptions}
              value={formData.category}
              onChange={(e) =>
                setFormData({ ...formData, category: e.target.value })
              }
            />

            <Input
              label="Approx. Quantity / Tonnage"
              placeholder="e.g. 2 Tonnes or 50 Pieces"
              required
              value={formData.quantity}
              onChange={(e) =>
                setFormData({ ...formData, quantity: e.target.value })
              }
              error={errors.quantity}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="Specific Product / Size (Optional)"
              placeholder="e.g. 50x50x6mm MS Angle"
              value={formData.productName}
              onChange={(e) =>
                setFormData({ ...formData, productName: e.target.value })
              }
            />

            <Input
              label="Expected Target Price / Unit (₹) (Optional)"
              type="number"
              step="0.01"
              placeholder="e.g. 540 or 78/kg"
              value={formData.expectedPricePerUnit}
              onChange={(e) =>
                setFormData({ ...formData, expectedPricePerUnit: e.target.value })
              }
            />
          </div>

          <div>
            <Input
              label="Delivery Site / Location"
              placeholder="e.g. Industrial Estate, Sector 4"
              value={formData.deliveryLocation}
              onChange={(e) =>
                setFormData({ ...formData, deliveryLocation: e.target.value })
              }
            />
          </div>

          <Textarea
            label="Additional Notes / Specifications"
            placeholder="Mention cut lengths, standard delivery urgency, or specific steel grades required (IS 2062, etc.)..."
            rows={3}
            value={formData.notes}
            onChange={(e) =>
              setFormData({ ...formData, notes: e.target.value })
            }
          />

          <div className="pt-2 flex flex-col sm:flex-row gap-3">
            <Button
              type="submit"
              variant="primary"
              size="lg"
              isLoading={isSubmitting}
              className="flex-1 justify-center"
            >
              <Send className="w-4 h-4 mr-2" />
              <span>Submit Demonstration Quote</span>
            </Button>

            <Button
              type="button"
              variant="secondary"
              size="lg"
              onClick={handleWhatsAppDirect}
              className="justify-center"
            >
              <MessageSquare className="w-4 h-4 mr-2 text-steel-yellow" />
              <span>Quote via WhatsApp</span>
            </Button>
          </div>
        </form>
      )}
    </div>
  );
}


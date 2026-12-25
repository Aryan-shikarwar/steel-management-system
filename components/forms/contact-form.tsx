"use client";

import React, { useState } from "react";
import { Send, CheckCircle2, PhoneCall } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { DemoNotice } from "@/components/ui/demo-notice";
import { siteConfig } from "@/lib/config/site";
import { isValidEmail, isValidPhone } from "@/lib/validations/schemas";

export function ContactForm() {
  const [formData, setFormData] = useState({
    name: "",
    phone: "",
    email: "",
    subject: "",
    message: "",
  });

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const validate = () => {
    const errs: Record<string, string> = {};
    if (!formData.name.trim()) errs.name = "Please enter your name.";
    if (!formData.phone.trim()) {
      errs.phone = "Phone number is required.";
    } else if (!isValidPhone(formData.phone)) {
      errs.phone = "Please enter a valid phone number.";
    }
    if (formData.email && !isValidEmail(formData.email)) {
      errs.email = "Please enter a valid email address.";
    }
    if (!formData.message.trim()) {
      errs.message = "Please write your query.";
    }
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;

    setIsSubmitting(true);
    await new Promise((resolve) => setTimeout(resolve, 800));
    setIsSubmitting(false);
    setSubmitted(true);
  };

  return (
    <div className="space-y-4">
      <DemoNotice
        title="Phase 1 Demonstration Mode"
        message="Message submission is simulated. Client inquiries will connect to notification dispatch and ERP lead management in Phase 2."
      />

      {submitted ? (
        <div className="bg-emerald-50 border border-emerald-300 p-6 rounded text-steel-navy space-y-4">
          <div className="flex items-center gap-3">
            <CheckCircle2 className="w-6 h-6 text-emerald-600 flex-shrink-0" />
            <h4 className="text-base font-bold text-emerald-950">
              Message Received (Demonstration Validation Passed)
            </h4>
          </div>
          <p className="text-xs text-slate-700 leading-relaxed">
            Thank you, <strong>{formData.name}</strong>. In the live system, our sales team will respond to <strong>{formData.phone}</strong> promptly.
          </p>
          <div className="pt-2 flex flex-wrap gap-3">
            <a href={siteConfig.contact.phone.link}>
              <Button type="button" variant="primary" size="sm">
                <PhoneCall className="w-3.5 h-3.5 mr-1.5" />
                Call Directly
              </Button>
            </a>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => {
                setSubmitted(false);
                setFormData({
                  name: "",
                  phone: "",
                  email: "",
                  subject: "",
                  message: "",
                });
              }}
            >
              Send Another Query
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
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              error={errors.name}
            />

            <Input
              label="Contact Phone"
              placeholder="e.g. 90000 00000"
              required
              value={formData.phone}
              onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
              error={errors.phone}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="Email Address (Optional)"
              type="email"
              placeholder="contact@example.com"
              value={formData.email}
              onChange={(e) => setFormData({ ...formData, email: e.target.value })}
              error={errors.email}
            />

            <Input
              label="Subject / Topic"
              placeholder="e.g. Bulk order enquiry for MS channels"
              value={formData.subject}
              onChange={(e) => setFormData({ ...formData, subject: e.target.value })}
            />
          </div>

          <Textarea
            label="Message / Query"
            placeholder="Type your inquiry, material requirements, or general questions here..."
            required
            rows={4}
            value={formData.message}
            onChange={(e) => setFormData({ ...formData, message: e.target.value })}
            error={errors.message}
          />

          <Button
            type="submit"
            variant="primary"
            size="lg"
            isLoading={isSubmitting}
            className="w-full justify-center"
          >
            <Send className="w-4 h-4 mr-2" />
            <span>Send Enquiry Message</span>
          </Button>
        </form>
      )}
    </div>
  );
}


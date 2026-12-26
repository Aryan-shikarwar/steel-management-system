"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Send, CheckCircle2, PhoneCall, AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { siteConfig } from "@/lib/config/site";
import { isValidEmail, isValidPhone } from "@/lib/validations/schemas";
import { submitPublicLeadAction } from "@/lib/actions/leads";

export function ContactForm() {
  const [formData, setFormData] = useState({
    name: "",
    phone: "",
    email: "",
    companyName: "",
    subject: "",
    message: "",
    website: "", // Honeypot — must stay blank for legitimate submissions
  });

  const [startedAtMs, setStartedAtMs] = useState<number>(0);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [serverError, setServerError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [result, setResult] = useState<{ referenceNumber: string; duplicate?: boolean } | null>(null);

  useEffect(() => {
    setStartedAtMs(Date.now());
  }, []);

  const validate = () => {
    const errs: Record<string, string> = {};
    if (formData.name.trim().length < 2) errs.name = "Please enter your full name.";
    if (!formData.phone.trim()) {
      errs.phone = "Phone number is required.";
    } else if (!isValidPhone(formData.phone)) {
      errs.phone = "Please enter a valid 10-digit phone number.";
    }
    if (formData.email && !isValidEmail(formData.email)) {
      errs.email = "Please enter a valid email address.";
    }
    if (formData.message.trim().length < 5) {
      errs.message = "Please describe your requirement (at least 5 characters).";
    }
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setServerError("");
    if (!validate()) return;

    setIsSubmitting(true);
    try {
      const res = await submitPublicLeadAction({
        name: formData.name,
        phone: formData.phone,
        email: formData.email || undefined,
        companyName: formData.companyName || undefined,
        subject: formData.subject || undefined,
        message: formData.message,
        website: formData.website,
        startedAtMs,
      });

      if (!res.success || !res.referenceNumber) {
        setServerError(res.error || "Unable to submit your enquiry right now.");
        return;
      }

      setResult({ referenceNumber: res.referenceNumber, duplicate: res.duplicate });
    } catch {
      setServerError("Network error while submitting your enquiry. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-4">
      {serverError && (
        <div
          role="alert"
          className="bg-red-50 border border-red-300 text-red-900 p-4 rounded-sm text-xs flex items-start gap-2.5"
        >
          <AlertCircle className="w-4 h-4 text-red-600 flex-shrink-0 mt-0.5" />
          <span>{serverError}</span>
        </div>
      )}

      {result ? (
        <div className="bg-emerald-50 border border-emerald-300 p-6 rounded-sm text-graphite space-y-4">
          <div className="flex items-center gap-3">
            <CheckCircle2 className="w-6 h-6 text-emerald-700 flex-shrink-0" />
            <div>
              <h4 className="text-base font-bold text-emerald-950">
                {result.duplicate
                  ? "Enquiry Already Recorded"
                  : "Enquiry Registered with Sales"}
              </h4>
              <p className="font-mono text-xs text-emerald-800 mt-0.5">
                Reference: <strong>{result.referenceNumber}</strong>
              </p>
            </div>
          </div>
          <p className="text-xs text-slate-700 leading-relaxed">
            Recorded for <strong>{formData.name}</strong>.{" "}
            {result.duplicate
              ? "An identical recent submission was detected, so the original reference number has been kept."
              : "The enquiry has been saved to the leads table and queued for authorized staff review."}{" "}
            Callback number recorded: <strong>{formData.phone}</strong>.
          </p>
          <div className="pt-2 flex flex-wrap gap-3">
            <a href={siteConfig.contact.phone.link}>
              <Button type="button" variant="primary" size="sm">
                <PhoneCall className="w-3.5 h-3.5 mr-1.5" />
                Call Sales Desk
              </Button>
            </a>
            <Link href="/portal/login" prefetch={false}>
              <Button type="button" variant="outline" size="sm">
                Customer Portal Sign In
              </Button>
            </Link>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => {
                setResult(null);
                setStartedAtMs(Date.now());
                setFormData({
                  name: "",
                  phone: "",
                  email: "",
                  companyName: "",
                  subject: "",
                  message: "",
                  website: "",
                });
              }}
            >
              Send Another Enquiry
            </Button>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          {/* Hidden anti-spam honeypot field */}
          <div className="hidden" aria-hidden="true">
            <label htmlFor="contact-website">Leave this field empty</label>
            <input
              id="contact-website"
              type="text"
              tabIndex={-1}
              autoComplete="off"
              value={formData.website}
              onChange={(e) => setFormData({ ...formData, website: e.target.value })}
            />
          </div>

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
              label="Company / Project Name (Optional)"
              placeholder="e.g. Apex Fabricators Pvt. Ltd."
              value={formData.companyName}
              onChange={(e) => setFormData({ ...formData, companyName: e.target.value })}
            />
          </div>

          <Input
            label="Subject / Material Category"
            placeholder="e.g. Bulk order enquiry for MS channels"
            value={formData.subject}
            onChange={(e) => setFormData({ ...formData, subject: e.target.value })}
          />

          <Textarea
            label="Message / Requirements"
            placeholder="Include section sizes, steel grades, approximate tonnage, and delivery location..."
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
            <span>Submit Enquiry</span>
          </Button>
        </form>
      )}
    </div>
  );
}

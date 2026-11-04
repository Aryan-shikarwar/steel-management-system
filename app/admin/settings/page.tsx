"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import {
  Settings,
  Save,
  CheckCircle2,
  AlertCircle,
  Building,
  Receipt,
  ShieldCheck,
  Percent,
  MessageSquare,
  KeyRound,
  FileCheck,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { getBusinessSettings, updateBusinessSettings, BusinessSettingsData } from "@/lib/actions/settings";
import { checkWhatsAppStatus } from "@/lib/actions/whatsapp";

export default function AdminSettingsPage() {
  const [settings, setSettings] = useState<BusinessSettingsData | null>(null);
  const [whatsAppStatus, setWhatsAppStatus] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);

  useEffect(() => {
    async function load() {
      try {
        const [res, waRes] = await Promise.all([
          getBusinessSettings(),
          checkWhatsAppStatus(),
        ]);
        setSettings(res.settings);
        setWhatsAppStatus(waRes);
      } catch (err) {
        console.error("Failed to load settings:", err);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!settings) return;
    setError("");
    setSuccess(false);

    if (!settings.businessName.trim()) {
      setError("Legal business name is required.");
      return;
    }

    setSaving(true);
    try {
      const res = await updateBusinessSettings(settings);
      if (!res.success) {
        setError(res.error || "Failed to save settings.");
        setSaving(false);
        return;
      }
      setSuccess(true);
      setTimeout(() => setSuccess(false), 3000);
    } catch (err: any) {
      setError(err?.message || "An unexpected error occurred.");
    } finally {
      setSaving(false);
    }
  };

  if (loading || !settings) {
    return <div className="p-8 text-center text-xs text-slate-500">Loading system settings...</div>;
  }

  return (
    <div className="space-y-6 max-w-4xl mx-auto font-sans">
      {/* Header */}
      <div>
        <span className="text-[11px] font-bold uppercase tracking-widest text-slate-500">
          Configuration &amp; Compliance
        </span>
        <h1 className="text-2xl font-black text-steel-navy">
          GST &amp; Enterprise System Settings
        </h1>
        <p className="text-xs text-slate-500 mt-1">
          Maintain verified commercial particulars, legal tax configuration, and staff billing discount controls.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        {error && (
          <div className="p-4 bg-red-50 border border-red-200 text-red-700 text-xs rounded flex items-center gap-2.5 font-medium">
            <AlertCircle className="w-4 h-4 text-red-600 flex-shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {success && (
          <div className="p-4 bg-emerald-50 border border-emerald-300 text-emerald-800 text-xs rounded flex items-center gap-2.5 font-bold">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
            <span>Business settings and GST configuration updated successfully!</span>
          </div>
        )}

        {/* Section 1: Business Identity & Tax Numbers */}
        <div className="bg-white rounded-sm border border-slate-200 shadow-sm p-6 space-y-4">
          <h2 className="text-sm font-bold text-steel-navy uppercase tracking-wider pb-2 border-b border-slate-200 flex items-center gap-2">
            <Building className="w-4 h-4 text-steel-yellow" />
            <span>1. Commercial Identity &amp; Tax Numbers</span>
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="Legal Business Name"
              required
              placeholder="Sri Jenukal Steel and Hardware"
              value={settings.businessName}
              onChange={(e) => setSettings({ ...settings, businessName: e.target.value })}
            />

            <Input
              label="Trade / Brand Name"
              placeholder="e.g. Sri Jenukal Enterprise"
              value={settings.tradeName}
              onChange={(e) => setSettings({ ...settings, tradeName: e.target.value })}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="Karnataka GSTIN (15 Digits)"
              placeholder="e.g. 29ABCDE1234F1Z5"
              value={settings.gstin}
              onChange={(e) => setSettings({ ...settings, gstin: e.target.value.toUpperCase() })}
            />

            <Input
              label="Permanent Account Number (PAN)"
              placeholder="e.g. ABCDE1234F"
              value={settings.pan}
              onChange={(e) => setSettings({ ...settings, pan: e.target.value.toUpperCase() })}
            />
          </div>
        </div>

        {/* Section 2: Registered Depot Location */}
        <div className="bg-white rounded-sm border border-slate-200 shadow-sm p-6 space-y-4">
          <h2 className="text-sm font-bold text-steel-navy uppercase tracking-wider pb-2 border-b border-slate-200 flex items-center gap-2">
            <Receipt className="w-4 h-4 text-steel-yellow" />
            <span>2. Yard Location &amp; Contact Particulars</span>
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="Address Line 1"
              required
              placeholder="Near Outer Ring Road, Laggere"
              value={settings.addressLine1}
              onChange={(e) => setSettings({ ...settings, addressLine1: e.target.value })}
            />

            <Input
              label="Address Line 2"
              placeholder="Opp. Flyover Pillar, Industrial Suburb"
              value={settings.addressLine2}
              onChange={(e) => setSettings({ ...settings, addressLine2: e.target.value })}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <Input
              label="City"
              required
              value={settings.city}
              onChange={(e) => setSettings({ ...settings, city: e.target.value })}
            />

            <Input
              label="State / Jurisdiction"
              required
              value={settings.state}
              onChange={(e) => setSettings({ ...settings, state: e.target.value })}
            />

            <Input
              label="PIN Code"
              required
              value={settings.pincode}
              onChange={(e) => setSettings({ ...settings, pincode: e.target.value })}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2 border-t border-slate-200">
            <Input
              label="Primary Business Phone"
              placeholder="+91 98450 00000"
              value={settings.primaryPhone}
              onChange={(e) => setSettings({ ...settings, primaryPhone: e.target.value })}
            />

            <Input
              label="WhatsApp Dispatch Number"
              placeholder="+91 98450 00000"
              value={settings.whatsappNumber}
              onChange={(e) => setSettings({ ...settings, whatsappNumber: e.target.value })}
            />

            <Input
              label="Official Billing Email"
              type="email"
              placeholder="sales@srijenukalsteel.com"
              value={settings.email}
              onChange={(e) => setSettings({ ...settings, email: e.target.value })}
            />
          </div>
        </div>

        {/* Section 3: Tax Rates & Billing Prefixes */}
        <div className="bg-white rounded-sm border border-slate-200 shadow-sm p-6 space-y-4">
          <h2 className="text-sm font-bold text-steel-navy uppercase tracking-wider pb-2 border-b border-slate-200 flex items-center gap-2">
            <Percent className="w-4 h-4 text-steel-yellow" />
            <span>3. Tax Architecture &amp; Invoice Controls</span>
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <Input
              label="Standard Steel GST Rate (%)"
              type="number"
              step="0.5"
              required
              value={settings.defaultTaxRate ? String(settings.defaultTaxRate) : "18"}
              onChange={(e) => setSettings({ ...settings, defaultTaxRate: parseFloat(e.target.value) || 18 })}
            />

            <Input
              label="Tax Invoice Prefix"
              required
              value={settings.invoicePrefix}
              onChange={(e) => setSettings({ ...settings, invoicePrefix: e.target.value })}
            />

            <Input
              label="Quotation Ref Prefix"
              required
              value={settings.quotationPrefix}
              onChange={(e) => setSettings({ ...settings, quotationPrefix: e.target.value })}
            />
          </div>

          <div className="p-4 bg-slate-50 border border-slate-200 rounded text-xs space-y-2">
            <div className="flex items-center gap-2 font-bold text-steel-navy">
              <ShieldCheck className="w-4 h-4 text-emerald-600" />
              <span>Direct Commercial Negotiation &amp; Discounting</span>
            </div>
            <p className="text-slate-600 leading-relaxed text-[11px]">
              Manager approval passcode requirement has been <strong>completely removed</strong>. Authorized administrators can directly negotiate product unit prices and apply commercial invoice discounts with automated statutory GST recalculation.
            </p>
          </div>
        </div>

        {/* Section 4: Meta WhatsApp Business Cloud API Configuration */}
        <div className="bg-white rounded-sm border border-slate-200 shadow-sm p-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2 border-b border-slate-200">
            <h2 className="text-sm font-bold text-steel-navy uppercase tracking-wider flex items-center gap-2">
              <MessageSquare className="w-4 h-4 text-emerald-600" />
              <span>4. Meta WhatsApp Business Cloud API Integration</span>
            </h2>
            <span
              className={`px-2.5 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider border w-fit ${
                whatsAppStatus?.isConfigured
                  ? "bg-emerald-50 text-emerald-800 border-emerald-300"
                  : "bg-amber-50 text-amber-800 border-amber-300"
              }`}
            >
              {whatsAppStatus?.isConfigured ? "● Cloud API Active" : "⚠ Configuration Pending"}
            </span>
          </div>

          <p className="text-xs text-slate-600 leading-relaxed">
            Configure the official Meta WhatsApp Business Cloud API to send automated Tax Invoices and 30-Day Overdue Payment Reminders directly to customer phone numbers.
          </p>

          {/* Environment Variables Inspection */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <div className="p-3 bg-slate-50 rounded border border-slate-200 space-y-1">
              <span className="text-[10px] uppercase font-bold text-slate-500 block">WHATSAPP_ACCESS_TOKEN</span>
              <div className="flex items-center gap-1.5 font-mono">
                {whatsAppStatus?.hasAccessToken ? (
                  <span className="text-emerald-700 font-bold flex items-center gap-1">
                    <CheckCircle2 className="w-3.5 h-3.5" /> Configured (Server Secret)
                  </span>
                ) : (
                  <span className="text-rose-600 font-bold flex items-center gap-1">
                    <AlertCircle className="w-3.5 h-3.5" /> Not Set in Environment
                  </span>
                )}
              </div>
            </div>

            <div className="p-3 bg-slate-50 rounded border border-slate-200 space-y-1">
              <span className="text-[10px] uppercase font-bold text-slate-500 block">WHATSAPP_PHONE_NUMBER_ID</span>
              <div className="flex items-center gap-1.5 font-mono">
                {whatsAppStatus?.hasPhoneNumberId ? (
                  <span className="text-emerald-700 font-bold flex items-center gap-1">
                    <CheckCircle2 className="w-3.5 h-3.5" /> Configured
                  </span>
                ) : (
                  <span className="text-rose-600 font-bold flex items-center gap-1">
                    <AlertCircle className="w-3.5 h-3.5" /> Not Set in Environment
                  </span>
                )}
              </div>
            </div>

            <div className="p-3 bg-slate-50 rounded border border-slate-200 space-y-1">
              <span className="text-[10px] uppercase font-bold text-slate-500 block">WHATSAPP_INVOICE_TEMPLATE_NAME</span>
              <span className="font-mono font-bold text-steel-navy">
                {whatsAppStatus?.invoiceTemplate || "invoice_generated"} (Utility Category)
              </span>
            </div>

            <div className="p-3 bg-slate-50 rounded border border-slate-200 space-y-1">
              <span className="text-[10px] uppercase font-bold text-slate-500 block">WHATSAPP_REMINDER_TEMPLATE_NAME</span>
              <span className="font-mono font-bold text-steel-navy">
                {whatsAppStatus?.reminderTemplate || "payment_reminder"} (Utility Category)
              </span>
            </div>
          </div>

          {/* Meta Pre-Approved Utility Templates Reference */}
          <div className="p-4 bg-slate-50 border border-slate-200 rounded text-xs space-y-3">
            <span className="font-bold text-steel-navy flex items-center gap-1.5 text-xs">
              <FileCheck className="w-4 h-4 text-emerald-600" />
              <span>Official Meta Pre-Approved Transactional Message Templates</span>
            </span>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-[11px]">
              <div className="p-2.5 bg-white rounded border border-slate-200 space-y-1">
                <span className="font-bold text-steel-navy block">1. Template: `invoice_generated`</span>
                <span className="text-[10px] text-emerald-800 font-bold uppercase block">Category: UTILITY</span>
                <p className="text-slate-600 italic bg-slate-50 p-2 rounded">
                  &quot;Dear &#123;&#123;1&#125;&#125;, thank you for your order with Sri Jenukal Steel and Hardware. Your Tax Invoice &#123;&#123;2&#125;&#125; for &#123;&#123;3&#125;&#125; has been generated. Payment due date: &#123;&#123;4&#125;&#125;.&quot;
                </p>
              </div>

              <div className="p-2.5 bg-white rounded border border-slate-200 space-y-1">
                <span className="font-bold text-steel-navy block">2. Template: `payment_reminder`</span>
                <span className="text-[10px] text-emerald-800 font-bold uppercase block">Category: UTILITY</span>
                <p className="text-slate-600 italic bg-slate-50 p-2 rounded">
                  &quot;Dear &#123;&#123;1&#125;&#125;, this is a gentle payment reminder from Sri Jenukal Steel regarding invoice &#123;&#123;2&#125;&#125;. Outstanding balance: &#123;&#123;3&#125;&#125; (&#123;&#123;4&#125;&#125;). Kindly arrange settlement.&quot;
                </p>
              </div>
            </div>

            <p className="text-[11px] text-slate-500 leading-relaxed border-t border-slate-200 pt-2">
              <strong>Production Note:</strong> Meta Cloud API strictly enforces the 24-hour customer service window for free-form messages. All ERP invoice notifications and payment reminders use approved <strong>Utility Templates</strong> and require the recipient&apos;s opt-in consent.
            </p>
          </div>
        </div>

        {/* Form Actions */}
        <div className="pt-2 flex justify-end">
          <Button
            type="submit"
            disabled={saving}
            className="bg-steel-navy hover:bg-steel-navy-light text-white px-8"
          >
            <Save className="w-4 h-4 mr-2" />
            <span>{saving ? "Saving Changes..." : "Save Settings"}</span>
          </Button>
        </div>
      </form>
    </div>
  );
}


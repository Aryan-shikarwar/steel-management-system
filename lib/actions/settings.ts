"use server";

import { revalidatePath } from "next/cache";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { getCurrentStaffSession } from "@/lib/auth/session";

export interface BusinessSettingsData {
  id?: string;
  businessName: string;
  tradeName?: string;
  gstin?: string;
  pan?: string;
  addressLine1: string;
  addressLine2?: string;
  city: string;
  state: string;
  pincode: string;
  primaryPhone?: string;
  whatsappNumber?: string;
  email?: string;
  defaultTaxRate?: number;
  invoicePrefix: string;
  quotationPrefix: string;
  staffDiscountLimitPercent?: number;
}

const DEFAULT_SETTINGS: BusinessSettingsData = {
  businessName: "Sri Jenukal Steel and Hardware",
  tradeName: "Sri Jenukal Enterprise",
  gstin: "",
  pan: "",
  addressLine1: "Near Outer Ring Road, Laggere",
  addressLine2: "Opp. Flyover Pillar, Industrial Suburb",
  city: "Bengaluru",
  state: "Karnataka",
  pincode: "560058",
  primaryPhone: "+91 98450 00000",
  whatsappNumber: "+91 98450 00000",
  email: "sales@srijenukalsteel.com",
  defaultTaxRate: 18.0,
  invoicePrefix: "SJ-INV-",
  quotationPrefix: "SJ-QTN-",
  staffDiscountLimitPercent: 5.0,
};

export async function getBusinessSettings() {
  const configured = isSupabaseConfigured();

  if (!configured) {
    return { settings: DEFAULT_SETTINGS, isConfigured: false };
  }

  try {
    const supabase = await createServerSupabaseClient();
    const { data, error } = await supabase
      .from("business_settings")
      .select("*")
      .limit(1)
      .maybeSingle();

    if (error || !data) {
      return { settings: DEFAULT_SETTINGS, isConfigured: true };
    }

    const s: BusinessSettingsData = {
      id: data.id,
      businessName: data.business_name || DEFAULT_SETTINGS.businessName,
      tradeName: data.trade_name || "",
      gstin: data.gstin || "",
      pan: data.pan || "",
      addressLine1: data.address_line1 || DEFAULT_SETTINGS.addressLine1,
      addressLine2: data.address_line2 || "",
      city: data.city || DEFAULT_SETTINGS.city,
      state: data.state || DEFAULT_SETTINGS.state,
      pincode: data.pincode || DEFAULT_SETTINGS.pincode,
      primaryPhone: data.primary_phone || "",
      whatsappNumber: data.whatsapp_number || "",
      email: data.email || "",
      defaultTaxRate: Number(data.default_tax_rate || 18.0),
      invoicePrefix: data.invoice_prefix || DEFAULT_SETTINGS.invoicePrefix,
      quotationPrefix: data.quotation_prefix || DEFAULT_SETTINGS.quotationPrefix,
      staffDiscountLimitPercent: 5.0,
    };

    return { settings: s, isConfigured: true };
  } catch (err) {
    console.error("Error reading business settings:", err);
    return { settings: DEFAULT_SETTINGS, isConfigured: false };
  }
}

export async function updateBusinessSettings(input: BusinessSettingsData) {
  const session = await getCurrentStaffSession();
  const configured = isSupabaseConfigured();

  if (!input.businessName || !input.businessName.trim()) {
    return { success: false, error: "Legal business name is required." };
  }

  if (input.gstin && input.gstin.trim()) {
    const cleanGstin = input.gstin.trim().toUpperCase();
    if (!/^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/.test(cleanGstin)) {
      return { success: false, error: "Invalid GSTIN format. Expected 15-character Indian GST format (e.g., 29ABCDE1234F1Z5)." };
    }
  }

  if (!configured) {
    Object.assign(DEFAULT_SETTINGS, input);
    return { success: true, settings: DEFAULT_SETTINGS, isConfigured: false };
  }

  try {
    const supabase = await createServerSupabaseClient();
    const payload = {
      business_name: input.businessName.trim(),
      trade_name: input.tradeName?.trim() || null,
      gstin: input.gstin?.trim().toUpperCase() || null,
      pan: input.pan?.trim().toUpperCase() || null,
      address_line1: input.addressLine1.trim(),
      address_line2: input.addressLine2?.trim() || null,
      city: input.city.trim(),
      state: input.state.trim(),
      pincode: input.pincode.trim(),
      primary_phone: input.primaryPhone?.trim() || null,
      whatsapp_number: input.whatsappNumber?.trim() || null,
      email: input.email?.trim() || null,
      default_tax_rate: input.defaultTaxRate || 18.0,
      invoice_prefix: input.invoicePrefix.trim(),
      quotation_prefix: input.quotationPrefix.trim(),
      updated_by: session?.userId || null,
      updated_at: new Date().toISOString(),
    };

    if (input.id) {
      const { error } = await supabase
        .from("business_settings")
        .update(payload)
        .eq("id", input.id);
      if (error) throw error;
    } else {
      const { error } = await supabase
        .from("business_settings")
        .insert(payload);
      if (error) throw error;
    }

    await supabase.from("audit_logs").insert({
      user_id: session?.userId || null,
      action: "BUSINESS_SETTINGS_UPDATED",
      entity_type: "business_settings",
      entity_id: input.id || null,
      details: { gstin: input.gstin, business_name: input.businessName },
    });

    revalidatePath("/admin/settings");
    return { success: true, isConfigured: true };
  } catch (err: any) {
    return { success: false, error: err?.message || "Failed to update business settings." };
  }
}


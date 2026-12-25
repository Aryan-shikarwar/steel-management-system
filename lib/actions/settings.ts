"use server";

import { revalidatePath } from "next/cache";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { authorizeStaffAction, requireStaffAccess } from "@/lib/auth/guards";
import { canManageSettings } from "@/lib/auth/permissions";
import { toUserMessage } from "@/lib/errors";
import { isValidEmail, isValidGstin, isValidPan, parseTaxRate } from "@/lib/validations/schemas";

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
  businessName: "SteelCore Industrial Systems",
  tradeName: "SteelCore Enterprise",
  gstin: "",
  pan: "",
  addressLine1: "Plot 14, Industrial Estate, Sector 4",
  addressLine2: "Steel Logistics Zone",
  city: "Metro Industrial Hub",
  state: "State / Region",
  pincode: "400001",
  primaryPhone: "+91 90000 00000",
  whatsappNumber: "+91 90000 00000",
  email: "sales@steelcore-erp.com",
  defaultTaxRate: 18.0,
  invoicePrefix: "INV-",
  quotationPrefix: "QTN-",
  staffDiscountLimitPercent: 5.0,
};

export async function getBusinessSettings() {
  await requireStaffAccess(undefined, "Authentication required to view business settings.");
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

    if (error) {
      throw error;
    }
    if (!data) {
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
      defaultTaxRate:
        data.default_tax_rate === null || data.default_tax_rate === undefined
          ? 18.0
          : Number(data.default_tax_rate),
      invoicePrefix: data.invoice_prefix || DEFAULT_SETTINGS.invoicePrefix,
      quotationPrefix: data.quotation_prefix || DEFAULT_SETTINGS.quotationPrefix,
      staffDiscountLimitPercent: 5.0,
    };

    return { settings: s, isConfigured: true };
  } catch (err) {
    console.error("Error reading business settings:", err);
    return { settings: DEFAULT_SETTINGS, isConfigured: true };
  }
}

export async function updateBusinessSettings(input: BusinessSettingsData) {
  const auth = await authorizeStaffAction(
    canManageSettings,
    "Unauthorized. Only owners or administrators can update business settings."
  );
  if (!auth.ok) {
    return { success: false, error: auth.error };
  }
  const session = auth.session;
  const configured = auth.isConfigured;

  if (!input.businessName || !input.businessName.trim()) {
    return { success: false, error: "Legal business name is required." };
  }

  if (input.gstin && input.gstin.trim() && !isValidGstin(input.gstin)) {
    return { success: false, error: "Invalid GSTIN format. Expected 15-character Indian GST format (e.g., 29ABCDE1234F1Z5)." };
  }
  if (input.pan && input.pan.trim() && !isValidPan(input.pan)) {
    return { success: false, error: "Invalid PAN format. Expected 10-character Indian PAN format." };
  }
  if (input.email && input.email.trim() && !isValidEmail(input.email)) {
    return { success: false, error: "Please provide a valid email address." };
  }
  const parsedTaxRate = parseTaxRate(input.defaultTaxRate, 18.0);
  if (parsedTaxRate === null) {
    return { success: false, error: "Default tax rate must be between 0% and 100%." };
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
      default_tax_rate: parsedTaxRate,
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
  } catch (err: unknown) {
    return { success: false, error: toUserMessage(err, "Failed to update business settings.") };
  }
}


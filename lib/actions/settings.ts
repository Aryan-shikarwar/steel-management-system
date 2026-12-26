"use server";

import { revalidatePath } from "next/cache";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { authorizeStaffAction, requireStaffAccess } from "@/lib/auth/guards";
import { canManageSettings, canManageUsers } from "@/lib/auth/permissions";
import { canGrantRole, normalizeRole, ROLE_RANK, resolveHighestStaffRole } from "@/lib/auth/roles";
import type { UserRoleType } from "@/types/database.types";
import { toUserMessage } from "@/lib/errors";
import { isValidEmail, isValidGstin, isValidPan, isValidUuid, parseTaxRate } from "@/lib/validations/schemas";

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

export async function getStaffUsersAndRoles() {
  await requireStaffAccess(
    canManageUsers,
    "Unauthorized. Owner or Super Admin permission is required to view staff users and roles."
  );
  if (!isSupabaseConfigured()) {
    return { users: [], isConfigured: false };
  }
  try {
    const supabase = await createServerSupabaseClient();
    const [{ data: profiles, error: pErr }, { data: roles, error: rErr }] = await Promise.all([
      supabase.from("profiles").select("id, full_name, phone, department, is_active, created_at").order("created_at", { ascending: true }),
      supabase.from("user_roles").select("user_id, role"),
    ]);
    if (pErr) throw pErr;
    if (rErr) throw rErr;

    const roleMap = new Map<string, string[]>();
    (roles || []).forEach((r) => {
      const list = roleMap.get(r.user_id) || [];
      list.push(r.role);
      roleMap.set(r.user_id, list);
    });

    const users = (profiles || []).map((p) => ({
      ...p,
      roles: roleMap.get(p.id) || [],
    }));
    return { users, isConfigured: true };
  } catch (err) {
    return {
      users: [],
      isConfigured: true,
      error: toUserMessage(err, "Failed to load staff accounts."),
    };
  }
}

export async function updateStaffRole(input: { userId: string; newRole: UserRoleType }) {
  const auth = await authorizeStaffAction(
    canManageUsers,
    "Unauthorized. Owner or Super Admin permission is required to manage staff roles."
  );
  if (!auth.ok) return { success: false, error: auth.error };
  if (!auth.isConfigured || !auth.session) {
    return { success: false, error: "Authenticated database session is required." };
  }
  if (!isValidUuid(input.userId)) {
    return { success: false, error: "Invalid user identifier." };
  }
  if (input.userId === auth.session.userId) {
    return { success: false, error: "Self-modification of roles is prohibited." };
  }
  if (!canGrantRole(auth.session.role, input.newRole)) {
    return { success: false, error: `Your role (${auth.session.role}) cannot grant '${input.newRole}'.` };
  }

  try {
    const supabase = await createServerSupabaseClient();
    // Enforce target-role ceiling: lower-ranked actor cannot alter/demote a higher-ranked account
    const { data: targetRoles } = await supabase
      .from("user_roles")
      .select("role")
      .eq("user_id", input.userId);
    const actorCanonical = normalizeRole(auth.session.role);
    const targetHighest = resolveHighestStaffRole((targetRoles || []).map((r) => r.role));
    const targetCanonical = normalizeRole(targetHighest?.role);
    if (
      targetCanonical &&
      actorCanonical !== "super_admin" &&
      (!actorCanonical || ROLE_RANK[targetCanonical] >= ROLE_RANK[actorCanonical])
    ) {
      return {
        success: false,
        error: "You cannot modify the role of an account with equal or higher privileges.",
      };
    }

    await supabase.from("user_roles").delete().eq("user_id", input.userId);
    const { error } = await supabase.from("user_roles").insert({
      user_id: input.userId,
      role: input.newRole,
      granted_by: auth.session.userId,
    });
    if (error) throw error;

    await supabase.from("audit_logs").insert({
      user_id: auth.session.userId,
      action: "STAFF_ROLE_UPDATED",
      entity_type: "user_roles",
      entity_id: input.userId,
      details: { new_role: input.newRole },
    });

    revalidatePath("/admin/settings");
    return { success: true };
  } catch (err) {
    return { success: false, error: toUserMessage(err, "Failed to update staff role.") };
  }
}

export async function toggleStaffActive(userId: string, isActive: boolean) {
  const auth = await authorizeStaffAction(
    canManageUsers,
    "Unauthorized. Owner or Super Admin permission is required."
  );
  if (!auth.ok) return { success: false, error: auth.error };
  if (!auth.isConfigured || !auth.session) {
    return { success: false, error: "Authenticated database session is required." };
  }
  if (!isValidUuid(userId)) {
    return { success: false, error: "Invalid user identifier." };
  }
  if (userId === auth.session.userId) {
    return { success: false, error: "You cannot deactivate your own active account." };
  }

  try {
    const supabase = await createServerSupabaseClient();
    const { data: targetRoles } = await supabase
      .from("user_roles")
      .select("role")
      .eq("user_id", userId);
    const actorCanonical = normalizeRole(auth.session.role);
    const targetHighest = resolveHighestStaffRole((targetRoles || []).map((r) => r.role));
    const targetCanonical = normalizeRole(targetHighest?.role);
    if (
      targetCanonical &&
      actorCanonical !== "super_admin" &&
      (!actorCanonical || ROLE_RANK[targetCanonical] >= ROLE_RANK[actorCanonical])
    ) {
      return {
        success: false,
        error: "You cannot change the status of an account with equal or higher privileges.",
      };
    }

    const { error } = await supabase.from("profiles").update({ is_active: isActive }).eq("id", userId);
    if (error) throw error;

    await supabase.from("audit_logs").insert({
      user_id: auth.session.userId,
      action: isActive ? "STAFF_REACTIVATED" : "STAFF_DEACTIVATED",
      entity_type: "profiles",
      entity_id: userId,
    });

    revalidatePath("/admin/settings");
    return { success: true };
  } catch (err) {
    return { success: false, error: toUserMessage(err, "Failed to update staff status.") };
  }
}


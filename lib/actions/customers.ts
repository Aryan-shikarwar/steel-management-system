"use server";

import { revalidatePath } from "next/cache";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { authorizeStaffAction, requireStaffAccess } from "@/lib/auth/guards";
import { canManageBilling } from "@/lib/auth/permissions";
import { toUserMessage } from "@/lib/errors";
import {
  isValidEmail,
  isValidGstin,
  isValidPan,
  isValidPhone,
  parseFiniteNonNegativeNumber,
  sanitizePostgrestSearch,
} from "@/lib/validations/schemas";
import { BASELINE_CUSTOMERS, BaselineCustomer } from "@/lib/data/inventory-baseline";
import { CustomerType } from "@/types/database.types";

export interface CreateCustomerInput {
  name: string;
  companyName?: string;
  customerType: CustomerType;
  phone: string;
  whatsapp?: string;
  email?: string;
  gstin?: string;
  pan?: string;
  billingAddress?: string;
  shippingAddress?: string;
  creditLimit?: number;
  creditDays?: number;
}

export async function getCustomers(search?: string) {
  await requireStaffAccess(undefined, "Authentication required to view customers.");
  const configured = isSupabaseConfigured();

  if (!configured) {
    let list = BASELINE_CUSTOMERS;
    if (search && search.trim()) {
      const q = search.toLowerCase().trim();
      list = list.filter(
        (c) =>
          c.name.toLowerCase().includes(q) ||
          (c.company_name && c.company_name.toLowerCase().includes(q)) ||
          c.phone.includes(q) ||
          (c.gstin && c.gstin.toLowerCase().includes(q))
      );
    }
    return { customers: list, isConfigured: false };
  }

  try {
    const supabase = await createServerSupabaseClient();
    let query = supabase.from("customers").select("*").order("name", { ascending: true });

    const q = sanitizePostgrestSearch(search);
    if (q) {
      query = query.or(`name.ilike.%${q}%,company_name.ilike.%${q}%,phone.ilike.%${q}%,gstin.ilike.%${q}%`);
    }

    const { data, error } = await query;
    if (error) throw error;

    return { customers: data || [], isConfigured: true };
  } catch (err) {
    console.error("Error fetching customers:", err);
    return { customers: [], isConfigured: true };
  }
}

export async function createCustomer(input: CreateCustomerInput) {
  const auth = await authorizeStaffAction(
    canManageBilling,
    "Unauthorized. Billing permission is required to create customers."
  );
  if (!auth.ok) {
    return { success: false, error: auth.error };
  }
  const session = auth.session;
  const configured = auth.isConfigured;

  if (!input.name || !input.name.trim()) {
    return { success: false, error: "Customer or company contact name is required." };
  }
  if (!input.phone || !isValidPhone(input.phone)) {
    return { success: false, error: "Valid 10-digit phone number is required." };
  }
  if (input.email && input.email.trim() && !isValidEmail(input.email)) {
    return { success: false, error: "Please provide a valid email address." };
  }
  if (input.gstin && input.gstin.trim() && !isValidGstin(input.gstin)) {
    return { success: false, error: "Invalid GSTIN format. Expected 15-character Indian GST format (e.g., 29ABCDE1234F1Z5)." };
  }
  if (input.pan && input.pan.trim() && !isValidPan(input.pan)) {
    return { success: false, error: "Invalid PAN format. Expected 10-character Indian PAN format." };
  }
  const creditLimit =
    input.creditLimit === undefined ? 0 : parseFiniteNonNegativeNumber(input.creditLimit);
  const creditDays =
    input.creditDays === undefined ? 0 : parseFiniteNonNegativeNumber(input.creditDays);
  if (creditLimit === null || creditDays === null) {
    return { success: false, error: "Credit limit and credit days must be non-negative numbers." };
  }

  if (!configured) {
    const mockId = `c0000000-0000-0000-0000-${Date.now().toString(16).padStart(12, "0")}`;
    const newCust: BaselineCustomer = {
      id: mockId,
      name: input.name.trim(),
      company_name: input.companyName?.trim() || "",
      customer_type: input.customerType,
      phone: input.phone.trim(),
      whatsapp: input.whatsapp?.trim() || input.phone.trim(),
      email: input.email?.trim() || "",
      gstin: input.gstin?.trim().toUpperCase() || "",
      billing_address: input.billingAddress?.trim() || "",
      credit_limit: input.creditLimit || 0,
      credit_days: input.creditDays || 0,
      is_active: true,
    };
    BASELINE_CUSTOMERS.push(newCust);
    return { success: true, customer: newCust, isConfigured: false };
  }

  try {
    const supabase = await createServerSupabaseClient();
    const { data: customer, error } = await supabase
      .from("customers")
      .insert({
        name: input.name.trim(),
        company_name: input.companyName?.trim() || null,
        customer_type: input.customerType,
        phone: input.phone.trim(),
        whatsapp: input.whatsapp?.trim() || input.phone.trim(),
        email: input.email?.trim() || null,
        gstin: input.gstin?.trim().toUpperCase() || null,
        pan: input.pan?.trim().toUpperCase() || null,
        billing_address: input.billingAddress?.trim() || null,
        shipping_address: input.shippingAddress?.trim() || null,
        credit_limit: input.creditLimit || 0,
        credit_days: input.creditDays || 0,
        is_active: true,
      })
      .select("*")
      .single();

    if (error) throw error;

    await supabase.from("audit_logs").insert({
      user_id: session?.userId || null,
      action: "CUSTOMER_CREATED",
      entity_type: "customers",
      entity_id: customer.id,
      details: { name: customer.name, gstin: customer.gstin, credit_limit: customer.credit_limit },
    });

    revalidatePath("/admin/customers");
    revalidatePath("/admin/billing");
    return { success: true, customer, isConfigured: true };
  } catch (err: unknown) {
    return { success: false, error: toUserMessage(err, "Failed to create customer record.") };
  }
}

"use server";

import { revalidatePath } from "next/cache";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { getCurrentStaffSession } from "@/lib/auth/session";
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

    if (search && search.trim()) {
      const q = search.trim();
      query = query.or(`name.ilike.%${q}%,company_name.ilike.%${q}%,phone.ilike.%${q}%,gstin.ilike.%${q}%`);
    }

    const { data, error } = await query;
    if (error) throw error;

    return { customers: data || [], isConfigured: true };
  } catch (err) {
    console.error("Error fetching customers:", err);
    return { customers: BASELINE_CUSTOMERS, isConfigured: false };
  }
}

export async function createCustomer(input: CreateCustomerInput) {
  const session = await getCurrentStaffSession();
  const configured = isSupabaseConfigured();

  if (!input.name || !input.name.trim()) {
    return { success: false, error: "Customer or company contact name is required." };
  }
  if (!input.phone || !input.phone.trim()) {
    return { success: false, error: "Primary phone number is required." };
  }

  const cleanPhone = input.phone.replace(/[^0-9+]/g, "");
  if (cleanPhone.length < 10) {
    return { success: false, error: "Valid 10-digit phone number is required." };
  }

  if (input.gstin && input.gstin.trim()) {
    const cleanGstin = input.gstin.trim().toUpperCase();
    if (!/^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/.test(cleanGstin)) {
      return { success: false, error: "Invalid GSTIN format. Expected 15-character Indian GST format (e.g., 29ABCDE1234F1Z5)." };
    }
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
  } catch (err: any) {
    return { success: false, error: err?.message || "Failed to create customer record." };
  }
}

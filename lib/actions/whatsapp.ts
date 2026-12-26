"use server";

import { revalidatePath } from "next/cache";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { authorizeStaffAction, requireStaffAccess } from "@/lib/auth/guards";
import { canDispatchWhatsApp, canViewBilling } from "@/lib/auth/permissions";
import { isValidUuid } from "@/lib/validations/schemas";
import {
  sendWhatsAppTemplate,
  getWhatsAppConfig,
  cleanPhoneNumber,
  WhatsAppSendResult,
} from "@/lib/whatsapp/client";

export interface WhatsAppDispatchResponse {
  success: boolean;
  status: "sent" | "delivered" | "failed" | "simulated_test";
  messageId?: string;
  error?: string;
  recipientPhone?: string;
  configured: boolean;
}

export async function checkWhatsAppStatus() {
  await requireStaffAccess(
    canDispatchWhatsApp,
    "Unauthorized. WhatsApp integration status requires dispatch permission."
  );
  const config = getWhatsAppConfig();
  return {
    isConfigured: config.isConfigured,
    hasAccessToken: Boolean(config.accessToken),
    hasPhoneNumberId: Boolean(config.phoneNumberId),
    hasBusinessAccountId: Boolean(config.businessAccountId),
    apiVersion: config.apiVersion,
    invoiceTemplate: config.invoiceTemplate,
    reminderTemplate: config.reminderTemplate,
  };
}

export async function dispatchWhatsAppInvoice(
  invoiceId: string,
  options?: { testMode?: boolean }
): Promise<WhatsAppDispatchResponse> {
  const auth = await authorizeStaffAction(
    canDispatchWhatsApp,
    "Unauthorized. WhatsApp dispatch permission is required."
  );
  if (!auth.ok) {
    return {
      success: false,
      configured: false,
      status: "failed",
      error: auth.error,
    };
  }
  const staff = auth.session;
  const configured = auth.isConfigured;
  const config = getWhatsAppConfig();

  let invoice: any = null;
  let customer: any = null;

  if (configured) {
    if (!isValidUuid(invoiceId)) {
      return {
        success: false,
        configured: config.isConfigured,
        status: "failed",
        error: "Invalid invoice identifier.",
      };
    }

    const supabase = await createServerSupabaseClient();
    const { data: invData, error: invErr } = await supabase
      .from("invoices")
      .select(`
        id,
        invoice_number,
        customer_id,
        issue_date,
        due_date,
        total_amount,
        balance_amount,
        customers (id, name, phone, company_name)
      `)
      .eq("id", invoiceId)
      .maybeSingle();

    if (invErr || !invData) {
      return {
        success: false,
        configured: config.isConfigured,
        status: "failed",
        error: invErr ? invErr.message : "Invoice not found.",
      };
    }
    invoice = invData;
    customer = invData.customers;
  } else {
    invoice = {
      id: invoiceId,
      invoice_number: "INV-2026-001",
      customer_id: "c0000000-0000-0000-0000-000000000001",
      total_amount: 55460,
      balance_amount: 55460,
      due_date: new Date(Date.now() + 86400000 * 15).toISOString().split("T")[0],
    };
    customer = {
      name: "Vikram Sharma",
      phone: "+91 90000 12345",
      company_name: "Alpha Fabricators",
    };
  }

  const recipientPhone = customer?.phone || "+91 90000 00000";
  const customerName = customer?.company_name
    ? `${customer.name} (${customer.company_name})`
    : customer?.name || "Valued Customer";

  const totalFormatted = `₹${Number(invoice.total_amount || 0).toLocaleString("en-IN", {
    minimumFractionDigits: 2,
  })}`;

  // Parameters for template 'invoice_generated':
  // {{1}} Customer Name
  // {{2}} Invoice Number
  // {{3}} Grand Total Amount
  // {{4}} Due Date
  const parameters = [
    customerName,
    invoice.invoice_number,
    totalFormatted,
    invoice.due_date || "Immediate",
  ];

  const sendResult: WhatsAppSendResult = await sendWhatsAppTemplate({
    toPhone: recipientPhone,
    templateName: config.invoiceTemplate,
    parameters,
    testMode: options?.testMode,
  });

  // Log message attempt to whatsapp_logs table
  if (configured) {
    try {
      const supabase = await createServerSupabaseClient();
      await supabase.from("whatsapp_logs").insert({
        invoice_id: invoice.id,
        customer_id: invoice.customer_id,
        phone_number: cleanPhoneNumber(recipientPhone),
        message_type: "invoice_dispatch",
        template_name: config.invoiceTemplate,
        status: sendResult.status,
        meta_message_id: sendResult.messageId || null,
        error_message: sendResult.error || null,
        payload: { parameters, customerName, totalFormatted, testMode: options?.testMode },
        sent_by: staff?.userId || null,
      });
    } catch (e) {
      console.error("Failed to log WhatsApp invoice dispatch:", e);
    }
  }

  revalidatePath("/admin/billing");
  revalidatePath("/admin/billing/payments");

  return {
    success: sendResult.success,
    status: sendResult.status,
    messageId: sendResult.messageId,
    error: sendResult.error,
    recipientPhone,
    configured: sendResult.configured,
  };
}

export async function dispatchWhatsAppPaymentReminder(
  invoiceId: string,
  options?: { testMode?: boolean; force?: boolean }
): Promise<WhatsAppDispatchResponse> {
  const auth = await authorizeStaffAction(
    canDispatchWhatsApp,
    "Unauthorized. WhatsApp reminder permission is required."
  );
  if (!auth.ok) {
    return {
      success: false,
      configured: false,
      status: "failed",
      error: auth.error,
    };
  }
  const staff = auth.session;
  const configured = auth.isConfigured;
  const config = getWhatsAppConfig();

  let invoice: any = null;
  let customer: any = null;

  if (configured) {
    if (!isValidUuid(invoiceId)) {
      return {
        success: false,
        configured: config.isConfigured,
        status: "failed",
        error: "Invalid invoice identifier.",
      };
    }

    const supabase = await createServerSupabaseClient();
    const { data: invData, error: invErr } = await supabase
      .from("invoices")
      .select(`
        id,
        invoice_number,
        customer_id,
        issue_date,
        due_date,
        total_amount,
        paid_amount,
        balance_amount,
        status,
        customers (id, name, phone, company_name)
      `)
      .eq("id", invoiceId)
      .maybeSingle();

    if (invErr || !invData) {
      return {
        success: false,
        configured: config.isConfigured,
        status: "failed",
        error: invErr ? invErr.message : "Invoice not found.",
      };
    }
    invoice = invData;
    customer = invData.customers;
  } else {
    invoice = {
      id: invoiceId,
      invoice_number: "INV-2026-004",
      customer_id: "c0000000-0000-0000-0000-000000000004",
      total_amount: 88500,
      paid_amount: 30000,
      balance_amount: 58500,
      due_date: "2026-09-25",
    };
    customer = {
      name: "Kiran Verma",
      phone: "+91 90000 98765",
      company_name: "Precision Engineering",
    };
  }

  const remainingBalance = Number(invoice.balance_amount || 0);
  if (remainingBalance <= 0) {
    return {
      success: false,
      configured: config.isConfigured,
      status: "failed",
      error: "Cannot send payment reminder for an invoice that is already fully paid.",
    };
  }

  // Duplicate reminder safety: Check if reminder was already sent in the last 24 hours
  if (configured && !options?.force) {
    const supabase = await createServerSupabaseClient();
    const twentyFourHoursAgo = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
    const { data: recentReminder } = await supabase
      .from("whatsapp_logs")
      .select("id, sent_at")
      .eq("invoice_id", invoice.id)
      .eq("message_type", "payment_reminder")
      .gte("sent_at", twentyFourHoursAgo)
      .limit(1)
      .maybeSingle();

    if (recentReminder) {
      return {
        success: false,
        configured: config.isConfigured,
        status: "failed",
        error: `A reminder was already sent recently (at ${new Date(recentReminder.sent_at).toLocaleTimeString()}). Wait 24 hours before sending another or confirm resend.`,
      };
    }
  }

  const recipientPhone = customer?.phone || "+91 90000 00000";
  const customerName = customer?.company_name
    ? `${customer.name} (${customer.company_name})`
    : customer?.name || "Valued Customer";

  const balanceFormatted = `₹${remainingBalance.toLocaleString("en-IN", {
    minimumFractionDigits: 2,
  })}`;

  const due = new Date(invoice.due_date);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const diffDays = Math.max(0, Math.floor((today.getTime() - due.getTime()) / (1000 * 60 * 60 * 24)));

  // Parameters for template 'payment_reminder':
  // {{1}} Customer Name
  // {{2}} Invoice Number
  // {{3}} Outstanding Balance Amount
  // {{4}} Due Date / Days Overdue
  const parameters = [
    customerName,
    invoice.invoice_number,
    balanceFormatted,
    diffDays > 0 ? `${diffDays} days past due date (${invoice.due_date})` : invoice.due_date,
  ];

  const sendResult: WhatsAppSendResult = await sendWhatsAppTemplate({
    toPhone: recipientPhone,
    templateName: config.reminderTemplate,
    parameters,
    testMode: options?.testMode,
  });

  // Log reminder attempt in whatsapp_logs
  if (configured) {
    try {
      const supabase = await createServerSupabaseClient();
      await supabase.from("whatsapp_logs").insert({
        invoice_id: invoice.id,
        customer_id: invoice.customer_id,
        phone_number: cleanPhoneNumber(recipientPhone),
        message_type: "payment_reminder",
        template_name: config.reminderTemplate,
        status: sendResult.status,
        meta_message_id: sendResult.messageId || null,
        error_message: sendResult.error || null,
        payload: { parameters, customerName, balanceFormatted, diffDays, testMode: options?.testMode },
        sent_by: staff?.userId || null,
      });
    } catch (e) {
      console.error("Failed to log WhatsApp payment reminder:", e);
    }
  }

  revalidatePath("/admin/billing/payments");
  revalidatePath("/admin/billing");

  return {
    success: sendResult.success,
    status: sendResult.status,
    messageId: sendResult.messageId,
    error: sendResult.error,
    recipientPhone,
    configured: sendResult.configured,
  };
}

export async function getInvoiceWhatsAppLogs(invoiceId: string) {
  await requireStaffAccess(
    canViewBilling,
    "Unauthorized. Billing read permission is required to view WhatsApp logs."
  );
  const configured = isSupabaseConfigured();
  if (!configured || !isValidUuid(invoiceId)) return [];

  try {
    const supabase = await createServerSupabaseClient();
    const { data, error } = await supabase
      .from("whatsapp_logs")
      .select("*")
      .eq("invoice_id", invoiceId)
      .order("sent_at", { ascending: false });

    if (error) {
      console.error("Error fetching WhatsApp logs:", error);
      return [];
    }
    return data || [];
  } catch (err) {
    console.error("Error fetching WhatsApp logs:", err);
    return [];
  }
}


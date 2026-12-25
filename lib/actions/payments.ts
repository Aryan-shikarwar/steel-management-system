"use server";

import { revalidatePath } from "next/cache";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { authorizeStaffAction, requireStaffAccess } from "@/lib/auth/guards";
import { canManageBilling } from "@/lib/auth/permissions";
import { toUserMessage } from "@/lib/errors";
import { isValidUuid, parseFinitePositiveNumber } from "@/lib/validations/schemas";
import { roundPaise } from "@/lib/repositories/billing-math";
import { PaymentMode } from "@/types/database.types";

export interface RecordPaymentInput {
  invoiceId: string;
  amount: number;
  paymentDate?: string;
  paymentMode: PaymentMode;
  referenceNumber?: string;
  notes?: string;
}

export interface PaymentRecord {
  id: string;
  invoice_id: string;
  customer_id: string;
  payment_date: string;
  amount: number;
  payment_mode: PaymentMode;
  reference_number: string | null;
  notes: string | null;
  recorded_by: string;
  created_at: string;
}

export interface OutstandingInvoiceItem {
  id: string;
  invoice_number: string;
  customer_id: string;
  customer_name: string;
  customer_phone: string;
  issue_date: string;
  due_date: string;
  status: "draft" | "issued" | "partially_paid" | "paid" | "cancelled";
  subtotal: number;
  total_amount: number;
  paid_amount: number;
  balance_amount: number;
  days_overdue: number;
  is_overdue_30_days: boolean;
  last_payment_date: string | null;
  payments_count: number;
  last_reminder_at?: string | null;
}

export interface OutstandingSummary {
  totalOutstandingAmount: number;
  pendingCustomersCount: number;
  overdueCount: number;
  invoices: OutstandingInvoiceItem[];
}

// In-memory fallback for local demo when Supabase isn't reachable
let FALLBACK_PAYMENTS: PaymentRecord[] = [
  {
    id: "pay-001",
    invoice_id: "inv-2026-002",
    customer_id: "c0000000-0000-0000-0000-000000000002",
    payment_date: new Date(Date.now() - 86400000 * 2).toISOString().split("T")[0],
    amount: 141600.0,
    payment_mode: "neft_rtgs",
    reference_number: "UTR-HDFC-9928172",
    notes: "Full payment cleared via RTGS",
    recorded_by: "00000000-0000-0000-0000-000000000001",
    created_at: new Date(Date.now() - 86400000 * 2).toISOString(),
  },
];

export async function recordPayment(input: RecordPaymentInput) {
  const auth = await authorizeStaffAction(
    canManageBilling,
    "Unauthorized. Billing permission is required to record payments."
  );
  if (!auth.ok) {
    return { success: false, error: auth.error };
  }
  const staff = auth.session;

  const { invoiceId, amount, paymentMode, referenceNumber, notes } = input;
  const paymentDate = input.paymentDate || new Date().toISOString().split("T")[0];

  if (!invoiceId || (auth.isConfigured && !isValidUuid(invoiceId))) {
    return { success: false, error: "Valid Invoice ID is required." };
  }

  const parsedAmount = parseFinitePositiveNumber(amount);
  if (parsedAmount === null) {
    return { success: false, error: "Payment amount must be greater than zero." };
  }
  const payAmount = roundPaise(parsedAmount);

  const configured = auth.isConfigured;

  if (!configured) {
    // Local memory fallback
    const newPayment: PaymentRecord = {
      id: `pay-${Date.now()}`,
      invoice_id: invoiceId,
      customer_id: "c0000000-0000-0000-0000-000000000001",
      payment_date: paymentDate,
      amount: payAmount,
      payment_mode: paymentMode,
      reference_number: referenceNumber || null,
      notes: notes || null,
      recorded_by: "00000000-0000-0000-0000-000000000001",
      created_at: new Date().toISOString(),
    };
    FALLBACK_PAYMENTS.unshift(newPayment);
    revalidatePath("/admin/billing");
    revalidatePath("/admin/billing/payments");
    return { success: true, paymentId: newPayment.id, remainingBalance: 0 };
  }

  if (!staff) {
    return { success: false, error: "Authenticated staff profile is required to record payments." };
  }

  try {
    const supabase = await createServerSupabaseClient();

    // 1. Fetch current invoice with balance check
    const { data: invoice, error: invErr } = await supabase
      .from("invoices")
      .select("id, invoice_number, customer_id, total_amount, paid_amount, balance_amount, status")
      .eq("id", invoiceId)
      .maybeSingle();

    if (invErr || !invoice) {
      return { success: false, error: invErr ? invErr.message : "Invoice not found." };
    }

    if (invoice.status === "cancelled") {
      return { success: false, error: "Cannot record payments against a cancelled invoice." };
    }
    if (invoice.status === "draft") {
      return { success: false, error: "Finalize draft invoice before recording payments." };
    }

    const currentTotal = Number(invoice.total_amount || 0);
    const currentPaid = Number(invoice.paid_amount || 0);
    const currentBalance = roundPaise(
      Number(invoice.balance_amount ?? currentTotal - currentPaid)
    );

    // Tolerance of 0.05 for minor currency roundoff
    if (payAmount > currentBalance + 0.05) {
      return {
        success: false,
        error: `Payment amount (₹${payAmount.toFixed(2)}) cannot exceed the remaining balance of ₹${currentBalance.toFixed(2)}.`,
      };
    }

    const newPaidAmount = roundPaise(currentPaid + payAmount);
    const newBalanceAmount = Math.max(0, roundPaise(currentTotal - newPaidAmount));
    let newStatus: "paid" | "partially_paid" | "issued" = "partially_paid";
    if (newBalanceAmount <= 0.01) {
      newStatus = "paid";
    } else if (newPaidAmount <= 0) {
      newStatus = "issued";
    }

    // 2. Optimistic concurrency guard: update invoice balance only if unchanged since read
    const { data: updatedInv, error: updErr } = await supabase
      .from("invoices")
      .update({
        paid_amount: newPaidAmount,
        balance_amount: newBalanceAmount,
        status: newStatus,
      })
      .eq("id", invoice.id)
      .eq("paid_amount", currentPaid)
      .eq("status", invoice.status)
      .select("id")
      .maybeSingle();

    if (updErr) {
      return { success: false, error: toUserMessage(updErr, "Failed to update invoice balance.") };
    }
    if (!updatedInv) {
      return {
        success: false,
        error: "Invoice balance was modified concurrently by another user. Please refresh and try again.",
      };
    }

    // 3. Insert payment record (with compensating rollback of invoice balance on failure)
    const { data: pData, error: pErr } = await supabase
      .from("payments")
      .insert({
        invoice_id: invoice.id,
        customer_id: invoice.customer_id,
        payment_date: paymentDate,
        amount: payAmount,
        payment_mode: paymentMode,
        reference_number: referenceNumber?.trim() || null,
        notes: notes?.trim() || null,
        recorded_by: staff.userId,
      })
      .select("id")
      .single();

    if (pErr || !pData) {
      await supabase
        .from("invoices")
        .update({
          paid_amount: currentPaid,
          balance_amount: currentBalance,
          status: invoice.status,
        })
        .eq("id", invoice.id);
      return {
        success: false,
        error: toUserMessage(pErr, "Failed to record payment. Invoice balance was rolled back."),
      };
    }

    const paymentId = pData.id;

    // 4. Audit Log (non-blocking)
    try {
      await supabase.from("audit_logs").insert({
        user_id: staff.userId,
        action: "RECORD_PAYMENT",
        entity_type: "payments",
        entity_id: paymentId,
        details: {
          invoice_id: invoice.id,
          invoice_number: invoice.invoice_number,
          amount_paid: payAmount,
          new_paid_total: newPaidAmount,
          remaining_balance: newBalanceAmount,
          status: newStatus,
          payment_mode: paymentMode,
          reference: referenceNumber || null,
        },
      });
    } catch (e) {
      console.error("Failed to write payment audit log:", e);
    }

    revalidatePath("/admin/billing");
    revalidatePath("/admin/billing/payments");
    revalidatePath("/admin");

    return {
      success: true,
      paymentId,
      newPaidAmount,
      remainingBalance: newBalanceAmount,
      status: newStatus,
    };
  } catch (err: unknown) {
    return {
      success: false,
      error: toUserMessage(err, "An unexpected error occurred while recording payment."),
    };
  }
}

export async function getInvoicePayments(invoiceId: string): Promise<PaymentRecord[]> {
  await requireStaffAccess(
    canManageBilling,
    "Unauthorized. Billing permission is required to view payments."
  );
  const configured = isSupabaseConfigured();

  if (!configured) {
    return FALLBACK_PAYMENTS.filter((p) => p.invoice_id === invoiceId);
  }
  if (!isValidUuid(invoiceId)) return [];

  try {
    const supabase = await createServerSupabaseClient();
    const { data, error } = await supabase
      .from("payments")
      .select("*")
      .eq("invoice_id", invoiceId)
      .order("payment_date", { ascending: false })
      .order("created_at", { ascending: false });

    if (error) {
      console.error("Error fetching invoice payments:", error);
      return [];
    }

    return (data as PaymentRecord[]) || [];
  } catch (err) {
    console.error("Error fetching invoice payments:", err);
    return [];
  }
}

export async function getOutstandingInvoices(): Promise<OutstandingSummary> {
  await requireStaffAccess(
    canManageBilling,
    "Unauthorized. Billing permission is required to view outstanding balances."
  );
  const configured = isSupabaseConfigured();

  if (!configured) {
    const sampleItems: OutstandingInvoiceItem[] = [
      {
        id: "inv-2026-001",
        invoice_number: "INV-2026-001",
        customer_id: "c0000000-0000-0000-0000-000000000001",
        customer_name: "Vikram Sharma (Alpha Fabricators)",
        customer_phone: "+91 90000 12345",
        issue_date: "2026-10-01",
        due_date: "2026-10-15",
        status: "issued",
        subtotal: 48500.0,
        total_amount: 55460.0,
        paid_amount: 0,
        balance_amount: 55460.0,
        days_overdue: 18,
        is_overdue_30_days: false,
        last_payment_date: null,
        payments_count: 0,
      },
      {
        id: "inv-2026-004",
        invoice_number: "INV-2026-004",
        customer_id: "c0000000-0000-0000-0000-000000000004",
        customer_name: "Kiran Verma (Precision Engineering)",
        customer_phone: "+91 90000 98765",
        issue_date: "2026-09-10",
        due_date: "2026-09-25",
        status: "partially_paid",
        subtotal: 75000.0,
        total_amount: 88500.0,
        paid_amount: 30000.0,
        balance_amount: 58500.0,
        days_overdue: 38,
        is_overdue_30_days: true,
        last_payment_date: "2026-09-20",
        payments_count: 1,
      },
    ];

    const totalOutstanding = sampleItems.reduce((acc, i) => acc + i.balance_amount, 0);
    const pendingCusts = new Set(sampleItems.map((i) => i.customer_id)).size;
    const overdue = sampleItems.filter((i) => i.is_overdue_30_days).length;

    return {
      totalOutstandingAmount: totalOutstanding,
      pendingCustomersCount: pendingCusts,
      overdueCount: overdue,
      invoices: sampleItems,
    };
  }

  try {
    const supabase = await createServerSupabaseClient();

    // Query all invoices with customers via authenticated SSR client (respects RLS)
    const { data: rawInvoices, error: invErr } = await supabase
      .from("invoices")
      .select(`
        id,
        invoice_number,
        customer_id,
        issue_date,
        due_date,
        status,
        subtotal,
        total_amount,
        paid_amount,
        balance_amount,
        customers (
          id,
          name,
          phone,
          company_name
        )
      `)
      .order("due_date", { ascending: true });

    if (invErr) {
      throw invErr;
    }

    if (!rawInvoices || rawInvoices.length === 0) {
      return {
        totalOutstandingAmount: 0,
        pendingCustomersCount: 0,
        overdueCount: 0,
        invoices: [],
      };
    }

    // Fetch payments count & last payment date
    const { data: payments } = await supabase
      .from("payments")
      .select("invoice_id, amount, payment_date")
      .order("payment_date", { ascending: false });

    const paymentMap = new Map<string, { count: number; lastDate: string | null }>();
    if (payments) {
      for (const p of payments) {
        const existing = paymentMap.get(p.invoice_id) || { count: 0, lastDate: null };
        existing.count += 1;
        if (!existing.lastDate || new Date(p.payment_date) > new Date(existing.lastDate)) {
          existing.lastDate = p.payment_date;
        }
        paymentMap.set(p.invoice_id, existing);
      }
    }

    // Fetch reminder logs to know last reminder sent
    const { data: reminderLogs } = await supabase
      .from("whatsapp_logs")
      .select("invoice_id, sent_at")
      .eq("message_type", "payment_reminder")
      .order("sent_at", { ascending: false });

    const reminderMap = new Map<string, string>();
    if (reminderLogs) {
      for (const r of reminderLogs) {
        if (r.invoice_id && !reminderMap.has(r.invoice_id)) {
          reminderMap.set(r.invoice_id, r.sent_at);
        }
      }
    }

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const items: OutstandingInvoiceItem[] = rawInvoices.map((inv: any) => {
      const total = Number(inv.total_amount || 0);
      const paid = Number(inv.paid_amount || 0);
      const balance = Number(inv.balance_amount ?? (total - paid));

      const due = new Date(inv.due_date);
      due.setHours(0, 0, 0, 0);
      const diffTime = today.getTime() - due.getTime();
      const daysOverdue = Math.max(0, Math.floor(diffTime / (1000 * 60 * 60 * 24)));
      const isOverdue30Days = balance > 0 && daysOverdue >= 30;

      const pInfo = paymentMap.get(inv.id) || { count: 0, lastDate: null };
      const customer = inv.customers as any;
      const customerName = customer?.company_name
        ? `${customer.name} (${customer.company_name})`
        : customer?.name || "Customer Account";

      return {
        id: inv.id,
        invoice_number: inv.invoice_number,
        customer_id: inv.customer_id,
        customer_name: customerName,
        customer_phone: customer?.phone || "",
        issue_date: inv.issue_date,
        due_date: inv.due_date,
        status: inv.status,
        subtotal: Number(inv.subtotal || 0),
        total_amount: total,
        paid_amount: paid,
        balance_amount: balance,
        days_overdue: daysOverdue,
        is_overdue_30_days: isOverdue30Days,
        last_payment_date: pInfo.lastDate,
        payments_count: pInfo.count,
        last_reminder_at: reminderMap.get(inv.id) || null,
      };
    });

    const pendingInvoices = items.filter((i) => i.balance_amount > 0 && i.status !== "cancelled");
    const totalOutstanding = pendingInvoices.reduce((acc, i) => acc + i.balance_amount, 0);
    const pendingCusts = new Set(pendingInvoices.map((i) => i.customer_id)).size;
    const overdueCount = pendingInvoices.filter((i) => i.is_overdue_30_days).length;

    return {
      totalOutstandingAmount: totalOutstanding,
      pendingCustomersCount: pendingCusts,
      overdueCount,
      invoices: items,
    };
  } catch (err) {
    return {
      totalOutstandingAmount: 0,
      pendingCustomersCount: 0,
      overdueCount: 0,
      invoices: [],
    };
  }
}


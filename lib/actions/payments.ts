"use server";

import { revalidatePath } from "next/cache";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { authorizeStaffAction, requireStaffAccess } from "@/lib/auth/guards";
import { canRecordPayment, canViewPayments } from "@/lib/auth/permissions";
import { recordAuditLog } from "@/lib/security/audit";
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
  idempotencyKey?: string;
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
    canRecordPayment,
    "Unauthorized. Accountant, Manager, Owner, or Super Admin permission is required to record payments."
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

    // Atomic PostgreSQL RPC: SELECT ... FOR UPDATE invoice lock, idempotency check,
    // exact NUMERIC(14,2) balance check, payment + allocation + invoice update + audit log
    // inside ONE database transaction (actor = auth.uid(), never client-supplied).
    const { data, error: rpcErr } = await supabase.rpc("rpc_record_payment_atomic", {
      p_invoice_id: invoiceId,
      p_amount: payAmount,
      p_payment_mode: paymentMode,
      p_payment_date: paymentDate,
      p_reference_number: referenceNumber?.trim() || null,
      p_notes: notes?.trim() || null,
      p_idempotency_key: input.idempotencyKey?.trim() || null,
    });

    if (rpcErr || !data || data.length === 0) {
      return {
        success: false,
        error: toUserMessage(rpcErr, "Atomic payment transaction failed."),
      };
    }

    const row = data[0];
    revalidatePath("/admin/billing");
    revalidatePath("/admin/billing/payments");
    revalidatePath("/admin");

    return {
      success: true,
      paymentId: row.payment_id,
      newPaidAmount: Number(row.new_paid_amount),
      remainingBalance: Number(row.new_balance_amount),
      status: row.new_status,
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
    canViewPayments,
    "Unauthorized. Payment read permission is required."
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
    canViewPayments,
    "Unauthorized. Payment read permission is required to view outstanding balances."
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

export async function getPaymentReconciliation() {
  await requireStaffAccess(
    canViewPayments,
    "Unauthorized. Payment read permission is required for reconciliation."
  );
  if (!isSupabaseConfigured()) {
    return { rows: [], unreconciledCount: 0, isConfigured: false };
  }
  try {
    const supabase = await createServerSupabaseClient();
    const [{ data: invoices, error: iErr }, { data: payments, error: pErr }] = await Promise.all([
      supabase
        .from("invoices")
        .select("id, invoice_number, status, total_amount, paid_amount, balance_amount")
        .neq("status", "cancelled"),
      supabase.from("payments").select("invoice_id, amount"),
    ]);
    if (iErr) throw iErr;
    if (pErr) throw pErr;

    const paidMap = new Map<string, number>();
    (payments || []).forEach((p) => {
      paidMap.set(p.invoice_id, Math.round(((paidMap.get(p.invoice_id) || 0) + Number(p.amount || 0)) * 100) / 100);
    });

    const rows = (invoices || []).map((inv) => {
      const ledgerPaid = paidMap.get(inv.id) || 0;
      const storedPaid = Number(inv.paid_amount || 0);
      const total = Number(inv.total_amount || 0);
      const storedBal = Number(inv.balance_amount || 0);
      const computedBal = Math.max(0, Math.round((total - ledgerPaid) * 100) / 100);
      const isReconciled = Math.abs(storedPaid - ledgerPaid) < 0.01 && Math.abs(storedBal - computedBal) < 0.01;
      return {
        invoiceId: inv.id,
        invoiceNumber: inv.invoice_number,
        status: inv.status,
        totalAmount: total,
        storedPaidAmount: storedPaid,
        ledgerPaymentsTotal: ledgerPaid,
        storedBalanceAmount: storedBal,
        computedBalanceAmount: computedBal,
        isReconciled,
      };
    });

    return {
      rows,
      unreconciledCount: rows.filter((r) => !r.isReconciled).length,
      isConfigured: true,
    };
  } catch (err) {
    return {
      rows: [],
      unreconciledCount: 0,
      isConfigured: true,
      error: toUserMessage(err, "Failed to run payment reconciliation."),
    };
  }
}


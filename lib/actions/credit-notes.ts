"use server";

import { revalidatePath } from "next/cache";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { authorizeStaffAction, requireStaffAccess } from "@/lib/auth/guards";
import { canRecordPayment, canViewBilling } from "@/lib/auth/permissions";
import { toUserMessage } from "@/lib/errors";
import {
  isValidUuid,
  parseFiniteNonNegativeNumber,
  parseFinitePositiveNumber,
} from "@/lib/validations/schemas";
import { generateInvoiceNumber } from "@/lib/repositories/billing-math";
import type { Json, MeasurementUnit } from "@/types/database.types";

export interface IssueCreditNoteInput {
  invoiceId: string;
  reason: string;
  isInterState?: boolean;
  idempotencyKey?: string;
  items: Array<{
    variantId: string;
    description: string;
    quantity: number;
    unit: MeasurementUnit;
    unitPrice: number;
    taxRatePercent: number;
    restockLocationId?: string | null;
  }>;
}

export async function getCreditNotes(invoiceId?: string) {
  await requireStaffAccess(
    canViewBilling,
    "Unauthorized. Billing read permission is required to view credit notes."
  );

  if (!isSupabaseConfigured()) {
    return { creditNotes: [], isConfigured: false };
  }

  try {
    const supabase = await createServerSupabaseClient();
    let query = (supabase as any)
      .from("credit_notes")
      .select("*, credit_note_items(*)")
      .order("created_at", { ascending: false });

    if (invoiceId && isValidUuid(invoiceId)) {
      query = query.eq("invoice_id", invoiceId);
    }

    const { data, error } = await query;
    if (error) throw error;
    return { creditNotes: data || [], isConfigured: true };
  } catch (err) {
    return {
      creditNotes: [],
      isConfigured: true,
      error: toUserMessage(err, "Failed to load credit notes."),
    };
  }
}

export async function issueCreditNote(input: IssueCreditNoteInput) {
  const auth = await authorizeStaffAction(
    canRecordPayment,
    "Unauthorized. Accountant, Manager, Owner, or Super Admin permission is required to issue credit notes."
  );
  if (!auth.ok) return { success: false, error: auth.error };
  if (!auth.isConfigured || !auth.session?.userId) {
    return { success: false, error: "Authenticated database session is required." };
  }
  if (!isValidUuid(input.invoiceId)) {
    return { success: false, error: "Valid invoice ID is required." };
  }
  if (!input.reason?.trim()) {
    return { success: false, error: "A clear return / credit note reason is required." };
  }
  if (!input.items || input.items.length === 0) {
    return { success: false, error: "At least one return item is required." };
  }

  for (const item of input.items) {
    if (!isValidUuid(item.variantId)) return { success: false, error: "Invalid product variant ID." };
    if (parseFinitePositiveNumber(item.quantity) === null) {
      return { success: false, error: "Return quantity must be strictly positive." };
    }
    if (parseFiniteNonNegativeNumber(item.unitPrice) === null) {
      return { success: false, error: "Return unit price must be non-negative." };
    }
  }

  try {
    const supabase = await createServerSupabaseClient();

    // Determine inter-state default from invoice only if caller omitted it
    let isInterState = input.isInterState;
    if (isInterState === undefined) {
      const { data: invFlag } = await supabase
        .from("invoices")
        .select("igst_amount")
        .eq("id", input.invoiceId)
        .maybeSingle();
      isInterState = Number(invFlag?.igst_amount || 0) > 0;
    }

    const creditNoteNumber = generateInvoiceNumber("CN-");
    const itemsPayload: Json = input.items.map((it) => ({
      variant_id: it.variantId,
      description: it.description.trim() || "Returned steel item",
      quantity: it.quantity,
      unit: it.unit,
      unit_price: it.unitPrice,
      tax_rate: it.taxRatePercent,
      restock_location_id:
        it.restockLocationId && isValidUuid(it.restockLocationId)
          ? it.restockLocationId
          : null,
    }));

    // Single atomic PostgreSQL RPC: locks invoice, checks cumulative credit & idempotency,
    // validates all items & restock warehouses, computes exact NUMERIC(14,2) GST server-side,
    // inserts immutable issued credit note + items + locked return movements, updates invoice,
    // and writes audit log — rolling back 100% if ANY step fails.
    const { data, error: rpcErr } = await supabase.rpc("rpc_issue_credit_note_atomic", {
      p_invoice_id: input.invoiceId,
      p_credit_note_number: creditNoteNumber,
      p_reason: input.reason.trim(),
      p_is_inter_state: Boolean(isInterState),
      p_items: itemsPayload,
      p_idempotency_key: input.idempotencyKey?.trim() || null,
    });

    if (rpcErr || !data || data.length === 0) {
      return {
        success: false,
        error: toUserMessage(rpcErr, "Atomic credit note transaction failed."),
      };
    }

    const row = data[0];
    revalidatePath("/admin/billing");
    revalidatePath("/admin/billing/payments");
    revalidatePath("/admin/inventory");
    return {
      success: true,
      creditNoteId: row.credit_note_id,
      creditNoteNumber: row.credit_note_number,
      totalAmount: Number(row.total_amount),
      newInvoiceBalance: Number(row.new_invoice_balance),
      newInvoiceStatus: row.new_invoice_status,
    };
  } catch (err) {
    return { success: false, error: toUserMessage(err, "Failed to issue credit note.") };
  }
}

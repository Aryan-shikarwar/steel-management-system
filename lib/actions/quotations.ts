"use server";

import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { authorizeStaffAction, requireStaffAccess } from "@/lib/auth/guards";
import { canManageQuotations, hasPermission } from "@/lib/auth/permissions";
import { toUserMessage } from "@/lib/errors";
import {
  isValidEmail,
  isValidPhone,
  isValidUuid,
  parseFiniteNonNegativeNumber,
  parseFinitePositiveNumber,
  sanitizePostgrestSearch,
} from "@/lib/validations/schemas";
import {
  calculateExactInvoice,
  formatPaise,
} from "@/lib/finance/decimal";
import { generateInvoiceNumber } from "@/lib/repositories/billing-math";
import { validateDiscountAuthorization } from "@/lib/security/business-controls";
import { recordAuditLog } from "@/lib/security/audit";
import {
  RATE_LIMIT_POLICIES,
  checkRateLimit,
  extractClientIp,
} from "@/lib/security/rate-limit";
import type { MeasurementUnit, QuotationStatus } from "@/types/database.types";

export interface QuotationLineRecord {
  id: string;
  variant_id: string | null;
  custom_item_name: string;
  quantity: number;
  unit: MeasurementUnit;
  unit_price: number;
  customer_expected_price: number | null;
  agreed_price: number | null;
  tax_rate: number;
  total_price: number;
}

export interface QuotationRecord {
  id: string;
  quotation_number: string;
  customer_id: string | null;
  prospect_name: string;
  prospect_phone: string;
  prospect_email: string | null;
  company_name: string | null;
  status: QuotationStatus;
  subtotal: number;
  tax_amount: number;
  total_amount: number;
  customer_expected_total: number | null;
  agreed_total: number | null;
  validity_days: number;
  delivery_location: string | null;
  source: string;
  notes: string | null;
  created_at: string;
  items: QuotationLineRecord[];
}

export interface CreateQuotationInput {
  customerId?: string | null;
  prospectName: string;
  prospectPhone: string;
  prospectEmail?: string;
  companyName?: string;
  deliveryLocation?: string;
  validityDays?: number;
  notes?: string;
  items: Array<{
    variantId?: string | null;
    customItemName: string;
    quantity: number;
    unit: MeasurementUnit;
    unitPrice: number;
    customerExpectedPrice?: number | null;
    taxRate?: number;
  }>;
}

export async function getQuotations(
  filterStatus?: string,
  search?: string
): Promise<{ quotations: QuotationRecord[]; isConfigured: boolean; error?: string }> {
  await requireStaffAccess(
    canManageQuotations,
    "Unauthorized. Quotation access permission is required."
  );

  if (!isSupabaseConfigured()) {
    return { quotations: [], isConfigured: false };
  }

  try {
    const supabase = await createServerSupabaseClient();
    let query = supabase
      .from("quotations")
      .select(`
        id,
        quotation_number,
        customer_id,
        prospect_name,
        prospect_phone,
        prospect_email,
        company_name,
        status,
        subtotal,
        tax_amount,
        total_amount,
        customer_expected_total,
        agreed_total,
        validity_days,
        delivery_location,
        source,
        notes,
        created_at,
        quotation_items (
          id,
          variant_id,
          custom_item_name,
          quantity,
          unit,
          unit_price,
          customer_expected_price,
          agreed_price,
          tax_rate,
          total_price
        )
      `)
      .order("created_at", { ascending: false });

    if (filterStatus && filterStatus !== "all") {
      query = query.eq("status", filterStatus as QuotationStatus);
    }

    const q = sanitizePostgrestSearch(search);
    if (q) {
      query = query.or(
        `quotation_number.ilike.%${q}%,prospect_name.ilike.%${q}%,company_name.ilike.%${q}%,prospect_phone.ilike.%${q}%`
      );
    }

    const { data, error } = await query;
    if (error) throw error;

    const quotations: QuotationRecord[] = (data || []).map((row) => ({
      id: row.id,
      quotation_number: row.quotation_number,
      customer_id: row.customer_id,
      prospect_name: row.prospect_name,
      prospect_phone: row.prospect_phone,
      prospect_email: row.prospect_email,
      company_name: row.company_name,
      status: row.status,
      subtotal: Number(row.subtotal || 0),
      tax_amount: Number(row.tax_amount || 0),
      total_amount: Number(row.total_amount || 0),
      customer_expected_total:
        row.customer_expected_total === null ? null : Number(row.customer_expected_total),
      agreed_total: row.agreed_total === null ? null : Number(row.agreed_total),
      validity_days: Number(row.validity_days || 7),
      delivery_location: row.delivery_location,
      source: row.source,
      notes: row.notes,
      created_at: row.created_at,
      items: (Array.isArray(row.quotation_items) ? row.quotation_items : []).map((it) => ({
        id: it.id,
        variant_id: it.variant_id,
        custom_item_name: it.custom_item_name,
        quantity: Number(it.quantity || 0),
        unit: it.unit,
        unit_price: Number(it.unit_price || 0),
        customer_expected_price:
          it.customer_expected_price === null ? null : Number(it.customer_expected_price),
        agreed_price: it.agreed_price === null ? null : Number(it.agreed_price),
        tax_rate: Number(it.tax_rate || 0),
        total_price: Number(it.total_price || 0),
      })),
    }));

    return { quotations, isConfigured: true };
  } catch (err) {
    return {
      quotations: [],
      isConfigured: true,
      error: toUserMessage(err, "Failed to load quotations."),
    };
  }
}

export async function createQuotation(input: CreateQuotationInput) {
  const auth = await authorizeStaffAction(
    canManageQuotations,
    "Unauthorized. Quotation creation permission is required."
  );
  if (!auth.ok) return { success: false, error: auth.error };

  if (!auth.isConfigured) {
    return {
      success: false,
      error: "Supabase is not configured. Quotations cannot be persisted in offline mode.",
    };
  }

  if (!input.prospectName?.trim()) return { success: false, error: "Customer/prospect name is required." };
  if (!isValidPhone(input.prospectPhone)) return { success: false, error: "Valid 10-digit phone number is required." };
  if (input.prospectEmail?.trim() && !isValidEmail(input.prospectEmail)) {
    return { success: false, error: "Invalid email address." };
  }
  if (!input.items || input.items.length === 0) {
    return { success: false, error: "At least one quotation line item is required." };
  }

  for (const item of input.items) {
    if (!item.customItemName?.trim()) return { success: false, error: "Every line item must have a description." };
    if (parseFinitePositiveNumber(item.quantity) === null) {
      return { success: false, error: "Line item quantities must be positive." };
    }
    if (parseFiniteNonNegativeNumber(item.unitPrice) === null) {
      return { success: false, error: "Line item unit prices must be non-negative." };
    }
  }

  try {
    const calc = calculateExactInvoice({
      items: input.items.map((it) => ({
        quantity: it.quantity,
        standardUnitPrice: it.unitPrice,
        unitPrice: it.unitPrice,
        taxRatePercent: it.taxRate ?? 18,
      })),
      roundToRupee: false,
    });

    const supabase = await createServerSupabaseClient();
    const quotationNumber = generateInvoiceNumber("QTN-");

    const { data: created, error: qErr } = await supabase
      .from("quotations")
      .insert({
        quotation_number: quotationNumber,
        customer_id: input.customerId && isValidUuid(input.customerId) ? input.customerId : null,
        prospect_name: input.prospectName.trim(),
        prospect_phone: input.prospectPhone.trim(),
        prospect_email: input.prospectEmail?.trim() || null,
        company_name: input.companyName?.trim() || null,
        status: "draft",
        subtotal: Number(formatPaise(calc.subtotalPaise)),
        tax_amount: Number(formatPaise(calc.totalTaxPaise)),
        total_amount: Number(formatPaise(calc.grandTotalPaise)),
        validity_days: input.validityDays && input.validityDays > 0 ? Math.floor(input.validityDays) : 7,
        delivery_location: input.deliveryLocation?.trim() || null,
        source: "counter",
        notes: input.notes?.trim() || null,
        created_by: auth.session?.userId || null,
      })
      .select("id")
      .single();

    if (qErr || !created) throw qErr || new Error("Failed to insert quotation.");

    const itemRows = input.items.map((it, idx) => ({
      quotation_id: created.id,
      variant_id: it.variantId && isValidUuid(it.variantId) ? it.variantId : null,
      custom_item_name: it.customItemName.trim(),
      quantity: it.quantity,
      unit: it.unit,
      unit_price: it.unitPrice,
      customer_expected_price: it.customerExpectedPrice ?? null,
      tax_rate: it.taxRate ?? 18,
      total_price: Number(formatPaise(calc.lines[idx].grossPaise)),
    }));

    const { error: iErr } = await supabase.from("quotation_items").insert(itemRows);
    if (iErr) {
      await supabase.from("quotations").delete().eq("id", created.id);
      throw iErr;
    }

    await recordAuditLog(supabase as any, {
      actorId: auth.session?.userId || null,
      action: "QUOTATION_CREATED",
      resource: "quotations",
      entityId: created.id,
      metadata: { quotation_number: quotationNumber, total_amount: formatPaise(calc.grandTotalPaise) },
    });

    revalidatePath("/admin/quotations");
    return { success: true, quotationId: created.id, quotationNumber };
  } catch (err) {
    return { success: false, error: toUserMessage(err, "Failed to create quotation.") };
  }
}

export async function updateQuotationStatusAndNegotiation(input: {
  quotationId: string;
  status: QuotationStatus;
  agreedTotal?: number | null;
  notes?: string;
}) {
  const auth = await authorizeStaffAction(
    canManageQuotations,
    "Unauthorized. Quotation edit permission is required."
  );
  if (!auth.ok) return { success: false, error: auth.error };
  if (!auth.isConfigured) {
    return { success: false, error: "Supabase is not configured. Changes cannot be saved." };
  }
  if (!isValidUuid(input.quotationId)) {
    return { success: false, error: "Invalid quotation identifier." };
  }

  try {
    const supabase = await createServerSupabaseClient();
    const { data: existing, error: fetchErr } = await supabase
      .from("quotations")
      .select("id, subtotal, tax_amount, notes, status")
      .eq("id", input.quotationId)
      .maybeSingle();

    if (fetchErr || !existing) return { success: false, error: "Quotation not found." };
    if (existing.status === "converted_to_invoice") {
      return { success: false, error: "Converted quotations cannot be modified." };
    }

    if (input.agreedTotal !== undefined && input.agreedTotal !== null) {
      const agreed = parseFiniteNonNegativeNumber(input.agreedTotal);
      if (agreed === null) return { success: false, error: "Agreed total must be non-negative." };
      const discount = Math.max(0, Number(existing.subtotal) - agreed);
      if (discount > 0 && auth.session) {
        const check = validateDiscountAuthorization({
          role: auth.session.role,
          subtotal: Number(existing.subtotal),
          discountAmount: discount,
        });
        if (!check.allowed) return { success: false, error: check.error };
      }
    }

    const versionStamp = new Date().toISOString().slice(0, 16).replace("T", " ");
    const combinedNotes = input.notes?.trim()
      ? `${existing.notes ? `${existing.notes}\n` : ""}[${versionStamp}] ${input.notes.trim()}`
      : existing.notes;

    const { error: updErr } = await supabase
      .from("quotations")
      .update({
        status: input.status,
        agreed_total: input.agreedTotal ?? null,
        notes: combinedNotes,
      })
      .eq("id", input.quotationId);

    if (updErr) throw updErr;

    await recordAuditLog(supabase as any, {
      actorId: auth.session?.userId || null,
      action: "QUOTATION_UPDATED",
      resource: "quotations",
      entityId: input.quotationId,
      metadata: { status: input.status, agreed_total: input.agreedTotal },
    });

    revalidatePath("/admin/quotations");
    return { success: true };
  } catch (err) {
    return { success: false, error: toUserMessage(err, "Failed to update quotation.") };
  }
}

export async function convertQuotationToDraftInvoice(quotationId: string) {
  const auth = await authorizeStaffAction(
    (role) => hasPermission(role, "canCreateInvoice"),
    "Unauthorized. Invoice creation permission is required to convert quotations."
  );
  if (!auth.ok) return { success: false, error: auth.error };
  if (!auth.isConfigured || !auth.session?.userId) {
    return { success: false, error: "Authenticated database session is required." };
  }
  if (!isValidUuid(quotationId)) {
    return { success: false, error: "Invalid quotation identifier." };
  }

  try {
    const supabase = await createServerSupabaseClient();
    const { data: quote, error: qErr } = await supabase
      .from("quotations")
      .select("*, quotation_items(*)")
      .eq("id", quotationId)
      .maybeSingle();

    if (qErr || !quote) return { success: false, error: "Quotation not found." };
    if (quote.status === "converted_to_invoice") {
      return { success: false, error: "Quotation has already been converted." };
    }
    if (!quote.customer_id) {
      return {
        success: false,
        error: "Link or create a customer record before converting this quotation to a tax invoice.",
      };
    }

    const items = Array.isArray(quote.quotation_items) ? quote.quotation_items : [];
    const linkedItems = items.filter((it) => it.variant_id);
    if (linkedItems.length === 0) {
      return {
        success: false,
        error: "Quotation items must reference catalog product variants before invoice conversion.",
      };
    }

    const calc = calculateExactInvoice({
      items: linkedItems.map((it) => ({
        quantity: it.quantity,
        standardUnitPrice: it.unit_price,
        unitPrice: it.agreed_price ?? it.unit_price,
        taxRatePercent: it.tax_rate ?? 18,
      })),
    });

    const invoiceNumber = generateInvoiceNumber("INV-");
    const today = new Date().toISOString().slice(0, 10);

    const { data: inv, error: invErr } = await supabase
      .from("invoices")
      .insert({
        invoice_number: invoiceNumber,
        customer_id: quote.customer_id,
        quotation_id: quote.id,
        issue_date: today,
        due_date: today,
        status: "draft",
        subtotal: Number(formatPaise(calc.subtotalPaise)),
        discount_type: "none",
        discount_value: 0,
        discount_amount: 0,
        taxable_amount: Number(formatPaise(calc.taxablePaise)),
        cgst_amount: Number(formatPaise(calc.cgstPaise)),
        sgst_amount: Number(formatPaise(calc.sgstPaise)),
        igst_amount: Number(formatPaise(calc.igstPaise)),
        tax_amount: Number(formatPaise(calc.totalTaxPaise)),
        total_amount: Number(formatPaise(calc.grandTotalPaise)),
        paid_amount: 0,
        balance_amount: Number(formatPaise(calc.grandTotalPaise)),
        created_by: auth.session.userId,
      })
      .select("id")
      .single();

    if (invErr || !inv) throw invErr || new Error("Failed to create draft invoice.");

    const { error: itemErr } = await supabase.from("invoice_items").insert(
      linkedItems.map((it, idx) => ({
        invoice_id: inv.id,
        variant_id: it.variant_id!,
        description: it.custom_item_name,
        quantity: it.quantity,
        unit: it.unit,
        unit_price: it.agreed_price ?? it.unit_price,
        standard_price: it.unit_price,
        negotiated_price: it.agreed_price ?? it.unit_price,
        tax_rate: it.tax_rate ?? 18,
        total_price: Number(formatPaise(calc.lines[idx].grossPaise)),
      }))
    );
    if (itemErr) {
      await supabase.from("invoices").delete().eq("id", inv.id);
      throw itemErr;
    }

    await supabase
      .from("quotations")
      .update({ status: "converted_to_invoice" })
      .eq("id", quote.id);

    await recordAuditLog(supabase as any, {
      actorId: auth.session.userId,
      action: "QUOTATION_CONVERTED_TO_INVOICE",
      resource: "quotations",
      entityId: quote.id,
      metadata: { invoice_id: inv.id, invoice_number: invoiceNumber },
    });

    revalidatePath("/admin/quotations");
    revalidatePath("/admin/billing");
    return { success: true, invoiceId: inv.id, invoiceNumber };
  } catch (err) {
    return { success: false, error: toUserMessage(err, "Conversion to draft invoice failed.") };
  }
}

/**
 * Public website quotation enquiry submission (rate-limited, validated, zero fake success).
 */
export async function submitPublicQuotationEnquiry(input: {
  name: string;
  phone: string;
  email?: string;
  companyName?: string;
  productName?: string;
  category?: string;
  quantity?: string;
  expectedPrice?: string;
  deliveryLocation?: string;
  notes?: string;
}) {
  if (!isSupabaseConfigured()) {
    return {
      success: false,
      error: "Backend enquiry storage is not configured in this preview environment.",
    };
  }

  const reqHeaders = headers();
  const ip = extractClientIp((name) => reqHeaders.get(name));
  const limit = checkRateLimit(`public:quote:${ip}`, {
    maxAttempts: 5,
    windowMs: 10 * 60 * 1000,
    lockoutMs: 10 * 60 * 1000,
  });
  if (!limit.allowed) {
    return {
      success: false,
      error: `Too many enquiries submitted. Please wait ${limit.retryAfterSeconds} seconds.`,
    };
  }

  if (!input.name?.trim()) return { success: false, error: "Full name is required." };
  if (!isValidPhone(input.phone)) return { success: false, error: "Valid 10-digit phone number is required." };
  if (input.email?.trim() && !isValidEmail(input.email)) {
    return { success: false, error: "Valid email address required." };
  }

  try {
    const supabase = await createServerSupabaseClient();
    const quotationNumber = generateInvoiceNumber("WEB-");
    const summaryParts = [
      input.category ? `Category: ${input.category}` : null,
      input.productName ? `Product: ${input.productName}` : null,
      input.quantity ? `Qty: ${input.quantity}` : null,
      input.expectedPrice ? `Expected rate: ${input.expectedPrice}` : null,
      input.notes?.trim() || null,
    ].filter(Boolean);

    const { error } = await supabase.from("quotations").insert({
      quotation_number: quotationNumber,
      prospect_name: input.name.trim(),
      prospect_phone: input.phone.trim(),
      prospect_email: input.email?.trim() || null,
      company_name: input.companyName?.trim() || null,
      status: "submitted",
      source: "website",
      delivery_location: input.deliveryLocation?.trim() || null,
      notes: summaryParts.join(" | ") || null,
      subtotal: 0,
      tax_amount: 0,
      total_amount: 0,
    });

    if (error) throw error;
    return { success: true, reference: quotationNumber };
  } catch (err) {
    return {
      success: false,
      error: toUserMessage(err, "Unable to record enquiry right now. Please contact us via WhatsApp."),
    };
  }
}

void RATE_LIMIT_POLICIES;

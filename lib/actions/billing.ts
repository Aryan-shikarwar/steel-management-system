"use server";

import { revalidatePath } from "next/cache";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { authorizeStaffAction, requireStaffAccess } from "@/lib/auth/guards";
import {
  canCancelInvoice,
  canCreateStockMovement,
  canViewBilling,
  hasPermission,
} from "@/lib/auth/permissions";
import { validateDiscountAuthorization } from "@/lib/security/business-controls";
import { recordAuditLog } from "@/lib/security/audit";
import { toUserMessage } from "@/lib/errors";
import {
  isValidUuid,
  parseFiniteNonNegativeNumber,
  parseFinitePositiveNumber,
  sanitizePostgrestSearch,
} from "@/lib/validations/schemas";
import {
  calculateInvoiceTotals,
  generateInvoiceNumber,
  roundPaise,
} from "@/lib/repositories/billing-math";
import { BASELINE_CUSTOMERS, BASELINE_PRODUCTS, BASELINE_LOCATIONS } from "@/lib/data/inventory-baseline";
import {
  calculateMultiWarehouseAllocation,
  persistInvoiceStockAllocations,
  releaseInvoiceStockAllocations,
  getInvoiceInternalDispatchDetails,
  getWarehouseStockForVariant,
  WarehouseStockDetail,
  InternalDispatchItem,
} from "@/lib/inventory/allocation";

export interface InvoiceItemInput {
  variantId: string;
  description: string;
  quantity: number;
  unit: "piece" | "kg" | "meter" | "bundle" | "tonne";
  standardPrice: number;
  customerExpectedPrice?: number;
  counterOfferPrice?: number;
  negotiatedPrice: number;
  taxRate: number;
  manualAllocations?: Array<{
    locationId: string;
    quantity: number;
  }>;
}

export interface CreateInvoiceInput {
  customerId: string;
  issueDate: string;
  dueDate: string;
  status: "draft" | "issued";
  locationId?: string;
  isInterstate?: boolean;
  customerExpectedTotal?: number;
  counterOfferTotal?: number;
  agreedTotal?: number;
  negotiationNotes?: string;
  discountType: "none" | "percentage" | "fixed";
  discountValue: number;
  discountReason?: string;
  managerApprovalCode?: string;
  supervisorOverride?: boolean;
  notes?: string;
  items: InvoiceItemInput[];
}

export interface BaselineInvoiceItem {
  id?: string;
  variantId: string;
  sku?: string;
  variantName?: string;
  description: string;
  quantity: number;
  unit: string;
  standardPrice: number;
  customerExpectedPrice?: number | null;
  counterOfferPrice?: number | null;
  negotiatedPrice: number;
  taxRate: number;
  totalPrice: number;
}

export interface BaselineInvoice {
  id: string;
  invoice_number: string;
  customer_id: string;
  customer_name: string;
  customer_phone: string;
  issue_date: string;
  due_date: string;
  status: "draft" | "issued" | "partially_paid" | "paid" | "cancelled";
  subtotal: number;
  customer_expected_total?: number | null;
  counter_offer_total?: number | null;
  agreed_total?: number | null;
  negotiation_notes?: string | null;
  discount_amount: number;
  discount_type: string;
  discount_value?: number;
  discount_reason?: string | null;
  taxable_amount: number;
  tax_amount: number;
  cgst_amount: number;
  sgst_amount: number;
  igst_amount?: number;
  total_amount: number;
  paid_amount: number;
  balance_amount: number;
  created_at: string;
  items_count: number;
  items?: BaselineInvoiceItem[];
}

const BASELINE_INVOICES: BaselineInvoice[] = [
  {
    id: "inv-2026-001",
    invoice_number: "INV-2026-001",
    customer_id: "c0000000-0000-0000-0000-000000000001",
    customer_name: "Vikram Sharma (Alpha Fabricators)",
    customer_phone: "+91 90000 12345",
    issue_date: new Date().toISOString().split("T")[0],
    due_date: new Date(Date.now() + 86400000 * 15).toISOString().split("T")[0],
    status: "issued",
    subtotal: 48500.0,
    discount_amount: 1500.0,
    discount_type: "fixed",
    taxable_amount: 47000.0,
    tax_amount: 8460.0,
    cgst_amount: 4230.0,
    sgst_amount: 4230.0,
    total_amount: 55460.0,
    paid_amount: 0,
    balance_amount: 55460.0,
    created_at: new Date().toISOString(),
    items_count: 3,
  },
  {
    id: "inv-2026-002",
    invoice_number: "INV-2026-002",
    customer_id: "c0000000-0000-0000-0000-000000000002",
    customer_name: "Rajesh Mehta (Metro Infra)",
    customer_phone: "+91 90000 67890",
    issue_date: new Date(Date.now() - 86400000 * 2).toISOString().split("T")[0],
    due_date: new Date(Date.now() + 86400000 * 28).toISOString().split("T")[0],
    status: "paid",
    subtotal: 125000.0,
    discount_amount: 5000.0,
    discount_type: "percentage",
    taxable_amount: 120000.0,
    tax_amount: 21600.0,
    cgst_amount: 10800.0,
    sgst_amount: 10800.0,
    total_amount: 141600.0,
    paid_amount: 141600.0,
    balance_amount: 0,
    created_at: new Date(Date.now() - 86400000 * 2).toISOString(),
    items_count: 5,
  },
  {
    id: "inv-2026-003",
    invoice_number: "INV-2026-003",
    customer_id: "c0000000-0000-0000-0000-000000000003",
    customer_name: "Arjun Nair (Apex Metal Works)",
    customer_phone: "+91 90000 34567",
    issue_date: new Date().toISOString().split("T")[0],
    due_date: new Date().toISOString().split("T")[0],
    status: "draft",
    subtotal: 18200.0,
    discount_amount: 0,
    discount_type: "none",
    taxable_amount: 18200.0,
    tax_amount: 3276.0,
    cgst_amount: 1638.0,
    sgst_amount: 1638.0,
    total_amount: 21476.0,
    paid_amount: 0,
    balance_amount: 21476.0,
    created_at: new Date().toISOString(),
    items_count: 2,
  },
];

export async function getInvoices(filterStatus?: string, search?: string) {
  await requireStaffAccess(
    canViewBilling,
    "Unauthorized. Billing read permission is required to view invoices."
  );
  const configured = isSupabaseConfigured();

  if (!configured) {
    let list = BASELINE_INVOICES;
    if (filterStatus && filterStatus !== "all") {
      list = list.filter((inv) => inv.status === filterStatus);
    }
    if (search && search.trim()) {
      const q = search.toLowerCase().trim();
      list = list.filter(
        (inv) =>
          inv.invoice_number.toLowerCase().includes(q) ||
          inv.customer_name.toLowerCase().includes(q) ||
          inv.customer_phone.includes(q)
      );
    }
    return { invoices: list, isConfigured: false };
  }

  try {
    const supabase = await createServerSupabaseClient();
    let query = supabase
      .from("invoices")
      .select(`
        id,
        invoice_number,
        customer_id,
        issue_date,
        due_date,
        status,
        subtotal,
        customer_expected_total,
        counter_offer_total,
        agreed_total,
        negotiation_notes,
        discount_amount,
        discount_type,
        discount_value,
        discount_reason,
        taxable_amount,
        cgst_amount,
        sgst_amount,
        igst_amount,
        tax_amount,
        total_amount,
        paid_amount,
        balance_amount,
        created_at,
        customers (id, name, phone, company_name)
      `)
      .order("created_at", { ascending: false });

    if (filterStatus && filterStatus !== "all") {
      query = query.eq("status", filterStatus as any);
    }

    if (search && search.trim()) {
      query = query.ilike("invoice_number", `%${search.trim()}%`);
    }

    const { data, error } = await query;
    if (error) throw error;

    const list: BaselineInvoice[] = (data || []).map((row: any) => ({
      id: row.id,
      invoice_number: row.invoice_number,
      customer_id: row.customer_id,
      customer_name: row.customers?.name || "Customer Account",
      customer_phone: row.customers?.phone || "",
      issue_date: row.issue_date,
      due_date: row.due_date,
      status: row.status,
      subtotal: Number(row.subtotal || 0),
      customer_expected_total: row.customer_expected_total ? Number(row.customer_expected_total) : null,
      counter_offer_total: row.counter_offer_total ? Number(row.counter_offer_total) : null,
      agreed_total: row.agreed_total ? Number(row.agreed_total) : null,
      negotiation_notes: row.negotiation_notes || null,
      discount_amount: Number(row.discount_amount || 0),
      discount_type: row.discount_type || "none",
      discount_value: Number(row.discount_value || 0),
      discount_reason: row.discount_reason || null,
      taxable_amount: Number(row.taxable_amount || row.subtotal || 0),
      tax_amount: Number(row.tax_amount || 0),
      cgst_amount: Number(row.cgst_amount || Number(row.tax_amount || 0) / 2),
      sgst_amount: Number(row.sgst_amount || Number(row.tax_amount || 0) / 2),
      igst_amount: Number(row.igst_amount || 0),
      total_amount: Number(row.total_amount || 0),
      paid_amount: Number(row.paid_amount || 0),
      balance_amount: Number(row.balance_amount || 0),
      created_at: row.created_at,
      items_count: 1,
    }));

    return { invoices: list, isConfigured: true };
  } catch (err) {
    console.error("Error fetching invoices:", err);
    return { invoices: [], isConfigured: true };
  }
}

export async function createInvoice(input: CreateInvoiceInput) {
  const auth = await authorizeStaffAction(
    (role) => hasPermission(role, "canCreateInvoice"),
    "Unauthorized. Invoice creation permission is required."
  );
  if (!auth.ok) {
    return { success: false, error: auth.error };
  }
  const session = auth.session;
  const configured = auth.isConfigured;

  // Strictly allowlist initial invoice status and enforce finalization permission on issuance
  if (input.status !== "draft" && input.status !== "issued") {
    return { success: false, error: "Initial invoice status must be either 'draft' or 'issued'." };
  }
  if (input.status === "issued" && configured && session && !hasPermission(session.role, "canFinalizeInvoice")) {
    return {
      success: false,
      error: "Forbidden. You may create draft invoices, but issuing final invoices requires Accountant, Manager, Owner, or Super Admin permission.",
    };
  }

  if (!input.customerId || (configured && !isValidUuid(input.customerId))) {
    return { success: false, error: "Please select a valid customer account." };
  }

  if (!input.items || input.items.length === 0) {
    return { success: false, error: "Invoice must contain at least one line item." };
  }

  for (const item of input.items) {
    if (!item.variantId || (configured && !isValidUuid(item.variantId))) {
      return { success: false, error: "One or more line items has an invalid product variant." };
    }
    const qty = parseFinitePositiveNumber(item.quantity);
    if (qty === null) {
      return { success: false, error: "Every invoice line item must have a positive quantity." };
    }
    const effPrice = parseFiniteNonNegativeNumber(item.negotiatedPrice ?? item.standardPrice);
    if (effPrice === null) {
      return { success: false, error: "Item prices must be valid non-negative numbers." };
    }
  }

  const totals = calculateInvoiceTotals({
    items: input.items.map((it) => ({
      quantity: it.quantity,
      standardPrice: it.standardPrice,
      unitPrice: it.negotiatedPrice ?? it.standardPrice ?? 0,
      taxRate: it.taxRate,
    })),
    discountType: input.discountType,
    discountValue: input.discountValue,
    isInterState: Boolean(input.isInterstate),
    defaultTaxRate: 18.0,
  });

  if (totals.subtotal <= 0) {
    return { success: false, error: "Invoice subtotal must be greater than zero." };
  }

  if (totals.discountAmount > totals.subtotal) {
    return { success: false, error: "Discount amount cannot exceed the invoice subtotal." };
  }

  // Enforce role-based discount authorization threshold when Supabase is configured
  if (configured && session) {
    const discountCheck = validateDiscountAuthorization({
      role: session.role,
      subtotal: totals.subtotal,
      discountAmount: totals.discountAmount,
    });
    if (!discountCheck.allowed) {
      return { success: false, error: discountCheck.error };
    }
  }

  const {
    subtotal,
    discountAmount,
    taxableAmount,
    totalTaxAmount,
    cgstAmount: cgst,
    sgstAmount: sgst,
    igstAmount: igst,
    grandTotal,
  } = totals;

  const invoiceNumber = generateInvoiceNumber("INV-");

  if (!configured) {
    // Validate multi-warehouse allocation in fallback mode
    const fallbackAllocRes = await calculateMultiWarehouseAllocation(
      input.items.map((it) => ({
        variantId: it.variantId,
        quantity: it.quantity,
        unit: it.unit,
        manualAllocations: it.manualAllocations,
      }))
    );

    if (!fallbackAllocRes.success) {
      return {
        success: false,
        error: fallbackAllocRes.errorSummary || "Insufficient stock across warehouses.",
      };
    }

    const mockInv: BaselineInvoice = {
      id: `inv-${Date.now()}`,
      invoice_number: invoiceNumber,
      customer_id: input.customerId,
      customer_name: "Customer Account",
      customer_phone: "+91 90000 00000",
      issue_date: input.issueDate,
      due_date: input.dueDate,
      status: input.status,
      subtotal,
      customer_expected_total: input.customerExpectedTotal || null,
      counter_offer_total: input.counterOfferTotal || null,
      agreed_total: input.agreedTotal || null,
      negotiation_notes: input.negotiationNotes?.trim() || null,
      discount_amount: discountAmount,
      discount_type: input.discountType,
      discount_value: input.discountValue || 0,
      discount_reason: input.discountReason || null,
      taxable_amount: taxableAmount,
      tax_amount: totalTaxAmount,
      cgst_amount: cgst,
      sgst_amount: sgst,
      igst_amount: igst,
      total_amount: grandTotal,
      paid_amount: 0,
      balance_amount: grandTotal,
      created_at: new Date().toISOString(),
      items_count: input.items.length,
      items: input.items.map((it) => ({
        variantId: it.variantId,
        description: it.description,
        quantity: it.quantity,
        unit: it.unit,
        standardPrice: it.standardPrice,
        customerExpectedPrice: it.customerExpectedPrice || null,
        counterOfferPrice: it.counterOfferPrice || null,
        negotiatedPrice: it.negotiatedPrice,
        taxRate: it.taxRate,
        totalPrice: it.quantity * it.negotiatedPrice,
      })),
    };
    BASELINE_INVOICES.unshift(mockInv);
    return { success: true, invoiceId: mockInv.id, invoiceNumber, isConfigured: false };
  }

  try {
    const supabase = await createServerSupabaseClient();

    // 1. Validate multi-warehouse allocation against real-time ledger
    const allocationRes = await calculateMultiWarehouseAllocation(
      input.items.map((it) => ({
        variantId: it.variantId,
        quantity: it.quantity,
        unit: it.unit,
        manualAllocations: it.manualAllocations,
      }))
    );

    if (!allocationRes.success) {
      return {
        success: false,
        error: allocationRes.errorSummary || "Insufficient stock across warehouses to fulfill order.",
      };
    }

    // Require authenticated staff profile
    if (!session?.userId) {
      return { success: false, error: "A verified staff session is required to generate invoices." };
    }
    const creatorId = session.userId;

    // Insert invoice via authenticated SSR client (no RLS bypass escalation)
    const { data: invoice, error: invErr } = await supabase
      .from("invoices")
      .insert({
        invoice_number: invoiceNumber,
        customer_id: input.customerId,
        issue_date: input.issueDate,
        due_date: input.dueDate,
        status: input.status,
        subtotal,
        customer_expected_total: input.customerExpectedTotal || null,
        counter_offer_total: input.counterOfferTotal || null,
        agreed_total: input.agreedTotal || null,
        negotiation_notes: input.negotiationNotes?.trim() || null,
        discount_type: input.discountType,
        discount_value: totals.discountValue,
        discount_amount: discountAmount,
        discount_reason: input.discountReason?.trim() || null,
        taxable_amount: taxableAmount,
        cgst_amount: cgst,
        sgst_amount: sgst,
        igst_amount: igst,
        tax_amount: totalTaxAmount,
        total_amount: grandTotal,
        paid_amount: 0,
        balance_amount: grandTotal,
        created_by: creatorId,
      })
      .select("id")
      .single();

    if (invErr || !invoice) {
      return { success: false, error: toUserMessage(invErr, "Failed to create invoice record.") };
    }

    // Insert invoice items with compensating rollback on failure
    const insertedItemsWithAllocations: Array<{
      itemId: string;
      variantId: string;
      quantity: number;
      unit: string;
      allocations: any[];
    }> = [];

    try {
      for (let idx = 0; idx < input.items.length; idx++) {
        const item = input.items[idx];
        const lineCalc = totals.lines[idx];
        const effPrice = item.negotiatedPrice ?? item.standardPrice;

        const { data: itemData, error: itemErr } = await supabase
          .from("invoice_items")
          .insert({
            invoice_id: invoice.id,
            variant_id: item.variantId,
            description: item.description || "Steel Supply",
            quantity: item.quantity,
            unit: item.unit,
            standard_price: item.standardPrice,
            customer_expected_price: item.customerExpectedPrice || null,
            counter_offer_price: item.counterOfferPrice || null,
            negotiated_price: effPrice,
            unit_price: effPrice,
            tax_rate: lineCalc.taxRate,
            total_price: roundPaise(item.quantity * effPrice),
          })
          .select("id")
          .single();

        if (itemErr || !itemData) {
          throw itemErr || new Error("Failed to insert invoice line item.");
        }

        const matchAlloc =
          allocationRes.results[idx]?.variantId === item.variantId
            ? allocationRes.results[idx]
            : allocationRes.results.find((r) => r.variantId === item.variantId);
        insertedItemsWithAllocations.push({
          itemId: itemData.id,
          variantId: item.variantId,
          quantity: item.quantity,
          unit: item.unit,
          allocations: matchAlloc ? matchAlloc.allocations : [],
        });
      }

      // Persist warehouse-wise allocations and deduct stock if issued
      const persistRes = await persistInvoiceStockAllocations({
        invoiceId: invoice.id,
        invoiceNumber,
        items: insertedItemsWithAllocations,
        creatorId,
        status: input.status,
      });
      if (!persistRes.success) {
        throw new Error(persistRes.error || "Failed to persist warehouse stock allocations.");
      }
    } catch (txErr) {
      // Compensating cleanup of partial invoice header (cascades invoice_items)
      await supabase.from("invoices").delete().eq("id", invoice.id);
      return {
        success: false,
        error: toUserMessage(txErr, "Invoice creation failed and was rolled back."),
      };
    }

    // Audit log (redacted, non-blocking)
    await recordAuditLog(supabase as any, {
      actorId: creatorId,
      action: input.status === "issued" ? "INVOICE_ISSUED" : "INVOICE_DRAFT_CREATED",
      resource: "invoices",
      entityId: invoice.id,
      metadata: {
        invoice_number: invoiceNumber,
        subtotal,
        discount_amount: discountAmount,
        discount_type: input.discountType,
        total_amount: grandTotal,
        round_off: totals.roundOff,
        status: input.status,
      },
    });

    revalidatePath("/admin/billing");
    revalidatePath("/admin/inventory");
    return { success: true, invoiceId: invoice.id, invoiceNumber, isConfigured: true };
  } catch (err: unknown) {
    return { success: false, error: toUserMessage(err, "Invoice transaction failed.") };
  }
}

export async function getInvoiceById(id: string): Promise<BaselineInvoice | null> {
  await requireStaffAccess(
    canViewBilling,
    "Unauthorized. Billing read permission is required to view invoices."
  );
  const configured = isSupabaseConfigured();
  if (!configured) {
    const found = BASELINE_INVOICES.find((inv) => inv.id === id);
    return found || null;
  }
  if (!isValidUuid(id)) {
    return null;
  }

  try {
    const supabase = await createServerSupabaseClient();
    const { data: inv, error: invErr } = await supabase
      .from("invoices")
      .select(`
        id,
        invoice_number,
        customer_id,
        issue_date,
        due_date,
        status,
        subtotal,
        customer_expected_total,
        counter_offer_total,
        agreed_total,
        negotiation_notes,
        discount_type,
        discount_value,
        discount_amount,
        discount_reason,
        taxable_amount,
        cgst_amount,
        sgst_amount,
        igst_amount,
        tax_amount,
        total_amount,
        paid_amount,
        balance_amount,
        created_at,
        customers (id, name, phone, company_name)
      `)
      .eq("id", id)
      .maybeSingle();

    if (invErr || !inv) {
      const found = BASELINE_INVOICES.find((i) => i.id === id);
      return found || null;
    }

    const { data: rawItems } = await supabase
      .from("invoice_items")
      .select(`
        id,
        variant_id,
        description,
        quantity,
        unit,
        standard_price,
        customer_expected_price,
        counter_offer_price,
        negotiated_price,
        unit_price,
        tax_rate,
        total_price,
        product_variants (
          sku,
          variant_name,
          products (name)
        )
      `)
      .eq("invoice_id", id);

    const items: BaselineInvoiceItem[] = ((rawItems as any[]) || []).map((it: any) => ({
      id: it.id,
      variantId: it.variant_id,
      sku: it.product_variants?.sku || "",
      variantName: it.product_variants ? `${it.product_variants.products?.name} - ${it.product_variants.variant_name}` : it.description,
      description: it.description,
      quantity: Number(it.quantity),
      unit: it.unit,
      standardPrice: Number(it.standard_price || it.unit_price || 0),
      customerExpectedPrice: it.customer_expected_price ? Number(it.customer_expected_price) : null,
      counterOfferPrice: it.counter_offer_price ? Number(it.counter_offer_price) : null,
      negotiatedPrice: Number(it.negotiated_price || it.unit_price || 0),
      taxRate: Number(it.tax_rate || 18.0),
      totalPrice: Number(it.total_price || 0),
    }));

    return {
      id: inv.id,
      invoice_number: inv.invoice_number,
      customer_id: inv.customer_id,
      customer_name: (inv.customers as any)?.name || "Customer Account",
      customer_phone: (inv.customers as any)?.phone || "",
      issue_date: inv.issue_date,
      due_date: inv.due_date,
      status: inv.status as any,
      subtotal: Number(inv.subtotal || 0),
      customer_expected_total: inv.customer_expected_total ? Number(inv.customer_expected_total) : null,
      counter_offer_total: inv.counter_offer_total ? Number(inv.counter_offer_total) : null,
      agreed_total: inv.agreed_total ? Number(inv.agreed_total) : null,
      negotiation_notes: inv.negotiation_notes || null,
      discount_amount: Number(inv.discount_amount || 0),
      discount_type: inv.discount_type || "none",
      discount_value: Number(inv.discount_value || 0),
      discount_reason: inv.discount_reason || null,
      taxable_amount: Number(inv.taxable_amount || inv.subtotal || 0),
      tax_amount: Number(inv.tax_amount || 0),
      cgst_amount: Number(inv.cgst_amount || Number(inv.tax_amount || 0) / 2),
      sgst_amount: Number(inv.sgst_amount || Number(inv.tax_amount || 0) / 2),
      igst_amount: Number(inv.igst_amount || 0),
      total_amount: Number(inv.total_amount || 0),
      paid_amount: Number(inv.paid_amount || 0),
      balance_amount: Number(inv.balance_amount || 0),
      created_at: inv.created_at,
      items_count: items.length,
      items,
    };
  } catch (err) {
    console.error("Error fetching invoice details:", err);
    return null;
  }
}

/**
 * Preview available stock per warehouse for a specific variant.
 */
export async function getVariantWarehouseStockAction(variantId: string): Promise<WarehouseStockDetail[]> {
  await requireStaffAccess(
    (role) => canViewBilling(role) || canCreateStockMovement(role),
    "Unauthorized. Inventory or billing access required."
  );
  return await getWarehouseStockForVariant(variantId);
}

/**
 * Compute multi-warehouse allocation for bill creation in real-time.
 */
export async function calculateAllocationAction(
  items: Array<{
    variantId: string;
    quantity: number;
    unit?: string;
    manualAllocations?: Array<{ locationId: string; quantity: number }>;
  }>
) {
  await requireStaffAccess(
    (role) => hasPermission(role, "canCreateInvoice"),
    "Unauthorized. Invoice creation permission is required to calculate allocations."
  );
  return await calculateMultiWarehouseAllocation(items);
}

/**
 * Retrieve internal warehouse dispatch breakdown for an invoice.
 */
export async function getInvoiceInternalDispatch(invoiceId: string): Promise<InternalDispatchItem[]> {
  await requireStaffAccess(
    (role) => canViewBilling(role) || canCreateStockMovement(role),
    "Unauthorized. Billing or inventory access required."
  );
  return await getInvoiceInternalDispatchDetails(invoiceId);
}

/**
 * Finalizes a draft invoice, transitioning status from 'draft' to 'issued' and atomically deducting stock.
 */
export async function finalizeDraftInvoiceAction(invoiceId: string): Promise<{ success: boolean; error?: string }> {
  const auth = await authorizeStaffAction(
    (role) => hasPermission(role, "canFinalizeInvoice"),
    "Unauthorized. Accountant, Manager, Owner, or Super Admin permission is required to finalize invoices."
  );
  if (!auth.ok) {
    return { success: false, error: auth.error };
  }
  const session = auth.session;
  const configured = auth.isConfigured;

  if (!configured) {
    const inv = BASELINE_INVOICES.find((i) => i.id === invoiceId);
    if (inv) inv.status = "issued";
    revalidatePath("/admin/billing");
    revalidatePath("/admin/inventory");
    return { success: true };
  }

  if (!isValidUuid(invoiceId)) {
    return { success: false, error: "Invalid invoice identifier." };
  }
  if (!session?.userId) {
    return { success: false, error: "Authenticated staff session required." };
  }

  try {
    const supabase = await createServerSupabaseClient();

    // 1. Fetch draft invoice
    const { data: inv, error: invErr } = await supabase
      .from("invoices")
      .select("id, invoice_number, status, created_by")
      .eq("id", invoiceId)
      .single();

    if (invErr || !inv) {
      return { success: false, error: "Invoice not found." };
    }

    if (inv.status !== "draft") {
      return { success: false, error: `Invoice is already in '${inv.status}' status.` };
    }

    // 2. Fetch invoice items
    const { data: items } = await supabase
      .from("invoice_items")
      .select("id, variant_id, quantity, unit")
      .eq("invoice_id", invoiceId);

    if (!items || items.length === 0) {
      return { success: false, error: "Cannot finalize an invoice with no line items." };
    }

    // 3. Re-calculate allocations against current stock to ensure no overselling
    const allocationRes = await calculateMultiWarehouseAllocation(
      items.map((it) => ({
        variantId: it.variant_id,
        quantity: Number(it.quantity),
        unit: it.unit,
      }))
    );

    if (!allocationRes.success) {
      return {
        success: false,
        error: `Cannot finalize invoice: ${allocationRes.errorSummary || "Insufficient stock in warehouses."}`,
      };
    }

    const creatorId = session.userId;

    // 4. Atomic status transition guard to prevent double-deduction race
    const { data: transitioned, error: transitionErr } = await supabase
      .from("invoices")
      .update({ status: "issued" })
      .eq("id", invoiceId)
      .eq("status", "draft")
      .select("id")
      .maybeSingle();

    if (transitionErr) {
      return { success: false, error: toUserMessage(transitionErr, "Failed to update invoice status.") };
    }
    if (!transitioned) {
      return { success: false, error: "Invoice was already finalized or modified concurrently." };
    }

    // 5. Persist allocations & deduct stock movements (roll back status on failure)
    const itemsWithAllocations = items.map((it, idx) => {
      const match =
        allocationRes.results[idx]?.variantId === it.variant_id
          ? allocationRes.results[idx]
          : allocationRes.results.find((r) => r.variantId === it.variant_id);
      return {
        itemId: it.id,
        variantId: it.variant_id,
        quantity: Number(it.quantity),
        unit: it.unit,
        allocations: match ? match.allocations : [],
      };
    });

    const persistRes = await persistInvoiceStockAllocations({
      invoiceId: inv.id,
      invoiceNumber: inv.invoice_number,
      items: itemsWithAllocations,
      creatorId,
      status: "issued",
    });

    if (!persistRes.success) {
      await supabase.from("invoices").update({ status: "draft" }).eq("id", invoiceId);
      return {
        success: false,
        error: persistRes.error || "Failed to deduct stock. Invoice reverted to draft.",
      };
    }

    // 6. Audit log (non-blocking)
    try {
      await supabase.from("audit_logs").insert({
        user_id: creatorId,
        action: "INVOICE_FINALIZED_ISSUED",
        entity_type: "invoices",
        entity_id: invoiceId,
        details: { invoice_number: inv.invoice_number },
      });
    } catch (auditErr) {
      console.error("Failed to write finalize invoice audit log:", auditErr);
    }

    revalidatePath("/admin/billing");
    revalidatePath("/admin/inventory");
    return { success: true };
  } catch (err: unknown) {
    return { success: false, error: toUserMessage(err, "Failed to finalize invoice.") };
  }
}

/**
 * Cancels an invoice and releases any warehouse reservations or reverses physical stock movements.
 */
export async function cancelInvoiceAction(
  invoiceId: string,
  reason: string = "Admin manual cancellation"
): Promise<{ success: boolean; error?: string }> {
  const auth = await authorizeStaffAction(
    canCancelInvoice,
    "Unauthorized. Manager, Owner, or Super Admin permission is required to cancel invoices."
  );
  if (!auth.ok) {
    return { success: false, error: auth.error };
  }

  if (auth.isConfigured) {
    if (!isValidUuid(invoiceId)) {
      return { success: false, error: "Invalid invoice identifier." };
    }
    if (!auth.session?.userId) {
      return { success: false, error: "Authenticated staff session required." };
    }
    const supabase = await createServerSupabaseClient();
    const { data: inv } = await supabase
      .from("invoices")
      .select("status")
      .eq("id", invoiceId)
      .maybeSingle();
    if (!inv) {
      return { success: false, error: "Invoice not found." };
    }
    if (inv.status === "cancelled") {
      return { success: false, error: "Invoice is already cancelled." };
    }
    if (inv.status === "paid") {
      return {
        success: false,
        error: "Paid invoices cannot be directly cancelled without refund/credit-note handling.",
      };
    }
  }

  const creatorId = auth.session?.userId || "00000000-0000-0000-0000-000000000001";
  const res = await releaseInvoiceStockAllocations(invoiceId, creatorId, reason);

  if (res.success) {
    revalidatePath("/admin/billing");
    revalidatePath("/admin/inventory");
  }

  return res;
}

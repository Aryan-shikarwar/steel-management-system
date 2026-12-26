"use server";

import { revalidatePath } from "next/cache";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { authorizeStaffAction, requireStaffAccess } from "@/lib/auth/guards";
import { canApproveDiscount, hasPermission } from "@/lib/auth/permissions";
import { toUserMessage } from "@/lib/errors";
import { recordAuditLog } from "@/lib/security/audit";
import { isValidUuid, parseFinitePositiveNumber } from "@/lib/validations/schemas";
import { formatPaise } from "@/lib/finance/decimal";
import {
  evaluateMarginProtection,
  resolveCustomerUnitPricePaise,
  type CustomerPriceRule,
} from "@/lib/pricing/engine";

export interface CustomerPriceListRow extends CustomerPriceRule {
  customer_name?: string;
  variant_sku?: string;
  product_name?: string;
  notes: string | null;
  created_at: string;
}

export interface ApprovalRequestRow {
  id: string;
  request_type:
    | "discount_approval"
    | "margin_exception"
    | "large_stock_adjustment"
    | "negative_stock_override"
    | "po_approval"
    | "credit_limit_override"
    | "boq_conversion"
    | "mtc_verification";
  entity_type: string;
  entity_id: string;
  title: string;
  reason: string;
  payload: Record<string, unknown>;
  status: "pending" | "approved" | "rejected" | "cancelled";
  requester_id: string | null;
  approver_id: string | null;
  decision_notes: string | null;
  decided_at: string | null;
  created_at: string;
}

export async function getCustomerPriceLists(): Promise<CustomerPriceListRow[]> {
  await requireStaffAccess((role) => hasPermission(role, "canViewCustomers"));
  if (!isSupabaseConfigured()) return [];

  const supabase = (await createServerSupabaseClient()) as any;
  const { data, error } = await supabase
    .from("customer_price_lists")
    .select(
      "id, customer_id, variant_id, pricing_mode, unit_price, discount_percent, min_quantity, priority, effective_from, effective_to, notes, is_active, created_at, customers(name), product_variants(sku, products(name))"
    )
    .order("priority", { ascending: true })
    .order("created_at", { ascending: false })
    .limit(150);

  if (error) {
    console.error("getCustomerPriceLists error:", error);
    return [];
  }

  return (data || []).map((row: unknown) => {
    const r = row as Record<string, unknown>;
    const cust = r.customers as { name?: string } | null;
    const variant = r.product_variants as { sku?: string; products?: { name?: string } | null } | null;
    return {
      id: String(r.id),
      customer_id: String(r.customer_id),
      variant_id: String(r.variant_id),
      pricing_mode: r.pricing_mode as CustomerPriceRule["pricing_mode"],
      unit_price: r.unit_price !== null ? Number(r.unit_price) : null,
      discount_percent: r.discount_percent !== null ? Number(r.discount_percent) : null,
      min_quantity: Number(r.min_quantity || 1),
      priority: Number(r.priority || 100),
      effective_from: String(r.effective_from),
      effective_to: r.effective_to ? String(r.effective_to) : null,
      notes: r.notes ? String(r.notes) : null,
      is_active: Boolean(r.is_active),
      created_at: String(r.created_at),
      customer_name: cust?.name,
      variant_sku: variant?.sku,
      product_name: variant?.products?.name,
    };
  });
}

export async function createCustomerPriceRule(input: {
  customerId: string;
  variantId: string;
  pricingMode: "fixed_unit_price" | "discount_percent";
  unitPrice?: number;
  discountPercent?: number;
  minQuantity: number;
  priority?: number;
  effectiveFrom: string;
  effectiveTo?: string;
  notes?: string;
}): Promise<{ success: boolean; id?: string; error?: string }> {
  const auth = await authorizeStaffAction(
    canApproveDiscount,
    "Only Managers, Owners, or Super Admins may create customer-specific pricing contracts."
  );
  if (!auth.ok) return { success: false, error: auth.error };
  if (!auth.isConfigured) return { success: false, error: "Database is not configured." };
  if (!isValidUuid(input.customerId) || !isValidUuid(input.variantId)) {
    return { success: false, error: "Valid customer and product variant are required." };
  }

  const minQty = parseFinitePositiveNumber(input.minQuantity);
  if (minQty === null) {
    return { success: false, error: "Minimum quantity must be a strictly positive number." };
  }
  if (input.pricingMode === "fixed_unit_price") {
    if (parseFinitePositiveNumber(input.unitPrice) === null) {
      return { success: false, error: "Fixed unit price must be a strictly positive number." };
    }
  } else {
    const pct = Number(input.discountPercent);
    if (!Number.isFinite(pct) || pct < 0 || pct > 100) {
      return { success: false, error: "Discount percent must be between 0 and 100." };
    }
  }

  if (input.effectiveTo && input.effectiveTo < input.effectiveFrom) {
    return { success: false, error: "Effective-to date cannot precede effective-from date." };
  }

  const supabase = (await createServerSupabaseClient()) as any;
  const { data, error } = await supabase
    .from("customer_price_lists")
    .insert({
      customer_id: input.customerId,
      variant_id: input.variantId,
      pricing_mode: input.pricingMode,
      unit_price: input.pricingMode === "fixed_unit_price" ? input.unitPrice : null,
      discount_percent: input.pricingMode === "discount_percent" ? input.discountPercent : null,
      min_quantity: minQty,
      priority: Math.max(1, Math.min(1000, Math.round(input.priority ?? 100))),
      effective_from: input.effectiveFrom.slice(0, 10),
      effective_to: input.effectiveTo ? input.effectiveTo.slice(0, 10) : null,
      notes: input.notes?.trim().slice(0, 400) || null,
      is_active: true,
      created_by: auth.session?.userId ?? null,
    })
    .select("id")
    .single();

  if (error || !data) {
    return { success: false, error: toUserMessage(error, "Failed to save customer price rule.") };
  }

  await recordAuditLog(supabase, {
    actorId: auth.session?.userId ?? null,
    action: "customer_price_rule.created",
    resource: "customer_price_lists",
    entityId: data.id,
    metadata: {
      customer_id: input.customerId,
      variant_id: input.variantId,
      mode: input.pricingMode,
      min_quantity: minQty,
    },
  });

  revalidatePath("/admin/pricing");
  return { success: true, id: data.id };
}

export async function toggleCustomerPriceRule(
  id: string,
  isActive: boolean
): Promise<{ success: boolean; error?: string }> {
  const auth = await authorizeStaffAction(
    canApproveDiscount,
    "Only Managers, Owners, or Super Admins may activate/deactivate pricing contracts."
  );
  if (!auth.ok) return { success: false, error: auth.error };
  if (!auth.isConfigured) return { success: false, error: "Database is not configured." };
  if (!isValidUuid(id)) return { success: false, error: "Invalid rule ID." };

  const supabase = (await createServerSupabaseClient()) as any;
  const { error } = await supabase
    .from("customer_price_lists")
    .update({ is_active: isActive, updated_at: new Date().toISOString() })
    .eq("id", id);

  if (error) return { success: false, error: toUserMessage(error, "Failed to update rule status.") };

  await recordAuditLog(supabase, {
    actorId: auth.session?.userId ?? null,
    action: isActive ? "customer_price_rule.activated" : "customer_price_rule.deactivated",
    resource: "customer_price_lists",
    entityId: id,
  });

  revalidatePath("/admin/pricing");
  return { success: true };
}

export async function previewCustomerPriceAndMargin(input: {
  customerId: string;
  variantId: string;
  quantity: number;
  standardUnitPrice: number;
  landedCostUnitPrice: number;
  overrideOfferPrice?: number;
}): Promise<{
  success: boolean;
  resolvedPrice?: string;
  pricingSource?: string;
  effectiveDiscountPercent?: number;
  marginPercent?: number;
  minMarginPercent?: number;
  requiresApproval?: boolean;
  approvalType?: string;
  summary?: string;
  error?: string;
}> {
  const auth = await requireStaffAccess((role) => hasPermission(role, "canAccessQuotations"));
  try {
    let rules: CustomerPriceRule[] = [];
    let minMarginPercent = 8;

    if (auth.isConfigured) {
      const supabase = (await createServerSupabaseClient()) as any;
      const [{ data: rRows }, { data: sRow }] = await Promise.all([
        supabase
          .from("customer_price_lists")
          .select("*")
          .eq("customer_id", input.customerId)
          .eq("variant_id", input.variantId)
          .eq("is_active", true),
        supabase.from("business_settings").select("min_margin_percent").limit(1).maybeSingle(),
      ]);
      rules = (rRows || []) as CustomerPriceRule[];
      if (sRow?.min_margin_percent !== undefined && sRow?.min_margin_percent !== null) {
        minMarginPercent = Number(sRow.min_margin_percent);
      }
    }

    const resolved = resolveCustomerUnitPricePaise({
      standardUnitPrice: input.standardUnitPrice,
      customerId: input.customerId,
      variantId: input.variantId,
      quantity: input.quantity,
      rules,
    });

    const offerPriceStr =
      input.overrideOfferPrice !== undefined && input.overrideOfferPrice > 0
        ? String(input.overrideOfferPrice)
        : formatPaise(resolved.resolvedUnitPricePaise);

    const margin = evaluateMarginProtection({
      role: auth.session?.role ?? "sales_executive",
      catalogUnitPrice: input.standardUnitPrice,
      offeredUnitPrice: offerPriceStr,
      landedCostUnitPrice: input.landedCostUnitPrice,
      minMarginPercent,
    });

    return {
      success: true,
      resolvedPrice: offerPriceStr,
      pricingSource: resolved.pricingSource,
      effectiveDiscountPercent: margin.discountPercent,
      marginPercent: margin.marginPercent,
      minMarginPercent: margin.minMarginPercent,
      requiresApproval: margin.requiresApproval,
      approvalType: margin.approvalType,
      summary: margin.summary,
    };
  } catch (err) {
    return { success: false, error: toUserMessage(err, "Failed to evaluate price & margin.") };
  }
}

export async function getApprovalRequests(statusFilter?: string): Promise<ApprovalRequestRow[]> {
  await requireStaffAccess((role) => hasPermission(role, "canAccessQuotations") || hasPermission(role, "canAccessInventory"));
  if (!isSupabaseConfigured()) return [];

  const supabase = (await createServerSupabaseClient()) as any;
  let query = supabase
    .from("approval_requests")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(100);

  if (statusFilter && ["pending", "approved", "rejected", "cancelled"].includes(statusFilter)) {
    query = query.eq("status", statusFilter);
  }

  const { data, error } = await query;
  if (error) {
    console.error("getApprovalRequests error:", error);
    return [];
  }
  return (data || []) as ApprovalRequestRow[];
}

export async function submitApprovalRequest(input: {
  requestType: ApprovalRequestRow["request_type"];
  entityType: string;
  entityId: string;
  title: string;
  reason: string;
  payload?: Record<string, unknown>;
}): Promise<{ success: boolean; id?: string; error?: string }> {
  const auth = await authorizeStaffAction(
    (role) => Boolean(role) && role !== "auditor",
    "Auditors have read-only access and cannot submit approval requests."
  );
  if (!auth.ok) return { success: false, error: auth.error };
  if (!auth.isConfigured) return { success: false, error: "Database is not configured." };
  if (!input.title.trim() || !input.reason.trim()) {
    return { success: false, error: "Title and justification reason are required." };
  }

  const supabase = (await createServerSupabaseClient()) as any;
  const { data, error } = await supabase
    .from("approval_requests")
    .insert({
      request_type: input.requestType,
      entity_type: input.entityType.trim().slice(0, 64),
      entity_id: input.entityId.trim().slice(0, 128),
      title: input.title.trim().slice(0, 160),
      reason: input.reason.trim().slice(0, 1000),
      payload: input.payload ?? {},
      status: "pending",
      requester_id: auth.session?.userId ?? null,
    })
    .select("id")
    .single();

  if (error || !data) {
    return { success: false, error: toUserMessage(error, "Failed to submit approval request.") };
  }

  await recordAuditLog(supabase, {
    actorId: auth.session?.userId ?? null,
    action: "approval_request.submitted",
    resource: "approval_requests",
    entityId: data.id,
    metadata: { request_type: input.requestType, entity_id: input.entityId },
  });

  revalidatePath("/admin/approvals");
  return { success: true, id: data.id };
}

export async function decideApprovalRequest(input: {
  id: string;
  decision: "approved" | "rejected";
  decisionNotes: string;
}): Promise<{ success: boolean; error?: string }> {
  const auth = await authorizeStaffAction(
    canApproveDiscount,
    "Only Managers, Owners, or Super Admins may approve or reject workflow requests."
  );
  if (!auth.ok) return { success: false, error: auth.error };
  if (!auth.isConfigured) return { success: false, error: "Database is not configured." };
  if (!isValidUuid(input.id)) return { success: false, error: "Invalid approval request ID." };
  if (!input.decisionNotes.trim()) {
    return { success: false, error: "Decision notes are required for audit accountability." };
  }

  const supabase = (await createServerSupabaseClient()) as any;
  const { data: existing, error: readErr } = await supabase
    .from("approval_requests")
    .select("id, status, requester_id, request_type, entity_id")
    .eq("id", input.id)
    .single();

  if (readErr || !existing) {
    return { success: false, error: "Approval request not found." };
  }
  if (existing.status !== "pending") {
    return { success: false, error: `Request is already ${existing.status}.` };
  }
  // Strict Separation of Duties: requester cannot approve/reject own request
  if (auth.session?.userId && existing.requester_id && existing.requester_id === auth.session.userId) {
    return {
      success: false,
      error: "Separation of Duties violation: you cannot decide an approval request that you submitted.",
    };
  }

  const { error } = await supabase
    .from("approval_requests")
    .update({
      status: input.decision,
      approver_id: auth.session?.userId ?? null,
      decision_notes: input.decisionNotes.trim().slice(0, 1000),
      decided_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    })
    .eq("id", input.id)
    .eq("status", "pending");

  if (error) {
    return { success: false, error: toUserMessage(error, "Failed to record approval decision.") };
  }

  await recordAuditLog(supabase, {
    actorId: auth.session?.userId ?? null,
    action: `approval_request.${input.decision}`,
    resource: "approval_requests",
    entityId: input.id,
    metadata: {
      request_type: existing.request_type,
      entity_id: existing.entity_id,
      decision_notes: input.decisionNotes.trim(),
    },
  });

  revalidatePath("/admin/approvals");
  return { success: true };
}

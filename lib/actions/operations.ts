"use server";

import crypto from "crypto";
import { revalidatePath } from "next/cache";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { authorizeStaffAction, requireStaffAccess } from "@/lib/auth/guards";
import {
  canApproveLargeStockAdjustment,
  canCreateStockMovement,
  hasPermission,
} from "@/lib/auth/permissions";
import { toUserMessage } from "@/lib/errors";
import { recordAuditLog } from "@/lib/security/audit";
import { isValidUuid, parseFiniteNonNegativeNumber, parseFinitePositiveNumber } from "@/lib/validations/schemas";
import {
  optimizeSteelCuttingPlan,
  type CutRequirement,
  type StockLengthOption,
} from "@/lib/operations/cutting-optimizer";
import {
  assertAndNormalizeWeighmentUnits,
  buildWeighbridgeDuplicateKey,
  reconcileThreeWayWeighment,
  type WeighmentUnit,
} from "@/lib/operations/weighbridge";
import { compareSupplierQuotes } from "@/lib/operations/supplier-comparison";
import {
  evaluateDispatchReadiness,
  validateFulfilmentTransition,
  type FulfilmentState,
} from "@/lib/operations/fulfilment";
import { computeInventoryAging, type InventoryAgingRow } from "@/lib/operations/inventory-aging";
import { evaluateQualityInspection } from "@/lib/operations/quality-control";
import { isValidIndianPlate } from "@/lib/notifications/templates";
import { formatPaise } from "@/lib/finance/decimal";

function isSafeDocPath(path?: string): boolean {
  if (!path) return true;
  if (path.includes("..") || path.includes("\\")) return false;
  return /^https:\/\//i.test(path) || /^[a-zA-Z0-9/_.\-]+$/.test(path);
}

// -----------------------------------------------------------------------------
// FEATURE A — CUTTING OPTIMIZATION
// -----------------------------------------------------------------------------
export async function getCuttingPlans() {
  await requireStaffAccess((role) => hasPermission(role, "canAccessInventory"));
  if (!isSupabaseConfigured()) return [];
  const supabase = (await createServerSupabaseClient()) as any;
  const { data } = await supabase
    .from("cutting_plans")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(50);
  return (data || []) as Array<Record<string, unknown>>;
}

export async function createCuttingPlan(input: {
  materialProfile: string;
  materialGrade?: string;
  stockLengths: StockLengthOption[];
  cutRequirements: CutRequirement[];
  kerfMm?: number;
  toleranceMm?: number;
  minReusableRemnantMm?: number;
  costPerMeterPaise?: number;
  idempotencyKey?: string;
}) {
  const auth = await authorizeStaffAction(
    (role) => hasPermission(role, "canRecordStockMovement") || hasPermission(role, "canAccessQuotations"),
    "Insufficient permission to save cutting optimization plans."
  );
  if (!auth.ok) return { success: false, error: auth.error };

  let result;
  try {
    result = optimizeSteelCuttingPlan(input);
  } catch (err) {
    return { success: false, error: toUserMessage(err, "Invalid cutting optimization inputs.") };
  }

  if (!auth.isConfigured) {
    return { success: true, plan: result, persisted: false };
  }

  const supabase = (await createServerSupabaseClient()) as any;
  const planNo = `CUT-${new Date().getFullYear()}-${crypto.randomBytes(2).toString("hex").toUpperCase()}`;
  const { data, error } = await supabase
    .from("cutting_plans")
    .insert({
      plan_number: planNo,
      material_profile: result.materialProfile,
      kerf_mm: result.kerfMm,
      min_reusable_remnant_mm: result.minReusableRemnantMm,
      stock_lengths_json: input.stockLengths,
      cut_requirements_json: input.cutRequirements,
      proposed_patterns_json: result.patterns,
      selected_algorithm: result.selectedAlgorithm,
      stock_bars_required: result.barsRequired,
      total_material_mm: result.totalMaterialMm,
      total_used_mm: result.totalUsedMm,
      total_scrap_mm: result.totalScrapMm,
      total_reusable_mm: result.totalReusableMm,
      efficiency_percent: result.efficiencyPercent,
      approval_status: "pending_approval",
      idempotency_key: input.idempotencyKey || null,
      created_by: auth.session?.userId ?? null,
    })
    .select("id, plan_number")
    .single();

  if (error || !data) return { success: false, error: toUserMessage(error, "Failed to save cutting plan.") };

  await recordAuditLog(supabase, {
    actorId: auth.session?.userId ?? null,
    action: "cutting_plan.created",
    resource: "cutting_plans",
    entityId: String(data.id),
    metadata: { plan_number: planNo, efficiency_percent: result.efficiencyPercent },
  });

  revalidatePath("/admin/operations");
  return { success: true, id: String(data.id), planNumber: planNo, plan: result, persisted: true };
}

export async function approveCuttingPlan(planId: string, decision: "approved" | "rejected") {
  const auth = await authorizeStaffAction(
    canApproveLargeStockAdjustment,
    "Only Inventory Managers, Managers, Owners, or Super Admins may approve cutting plans."
  );
  if (!auth.ok) return { success: false, error: auth.error };
  if (!auth.isConfigured) return { success: false, error: "Database is not configured." };
  if (!isValidUuid(planId)) return { success: false, error: "Invalid plan ID." };

  const supabase = (await createServerSupabaseClient()) as any;
  const { data: existing } = await supabase
    .from("cutting_plans")
    .select("id, created_by, approval_status")
    .eq("id", planId)
    .maybeSingle();

  if (!existing) return { success: false, error: "Cutting plan not found." };
  if (existing.approval_status !== "pending_approval") {
    return { success: false, error: `Plan is already ${existing.approval_status}.` };
  }
  if (auth.session?.userId && existing.created_by && existing.created_by === auth.session.userId) {
    return { success: false, error: "Separation of Duties: creator cannot approve their own cutting plan." };
  }

  const { error } = await supabase
    .from("cutting_plans")
    .update({
      approval_status: decision,
      approved_by: auth.session?.userId ?? null,
      approved_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    })
    .eq("id", planId)
    .eq("approval_status", "pending_approval");

  if (error) return { success: false, error: toUserMessage(error, "Failed to update cutting plan.") };

  await recordAuditLog(supabase, {
    actorId: auth.session?.userId ?? null,
    action: `cutting_plan.${decision}`,
    resource: "cutting_plans",
    entityId: planId,
  });

  revalidatePath("/admin/operations");
  return { success: true };
}

// -----------------------------------------------------------------------------
// FEATURE B — WEIGHBRIDGE RECONCILIATION
// -----------------------------------------------------------------------------
export async function getWeighbridgeTickets() {
  await requireStaffAccess((role) => hasPermission(role, "canAccessInventory"));
  if (!isSupabaseConfigured()) return [];
  const supabase = (await createServerSupabaseClient()) as any;
  const { data } = await supabase
    .from("weighbridge_tickets")
    .select("*")
    .order("weighed_at", { ascending: false })
    .limit(100);
  return (data || []) as Array<Record<string, unknown>>;
}

export async function recordWeighbridgeTicket(input: {
  partyType: "supplier" | "customer";
  partyName: string;
  referenceType: "purchase" | "dispatch" | "manual";
  referenceCode?: string;
  vehicleNumber: string;
  grossWeightKg: number;
  tareWeightKg: number;
  expectedWeightKg: number;
  grossUnit?: WeighmentUnit;
  tareUnit?: WeighmentUnit;
  expectedUnit?: WeighmentUnit;
  allowUnitConversion?: boolean;
  supplierInvoiceWeightKg?: number;
  tolerancePercent?: number;
  documentPath?: string;
}) {
  const auth = await authorizeStaffAction(canCreateStockMovement, "Insufficient permission to log weighbridge tickets.");
  if (!auth.ok) return { success: false, error: auth.error };
  if (!auth.isConfigured) return { success: false, error: "Database is not configured." };
  if (!input.partyName.trim()) return { success: false, error: "Supplier or customer name is required." };
  if (!isValidIndianPlate(input.vehicleNumber)) {
    return { success: false, error: "Enter a valid vehicle registration number (e.g., KA01AB1234)." };
  }
  if (!isSafeDocPath(input.documentPath)) {
    return { success: false, error: "Invalid supporting document path or URL." };
  }

  let ev;
  try {
    const normalized = assertAndNormalizeWeighmentUnits({
      gross: input.grossWeightKg,
      grossUnit: input.grossUnit ?? "kg",
      tare: input.tareWeightKg,
      tareUnit: input.tareUnit ?? "kg",
      expected: input.expectedWeightKg,
      expectedUnit: input.expectedUnit ?? "kg",
      allowUnitConversion: input.allowUnitConversion ?? false,
    });
    ev = reconcileThreeWayWeighment({
      direction: input.referenceType === "dispatch" ? "outward" : "inward",
      grossWeightKg: normalized.grossWeightKg,
      tareWeightKg: normalized.tareWeightKg,
      expectedWeightKg: normalized.expectedWeightKg,
      supplierInvoiceWeightKg: input.supplierInvoiceWeightKg,
      tolerancePercent: input.tolerancePercent,
    });
  } catch (err) {
    return { success: false, error: toUserMessage(err, "Invalid weighbridge weights.") };
  }

  const supabase = (await createServerSupabaseClient()) as any;
  const cleanPlate = input.vehicleNumber.replace(/[\s-]+/g, "").toUpperCase();
  const cleanRef = input.referenceCode?.trim().slice(0, 64) || null;
  const dupKey = buildWeighbridgeDuplicateKey({
    vehicleNumber: cleanPlate,
    grossWeightKg: ev.grossWeightKg,
    tareWeightKg: ev.tareWeightKg,
    referenceCode: cleanRef || undefined,
  });

  // Duplicate slip guard (same vehicle, gross, tare, reference on same UTC day)
  const dayStart = `${new Date().toISOString().slice(0, 10)}T00:00:00.000Z`;
  const { data: existingRows } = await supabase
    .from("weighbridge_tickets")
    .select("ticket_number, reference_code, gross_weight_kg, tare_weight_kg, weighed_at")
    .eq("vehicle_number", cleanPlate)
    .gte("weighed_at", dayStart)
    .limit(20);
  const dup = (existingRows || []).find(
    (r: { reference_code?: string | null; gross_weight_kg: number; tare_weight_kg: number; weighed_at?: string }) =>
      buildWeighbridgeDuplicateKey({
        vehicleNumber: cleanPlate,
        grossWeightKg: Number(r.gross_weight_kg),
        tareWeightKg: Number(r.tare_weight_kg),
        referenceCode: r.reference_code || undefined,
        weighedAtIso: r.weighed_at,
      }) === dupKey
  );
  if (dup) {
    return {
      success: false,
      error: `Duplicate weighbridge ticket detected (matches ${String(dup.ticket_number)}). Submit a linked reweighment if readings changed.`,
    };
  }

  const ticketNo = `WB-${new Date().getFullYear()}-${crypto.randomBytes(2).toString("hex").toUpperCase()}`;
  const { data, error } = await supabase
    .from("weighbridge_tickets")
    .insert({
      ticket_number: ticketNo,
      party_type: input.partyType,
      party_name: input.partyName.trim().slice(0, 140),
      reference_type: input.referenceType,
      reference_code: cleanRef,
      vehicle_number: cleanPlate,
      gross_weight_kg: ev.grossWeightKg,
      tare_weight_kg: ev.tareWeightKg,
      net_weight_kg: ev.netWeightKg,
      expected_weight_kg: ev.expectedWeightKg,
      variance_kg: ev.varianceKg,
      variance_percent: ev.variancePercent,
      tolerance_percent: ev.tolerancePercent,
      document_path: input.documentPath?.trim() || null,
      reconciliation_status: ev.status,
      created_by: auth.session?.userId ?? null,
    })
    .select("id")
    .single();

  if (error || !data) return { success: false, error: toUserMessage(error, "Failed to save weighbridge ticket.") };

  // NOTE: Never silently overwrites inventory quantities!
  await recordAuditLog(supabase, {
    actorId: auth.session?.userId ?? null,
    action: "weighbridge.recorded",
    resource: "weighbridge_tickets",
    entityId: String(data.id),
    metadata: { ticket_number: ticketNo, status: ev.status, variance_kg: ev.varianceKg },
  });

  revalidatePath("/admin/operations");
  return { success: true, ticketNumber: ticketNo, evaluation: ev };
}

// -----------------------------------------------------------------------------
// FEATURE C — SUPPLIER COMPARISON (RFQs)
// -----------------------------------------------------------------------------
export async function getPurchaseRfqsWithQuotes() {
  await requireStaffAccess((role) => hasPermission(role, "canAccessSuppliers"));
  if (!isSupabaseConfigured()) return [];
  const supabase = (await createServerSupabaseClient()) as any;
  const { data } = await supabase
    .from("purchase_rfqs")
    .select("*, supplier_rfq_quotes(*)")
    .order("created_at", { ascending: false })
    .limit(50);

  return ((data || []) as Array<Record<string, unknown>>).map((rfq) => {
    const rawQuotes = (rfq.supplier_rfq_quotes as Array<Record<string, unknown>> | undefined) || [];
    const ranked = compareSupplierQuotes(
      rawQuotes.map((q) => ({
        id: String(q.id),
        supplierName: String(q.supplier_name),
        materialGrade: String(q.material_grade),
        specification: String(q.specification),
        quantity: Number(q.quantity || 0),
        baseCost: Number(q.base_cost || 0),
        gstPercent: Number(q.gst_percent || 18),
        transportCost: Number(q.transport_cost || 0),
        loadingCost: Number(q.loading_cost || 0),
        deliveryDays: Number(q.delivery_days || 0),
        performanceScore: Number(q.performance_score || 80),
      }))
    );
    return { ...rfq, rankedQuotes: ranked };
  });
}

export async function awardSupplierQuote(
  rfqId: string,
  quoteId: string,
  selectionRationale?: string
) {
  const auth = await authorizeStaffAction(
    canApproveLargeStockAdjustment,
    "Only Managers, Inventory Managers, Owners, or Super Admins may award supplier RFQs."
  );
  if (!auth.ok) return { success: false, error: auth.error };
  if (!auth.isConfigured) return { success: false, error: "Database is not configured." };
  if (!isValidUuid(rfqId) || !isValidUuid(quoteId)) return { success: false, error: "Invalid RFQ or quote ID." };

  const supabase = (await createServerSupabaseClient()) as any;
  const { data: rfqRow } = await supabase
    .from("purchase_rfqs")
    .select("id, status, created_by")
    .eq("id", rfqId)
    .maybeSingle();

  if (!rfqRow) return { success: false, error: "RFQ not found." };
  if (rfqRow.status !== "open") {
    return { success: false, error: `RFQ is already ${String(rfqRow.status)} and cannot be re-awarded.` };
  }
  if (rfqRow.created_by && auth.session?.userId && rfqRow.created_by === auth.session.userId) {
    return {
      success: false,
      error: "Separation of duties: RFQ requester cannot approve their own supplier award.",
    };
  }

  // Verify the selected quote actually belongs to this RFQ (prevents cross-RFQ tampering)
  const { data: quoteRow } = await supabase
    .from("supplier_rfq_quotes")
    .select("id, rfq_id")
    .eq("id", quoteId)
    .eq("rfq_id", rfqId)
    .maybeSingle();
  if (!quoteRow) {
    return { success: false, error: "Selected supplier quote does not belong to this RFQ." };
  }

  // Atomic status guard prevents concurrent double-awards
  const { data: updatedRfq, error } = await supabase
    .from("purchase_rfqs")
    .update({
      status: "awarded",
      selected_quote_id: quoteId,
      awarded_by: auth.session?.userId ?? null,
      awarded_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    })
    .eq("id", rfqId)
    .eq("status", "open")
    .select("id")
    .maybeSingle();

  if (error) return { success: false, error: toUserMessage(error, "Failed to award supplier quote.") };
  if (!updatedRfq) {
    return { success: false, error: "Concurrent approval detected — this RFQ was already awarded." };
  }

  await supabase.from("supplier_rfq_quotes").update({ is_selected: false }).eq("rfq_id", rfqId);
  await supabase.from("supplier_rfq_quotes").update({ is_selected: true }).eq("id", quoteId).eq("rfq_id", rfqId);

  await recordAuditLog(supabase, {
    actorId: auth.session?.userId ?? null,
    action: "supplier_rfq.awarded",
    resource: "purchase_rfqs",
    entityId: rfqId,
    metadata: {
      selected_quote_id: quoteId,
      selection_rationale: selectionRationale?.trim().slice(0, 500) || null,
    },
  });

  revalidatePath("/admin/operations");
  return { success: true };
}

// -----------------------------------------------------------------------------
// FEATURE D — ORDER FULFILMENT BOARD
// -----------------------------------------------------------------------------
export async function getFulfilmentBoardOrders() {
  await requireStaffAccess((role) => hasPermission(role, "canAccessInventory") || hasPermission(role, "canAccessInvoicing"));
  if (!isSupabaseConfigured()) return [];
  const supabase = (await createServerSupabaseClient()) as any;
  const { data } = await supabase
    .from("customer_orders")
    .select("id, order_number, fulfilment_state, total_amount, delivery_address_snapshot, created_at, order_fulfilment_items(*)")
    .order("created_at", { ascending: false })
    .limit(100);
  return (data || []) as Array<Record<string, unknown>>;
}

export async function transitionOrderFulfilmentState(
  orderId: string,
  nextState: FulfilmentState
) {
  const auth = await authorizeStaffAction(canCreateStockMovement, "Insufficient permission to advance fulfilment state.");
  if (!auth.ok) return { success: false, error: auth.error };
  if (!auth.isConfigured) return { success: false, error: "Database is not configured." };
  if (!isValidUuid(orderId)) return { success: false, error: "Invalid order ID." };

  const supabase = (await createServerSupabaseClient()) as any;
  const { data: order } = await supabase
    .from("customer_orders")
    .select("id, fulfilment_state, order_fulfilment_items(*)")
    .eq("id", orderId)
    .maybeSingle();

  if (!order) return { success: false, error: "Order not found." };
  const currentState = String(order.fulfilment_state || "CONFIRMED") as FulfilmentState;
  const check = validateFulfilmentTransition(currentState, nextState);
  if (!check.allowed) return { success: false, error: check.error };

  // Prevent dispatching unreserved stock
  if (nextState === "DISPATCHED") {
    const rawItems = (order.order_fulfilment_items as Array<Record<string, unknown>> | undefined) || [];
    const readiness = evaluateDispatchReadiness(
      rawItems.map((it) => ({
        orderedQty: Number(it.ordered_qty ?? it.quantity ?? 0),
        reservedQty: Number(it.reserved_qty ?? it.allocated_qty ?? 0),
        dispatchedQty: Number(it.dispatched_qty ?? it.allocated_qty ?? it.reserved_qty ?? 0),
      }))
    );
    if (!readiness.ready) {
      return { success: false, error: readiness.blockers.join(" ") };
    }
  }

  // Atomic optimistic state guard prevents concurrent duplicate transitions
  const { data: updated, error } = await supabase
    .from("customer_orders")
    .update({
      fulfilment_state: nextState,
      fulfilment_updated_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    })
    .eq("id", orderId)
    .eq("fulfilment_state", currentState)
    .select("id")
    .maybeSingle();

  if (error) return { success: false, error: toUserMessage(error, "Failed to transition fulfilment state.") };
  if (!updated) {
    return { success: false, error: "Concurrent state update detected — refresh the board and retry." };
  }

  await recordAuditLog(supabase, {
    actorId: auth.session?.userId ?? null,
    action: "fulfilment.state_changed",
    resource: "customer_orders",
    entityId: orderId,
    metadata: { from: currentState, to: nextState },
  });

  revalidatePath("/admin/operations");
  return { success: true };
}

// -----------------------------------------------------------------------------
// FEATURE E — INVENTORY AGING (Real stock_movements + real SQL columns!)
// -----------------------------------------------------------------------------
export async function getInventoryAgingReport(): Promise<{
  configured: boolean;
  rows: InventoryAgingRow[];
}> {
  await requireStaffAccess((role) => hasPermission(role, "canAccessInventory"));
  if (!isSupabaseConfigured()) return { configured: false, rows: [] };

  const supabase = (await createServerSupabaseClient()) as any;
  const [{ data: variants }, { data: balances }, { data: movements }] = await Promise.all([
    supabase
      .from("product_variants")
      .select("id, sku, primary_unit, purchase_cost, min_reorder_level, products(name)")
      .eq("is_active", true)
      .limit(300),
    supabase.from("v_inventory_stock_balances").select("variant_id, current_stock"),
    supabase
      .from("stock_movements")
      .select("variant_id, quantity, movement_type, created_at")
      .order("created_at", { ascending: false })
      .limit(5000),
  ]);

  const balMap = new Map<string, number>();
  for (const b of balances || []) {
    const r = b as Record<string, unknown>;
    const vid = String(r.variant_id);
    balMap.set(vid, (balMap.get(vid) ?? 0) + Number(r.current_stock || 0));
  }

  const rows = computeInventoryAging(
    ((variants || []) as Array<Record<string, unknown>>).map((v) => ({
      variantId: String(v.id),
      sku: String(v.sku),
      productName: (v.products as { name?: string } | null)?.name ?? "Steel Product",
      currentStock: balMap.get(String(v.id)) ?? 0,
      unit: String(v.primary_unit || "piece"),
      unitCost: Number(v.purchase_cost || 0),
      reorderLevel: Number(v.min_reorder_level || 0),
    })),
    ((movements || []) as Array<Record<string, unknown>>).map((m) => ({
      variantId: String(m.variant_id),
      quantity: Number(m.quantity || 0),
      movementType: String(m.movement_type),
      createdAt: String(m.created_at),
    }))
  );

  return { configured: true, rows };
}

// -----------------------------------------------------------------------------
// FEATURE F — QUALITY INSPECTION
// -----------------------------------------------------------------------------
export async function getQualityInspections() {
  await requireStaffAccess((role) => hasPermission(role, "canAccessInventory"));
  if (!isSupabaseConfigured()) return [];
  const supabase = (await createServerSupabaseClient()) as any;
  const { data } = await supabase
    .from("quality_inspections")
    .select("*")
    .order("inspected_at", { ascending: false })
    .limit(100);
  return (data || []) as Array<Record<string, unknown>>;
}

export async function recordQualityInspection(input: {
  batchId?: string | null;
  mtcId?: string | null;
  variantId?: string | null;
  expectedGrade?: string;
  observedGrade?: string;
  verifiedDimensions: string;
  dimensionPass: boolean;
  thicknessCheckPass?: boolean;
  lengthCheckPass?: boolean;
  weightVariancePercent?: number;
  weightTolerancePercent?: number;
  surfaceDefects?: string[];
  mtcRequired?: boolean;
  inspectedQty: number;
  acceptedQty: number;
  rejectedQty: number;
  decision: "approved" | "quarantined" | "rejected";
  inspectionNotes?: string;
  documentPath?: string;
}) {
  const auth = await authorizeStaffAction(
    canApproveLargeStockAdjustment,
    "Only Inventory Managers, Managers, Owners, or Super Admins may record quality inspections."
  );
  if (!auth.ok) return { success: false, error: auth.error };
  if (!auth.isConfigured) return { success: false, error: "Database is not configured." };
  if (!input.verifiedDimensions.trim()) return { success: false, error: "Verified dimensions are required." };
  if (!isSafeDocPath(input.documentPath)) return { success: false, error: "Invalid supporting document path." };

  const inspected = parseFinitePositiveNumber(input.inspectedQty);
  const accepted = parseFiniteNonNegativeNumber(input.acceptedQty);
  const rejected = parseFiniteNonNegativeNumber(input.rejectedQty);
  if (inspected === null || accepted === null || rejected === null) {
    return { success: false, error: "Inspection quantities must be valid non-negative numbers." };
  }

  const supabase = (await createServerSupabaseClient()) as any;
  let mtcVerified: boolean | undefined;
  const validMtcId = input.mtcId && isValidUuid(input.mtcId) ? input.mtcId : null;
  if (validMtcId) {
    const { data: mtcRow } = await supabase
      .from("mill_test_certificates")
      .select("verification_status")
      .eq("id", validMtcId)
      .maybeSingle();
    mtcVerified = mtcRow?.verification_status === "verified";
  }

  const check = evaluateQualityInspection({
    expectedGrade: input.expectedGrade,
    observedGrade: input.observedGrade,
    dimensionPass: Boolean(input.dimensionPass),
    thicknessCheckPass: input.thicknessCheckPass,
    lengthCheckPass: input.lengthCheckPass,
    weightVariancePercent: input.weightVariancePercent,
    weightTolerancePercent: input.weightTolerancePercent,
    surfaceDefects: input.surfaceDefects,
    inspectedQty: inspected,
    acceptedQty: accepted,
    rejectedQty: rejected,
    mtcRequired: input.mtcRequired ?? false, // preserve optional MTC when explicitly omitted on quick logs
    mtcId: validMtcId,
    mtcVerified,
    requestedDecision: input.decision,
  });

  if (!check.allowed) {
    return { success: false, error: check.blockers.join(" ") };
  }

  const inspNo = `QI-${new Date().getFullYear()}-${crypto.randomBytes(2).toString("hex").toUpperCase()}`;
  const { data, error } = await supabase
    .from("quality_inspections")
    .insert({
      inspection_number: inspNo,
      batch_id: input.batchId && isValidUuid(input.batchId) ? input.batchId : null,
      mtc_id: validMtcId,
      variant_id: input.variantId && isValidUuid(input.variantId) ? input.variantId : null,
      inspector_id: auth.session?.userId ?? null,
      verified_dimensions: input.verifiedDimensions.trim().slice(0, 200),
      dimension_pass: Boolean(input.dimensionPass),
      inspected_qty: inspected,
      accepted_qty: accepted,
      rejected_qty: rejected,
      decision: input.decision,
      inspection_notes: input.inspectionNotes?.trim().slice(0, 1000) || null,
      document_path: input.documentPath?.trim() || null,
    })
    .select("id")
    .single();

  if (error || !data) return { success: false, error: toUserMessage(error, "Failed to record quality inspection.") };

  // Auditable batch quarantine/approval sync when batch_id linked
  if (input.batchId && isValidUuid(input.batchId)) {
    const batchStatus = input.decision === "approved" ? "approved" : "quarantined";
    await supabase
      .from("steel_batches")
      .update({ status: batchStatus, updated_at: new Date().toISOString() })
      .eq("id", input.batchId);
  }

  await recordAuditLog(supabase, {
    actorId: auth.session?.userId ?? null,
    action: `quality_inspection.${input.decision}`,
    resource: "quality_inspections",
    entityId: String(data.id),
    metadata: {
      inspection_number: inspNo,
      accepted_qty: accepted,
      rejected_qty: rejected,
      batch_id: input.batchId || null,
      estimated_reject_ratio: formatPaise(BigInt(Math.round((rejected / inspected) * 10000))),
    },
  });

  revalidatePath("/admin/operations");
  revalidatePath("/admin/traceability");
  return { success: true, inspectionNumber: inspNo };
}

"use server";

import crypto from "crypto";
import { revalidatePath } from "next/cache";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import type { Json } from "@/types/database.types";
import { authorizeStaffAction, requireStaffAccess } from "@/lib/auth/guards";
import { canManageQuotations, hasPermission } from "@/lib/auth/permissions";
import { toUserMessage } from "@/lib/errors";
import { recordAuditLog } from "@/lib/security/audit";
import { isValidUuid } from "@/lib/validations/schemas";
import { formatPaise } from "@/lib/finance/decimal";
import {
  assertBoqHumanVerified,
  parseBoqDocument,
  type BoqSourceFormat,
  type CatalogSkuCandidate,
} from "@/lib/boq/parser";
import {
  analyzeProfitability,
  calculateWeightedAverageLandedCostPaise,
  computeReceivablesAging,
  computeReorderRecommendations,
  type ReorderInputVariant,
} from "@/lib/analytics/intelligence";

export interface BoqUploadSummary {
  id: string;
  reference_number: string;
  project_name: string;
  file_name: string;
  source_format: BoqSourceFormat;
  status: "awaiting_verification" | "verified" | "converted" | "rejected";
  parsed_line_count: number;
  total_estimated_weight_kg: number;
  verified_by: string | null;
  verified_at: string | null;
  converted_quotation_id: string | null;
  created_at: string;
}

export interface BoqExtractedLineRow {
  id: string;
  boq_upload_id: string;
  line_number: number;
  raw_text: string;
  section_type: string;
  material_grade: string | null;
  dimensions_text: string | null;
  quantity: number;
  unit: string;
  estimated_weight_kg: number | null;
  matched_variant_id: string | null;
  confidence_score: number;
  human_verified: boolean;
  reviewer_notes: string | null;
}

export async function getBoqUploads(): Promise<BoqUploadSummary[]> {
  await requireStaffAccess(canManageQuotations);
  if (!isSupabaseConfigured()) return [];
  const supabase = await createServerSupabaseClient();
  const { data, error } = await supabase
    .from("boq_uploads")
    .select(
      "id, reference_number, project_name, file_name, source_format, status, parsed_line_count, total_estimated_weight_kg, verified_by, verified_at, converted_quotation_id, created_at"
    )
    .order("created_at", { ascending: false })
    .limit(50);
  if (error) {
    console.error("getBoqUploads error:", error);
    return [];
  }
  return (data || []) as BoqUploadSummary[];
}

export async function getBoqDetail(id: string): Promise<{
  upload: BoqUploadSummary | null;
  lines: BoqExtractedLineRow[];
}> {
  await requireStaffAccess(canManageQuotations);
  if (!isSupabaseConfigured() || !isValidUuid(id)) return { upload: null, lines: [] };
  const supabase = await createServerSupabaseClient();
  const [{ data: upload }, { data: lines }] = await Promise.all([
    supabase
      .from("boq_uploads")
      .select(
        "id, reference_number, project_name, file_name, source_format, status, parsed_line_count, total_estimated_weight_kg, verified_by, verified_at, converted_quotation_id, created_at"
      )
      .eq("id", id)
      .maybeSingle(),
    supabase
      .from("boq_extracted_lines")
      .select("*")
      .eq("boq_upload_id", id)
      .order("line_number", { ascending: true }),
  ]);
  return {
    upload: (upload as BoqUploadSummary) || null,
    lines: (lines || []) as BoqExtractedLineRow[],
  };
}

export async function createBoqUploadFromContent(input: {
  projectName: string;
  fileName: string;
  format: BoqSourceFormat;
  content: string;
  customerId?: string | null;
}): Promise<{ success: boolean; id?: string; warnings?: string[]; error?: string }> {
  const auth = await authorizeStaffAction(
    canManageQuotations,
    "You do not have permission to upload BOQ documents."
  );
  if (!auth.ok) return { success: false, error: auth.error };
  if (!auth.isConfigured) return { success: false, error: "Database is not configured." };
  if (!input.projectName.trim()) return { success: false, error: "Project name is required." };

  const supabase = await createServerSupabaseClient();
  const [{ data: vRows }, { data: pRows }] = await Promise.all([
    supabase
      .from("product_variants")
      .select("id, product_id, sku, variant_name, conversion_factor, weight_kg_per_meter, length_meters")
      .eq("is_active", true)
      .limit(500),
    supabase.from("products").select("id, name").eq("is_active", true),
  ]);

  const productNameMap = new Map<string, string>();
  for (const p of pRows || []) productNameMap.set(p.id, p.name);

  const candidates: CatalogSkuCandidate[] = (vRows || []).map((r) => {
    const pName = productNameMap.get(r.product_id) ?? "";
    const conv = Number(r.conversion_factor || 0);
    const kgPerM = Number(r.weight_kg_per_meter || 0);
    const lenM = Number(r.length_meters || 0);
    const unitWeightKg =
      conv > 0
        ? conv
        : kgPerM > 0 && lenM > 0
          ? Math.round(kgPerM * lenM * 1000) / 1000
          : null;
    return {
      variantId: r.id,
      sku: r.sku,
      label: `${pName} ${r.variant_name}`.trim(),
      unitWeightKg,
    };
  });

  let parsed;
  try {
    parsed = parseBoqDocument(input.content, input.format, candidates);
  } catch (err) {
    return { success: false, error: toUserMessage(err, "Failed to parse BOQ document.") };
  }

  const refNo = `BOQ-${new Date().getFullYear()}-${crypto.randomBytes(3).toString("hex").toUpperCase()}`;
  const fileHash = crypto.createHash("sha256").update(input.content).digest("hex");

  const { data: upload, error: upErr } = await supabase
    .from("boq_uploads")
    .insert({
      reference_number: refNo,
      customer_id: input.customerId && isValidUuid(input.customerId) ? input.customerId : null,
      project_name: input.projectName.trim().slice(0, 160),
      file_name: input.fileName.trim().slice(0, 160) || "uploaded-boq.csv",
      source_format: input.format,
      raw_preview: input.content.slice(0, 4000),
      file_sha256: fileHash,
      // MANDATORY: always lands in awaiting_verification — NEVER auto-converted
      status: "awaiting_verification",
      parsed_line_count: parsed.lines.length,
      total_estimated_weight_kg: parsed.totalEstimatedWeightKg,
      created_by: auth.session?.userId ?? null,
    })
    .select("id")
    .single();

  if (upErr || !upload) {
    return { success: false, error: toUserMessage(upErr, "Failed to store BOQ upload.") };
  }

  if (parsed.lines.length > 0) {
    const { error: lineErr } = await supabase.from("boq_extracted_lines").insert(
      parsed.lines.map((l) => ({
        boq_upload_id: upload.id,
        line_number: l.lineNumber,
        raw_text: l.rawText,
        section_type: l.sectionType,
        material_grade: l.materialGrade,
        dimensions_text: l.dimensionsText,
        quantity: l.quantity,
        unit: l.unit,
        estimated_weight_kg: l.estimatedWeightKg,
        matched_variant_id: l.matchedVariantId,
        confidence_score: l.confidenceScore,
        human_verified: false,
      }))
    );
    if (lineErr) {
      return { success: false, error: toUserMessage(lineErr, "BOQ saved but line insertion failed.") };
    }
  }

  await recordAuditLog(supabase, {
    actorId: auth.session?.userId ?? null,
    action: "boq.uploaded_awaiting_verification",
    resource: "boq_uploads",
    entityId: upload.id,
    metadata: { reference_number: refNo, parsed_lines: parsed.lines.length, sha256: fileHash },
  });

  revalidatePath("/admin/boq");
  return { success: true, id: upload.id, warnings: parsed.warnings };
}

export async function verifyBoqLines(input: {
  boqUploadId: string;
  verifiedLineIds: string[];
  notes?: string;
}): Promise<{ success: boolean; error?: string }> {
  const auth = await authorizeStaffAction(
    canManageQuotations,
    "You do not have permission to verify BOQ extractions."
  );
  if (!auth.ok) return { success: false, error: auth.error };
  if (!auth.isConfigured) return { success: false, error: "Database is not configured." };
  if (!isValidUuid(input.boqUploadId)) return { success: false, error: "Invalid BOQ ID." };

  const supabase = await createServerSupabaseClient();
  const { data: allLines } = await supabase
    .from("boq_extracted_lines")
    .select("id")
    .eq("boq_upload_id", input.boqUploadId);

  const lineIds = (allLines || []).map((l: { id: string }) => String(l.id));
  if (!lineIds.length) return { success: false, error: "BOQ has no extracted lines to verify." };

  const verifiedSet = new Set(input.verifiedLineIds.filter(isValidUuid));
  if (!lineIds.every((id: string) => verifiedSet.has(id))) {
    return {
      success: false,
      error: "All extracted BOQ lines must be explicitly checked by a human reviewer before marking verified.",
    };
  }

  await supabase
    .from("boq_extracted_lines")
    .update({ human_verified: true, reviewer_notes: input.notes?.trim().slice(0, 300) || null })
    .eq("boq_upload_id", input.boqUploadId);

  const { error } = await supabase
    .from("boq_uploads")
    .update({
      status: "verified",
      verified_by: auth.session?.userId ?? null,
      verified_at: new Date().toISOString(),
      verification_notes: input.notes?.trim().slice(0, 500) || null,
      updated_at: new Date().toISOString(),
    })
    .eq("id", input.boqUploadId);

  if (error) return { success: false, error: toUserMessage(error, "Failed to verify BOQ.") };

  await recordAuditLog(supabase, {
    actorId: auth.session?.userId ?? null,
    action: "boq.human_verified",
    resource: "boq_uploads",
    entityId: input.boqUploadId,
    metadata: { verified_line_count: lineIds.length },
  });

  revalidatePath("/admin/boq");
  return { success: true };
}

export async function convertVerifiedBoqToQuotation(input: {
  boqUploadId: string;
  prospectName: string;
  prospectPhone: string;
}): Promise<{ success: boolean; quotationId?: string; quotationNumber?: string; error?: string }> {
  const auth = await authorizeStaffAction(
    canManageQuotations,
    "You do not have permission to convert BOQs to quotations."
  );
  if (!auth.ok) return { success: false, error: auth.error };
  if (!auth.isConfigured) return { success: false, error: "Database is not configured." };
  if (!isValidUuid(input.boqUploadId)) return { success: false, error: "Invalid BOQ ID." };

  const { upload, lines } = await getBoqDetail(input.boqUploadId);
  if (!upload) return { success: false, error: "BOQ upload not found." };

  // STRICT MANDATORY HUMAN VERIFICATION GATE
  const gate = assertBoqHumanVerified({
    status: upload.status,
    verifiedBy: upload.verified_by,
    verifiedAt: upload.verified_at,
    lines: lines.map((l) => ({ lineNumber: l.line_number, humanVerified: l.human_verified })),
  });
  if (!gate.ok) return { success: false, error: gate.error };

  const supabase = await createServerSupabaseClient();
  const qNum = `QTN-BOQ-${new Date().getFullYear()}-${crypto.randomBytes(2).toString("hex").toUpperCase()}`;

  const { data: quote, error: qErr } = await supabase
    .from("quotations")
    .insert({
      quotation_number: qNum,
      prospect_name: input.prospectName.trim().slice(0, 120),
      prospect_phone: input.prospectPhone.trim().slice(0, 24),
      status: "draft",
      subtotal: 0,
      tax_amount: 0,
      total_amount: 0,
      source: "boq_verified",
      notes: `Converted from human-verified BOQ ${upload.reference_number} (${upload.project_name}).`,
      created_by: auth.session?.userId ?? null,
    })
    .select("id, quotation_number")
    .single();

  if (qErr || !quote) {
    return { success: false, error: toUserMessage(qErr, "Failed to create draft quotation from BOQ.") };
  }

  await supabase.from("quotation_items").insert(
    lines.map((l) => ({
      quotation_id: quote.id,
      variant_id: l.matched_variant_id,
      custom_item_name: `${l.section_type} ${l.material_grade ?? ""} ${l.dimensions_text ?? ""}`.trim(),
      quantity: l.quantity,
      unit: (["piece", "kg", "meter", "bundle", "tonne"].includes(l.unit) ? l.unit : "piece") as
        | "piece"
        | "kg"
        | "meter"
        | "bundle"
        | "tonne",
      unit_price: 0,
      tax_rate: 18,
      total_price: 0,
    }))
  );

  await supabase
    .from("boq_uploads")
    .update({
      status: "converted",
      converted_quotation_id: quote.id,
      updated_at: new Date().toISOString(),
    })
    .eq("id", input.boqUploadId);

  await recordAuditLog(supabase, {
    actorId: auth.session?.userId ?? null,
    action: "boq.converted_to_draft_quotation",
    resource: "boq_uploads",
    entityId: input.boqUploadId,
    metadata: { quotation_id: quote.id, quotation_number: quote.quotation_number },
  });

  revalidatePath("/admin/boq");
  revalidatePath("/admin/quotations");
  return { success: true, quotationId: quote.id, quotationNumber: quote.quotation_number };
}

/**
 * Strictly READ-ONLY intelligent reorder recommendations. Never mutates stock or creates POs.
 */
export async function getReorderRecommendations(): Promise<{
  advisoryNotice: string;
  configured: boolean;
  recommendations: Array<
    Omit<ReturnType<typeof computeReorderRecommendations>[number], "estimatedOrderValuePaise"> & {
      estimatedOrderValue: string | null;
    }
  >;
}> {
  await requireStaffAccess((role) => hasPermission(role, "canAccessInventory"));
  const notice =
    "Advisory Only: AI/statistical reorder recommendations NEVER auto-create Purchase Orders or mutate stock. Human review & PO approval required.";

  if (!isSupabaseConfigured()) {
    return { advisoryNotice: notice, configured: false, recommendations: [] };
  }

  const supabase = await createServerSupabaseClient();
  const thirtyDaysAgo = new Date(Date.now() - 30 * 86_400_000).toISOString();

  const [{ data: variants }, { data: products }, { data: balances }, { data: movements }, { data: settings }] =
    await Promise.all([
      supabase
        .from("product_variants")
        .select("id, product_id, sku, variant_name, primary_unit, min_reorder_level, purchase_cost")
        .eq("is_active", true)
        .limit(200),
      supabase.from("products").select("id, name"),
      supabase.from("v_inventory_stock_balances").select("variant_id, current_stock"),
      supabase
        .from("stock_movements")
        .select("variant_id, quantity, movement_type, created_at")
        .gte("created_at", thirtyDaysAgo)
        .eq("movement_type", "sales_deduction")
        .limit(2000),
      supabase.from("business_settings").select("default_lead_time_days").limit(1).maybeSingle(),
    ]);

  const productNameMap = new Map<string, string>();
  for (const p of products || []) productNameMap.set(p.id, p.name);

  // Sum stock across ALL warehouse locations per variant_id
  const stockByVariant = new Map<string, number>();
  for (const b of balances || []) {
    stockByVariant.set(
      b.variant_id,
      (stockByVariant.get(b.variant_id) ?? 0) + Number(b.current_stock || 0)
    );
  }

  const leadTimeDays = Number(settings?.default_lead_time_days ?? 7);
  const dailyByVariant = new Map<string, number[]>();

  for (const m of movements || []) {
    const vid = m.variant_id;
    const qty = Math.abs(Number(m.quantity || 0));
    const arr = dailyByVariant.get(vid) ?? new Array(30).fill(0);
    const daysAgo = Math.min(
      29,
      Math.max(0, Math.floor((Date.now() - new Date(m.created_at).getTime()) / 86_400_000))
    );
    arr[daysAgo] += qty;
    dailyByVariant.set(vid, arr);
  }

  const inputs: ReorderInputVariant[] = (variants || []).map((v) => ({
    variantId: v.id,
    sku: v.sku,
    productName: productNameMap.get(v.product_id) ?? "Steel Item",
    variantName: v.variant_name,
    currentStock: stockByVariant.get(v.id) ?? 0,
    reorderThreshold: Number(v.min_reorder_level ?? 10),
    unit: v.primary_unit,
    dailyOutwardHistory: dailyByVariant.get(v.id) ?? new Array(30).fill(0),
    leadTimeDays,
    unitPurchaseCost: v.purchase_cost ? Number(v.purchase_cost) : undefined,
  }));

  const recs = computeReorderRecommendations(inputs);
  return {
    advisoryNotice: notice,
    configured: true,
    recommendations: recs.map(({ estimatedOrderValuePaise, ...rest }) => ({
      ...rest,
      estimatedOrderValue: estimatedOrderValuePaise !== null ? formatPaise(estimatedOrderValuePaise) : null,
    })),
  };
}

/**
 * Strictly READ-ONLY profitability & landed cost intelligence (exact BigInt math).
 */
export async function getAdvancedBusinessAnalytics(): Promise<{
  configured: boolean;
  totalRevenue: string;
  totalCost: string;
  totalGrossProfit: string;
  overallMarginPercent: number;
  receivablesAging: {
    current: string;
    days1To30: string;
    days31To60: string;
    days60Plus: string;
    totalOutstanding: string;
  };
  topProfitableItems: Array<{ label: string; revenue: string; grossProfit: string; marginPercent: number; status: string }>;
  lowMarginAlerts: Array<{ label: string; revenue: string; grossProfit: string; marginPercent: number; status: string }>;
  counts: {
    activeBatches: number;
    pendingApprovals: number;
    dispatchesInTransit: number;
    awaitingBoqVerification: number;
  };
}> {
  await requireStaffAccess(
    (role) => hasPermission(role, "canAccessInvoicing") || hasPermission(role, "canAccessInventory")
  );

  const empty = {
    configured: false,
    totalRevenue: "0.00",
    totalCost: "0.00",
    totalGrossProfit: "0.00",
    overallMarginPercent: 0,
    receivablesAging: { current: "0.00", days1To30: "0.00", days31To60: "0.00", days60Plus: "0.00", totalOutstanding: "0.00" },
    topProfitableItems: [],
    lowMarginAlerts: [],
    counts: { activeBatches: 0, pendingApprovals: 0, dispatchesInTransit: 0, awaitingBoqVerification: 0 },
  };

  if (!isSupabaseConfigured()) return empty;

  const supabase = await createServerSupabaseClient();
  const [invRes, invItemsRes, poItemsRes, batchRes, apprRes, dispRes, boqRes, settRes] = await Promise.all([
    supabase.from("invoices").select("due_date, balance_amount, status").limit(1000),
    supabase.from("invoice_items").select("variant_id, description, quantity, total_price").limit(1000),
    supabase.from("purchase_items").select("variant_id, received_qty, unit_price").limit(1000),
    supabase.from("steel_batches").select("id", { count: "exact", head: true }).eq("status", "approved"),
    supabase.from("approval_requests").select("id", { count: "exact", head: true }).eq("status", "pending"),
    supabase.from("dispatches").select("id", { count: "exact", head: true }).in("status", ["dispatched", "in_transit"]),
    supabase.from("boq_uploads").select("id", { count: "exact", head: true }).eq("status", "awaiting_verification"),
    supabase.from("business_settings").select("min_margin_percent").limit(1).maybeSingle(),
  ]);

  const minMargin = Number(settRes.data?.min_margin_percent ?? 8);
  const aging = computeReceivablesAging(
    (invRes.data || []).map((r) => ({
      dueDate: r.due_date || null,
      balanceDue: Number(r.balance_amount || 0),
      status: r.status || "draft",
    }))
  );

  // Build weighted-average purchase cost map per variant using actual received_qty
  const lotsByVariant = new Map<string, Array<{ variantId: string; quantity: number; materialUnitPrice: number }>>();
  for (const row of poItemsRes.data || []) {
    if (!row.variant_id) continue;
    const receivedQty = Number(row.received_qty || 0);
    if (receivedQty <= 0) continue;
    const vid = row.variant_id;
    const list = lotsByVariant.get(vid) ?? [];
    list.push({ variantId: vid, quantity: receivedQty, materialUnitPrice: Number(row.unit_price || 0) });
    lotsByVariant.set(vid, list);
  }

  // invoice_items.total_price stores pre-tax line subtotal (qty * effective unit price) per billing.ts
  const profitLines = (invItemsRes.data || []).map((row, idx) => {
    const vid = row.variant_id || "";
    const lots = lotsByVariant.get(vid) ?? [];
    const avgCost = lots.length ? calculateWeightedAverageLandedCostPaise(lots) : 0n;
    return {
      key: vid || `item-${idx}`,
      label: row.description || "Steel Line Item",
      quantity: Number(row.quantity || 0),
      revenueSubtotal: Number(row.total_price || 0),
      landedUnitCostPaise: avgCost,
    };
  });

  const profit = analyzeProfitability(profitLines, minMargin);

  return {
    configured: true,
    totalRevenue: formatPaise(profit.totalRevenuePaise),
    totalCost: formatPaise(profit.totalCostPaise),
    totalGrossProfit: formatPaise(profit.totalGrossProfitPaise),
    overallMarginPercent: profit.overallMarginPercent,
    receivablesAging: {
      current: formatPaise(aging.currentPaise),
      days1To30: formatPaise(aging.days1To30Paise),
      days31To60: formatPaise(aging.days31To60Paise),
      days60Plus: formatPaise(aging.days60PlusPaise),
      totalOutstanding: formatPaise(aging.totalOutstandingPaise),
    },
    topProfitableItems: profit.rows.slice(0, 8).map((r) => ({
      label: r.label,
      revenue: formatPaise(r.revenuePaise),
      grossProfit: formatPaise(r.grossProfitPaise),
      marginPercent: r.marginPercent,
      status: r.status,
    })),
    lowMarginAlerts: profit.lowMarginAlerts.slice(0, 8).map((r) => ({
      label: r.label,
      revenue: formatPaise(r.revenuePaise),
      grossProfit: formatPaise(r.grossProfitPaise),
      marginPercent: r.marginPercent,
      status: r.status,
    })),
    counts: {
      activeBatches: batchRes.count ?? 0,
      pendingApprovals: apprRes.count ?? 0,
      dispatchesInTransit: dispRes.count ?? 0,
      awaitingBoqVerification: boqRes.count ?? 0,
    },
  };
}

export async function saveWeightCalculation(input: {
  title: string;
  materialGrade: string;
  densityKgPerM3: number;
  lines: unknown[];
  totalTheoreticalWeightKg: number;
  totalSurfaceAreaM2: number;
  estimatedWastagePercent: number;
  estimatedSteelCost?: number | null;
}): Promise<{ success: boolean; id?: string; error?: string }> {
  const auth = await authorizeStaffAction(
    (role) => Boolean(role) && role !== "auditor",
    "Auditors have read-only access."
  );
  if (!auth.ok) return { success: false, error: auth.error };
  if (!auth.isConfigured) return { success: false, error: "Database is not configured." };
  if (!input.title.trim()) return { success: false, error: "Estimate title is required." };

  const supabase = await createServerSupabaseClient();
  const { data, error } = await supabase
    .from("weight_calculations")
    .insert({
      title: input.title.trim().slice(0, 140),
      material_grade: input.materialGrade.slice(0, 60),
      density_kg_per_m3: input.densityKgPerM3,
      lines_json: input.lines as Json,
      total_theoretical_weight_kg: input.totalTheoreticalWeightKg,
      total_surface_area_m2: input.totalSurfaceAreaM2,
      estimated_wastage_percent: input.estimatedWastagePercent,
      estimated_steel_cost: input.estimatedSteelCost ?? null,
      created_by: auth.session?.userId ?? null,
    })
    .select("id")
    .single();

  if (error || !data) return { success: false, error: toUserMessage(error, "Failed to save weight calculation.") };
  return { success: true, id: data.id };
}

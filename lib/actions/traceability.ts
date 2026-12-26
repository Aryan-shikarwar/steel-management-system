"use server";

import { revalidatePath } from "next/cache";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { authorizeStaffAction, requireStaffAccess } from "@/lib/auth/guards";
import { canCreateStockMovement, hasPermission } from "@/lib/auth/permissions";
import { toUserMessage } from "@/lib/errors";
import { recordAuditLog } from "@/lib/security/audit";
import {
  isValidUuid,
  parseFiniteNonNegativeNumber,
  parseFinitePositiveNumber,
  sanitizePostgrestSearch,
} from "@/lib/validations/schemas";
import { parseSteelScanCode } from "@/lib/inventory/barcode";
import { getWarehouseStockForVariant } from "@/lib/inventory/allocation";

export interface SteelBatchRecord {
  id: string;
  batch_code: string;
  heat_number: string;
  barcode_value: string | null;
  variant_id: string;
  location_id: string;
  bin_id: string | null;
  supplier_id: string | null;
  purchase_id: string | null;
  mill_name: string;
  material_grade: string;
  received_date: string;
  initial_weight_kg: number;
  remaining_weight_kg: number;
  theoretical_weight_kg: number | null;
  actual_weight_kg: number | null;
  quantity_pieces: number | null;
  status: "quarantined" | "approved" | "hold" | "depleted";
  notes: string | null;
  created_at: string;
  variant_sku?: string;
  product_name?: string;
  location_name?: string;
}

export interface MillTestCertificateRecord {
  id: string;
  certificate_number: string;
  heat_number: string;
  batch_id: string | null;
  supplier_id: string | null;
  mill_name: string;
  standard_spec: string;
  issue_date: string;
  file_path: string | null;
  file_sha256: string | null;
  chemical_summary: Record<string, string>;
  mechanical_summary: Record<string, string>;
  verification_status: "pending" | "verified" | "rejected";
  verified_by: string | null;
  verified_at: string | null;
  verification_notes: string | null;
  created_at: string;
}

function isSafeStoragePath(path: string | undefined): boolean {
  if (!path) return true;
  if (path.includes("..") || path.includes("\\")) return false;
  if (/^https:\/\//i.test(path)) return true;
  return /^[a-zA-Z0-9/_.\-]+$/.test(path);
}

export async function getSteelBatches(search?: string): Promise<SteelBatchRecord[]> {
  await requireStaffAccess((role) => hasPermission(role, "canAccessInventory"));
  if (!isSupabaseConfigured()) return [];

  const supabase = await createServerSupabaseClient();
  let query = supabase
    .from("steel_batches")
    .select(
      "id, batch_code, heat_number, barcode_value, variant_id, location_id, bin_id, supplier_id, purchase_id, mill_name, material_grade, received_date, initial_weight_kg, remaining_weight_kg, theoretical_weight_kg, actual_weight_kg, quantity_pieces, status, notes, created_at"
    )
    .order("created_at", { ascending: false })
    .limit(100);

  if (search && search.trim()) {
    const safe = sanitizePostgrestSearch(search);
    if (safe) {
      query = query.or(`heat_number.ilike.%${safe}%,batch_code.ilike.%${safe}%,mill_name.ilike.%${safe}%`);
    }
  }

  const { data, error } = await query;
  if (error || !data) {
    if (error) console.error("getSteelBatches error:", error);
    return [];
  }

  const variantIds = Array.from(new Set(data.map((r) => r.variant_id)));
  const locationIds = Array.from(new Set(data.map((r) => r.location_id)));

  const [{ data: variants }, { data: locations }] = await Promise.all([
    variantIds.length
      ? supabase.from("product_variants").select("id, product_id, sku").in("id", variantIds)
      : Promise.resolve({ data: [] as Array<{ id: string; product_id: string; sku: string }> }),
    locationIds.length
      ? supabase.from("stock_locations").select("id, name").in("id", locationIds)
      : Promise.resolve({ data: [] as Array<{ id: string; name: string }> }),
  ]);

  const productIds = Array.from(new Set((variants || []).map((v) => v.product_id)));
  const { data: products } = productIds.length
    ? await supabase.from("products").select("id, name").in("id", productIds)
    : { data: [] as Array<{ id: string; name: string }> };

  const productNameMap = new Map<string, string>();
  for (const p of products || []) productNameMap.set(p.id, p.name);

  const variantMap = new Map<string, { sku: string; productName?: string }>();
  for (const v of variants || []) {
    variantMap.set(v.id, { sku: v.sku, productName: productNameMap.get(v.product_id) });
  }

  const locationMap = new Map<string, string>();
  for (const l of locations || []) locationMap.set(l.id, l.name);

  return data.map((r) => {
    const vInfo = variantMap.get(r.variant_id);
    return {
      id: r.id,
      batch_code: r.batch_code,
      heat_number: r.heat_number,
      barcode_value: r.barcode_value,
      variant_id: r.variant_id,
      location_id: r.location_id,
      bin_id: r.bin_id,
      supplier_id: r.supplier_id,
      purchase_id: r.purchase_id,
      mill_name: r.mill_name,
      material_grade: r.material_grade,
      received_date: r.received_date,
      initial_weight_kg: Number(r.initial_weight_kg || 0),
      remaining_weight_kg: Number(r.remaining_weight_kg || 0),
      theoretical_weight_kg: r.theoretical_weight_kg !== null ? Number(r.theoretical_weight_kg) : null,
      actual_weight_kg: r.actual_weight_kg !== null ? Number(r.actual_weight_kg) : null,
      quantity_pieces: r.quantity_pieces !== null ? Number(r.quantity_pieces) : null,
      status: r.status,
      notes: r.notes,
      created_at: r.created_at,
      variant_sku: vInfo?.sku,
      product_name: vInfo?.productName,
      location_name: locationMap.get(r.location_id),
    };
  });
}

export async function createSteelBatch(input: {
  batchCode: string;
  heatNumber: string;
  variantId: string;
  locationId: string;
  binId?: string | null;
  supplierId?: string | null;
  millName: string;
  materialGrade: string;
  receivedDate?: string;
  initialWeightKg: number;
  theoreticalWeightKg?: number | null;
  actualWeightKg?: number | null;
  quantityPieces?: number | null;
  notes?: string;
}): Promise<{ success: boolean; data?: { id: string; batchCode: string }; error?: string }> {
  const auth = await authorizeStaffAction(
    canCreateStockMovement,
    "You do not have permission to register heat/batch records."
  );
  if (!auth.ok) return { success: false, error: auth.error };
  if (!auth.isConfigured) return { success: false, error: "Database is not configured." };

  const batchCode = input.batchCode.trim().toUpperCase();
  const heatNumber = input.heatNumber.trim().toUpperCase();
  if (!batchCode || batchCode.length > 64) return { success: false, error: "Batch code is required (max 64 chars)." };
  if (!heatNumber || heatNumber.length > 64) return { success: false, error: "Heat number is required (max 64 chars)." };
  if (!isValidUuid(input.variantId)) return { success: false, error: "Valid product variant is required." };
  if (!isValidUuid(input.locationId)) return { success: false, error: "Valid warehouse location is required." };
  if (!input.millName.trim() || !input.materialGrade.trim()) {
    return { success: false, error: "Mill name and material grade are required." };
  }

  const weightKg = parseFinitePositiveNumber(input.initialWeightKg);
  if (weightKg === null) {
    return { success: false, error: "Initial weight (kg) must be a strictly positive number." };
  }
  if (
    input.actualWeightKg !== undefined &&
    input.actualWeightKg !== null &&
    parseFiniteNonNegativeNumber(input.actualWeightKg) === null
  ) {
    return { success: false, error: "Actual weight (kg) must be a non-negative number." };
  }
  if (
    input.theoreticalWeightKg !== undefined &&
    input.theoreticalWeightKg !== null &&
    parseFiniteNonNegativeNumber(input.theoreticalWeightKg) === null
  ) {
    return { success: false, error: "Theoretical weight (kg) must be a non-negative number." };
  }

  const supabase = await createServerSupabaseClient();
  const { data, error } = await supabase
    .from("steel_batches")
    .insert({
      batch_code: batchCode,
      heat_number: heatNumber,
      barcode_value: `SC-B-${batchCode}`.slice(0, 48),
      variant_id: input.variantId,
      location_id: input.locationId,
      bin_id: input.binId && isValidUuid(input.binId) ? input.binId : null,
      supplier_id: input.supplierId && isValidUuid(input.supplierId) ? input.supplierId : null,
      mill_name: input.millName.trim().slice(0, 120),
      material_grade: input.materialGrade.trim().slice(0, 80),
      received_date: input.receivedDate?.slice(0, 10) || new Date().toISOString().slice(0, 10),
      initial_weight_kg: weightKg,
      remaining_weight_kg: weightKg,
      theoretical_weight_kg: input.theoreticalWeightKg ?? null,
      actual_weight_kg: input.actualWeightKg ?? null,
      quantity_pieces: input.quantityPieces ?? null,
      status: "approved",
      notes: input.notes?.trim().slice(0, 500) || null,
      created_by: auth.session?.userId ?? null,
    })
    .select("id, batch_code")
    .single();

  if (error || !data) {
    return { success: false, error: toUserMessage(error, "Failed to register steel batch.") };
  }

  await recordAuditLog(supabase, {
    actorId: auth.session?.userId ?? null,
    action: "steel_batch.created",
    resource: "steel_batches",
    entityId: data.id,
    metadata: { batch_code: batchCode, heat_number: heatNumber, weight_kg: weightKg },
  });

  revalidatePath("/admin/traceability");
  return { success: true, data: { id: data.id, batchCode: data.batch_code } };
}

export async function traceHeatNumber(heatNumber: string): Promise<{
  heatNumber: string;
  batches: SteelBatchRecord[];
  certificates: MillTestCertificateRecord[];
  movements: Array<{
    id: string;
    movement_type: string;
    quantity: number;
    reference_doc_type: string;
    reference_doc_id: string | null;
    created_at: string;
  }>;
}> {
  await requireStaffAccess((role) => hasPermission(role, "canAccessInventory"));
  const safe = heatNumber.trim().toUpperCase();
  if (!safe || !isSupabaseConfigured()) {
    return { heatNumber: safe, batches: [], certificates: [], movements: [] };
  }

  const batches = await getSteelBatches(safe);
  const exactBatches = batches.filter((b) => b.heat_number.toUpperCase() === safe);
  const batchIds = exactBatches.map((b) => b.id);

  const supabase = await createServerSupabaseClient();
  const [{ data: certs }, movRes] = await Promise.all([
    supabase
      .from("mill_test_certificates")
      .select("*")
      .ilike("heat_number", sanitizePostgrestSearch(safe))
      .order("issue_date", { ascending: false }),
    batchIds.length > 0
      ? supabase
          .from("stock_movements")
          .select("id, movement_type, quantity, reference_doc_type, reference_doc_id, created_at")
          .in("batch_id", batchIds)
          .order("created_at", { ascending: false })
          .limit(50)
      : Promise.resolve({
          data: [] as Array<{
            id: string;
            movement_type: string;
            quantity: number;
            reference_doc_type: string;
            reference_doc_id: string | null;
            created_at: string;
          }>,
        }),
  ]);

  return {
    heatNumber: safe,
    batches: exactBatches,
    certificates: (certs || []) as MillTestCertificateRecord[],
    movements: (movRes.data || []).map((m) => ({
      id: m.id,
      movement_type: m.movement_type,
      quantity: Number(m.quantity || 0),
      reference_doc_type: m.reference_doc_type,
      reference_doc_id: m.reference_doc_id,
      created_at: m.created_at,
    })),
  };
}

export async function getMillTestCertificates(): Promise<MillTestCertificateRecord[]> {
  await requireStaffAccess((role) => hasPermission(role, "canAccessInventory"));
  if (!isSupabaseConfigured()) return [];
  const supabase = await createServerSupabaseClient();
  const { data, error } = await supabase
    .from("mill_test_certificates")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(100);
  if (error) {
    console.error("getMillTestCertificates error:", error);
    return [];
  }
  return (data || []) as MillTestCertificateRecord[];
}

export async function createMillTestCertificate(input: {
  certificateNumber: string;
  heatNumber: string;
  batchId?: string | null;
  supplierId?: string | null;
  millName: string;
  standardSpec: string;
  issueDate: string;
  filePath?: string;
  chemicalSummary?: Record<string, string>;
  mechanicalSummary?: Record<string, string>;
}): Promise<{ success: boolean; id?: string; error?: string }> {
  const auth = await authorizeStaffAction(
    (role) => hasPermission(role, "canRecordStockMovement"),
    "Insufficient permission to register Mill Test Certificates."
  );
  if (!auth.ok) return { success: false, error: auth.error };
  if (!auth.isConfigured) return { success: false, error: "Database is not configured." };

  const certNo = input.certificateNumber.trim().toUpperCase();
  const heatNo = input.heatNumber.trim().toUpperCase();
  if (!certNo || !heatNo || !input.millName.trim() || !input.standardSpec.trim()) {
    return { success: false, error: "Certificate #, heat #, mill name, and standard spec are required." };
  }
  if (!isSafeStoragePath(input.filePath)) {
    return { success: false, error: "Invalid MTC file path or URL (must be a safe storage path or https:// URL)." };
  }

  const supabase = await createServerSupabaseClient();
  const { data, error } = await supabase
    .from("mill_test_certificates")
    .insert({
      certificate_number: certNo.slice(0, 80),
      heat_number: heatNo.slice(0, 64),
      batch_id: input.batchId && isValidUuid(input.batchId) ? input.batchId : null,
      supplier_id: input.supplierId && isValidUuid(input.supplierId) ? input.supplierId : null,
      mill_name: input.millName.trim().slice(0, 120),
      standard_spec: input.standardSpec.trim().slice(0, 100),
      issue_date: input.issueDate.slice(0, 10),
      file_path: input.filePath?.trim() || null,
      chemical_summary: input.chemicalSummary ?? {},
      mechanical_summary: input.mechanicalSummary ?? {},
      verification_status: "pending",
      created_by: auth.session?.userId ?? null,
    })
    .select("id")
    .single();

  if (error || !data) {
    return { success: false, error: toUserMessage(error, "Failed to save Mill Test Certificate.") };
  }

  await recordAuditLog(supabase, {
    actorId: auth.session?.userId ?? null,
    action: "mtc.created",
    resource: "mill_test_certificates",
    entityId: data.id,
    metadata: { certificate_number: certNo, heat_number: heatNo },
  });

  revalidatePath("/admin/traceability");
  return { success: true, id: data.id };
}

export async function verifyMillTestCertificate(input: {
  id: string;
  decision: "verified" | "rejected";
  notes?: string;
}): Promise<{ success: boolean; error?: string }> {
  const auth = await authorizeStaffAction(
    (role) => hasPermission(role, "canApproveLargeStockAdjustment"),
    "Only Inventory Managers, Managers, Owners, or Super Admins may verify MTCs."
  );
  if (!auth.ok) return { success: false, error: auth.error };
  if (!auth.isConfigured) return { success: false, error: "Database is not configured." };
  if (!isValidUuid(input.id)) return { success: false, error: "Invalid MTC ID." };

  const supabase = await createServerSupabaseClient();
  const { error } = await supabase
    .from("mill_test_certificates")
    .update({
      verification_status: input.decision,
      verified_by: auth.session?.userId ?? null,
      verified_at: new Date().toISOString(),
      verification_notes: input.notes?.trim().slice(0, 500) || null,
      updated_at: new Date().toISOString(),
    })
    .eq("id", input.id);

  if (error) return { success: false, error: toUserMessage(error, "Failed to update MTC verification.") };

  await recordAuditLog(supabase, {
    actorId: auth.session?.userId ?? null,
    action: `mtc.${input.decision}`,
    resource: "mill_test_certificates",
    entityId: input.id,
    metadata: { notes: input.notes || "" },
  });

  revalidatePath("/admin/traceability");
  return { success: true };
}

export async function lookupInventoryByScanCode(rawInput: string): Promise<{
  success: boolean;
  parsed?: ReturnType<typeof parseSteelScanCode>;
  variant?: { id: string; sku: string; variant_name: string; product_name: string; unit: string; current_stock: number } | null;
  batches?: SteelBatchRecord[];
  warehouseStock?: Array<{ locationName: string; locationCode: string; availableStock: number; unit: string }>;
  error?: string;
}> {
  await requireStaffAccess((role) => hasPermission(role, "canAccessInventory"));
  let parsed: ReturnType<typeof parseSteelScanCode>;
  try {
    parsed = parseSteelScanCode(rawInput);
  } catch (err) {
    return { success: false, error: toUserMessage(err, "Invalid scan code.") };
  }

  if (!isSupabaseConfigured()) {
    return { success: true, parsed, variant: null, batches: [], warehouseStock: [] };
  }

  const supabase = await createServerSupabaseClient();
  const code = parsed.sku || parsed.raw;
  const safe = sanitizePostgrestSearch(code);

  const [{ data: variants }, batches] = await Promise.all([
    supabase
      .from("product_variants")
      .select("id, product_id, sku, variant_name, primary_unit")
      .or(`sku.ilike.${safe},barcode_value.ilike.${safe}`)
      .limit(1),
    getSteelBatches(parsed.heatNumber || parsed.batchCode || code),
  ]);

  const vRow = variants && variants[0];
  let productName = "Steel Product";
  let currentStock = 0;
  let warehouseStock: Array<{ locationName: string; locationCode: string; availableStock: number; unit: string }> = [];
  if (vRow?.id) {
    const [{ data: prod }, details] = await Promise.all([
      supabase.from("products").select("name").eq("id", vRow.product_id).maybeSingle(),
      getWarehouseStockForVariant(vRow.id),
    ]);
    if (prod?.name) productName = prod.name;
    currentStock = details.reduce((sum, d) => sum + Number(d.physicalStock || 0), 0);
    warehouseStock = details.map((d) => ({
      locationName: d.locationName,
      locationCode: d.locationCode,
      availableStock: d.availableStock,
      unit: d.unit,
    }));
  }

  return {
    success: true,
    parsed,
    variant: vRow
      ? {
          id: vRow.id,
          sku: vRow.sku,
          variant_name: vRow.variant_name,
          product_name: productName,
          unit: vRow.primary_unit,
          current_stock: currentStock,
        }
      : null,
    batches: batches.slice(0, 10),
    warehouseStock,
  };
}

/**
 * Multi-warehouse allocation planner (read-only advisory split — never mutates stock).
 */
export async function planMultiWarehouseAllocation(input: {
  variantId: string;
  requestedQuantity: number;
  strategy?: "single_warehouse_first" | "largest_stock_first";
}): Promise<{
  success: boolean;
  canFulfill: boolean;
  shortage: number;
  splits: Array<{ locationId: string; locationCode: string; locationName: string; allocatedQty: number; availableStock: number }>;
  error?: string;
}> {
  await requireStaffAccess((role) => hasPermission(role, "canAccessInventory"));
  if (!isValidUuid(input.variantId)) {
    return { success: false, canFulfill: false, shortage: 0, splits: [], error: "Invalid variant ID." };
  }
  const qty = Number(input.requestedQuantity);
  if (!Number.isFinite(qty) || qty <= 0) {
    return { success: false, canFulfill: false, shortage: 0, splits: [], error: "Quantity must be positive." };
  }

  const stock = await getWarehouseStockForVariant(input.variantId);
  const available = stock
    .filter((s) => s.availableStock > 0)
    .sort((a, b) => b.availableStock - a.availableStock);

  const strategy = input.strategy ?? "single_warehouse_first";
  if (strategy === "single_warehouse_first") {
    const single = available.find((s) => s.availableStock >= qty);
    if (single) {
      return {
        success: true,
        canFulfill: true,
        shortage: 0,
        splits: [{
          locationId: single.locationId,
          locationCode: single.locationCode,
          locationName: single.locationName,
          allocatedQty: qty,
          availableStock: single.availableStock,
        }],
      };
    }
  }

  let remaining = qty;
  const splits: Array<{ locationId: string; locationCode: string; locationName: string; allocatedQty: number; availableStock: number }> = [];
  for (const loc of available) {
    if (remaining <= 0) break;
    const take = Math.min(loc.availableStock, remaining);
    splits.push({
      locationId: loc.locationId,
      locationCode: loc.locationCode,
      locationName: loc.locationName,
      allocatedQty: Math.round(take * 1000) / 1000,
      availableStock: loc.availableStock,
    });
    remaining = Math.round((remaining - take) * 1000) / 1000;
  }

  return {
    success: true,
    canFulfill: remaining <= 0,
    shortage: Math.max(0, remaining),
    splits,
  };
}

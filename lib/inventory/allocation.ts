import { createServerSupabaseClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { requireStaffAccess } from "@/lib/auth/guards";
import { canCancelInvoice, canManageBilling, hasPermission } from "@/lib/auth/permissions";
import {
  BASELINE_PRODUCTS,
  BASELINE_LOCATIONS,
  BASELINE_MOVEMENTS,
} from "@/lib/data/inventory-baseline";

/**
 * Runtime server-only boundary — prevents accidental inclusion or execution
 * in browser bundles without adding an external dependency.
 */
function assertServerOnly(): void {
  if (typeof window !== "undefined") {
    throw new Error(
      "CRITICAL SECURITY VIOLATION: lib/inventory/allocation.ts is server-only and cannot run in the browser."
    );
  }
}
assertServerOnly();

// -----------------------------------------------------------------------------
// TYPES & DATA CONTRACTS
// -----------------------------------------------------------------------------

export interface WarehouseStockDetail {
  locationId: string;
  locationCode: string;
  locationName: string;
  physicalStock: number;
  reservedStock: number;
  availableStock: number;
  unit: string;
}

export interface LineItemAllocationSplit {
  locationId: string;
  locationCode: string;
  locationName: string;
  quantity: number;
}

export interface LineItemAllocationResult {
  variantId: string;
  sku: string;
  productName: string;
  variantName: string;
  requestedQuantity: number;
  unit: string;
  totalAvailableQuantity: number;
  isFulfilled: boolean;
  shortage: number;
  allocations: LineItemAllocationSplit[];
  error?: string;
  isManualOverride?: boolean;
}

export interface MultiWarehouseAllocationResponse {
  success: boolean;
  canFulfillAll: boolean;
  results: LineItemAllocationResult[];
  errorSummary?: string;
}

export interface AllocationItemRequest {
  variantId: string;
  quantity: number;
  unit?: string;
  manualAllocations?: Array<{
    locationId: string;
    quantity: number;
  }>;
}

// -----------------------------------------------------------------------------
// 1. QUERY AVAILABLE STOCK PER WAREHOUSE
// -----------------------------------------------------------------------------

/**
 * Retrieves physical, reserved, and available stock across all active warehouses for a variant.
 * Respects real-time PostgreSQL ledger balances and active draft reservations.
 */
export async function getWarehouseStockForVariant(
  variantId: string
): Promise<WarehouseStockDetail[]> {
  assertServerOnly();
  const configured = isSupabaseConfigured();

  if (!configured) {
    // Fallback baseline calculation
    const details: WarehouseStockDetail[] = [];
    const variant = BASELINE_PRODUCTS.flatMap((p) => p.variants).find(
      (v) => v.id === variantId
    );
    const unit = variant?.primary_unit || "piece";

    for (const loc of BASELINE_LOCATIONS) {
      // Calculate physical from baseline movements
      const moves = BASELINE_MOVEMENTS.filter(
        (m) =>
          m.variant_id === variantId &&
          (m.location_id === loc.id || m.location_name === loc.name)
      );
      const physicalStock = moves.reduce((sum, m) => sum + Number(m.quantity || 0), 0);

      // If no specific movement for this warehouse, distribute variant current stock reasonably
      let effectivePhysical = physicalStock;
      if (physicalStock === 0 && variant) {
        if (loc.code === "LAG-YARD-A") {
          effectivePhysical = Math.round(variant.current_stock * 0.6);
        } else if (loc.code === "PEE-WH-C") {
          effectivePhysical = Math.round(variant.current_stock * 0.4);
        } else {
          effectivePhysical = 0;
        }
      }

      details.push({
        locationId: loc.id,
        locationCode: loc.code,
        locationName: loc.name,
        physicalStock: effectivePhysical,
        reservedStock: 0,
        availableStock: effectivePhysical,
        unit,
      });
    }

    return details;
  }

  await requireStaffAccess(
    (role) => hasPermission(role, "canAccessInventory") || hasPermission(role, "canAccessInvoicing"),
    "Unauthorized. Inventory or billing read permission is required to view warehouse stock."
  );

  try {
    const adminSupabase = await createServerSupabaseClient();

    // 1. Fetch active warehouses
    const { data: locations, error: locErr } = await adminSupabase
      .from("stock_locations")
      .select("id, code, name")
      .eq("is_active", true)
      .order("code", { ascending: true });

    if (locErr || !locations) {
      throw locErr || new Error("Failed to load stock locations");
    }

    // 2. Fetch variant primary unit
    const { data: variantData } = await adminSupabase
      .from("product_variants")
      .select("primary_unit")
      .eq("id", variantId)
      .single();

    const unit = variantData?.primary_unit || "piece";

    // 3. Fetch physical stock per warehouse from ledger
    const { data: movements } = await adminSupabase
      .from("stock_movements")
      .select("location_id, quantity")
      .eq("variant_id", variantId);

    const physicalMap: Record<string, number> = {};
    for (const m of movements || []) {
      physicalMap[m.location_id] =
        (physicalMap[m.location_id] || 0) + Number(m.quantity || 0);
    }

    // 4. Fetch active reservations from draft invoices (status = 'reserved')
    const { data: reservations } = await adminSupabase
      .from("invoice_item_allocations")
      .select("location_id, allocated_quantity")
      .eq("variant_id", variantId)
      .eq("status", "reserved");

    const reservedMap: Record<string, number> = {};
    for (const r of reservations || []) {
      reservedMap[r.location_id] =
        (reservedMap[r.location_id] || 0) + Number(r.allocated_quantity || 0);
    }

    return locations.map((loc) => {
      const physical = physicalMap[loc.id] || 0;
      const reserved = reservedMap[loc.id] || 0;
      const available = Math.max(0, physical - reserved);

      return {
        locationId: loc.id,
        locationCode: loc.code,
        locationName: loc.name,
        physicalStock: physical,
        reservedStock: reserved,
        availableStock: available,
        unit,
      };
    });
  } catch (err) {
    console.error("Error loading warehouse stock for variant:", err);
    return [];
  }
}

// -----------------------------------------------------------------------------
// 2. AUTOMATIC ALLOCATION ALGORITHM
// -----------------------------------------------------------------------------

/**
 * Computes deterministic multi-warehouse stock allocation for requested line items.
 *
 * Rules:
 * 1. Evaluate sellable available stock across all active warehouses.
 * 2. Rule 3: Prefer fulfilling 100% of the line item from a single warehouse when practical (minimizes split delivery).
 * 3. Rule 4: If no single warehouse can fulfill, deterministically split across warehouses.
 * 4. Rule 6: Never allocate more than available stock in any warehouse.
 * 5. Rule 7: Total allocated quantity exactly matches requested quantity.
 * 6. Rule 8: If insufficient stock, clearly flag shortage: Required, Available, Shortage.
 * 7. Rule 9: Unit-of-measure configuration is strictly respected.
 */
export async function calculateMultiWarehouseAllocation(
  items: AllocationItemRequest[]
): Promise<MultiWarehouseAllocationResponse> {
  assertServerOnly();
  if (isSupabaseConfigured()) {
    await requireStaffAccess(
      (role) => hasPermission(role, "canAccessInventory") || hasPermission(role, "canAccessInvoicing"),
      "Unauthorized. Inventory or billing permission is required to calculate warehouse allocations."
    );
  }
  const results: LineItemAllocationResult[] = [];
  let canFulfillAll = true;
  const errorMessages: string[] = [];

  for (const item of items) {
    const warehouseStock = await getWarehouseStockForVariant(item.variantId);
    const totalAvailable = warehouseStock.reduce((acc, w) => acc + w.availableStock, 0);

    // Fetch variant details for clear messaging
    let sku = "SKU";
    let productName = "Steel Product";
    let variantName = "Standard Specification";
    let unit = item.unit || "piece";

    if (isSupabaseConfigured()) {
      try {
        const adminSupabase = await createServerSupabaseClient();
        const { data: v } = await adminSupabase
          .from("product_variants")
          .select("sku, variant_name, primary_unit, products(name)")
          .eq("id", item.variantId)
          .single();

        if (v) {
          sku = v.sku;
          variantName = v.variant_name;
          unit = v.primary_unit;
          productName = (v.products as any)?.name || productName;
        }
      } catch {
        // Fallback to defaults
      }
    } else {
      const bProd = BASELINE_PRODUCTS.find((p) =>
        p.variants.some((v) => v.id === item.variantId)
      );
      const bVar = bProd?.variants.find((v) => v.id === item.variantId);
      if (bVar) {
        sku = bVar.sku;
        variantName = bVar.variant_name;
        unit = bVar.primary_unit;
        productName = bProd?.name || productName;
      }
    }

    // -------------------------------------------------------------------------
    // A. MANUAL OVERRIDE VALIDATION
    // -------------------------------------------------------------------------
    if (item.manualAllocations && item.manualAllocations.length > 0) {
      const activeManual = item.manualAllocations.filter((a) => a.quantity > 0);
      const totalManualQty = activeManual.reduce((sum, a) => sum + a.quantity, 0);

      // Check sum equality
      if (Math.abs(totalManualQty - item.quantity) > 0.001) {
        canFulfillAll = false;
        const msg = `Manual allocation quantity mismatch for ${sku}. Total allocated (${totalManualQty}) must equal requested quantity (${item.quantity}).`;
        errorMessages.push(msg);
        results.push({
          variantId: item.variantId,
          sku,
          productName,
          variantName,
          requestedQuantity: item.quantity,
          unit,
          totalAvailableQuantity: totalAvailable,
          isFulfilled: false,
          shortage: Math.max(0, item.quantity - totalManualQty),
          allocations: [],
          error: msg,
          isManualOverride: true,
        });
        continue;
      }

      // Check warehouse availability
      let hasOverAllocated = false;
      const allocations: LineItemAllocationSplit[] = [];

      for (const m of activeManual) {
        const w = warehouseStock.find((ws) => ws.locationId === m.locationId);
        const wAvail = w ? w.availableStock : 0;
        const wName = w ? w.locationName : "Unknown Warehouse";
        const wCode = w ? w.locationCode : "LOC";

        if (m.quantity > wAvail) {
          hasOverAllocated = true;
          const msg = `Manual allocation for ${sku} exceeds stock in ${wName}. Requested: ${m.quantity} ${unit}. Available: ${wAvail} ${unit}.`;
          errorMessages.push(msg);
          break;
        }

        allocations.push({
          locationId: m.locationId,
          locationCode: wCode,
          locationName: wName,
          quantity: m.quantity,
        });
      }

      if (hasOverAllocated) {
        canFulfillAll = false;
        results.push({
          variantId: item.variantId,
          sku,
          productName,
          variantName,
          requestedQuantity: item.quantity,
          unit,
          totalAvailableQuantity: totalAvailable,
          isFulfilled: false,
          shortage: Math.max(0, item.quantity - totalAvailable),
          allocations: [],
          error: `Warehouse capacity exceeded in manual allocation for ${sku}.`,
          isManualOverride: true,
        });
        continue;
      }

      results.push({
        variantId: item.variantId,
        sku,
        productName,
        variantName,
        requestedQuantity: item.quantity,
        unit,
        totalAvailableQuantity: totalAvailable,
        isFulfilled: true,
        shortage: 0,
        allocations,
        isManualOverride: true,
      });
      continue;
    }

    // -------------------------------------------------------------------------
    // B. AUTOMATIC ALLOCATION LOGIC
    // -------------------------------------------------------------------------

    // 1. Insufficient stock check (Rule 8)
    if (totalAvailable < item.quantity) {
      canFulfillAll = false;
      const shortage = item.quantity - totalAvailable;
      const msg = `Insufficient stock for ${sku} (${productName}). Required: ${item.quantity} ${unit}. Available: ${totalAvailable} ${unit}. Shortage: ${shortage} ${unit}.`;
      errorMessages.push(msg);

      results.push({
        variantId: item.variantId,
        sku,
        productName,
        variantName,
        requestedQuantity: item.quantity,
        unit,
        totalAvailableQuantity: totalAvailable,
        isFulfilled: false,
        shortage,
        allocations: [],
        error: msg,
        isManualOverride: false,
      });
      continue;
    }

    // 2. Rule 3: Single Warehouse Full Fulfillment Preference
    // If any single warehouse can fulfill the entire requested quantity, allocate 100% to it
    const singleFulfillers = warehouseStock.filter(
      (w) => w.availableStock >= item.quantity
    );

    if (singleFulfillers.length > 0) {
      // Prioritize central yard (LAG-YARD-A) if it can fulfill, else pick the first one deterministically
      const chosen =
        singleFulfillers.find((w) => w.locationCode === "LAG-YARD-A") ||
        singleFulfillers[0];

      results.push({
        variantId: item.variantId,
        sku,
        productName,
        variantName,
        requestedQuantity: item.quantity,
        unit,
        totalAvailableQuantity: totalAvailable,
        isFulfilled: true,
        shortage: 0,
        allocations: [
          {
            locationId: chosen.locationId,
            locationCode: chosen.locationCode,
            locationName: chosen.locationName,
            quantity: item.quantity,
          },
        ],
        isManualOverride: false,
      });
      continue;
    }

    // 3. Rule 4: Multi-Warehouse Split Allocation
    // Deterministic order: Central Yard A first, then Covered Shed B, then Regional Warehouse C (or by code)
    const sortedWarehouses = [...warehouseStock].sort((a, b) => {
      // Place LAG-YARD-A first if it has available stock
      if (a.locationCode === "LAG-YARD-A" && a.availableStock > 0) return -1;
      if (b.locationCode === "LAG-YARD-A" && b.availableStock > 0) return 1;
      // Then highest available stock first
      if (b.availableStock !== a.availableStock) {
        return b.availableStock - a.availableStock;
      }
      return a.locationCode.localeCompare(b.locationCode);
    });

    let remainingNeeded = item.quantity;
    const splitAllocations: LineItemAllocationSplit[] = [];

    for (const w of sortedWarehouses) {
      if (remainingNeeded <= 0) break;
      if (w.availableStock <= 0) continue;

      const take = Math.min(w.availableStock, remainingNeeded);
      splitAllocations.push({
        locationId: w.locationId,
        locationCode: w.locationCode,
        locationName: w.locationName,
        quantity: take,
      });

      remainingNeeded -= take;
    }

    results.push({
      variantId: item.variantId,
      sku,
      productName,
      variantName,
      requestedQuantity: item.quantity,
      unit,
      totalAvailableQuantity: totalAvailable,
      isFulfilled: true,
      shortage: 0,
      allocations: splitAllocations,
      isManualOverride: false,
    });
  }

  return {
    success: canFulfillAll,
    canFulfillAll,
    results,
    errorSummary: errorMessages.length > 0 ? errorMessages.join(" ") : undefined,
  };
}

// -----------------------------------------------------------------------------
// 3. IDEMPOTENT INVOICE ALLOCATION DEDUCTIONS & RESERVATIONS
// -----------------------------------------------------------------------------

export interface FinalizeAllocationsParams {
  invoiceId: string;
  invoiceNumber: string;
  items: Array<{
    itemId?: string;
    variantId: string;
    quantity: number;
    unit: string;
    allocations: LineItemAllocationSplit[];
  }>;
  creatorId: string;
  status: "draft" | "issued";
}

/**
 * Persists internal warehouse-wise allocations and atomically creates stock deductions.
 * Concurrency & Idempotency:
 * - Draft invoices create 'reserved' allocations without ledger deductions.
 * - Issued invoices create 'dispatched' allocations and record 'sales_deduction' stock movements.
 * - Checks existing movements to prevent double deductions on retried requests.
 */
export async function persistInvoiceStockAllocations(
  params: FinalizeAllocationsParams
): Promise<{ success: boolean; error?: string }> {
  assertServerOnly();
  const configured = isSupabaseConfigured();

  if (!configured) {
    return { success: true };
  }

  await requireStaffAccess(
    canManageBilling,
    "Unauthorized. Billing permission is required to persist stock allocations."
  );

  try {
    const adminSupabase = await createServerSupabaseClient();

    for (const item of params.items) {
      for (const alloc of item.allocations) {
        if (alloc.quantity <= 0) continue;

        let stockMovementId: string | null = null;

        if (params.status === "issued") {
          // Idempotency check: verify if a sales deduction already exists for this invoice, variant & location
          const { data: existingMove } = await adminSupabase
            .from("stock_movements")
            .select("id")
            .eq("reference_doc_type", "invoice")
            .eq("reference_doc_id", params.invoiceId)
            .eq("variant_id", item.variantId)
            .eq("location_id", alloc.locationId)
            .eq("movement_type", "sales_deduction")
            .maybeSingle();

          if (existingMove) {
            stockMovementId = existingMove.id;
          } else {
            // Insert sales deduction movement into physical yard ledger
            const { data: newMove, error: moveErr } = await adminSupabase
              .from("stock_movements")
              .insert({
                variant_id: item.variantId,
                location_id: alloc.locationId,
                movement_type: "sales_deduction",
                quantity: -Math.abs(alloc.quantity),
                unit: item.unit as any,
                reference_doc_type: "invoice",
                reference_doc_id: params.invoiceId,
                reason: `Sales Invoice #${params.invoiceNumber} dispatch (${alloc.locationCode})`,
                recorded_by: params.creatorId,
              })
              .select("id")
              .single();

            if (moveErr) {
              console.error("Stock movement insertion error:", moveErr);
              throw moveErr;
            }
            stockMovementId = newMove.id;
          }
        }

        // Check if allocation record already exists
        const { data: existingAlloc } = await adminSupabase
          .from("invoice_item_allocations")
          .select("id")
          .eq("invoice_id", params.invoiceId)
          .eq("variant_id", item.variantId)
          .eq("location_id", alloc.locationId)
          .maybeSingle();

        const allocStatus = params.status === "issued" ? "dispatched" : "reserved";

        if (existingAlloc) {
          await adminSupabase
            .from("invoice_item_allocations")
            .update({
              allocated_quantity: alloc.quantity,
              status: allocStatus,
              stock_movement_id: stockMovementId,
              updated_at: new Date().toISOString(),
            })
            .eq("id", existingAlloc.id);
        } else {
          await adminSupabase.from("invoice_item_allocations").insert({
            invoice_id: params.invoiceId,
            invoice_item_id: item.itemId || null,
            variant_id: item.variantId,
            location_id: alloc.locationId,
            allocated_quantity: alloc.quantity,
            unit: item.unit as any,
            status: allocStatus,
            stock_movement_id: stockMovementId,
            notes: `Auto-allocated from ${alloc.locationName}`,
          });
        }
      }
    }

    return { success: true };
  } catch (err: any) {
    return {
      success: false,
      error: err?.message || "Failed to persist multi-warehouse allocations",
    };
  }
}

// -----------------------------------------------------------------------------
// 4. INVOICE CANCELLATION & REVERSAL
// -----------------------------------------------------------------------------

/**
 * Handles invoice cancellation:
 * - If draft: releases all active 'reserved' allocations.
 * - If issued: creates compensating inward movements in the ledger ('customer_return' / reversal) and releases allocations.
 */
export async function releaseInvoiceStockAllocations(
  invoiceId: string,
  cancelledBy: string,
  reason: string = "Invoice cancelled"
): Promise<{ success: boolean; error?: string }> {
  assertServerOnly();
  const configured = isSupabaseConfigured();

  if (!configured) {
    return { success: true };
  }

  await requireStaffAccess(
    canCancelInvoice,
    "Unauthorized. Invoice cancellation permission is required to release stock allocations."
  );

  try {
    const adminSupabase = await createServerSupabaseClient();

    // 1. Fetch current invoice status
    const { data: invoice } = await adminSupabase
      .from("invoices")
      .select("id, invoice_number, status")
      .eq("id", invoiceId)
      .single();

    if (!invoice) {
      return { success: false, error: "Invoice not found" };
    }

    // 2. Fetch existing allocations
    const { data: allocations } = await adminSupabase
      .from("invoice_item_allocations")
      .select("*")
      .eq("invoice_id", invoiceId)
      .neq("status", "released");

    if (allocations && allocations.length > 0) {
      for (const alloc of allocations) {
        // If it was already dispatched to customer, reverse the ledger deduction
        if (alloc.status === "dispatched" && alloc.stock_movement_id) {
          await adminSupabase.from("stock_movements").insert({
            variant_id: alloc.variant_id,
            location_id: alloc.location_id,
            movement_type: "customer_return",
            quantity: Math.abs(alloc.allocated_quantity),
            unit: alloc.unit,
            reference_doc_type: "invoice",
            reference_doc_id: invoiceId,
            reason: `Reversal for cancelled invoice #${invoice.invoice_number}: ${reason}`,
            recorded_by: cancelledBy,
          });
        }

        // Set allocation status to released
        await adminSupabase
          .from("invoice_item_allocations")
          .update({
            status: "released",
            notes: `Released due to invoice cancellation: ${reason}`,
            updated_at: new Date().toISOString(),
          })
          .eq("id", alloc.id);
      }
    }

    // 3. Update invoice status to cancelled
    await adminSupabase
      .from("invoices")
      .update({ status: "cancelled" })
      .eq("id", invoiceId);

    // 4. Log audit entry
    await adminSupabase.from("audit_logs").insert({
      user_id: cancelledBy,
      action: "INVOICE_CANCELLED_STOCK_RELEASED",
      entity_type: "invoices",
      entity_id: invoiceId,
      details: {
        invoice_number: invoice.invoice_number,
        released_allocations_count: allocations?.length || 0,
        reason,
      },
    });

    return { success: true };
  } catch (err: any) {
    return {
      success: false,
      error: err?.message || "Failed to release invoice stock allocations",
    };
  }
}

// -----------------------------------------------------------------------------
// 5. INTERNAL DISPATCH VIEW QUERY
// -----------------------------------------------------------------------------

export interface InternalDispatchItem {
  id: string;
  variantId: string;
  sku: string;
  productName: string;
  variantName: string;
  locationId: string;
  locationCode: string;
  locationName: string;
  quantity: number;
  unit: string;
  status: string;
}

/**
 * Retrieves the warehouse-wise internal dispatch details for an invoice.
 * Used exclusively for staff dispatch sheets without cluttering customer-facing bills.
 */
export async function getInvoiceInternalDispatchDetails(
  invoiceId: string
): Promise<InternalDispatchItem[]> {
  assertServerOnly();
  const configured = isSupabaseConfigured();

  if (!configured) {
    return [
      {
        id: "mock-alloc-1",
        variantId: "e0000000-0000-0000-0000-000000000001",
        sku: "SHS-25x25x2.0",
        productName: "MS Square Hollow Section (SHS)",
        variantName: "25 x 25 mm - 2.0mm",
        locationId: "a0000000-0000-0000-0000-000000000001",
        locationCode: "LAG-YARD-A",
        locationName: "Central Steel Yard A",
        quantity: 20,
        unit: "piece",
        status: "dispatched",
      },
      {
        id: "mock-alloc-2",
        variantId: "e0000000-0000-0000-0000-000000000001",
        sku: "SHS-25x25x2.0",
        productName: "MS Square Hollow Section (SHS)",
        variantName: "25 x 25 mm - 2.0mm",
        locationId: "a0000000-0000-0000-0000-000000000003",
        locationCode: "PEE-WH-C",
        locationName: "Regional Warehouse C",
        quantity: 10,
        unit: "piece",
        status: "dispatched",
      },
    ];
  }

  await requireStaffAccess(
    (role) => hasPermission(role, "canAccessInvoicing") || hasPermission(role, "canAccessInventory"),
    "Unauthorized. Billing or inventory read permission is required to view internal dispatch details."
  );

  try {
    const adminSupabase = await createServerSupabaseClient();
    const { data: rows } = await adminSupabase
      .from("invoice_item_allocations")
      .select(`
        id,
        variant_id,
        location_id,
        allocated_quantity,
        unit,
        status,
        product_variants (
          sku,
          variant_name,
          products (name)
        ),
        stock_locations (
          code,
          name
        )
      `)
      .eq("invoice_id", invoiceId);

    if (!rows) return [];

    return rows.map((r: any) => ({
      id: r.id,
      variantId: r.variant_id,
      sku: r.product_variants?.sku || "SKU",
      productName: r.product_variants?.products?.name || "Steel Item",
      variantName: r.product_variants?.variant_name || "Standard",
      locationId: r.location_id,
      locationCode: r.stock_locations?.code || "LOC",
      locationName: r.stock_locations?.name || "Warehouse",
      quantity: Number(r.allocated_quantity),
      unit: r.unit,
      status: r.status,
    }));
  } catch (err) {
    console.error("Error loading internal dispatch details:", err);
    return [];
  }
}


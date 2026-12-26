"use server";

import crypto from "crypto";
import { revalidatePath } from "next/cache";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { authorizeStaffAction, requireStaffAccess } from "@/lib/auth/guards";
import { canCreateStockMovement, hasPermission } from "@/lib/auth/permissions";
import { toUserMessage } from "@/lib/errors";
import { recordAuditLog } from "@/lib/security/audit";
import { isValidPhone, isValidUuid, parseFinitePositiveNumber } from "@/lib/validations/schemas";
import {
  buildNotificationIdempotencyKey,
  checkVehiclePayload,
  DEFAULT_TEMPLATES,
  isValidIndianPlate,
  renderNotificationTemplate,
  type NotificationChannel,
  type NotificationEventType,
} from "@/lib/notifications/templates";

export interface VehicleRecord {
  id: string;
  registration_number: string;
  vehicle_type: string;
  transporter_name: string | null;
  driver_name: string;
  driver_phone: string;
  max_payload_tonnes: number;
  insurance_expiry: string | null;
  fitness_expiry: string | null;
  is_active: boolean;
}

export interface DispatchRecord {
  id: string;
  dispatch_number: string;
  tracking_code: string;
  vehicle_id: string;
  destination_address: string;
  eway_bill_number: string | null;
  total_weight_kg: number;
  delivered_weight_kg: number | null;
  status: string;
  dispatched_at: string | null;
  delivered_at: string | null;
  receiver_name: string | null;
  pod_reference: string | null;
  created_at: string;
  vehicle_plate?: string;
  driver_name?: string;
  customer_name?: string;
}

export interface DispatchEventRecord {
  id: string;
  dispatch_id: string;
  event_type: string;
  location_note: string | null;
  details: string | null;
  occurred_at: string;
}

export interface NotificationQueueRow {
  id: string;
  event_type: NotificationEventType;
  channel: NotificationChannel;
  recipient: string;
  subject: string | null;
  body: string;
  status: "queued" | "sent" | "failed" | "cancelled" | "skipped";
  last_error: string | null;
  created_at: string;
}

export async function getVehicles(): Promise<VehicleRecord[]> {
  await requireStaffAccess((role) => hasPermission(role, "canAccessInventory"));
  if (!isSupabaseConfigured()) return [];
  const supabase = (await createServerSupabaseClient()) as any;
  const { data, error } = await supabase
    .from("vehicles")
    .select("*")
    .order("created_at", { ascending: false });
  if (error) {
    console.error("getVehicles error:", error);
    return [];
  }
  return (data || []) as VehicleRecord[];
}

export async function createVehicle(input: {
  registrationNumber: string;
  vehicleType: "trailer" | "flatbed" | "truck_10w" | "tempo" | "pickup" | "third_party";
  transporterName?: string;
  driverName: string;
  driverPhone: string;
  maxPayloadTonnes: number;
  insuranceExpiry?: string;
  fitnessExpiry?: string;
}): Promise<{ success: boolean; id?: string; error?: string }> {
  const auth = await authorizeStaffAction(
    (role) => hasPermission(role, "canManageSuppliers") || hasPermission(role, "canApproveLargeStockAdjustment"),
    "Insufficient permission to register fleet vehicles."
  );
  if (!auth.ok) return { success: false, error: auth.error };
  if (!auth.isConfigured) return { success: false, error: "Database is not configured." };

  const plate = input.registrationNumber.replace(/[\s-]+/g, "").toUpperCase();
  if (!isValidIndianPlate(plate)) {
    return { success: false, error: "Enter a valid vehicle registration number (e.g., KA01AB1234)." };
  }
  if (!input.driverName.trim() || !isValidPhone(input.driverPhone)) {
    return { success: false, error: "Driver name and valid 10-digit phone number are required." };
  }
  const payloadMt = parseFinitePositiveNumber(input.maxPayloadTonnes);
  if (payloadMt === null) {
    return { success: false, error: "Max payload (MT) must be a strictly positive number." };
  }

  const supabase = (await createServerSupabaseClient()) as any;
  const { data, error } = await supabase
    .from("vehicles")
    .insert({
      registration_number: plate,
      vehicle_type: input.vehicleType,
      transporter_name: input.transporterName?.trim().slice(0, 120) || null,
      driver_name: input.driverName.trim().slice(0, 100),
      driver_phone: input.driverPhone.trim().slice(0, 20),
      max_payload_tonnes: payloadMt,
      insurance_expiry: input.insuranceExpiry?.slice(0, 10) || null,
      fitness_expiry: input.fitnessExpiry?.slice(0, 10) || null,
      is_active: true,
    })
    .select("id")
    .single();

  if (error || !data) return { success: false, error: toUserMessage(error, "Failed to register vehicle.") };

  await recordAuditLog(supabase, {
    actorId: auth.session?.userId ?? null,
    action: "vehicle.created",
    resource: "vehicles",
    entityId: data.id,
    metadata: { registration_number: plate, max_payload_tonnes: payloadMt },
  });

  revalidatePath("/admin/logistics");
  return { success: true, id: data.id };
}

export async function getDispatches(): Promise<DispatchRecord[]> {
  await requireStaffAccess((role) => hasPermission(role, "canAccessInventory") || hasPermission(role, "canAccessInvoicing"));
  if (!isSupabaseConfigured()) return [];
  const supabase = (await createServerSupabaseClient()) as any;
  const { data, error } = await supabase
    .from("dispatches")
    .select("*, vehicles(registration_number, driver_name), customers(name)")
    .order("created_at", { ascending: false })
    .limit(100);
  if (error) {
    console.error("getDispatches error:", error);
    return [];
  }
  return (data || []).map((row: unknown) => {
    const r = row as Record<string, unknown>;
    const v = r.vehicles as { registration_number?: string; driver_name?: string } | null;
    const c = r.customers as { name?: string } | null;
    return {
      id: String(r.id),
      dispatch_number: String(r.dispatch_number),
      tracking_code: String(r.tracking_code),
      vehicle_id: String(r.vehicle_id),
      destination_address: String(r.destination_address),
      eway_bill_number: r.eway_bill_number ? String(r.eway_bill_number) : null,
      total_weight_kg: Number(r.total_weight_kg || 0),
      delivered_weight_kg: r.delivered_weight_kg !== null ? Number(r.delivered_weight_kg) : null,
      status: String(r.status),
      dispatched_at: r.dispatched_at ? String(r.dispatched_at) : null,
      delivered_at: r.delivered_at ? String(r.delivered_at) : null,
      receiver_name: r.receiver_name ? String(r.receiver_name) : null,
      pod_reference: r.pod_reference ? String(r.pod_reference) : null,
      created_at: String(r.created_at),
      vehicle_plate: v?.registration_number,
      driver_name: v?.driver_name,
      customer_name: c?.name,
    };
  });
}

export async function createDispatch(input: {
  vehicleId: string;
  customerId?: string | null;
  destinationAddress: string;
  totalWeightKg: number;
  ewayBillNumber?: string;
  notes?: string;
}): Promise<{ success: boolean; id?: string; dispatchNumber?: string; trackingCode?: string; error?: string }> {
  const auth = await authorizeStaffAction(
    canCreateStockMovement,
    "Insufficient permission to create dispatch manifests."
  );
  if (!auth.ok) return { success: false, error: auth.error };
  if (!auth.isConfigured) return { success: false, error: "Database is not configured." };
  if (!isValidUuid(input.vehicleId)) return { success: false, error: "Valid vehicle is required." };
  if (!input.destinationAddress.trim()) return { success: false, error: "Destination address is required." };

  const weightKg = parseFinitePositiveNumber(input.totalWeightKg);
  if (weightKg === null) {
    return { success: false, error: "Total weight (kg) must be a strictly positive number." };
  }

  const supabase = (await createServerSupabaseClient()) as any;
  const { data: vehicle, error: vErr } = await supabase
    .from("vehicles")
    .select("id, registration_number, max_payload_tonnes, is_active")
    .eq("id", input.vehicleId)
    .single();

  if (vErr || !vehicle || !vehicle.is_active) {
    return { success: false, error: "Selected vehicle is missing or inactive." };
  }

  // Strict vehicle payload overload protection
  const payload = checkVehiclePayload({
    loadedWeightKg: weightKg,
    maxPayloadTonnes: Number(vehicle.max_payload_tonnes),
  });
  if (!payload.allowed) {
    return {
      success: false,
      error: `Payload overload blocked: ${weightKg} kg exceeds vehicle ${vehicle.registration_number} max capacity of ${payload.maxPayloadKg} kg by ${payload.overloadKg} kg.`,
    };
  }

  const dispatchNo = `DSP-${new Date().getFullYear()}-${crypto.randomBytes(2).toString("hex").toUpperCase()}`;
  const trackingCode = `TRK-${crypto.randomBytes(5).toString("hex").toUpperCase()}`;

  const { data: disp, error } = await supabase
    .from("dispatches")
    .insert({
      dispatch_number: dispatchNo,
      tracking_code: trackingCode,
      vehicle_id: input.vehicleId,
      customer_id: input.customerId && isValidUuid(input.customerId) ? input.customerId : null,
      destination_address: input.destinationAddress.trim().slice(0, 400),
      eway_bill_number: input.ewayBillNumber?.trim().slice(0, 40) || null,
      total_weight_kg: weightKg,
      status: "draft",
      notes: input.notes?.trim().slice(0, 500) || null,
      created_by: auth.session?.userId ?? null,
    })
    .select("id, dispatch_number, tracking_code")
    .single();

  if (error || !disp) return { success: false, error: toUserMessage(error, "Failed to create dispatch.") };

  await supabase.from("dispatch_events").insert({
    dispatch_id: disp.id,
    event_type: "created",
    location_note: "Origin Yard",
    details: `Manifest ${disp.dispatch_number} created (${weightKg} kg / ${payload.utilizationPercent}% capacity).`,
    recorded_by: auth.session?.userId ?? null,
  });

  await recordAuditLog(supabase, {
    actorId: auth.session?.userId ?? null,
    action: "dispatch.created",
    resource: "dispatches",
    entityId: disp.id,
    metadata: { dispatch_number: dispatchNo, tracking_code: trackingCode, weight_kg: weightKg },
  });

  revalidatePath("/admin/logistics");
  return { success: true, id: disp.id, dispatchNumber: disp.dispatch_number, trackingCode: disp.tracking_code };
}

export async function recordDispatchEvent(input: {
  dispatchId: string;
  eventType: "loaded" | "gate_out" | "in_transit" | "reached_site" | "unloading" | "delivered" | "exception" | "returned";
  locationNote?: string;
  details?: string;
  receiverName?: string;
  podReference?: string;
  deliveredWeightKg?: number;
}): Promise<{ success: boolean; error?: string }> {
  const auth = await authorizeStaffAction(
    canCreateStockMovement,
    "Insufficient permission to record dispatch tracking milestones."
  );
  if (!auth.ok) return { success: false, error: auth.error };
  if (!auth.isConfigured) return { success: false, error: "Database is not configured." };
  if (!isValidUuid(input.dispatchId)) return { success: false, error: "Invalid dispatch ID." };

  const supabase = (await createServerSupabaseClient()) as any;
  const { error: evErr } = await supabase.from("dispatch_events").insert({
    dispatch_id: input.dispatchId,
    event_type: input.eventType,
    location_note: input.locationNote?.trim().slice(0, 160) || null,
    details: input.details?.trim().slice(0, 400) || null,
    recorded_by: auth.session?.userId ?? null,
  });
  if (evErr) return { success: false, error: toUserMessage(evErr, "Failed to log tracking event.") };

  const statusMap: Record<string, string> = {
    loaded: "loading",
    gate_out: "dispatched",
    in_transit: "in_transit",
    reached_site: "in_transit",
    unloading: "in_transit",
    delivered: "delivered",
    returned: "returned",
  };
  const nextStatus = statusMap[input.eventType];
  if (nextStatus) {
    const patch: Record<string, unknown> = {
      status: nextStatus,
      updated_at: new Date().toISOString(),
    };
    if (input.eventType === "gate_out") patch.dispatched_at = new Date().toISOString();
    if (input.eventType === "delivered") {
      patch.delivered_at = new Date().toISOString();
      if (input.receiverName) patch.receiver_name = input.receiverName.trim().slice(0, 100);
      if (input.podReference) patch.pod_reference = input.podReference.trim().slice(0, 120);
      if (input.deliveredWeightKg !== undefined && input.deliveredWeightKg >= 0) {
        patch.delivered_weight_kg = input.deliveredWeightKg;
      }
    }
    await supabase.from("dispatches").update(patch).eq("id", input.dispatchId);
  }

  revalidatePath("/admin/logistics");
  return { success: true };
}

/**
 * Public opaque-token delivery tracker — exposes ZERO internal IDs or customer PII.
 */
export async function trackDeliveryByCode(trackingCode: string): Promise<{
  found: boolean;
  dispatchNumber?: string;
  status?: string;
  totalWeightKg?: number;
  dispatchedAt?: string | null;
  deliveredAt?: string | null;
  events?: Array<{ event_type: string; location_note: string | null; details: string | null; occurred_at: string }>;
  error?: string;
}> {
  const code = trackingCode.trim().toUpperCase();
  if (!/^TRK-[A-F0-9]{10}$/.test(code)) {
    return { found: false, error: "Invalid tracking code format (expected TRK-XXXXXXXXXX)." };
  }
  if (!isSupabaseConfigured()) {
    return { found: false, error: "Live tracking database is not connected in preview mode." };
  }

  const supabase = (await createServerSupabaseClient()) as any;
  const { data: disp } = await supabase
    .from("dispatches")
    .select("id, dispatch_number, status, total_weight_kg, dispatched_at, delivered_at")
    .eq("tracking_code", code)
    .maybeSingle();

  if (!disp) return { found: false, error: "No dispatch found for that tracking code." };

  const { data: events } = await supabase
    .from("dispatch_events")
    .select("event_type, location_note, details, occurred_at")
    .eq("dispatch_id", disp.id)
    .order("occurred_at", { ascending: false });

  return {
    found: true,
    dispatchNumber: disp.dispatch_number,
    status: disp.status,
    totalWeightKg: Number(disp.total_weight_kg || 0),
    dispatchedAt: disp.dispatched_at,
    deliveredAt: disp.delivered_at,
    events: (events || []) as Array<{ event_type: string; location_note: string | null; details: string | null; occurred_at: string }>,
  };
}

export async function getNotificationQueue(): Promise<NotificationQueueRow[]> {
  await requireStaffAccess((role) => hasPermission(role, "canAccessQuotations") || hasPermission(role, "canAccessInvoicing"));
  if (!isSupabaseConfigured()) return [];
  const supabase = (await createServerSupabaseClient()) as any;
  const { data, error } = await supabase
    .from("notification_queue")
    .select("id, event_type, channel, recipient, subject, body, status, last_error, created_at")
    .order("created_at", { ascending: false })
    .limit(100);
  if (error) {
    console.error("getNotificationQueue error:", error);
    return [];
  }
  return (data || []) as NotificationQueueRow[];
}

export async function enqueueCustomerNotification(input: {
  eventType: NotificationEventType;
  channel: NotificationChannel;
  recipient: string;
  entityId: string;
  variables: Record<string, string | number | null | undefined>;
  customerId?: string | null;
  discriminator?: string;
}): Promise<{ success: boolean; id?: string; status?: string; error?: string }> {
  const auth = await authorizeStaffAction(
    (role) => hasPermission(role, "canDispatchWhatsApp"),
    "Unauthorized. Customer notification dispatch permission is required."
  );
  if (!auth.ok) return { success: false, error: auth.error };
  if (!auth.isConfigured) return { success: false, error: "Database is not configured." };
  if (!input.recipient.trim()) return { success: false, error: "Recipient address/number is required." };
  if (!Object.prototype.hasOwnProperty.call(DEFAULT_TEMPLATES, input.eventType)) {
    return { success: false, error: "Invalid notification event type." };
  }

  const tpl = DEFAULT_TEMPLATES[input.eventType];
  const subject = renderNotificationTemplate(tpl.subject, input.variables, input.channel);
  const body = renderNotificationTemplate(tpl.body, input.variables, input.channel);
  const idempotencyKey = buildNotificationIdempotencyKey({
    eventType: input.eventType,
    channel: input.channel,
    entityId: input.entityId,
    discriminator: input.discriminator,
  });

  const supabase = (await createServerSupabaseClient()) as any;
  const { data, error } = await supabase
    .from("notification_queue")
    .insert({
      idempotency_key: idempotencyKey,
      event_type: input.eventType,
      channel: input.channel,
      customer_id: input.customerId && isValidUuid(input.customerId) ? input.customerId : null,
      recipient: input.recipient.trim().slice(0, 160),
      subject,
      body,
      entity_id: input.entityId.slice(0, 128),
      // Honest outbox status: queued until external gateway worker actually delivers
      status: "queued",
      created_by: auth.session?.userId ?? null,
    })
    .select("id, status")
    .single();

  if (error) {
    if (String((error as { code?: string }).code) === "23505") {
      return { success: true, status: "duplicate_skipped" };
    }
    return { success: false, error: toUserMessage(error, "Failed to enqueue notification.") };
  }

  revalidatePath("/admin/logistics");
  return { success: true, id: data?.id, status: data?.status };
}

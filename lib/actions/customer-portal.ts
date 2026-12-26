"use server";

import crypto from "crypto";
import { headers } from "next/headers";
import { revalidatePath } from "next/cache";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import type { Database, MeasurementUnit } from "@/types/database.types";
import {
  getCurrentCustomerSession,
  getPaymentGatewayStatus,
  requireCustomerSession,
  toAuthorizedStockLabel,
} from "@/lib/auth/customer-session";
import { toUserMessage } from "@/lib/errors";
import { recordAuditLog } from "@/lib/security/audit";
import {
  RATE_LIMIT_POLICIES,
  checkRateLimit,
  extractClientIp,
} from "@/lib/security/rate-limit";
import { isValidEmail, isValidPhone, isValidUuid } from "@/lib/validations/schemas";
import { calculateExactInvoice, formatPaise, toPaise } from "@/lib/finance/decimal";

const VALID_MEASUREMENT_UNITS = new Set<MeasurementUnit>([
  "piece",
  "kg",
  "meter",
  "bundle",
  "tonne",
]);

function normalizeMeasurementUnit(raw: string | null | undefined): MeasurementUnit {
  const candidate = (raw || "").trim().toLowerCase() as MeasurementUnit;
  return VALID_MEASUREMENT_UNITS.has(candidate) ? candidate : "piece";
}

export type PortalInvoiceSummary = Pick<
  Database["public"]["Tables"]["invoices"]["Row"],
  "id" | "invoice_number" | "issue_date" | "due_date" | "total_amount" | "paid_amount" | "balance_amount" | "status"
>;

export type PortalPaymentSummary = Pick<
  Database["public"]["Tables"]["payments"]["Row"],
  "id" | "invoice_id" | "amount" | "payment_date" | "payment_mode" | "reference_number"
> & {
  invoice_number: string | null;
};

export type PortalQuotationSummary = Pick<
  Database["public"]["Tables"]["quotations"]["Row"],
  "id" | "quotation_number" | "status" | "total_amount" | "validity_days" | "delivery_location" | "created_at"
>;

export type PortalOrderSummary = Pick<
  Database["public"]["Tables"]["customer_orders"]["Row"],
  "id" | "order_number" | "status" | "total_amount" | "delivery_address_snapshot" | "created_at"
> & {
  items: Pick<
    Database["public"]["Tables"]["customer_order_items"]["Row"],
    "id" | "sku" | "item_name" | "quantity" | "unit" | "unit_price" | "line_total"
  >[];
};

export type PortalAddressRow = Database["public"]["Tables"]["customer_addresses"]["Row"];

export type PortalTicketSummary = Pick<
  Database["public"]["Tables"]["customer_support_tickets"]["Row"],
  "id" | "ticket_number" | "category" | "subject" | "message" | "reference_number" | "priority" | "status" | "staff_response" | "created_at"
>;

export type PortalDispatchSummary = Pick<
  Database["public"]["Tables"]["dispatches"]["Row"],
  "id" | "dispatch_number" | "tracking_code" | "status" | "total_weight_kg" | "dispatched_at" | "delivered_at" | "destination_address"
>;

export type PortalInvoiceDetail = Database["public"]["Tables"]["invoices"]["Row"] & {
  invoice_items: Database["public"]["Tables"]["invoice_items"]["Row"][];
};

// -----------------------------------------------------------------------------
// Customer Authentication (Rate-Limited, Anti-Enumeration)
// -----------------------------------------------------------------------------
export async function customerLoginAction(input: {
  email: string;
  password: string;
}): Promise<{ success: boolean; error?: string }> {
  const email = (input.email || "").trim().toLowerCase();
  const password = input.password || "";

  if (!isValidEmail(email) || !password) {
    return { success: false, error: "Invalid email or password." };
  }

  let ip = "unknown";
  try {
    const hdrs = await headers();
    ip = extractClientIp((k) => hdrs.get(k));
  } catch {
    // ignore
  }

  const ipRate = checkRateLimit(`portal-login:ip:${ip}`, RATE_LIMIT_POLICIES.LOGIN);
  const emailRate = checkRateLimit(`portal-login:email:${email}`, RATE_LIMIT_POLICIES.LOGIN);
  if (!ipRate.allowed || !emailRate.allowed) {
    return {
      success: false,
      error: "Too many sign-in attempts. Please wait 15 minutes before trying again.",
    };
  }

  if (!isSupabaseConfigured()) {
    return {
      success: false,
      error: "Customer portal authentication requires a configured Supabase database.",
    };
  }

  const supabase = await createServerSupabaseClient();
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });

  // Generic anti-enumeration message for all failure modes
  if (error || !data?.user) {
    return { success: false, error: "Invalid email or password." };
  }

  // Verify caller is mapped to an active customer portal account
  const { data: acct } = await supabase
    .from("customer_accounts")
    .select("id, customer_id, is_active")
    .eq("user_id", data.user.id)
    .eq("is_active", true)
    .maybeSingle();

  if (!acct) {
    await supabase.auth.signOut({ scope: "local" });
    return { success: false, error: "Invalid email or password." };
  }

  await supabase
    .from("customer_accounts")
    .update({ last_login_at: new Date().toISOString() })
    .eq("id", acct.id);

  revalidatePath("/portal");
  return { success: true };
}

export async function customerLogoutAction(): Promise<{ success: boolean }> {
  if (isSupabaseConfigured()) {
    const supabase = await createServerSupabaseClient();
    await supabase.auth.signOut({ scope: "global" });
  }
  revalidatePath("/portal");
  return { success: true };
}

// -----------------------------------------------------------------------------
// Portal Overview & Strict Tenant-Isolated Data Loader
// -----------------------------------------------------------------------------
export async function getCustomerPortalDashboard() {
  const session = await requireCustomerSession();
  const supabase = await createServerSupabaseClient();
  const cid = session.customerId;

  const [invRes, payRes, qtnRes, ordRes, addrRes, ticketRes, dispRes] = await Promise.all([
    supabase
      .from("invoices")
      .select("id, invoice_number, issue_date, due_date, total_amount, paid_amount, balance_amount, status")
      .eq("customer_id", cid)
      .neq("status", "draft")
      .order("issue_date", { ascending: false })
      .limit(50),
    supabase
      .from("payments")
      .select("id, invoice_id, amount, payment_date, payment_mode, reference_number")
      .eq("customer_id", cid)
      .order("payment_date", { ascending: false })
      .limit(50),
    supabase
      .from("quotations")
      .select("id, quotation_number, status, total_amount, validity_days, delivery_location, created_at")
      .eq("customer_id", cid)
      .order("created_at", { ascending: false })
      .limit(50),
    supabase
      .from("customer_orders")
      .select("id, order_number, status, total_amount, delivery_address_snapshot, created_at")
      .eq("customer_id", cid)
      .order("created_at", { ascending: false })
      .limit(50),
    supabase
      .from("customer_addresses")
      .select("*")
      .eq("customer_id", cid)
      .eq("is_active", true)
      .order("is_default", { ascending: false }),
    supabase
      .from("customer_support_tickets")
      .select("id, ticket_number, category, subject, message, reference_number, priority, status, staff_response, created_at")
      .eq("customer_id", cid)
      .order("created_at", { ascending: false })
      .limit(50),
    supabase
      .from("dispatches")
      .select("id, dispatch_number, tracking_code, status, total_weight_kg, dispatched_at, delivered_at, destination_address")
      .eq("customer_id", cid)
      .order("created_at", { ascending: false })
      .limit(50),
  ]);

  const invoices: PortalInvoiceSummary[] = invRes.data || [];
  const invoiceNumberMap = new Map<string, string>();
  let outstandingPaise = 0n;
  for (const inv of invoices) {
    invoiceNumberMap.set(inv.id, inv.invoice_number);
    if (inv.status === "cancelled") continue;
    const bal = toPaise(Number(inv.balance_amount || 0));
    if (bal > 0n) outstandingPaise += bal;
  }

  const rawOrders = ordRes.data || [];
  const orderIds = rawOrders.map((o) => o.id);
  const itemsByOrder = new Map<
    string,
    Pick<
      Database["public"]["Tables"]["customer_order_items"]["Row"],
      "id" | "sku" | "item_name" | "quantity" | "unit" | "unit_price" | "line_total"
    >[]
  >();

  if (orderIds.length > 0) {
    const { data: ordItems } = await supabase
      .from("customer_order_items")
      .select("id, order_id, sku, item_name, quantity, unit, unit_price, line_total")
      .in("order_id", orderIds);
    for (const item of ordItems || []) {
      const list = itemsByOrder.get(item.order_id) ?? [];
      list.push({
        id: item.id,
        sku: item.sku,
        item_name: item.item_name,
        quantity: item.quantity,
        unit: item.unit,
        unit_price: item.unit_price,
        line_total: item.line_total,
      });
      itemsByOrder.set(item.order_id, list);
    }
  }

  const payments: PortalPaymentSummary[] = (payRes.data || []).map((p) => ({
    ...p,
    invoice_number: invoiceNumberMap.get(p.invoice_id) ?? null,
  }));

  const orders: PortalOrderSummary[] = rawOrders.map((o) => ({
    ...o,
    items: itemsByOrder.get(o.id) ?? [],
  }));

  return {
    session,
    outstandingBalance: formatPaise(outstandingPaise),
    paymentGateway: getPaymentGatewayStatus(),
    invoices,
    payments,
    quotations: (qtnRes.data || []) as PortalQuotationSummary[],
    orders,
    addresses: (addrRes.data || []) as PortalAddressRow[],
    tickets: (ticketRes.data || []) as PortalTicketSummary[],
    dispatches: (dispRes.data || []) as PortalDispatchSummary[],
  };
}

// -----------------------------------------------------------------------------
// Authorized Product Catalogue (Coarse Stock Availability — No Internal Secrets)
// -----------------------------------------------------------------------------
export interface PortalCatalogItem {
  id: string;
  sku: string;
  productName: string;
  variantName: string;
  unit: string;
  unitPrice: number;
  taxRate: number;
  availabilityStatus: "in_stock" | "limited" | "made_to_order";
  availabilityLabel: string;
}

export async function getPortalAuthorizedCatalog(): Promise<PortalCatalogItem[]> {
  await requireCustomerSession();
  const supabase = await createServerSupabaseClient();
  const [{ data: variants, error }, { data: products }, { data: balances }] = await Promise.all([
    supabase
      .from("product_variants")
      .select("id, product_id, sku, variant_name, primary_unit, selling_price, min_reorder_level")
      .eq("is_active", true)
      .order("sku", { ascending: true })
      .limit(150),
    supabase
      .from("products")
      .select("id, name, tax_rate, is_active")
      .eq("is_active", true),
    supabase
      .from("v_inventory_stock_balances")
      .select("variant_id, current_stock"),
  ]);

  if (error || !variants) return [];

  const productMap = new Map<string, { name: string; taxRate: number }>();
  for (const p of products || []) {
    productMap.set(p.id, { name: p.name, taxRate: Number(p.tax_rate ?? 18) });
  }

  // Sum stock across ALL warehouses per variant_id (view returns 1 row per variant × location)
  const stockByVariant = new Map<string, number>();
  for (const b of balances || []) {
    stockByVariant.set(
      b.variant_id,
      (stockByVariant.get(b.variant_id) ?? 0) + Number(b.current_stock || 0)
    );
  }

  return variants
    .filter((row) => productMap.has(row.product_id))
    .map((row) => {
      const prod = productMap.get(row.product_id)!;
      const totalStock = stockByVariant.get(row.id) ?? 0;
      const avail = toAuthorizedStockLabel(totalStock, Number(row.min_reorder_level ?? 10));
      return {
        id: row.id,
        sku: row.sku,
        productName: prod.name,
        variantName: row.variant_name,
        unit: row.primary_unit,
        unitPrice: Number(row.selling_price || 0),
        taxRate: prod.taxRate,
        availabilityStatus: avail.status,
        availabilityLabel: avail.label,
      };
    });
}

// -----------------------------------------------------------------------------
// Single Invoice Detail (STRICT IDOR PROTECTION via customer_id check)
// -----------------------------------------------------------------------------
export async function getPortalInvoiceById(
  invoiceId: string
): Promise<{ invoice: PortalInvoiceDetail; customer: Awaited<ReturnType<typeof requireCustomerSession>> } | null> {
  const session = await requireCustomerSession();
  if (!isValidUuid(invoiceId)) return null;

  const supabase = await createServerSupabaseClient();
  const { data: inv } = await supabase
    .from("invoices")
    .select("*")
    .eq("id", invoiceId)
    .eq("customer_id", session.customerId)
    .neq("status", "draft")
    .maybeSingle();

  if (!inv) return null;

  const { data: items } = await supabase
    .from("invoice_items")
    .select("*")
    .eq("invoice_id", inv.id);

  return {
    invoice: { ...inv, invoice_items: items || [] },
    customer: session,
  };
}

// -----------------------------------------------------------------------------
// Customer Quotation Request (Bound strictly to session.customerId)
// -----------------------------------------------------------------------------
export async function submitPortalQuotationRequest(input: {
  notes: string;
  deliveryLocation?: string;
  items: Array<{ variantId?: string; itemName: string; quantity: number; unit: string }>;
}): Promise<{ success: boolean; quotationNumber?: string; error?: string }> {
  const session = await requireCustomerSession();
  const limit = checkRateLimit(
    `portal-quote:${session.customerId}`,
    RATE_LIMIT_POLICIES.SENSITIVE_MUTATION
  );
  if (!limit.allowed) {
    return { success: false, error: `Rate limit exceeded. Retry in ${limit.retryAfterSeconds}s.` };
  }
  if (!input.items.length) return { success: false, error: "Add at least one item to request a quotation." };

  const supabase = await createServerSupabaseClient();
  const qNum = `QTN-P-${new Date().getFullYear()}-${crypto.randomBytes(2).toString("hex").toUpperCase()}`;

  const { data: quote, error } = await supabase
    .from("quotations")
    .insert({
      quotation_number: qNum,
      customer_id: session.customerId,
      prospect_name: session.customerName,
      prospect_phone: "portal-verified",
      prospect_email: session.email || null,
      company_name: session.companyName,
      status: "submitted",
      subtotal: 0,
      tax_amount: 0,
      total_amount: 0,
      delivery_location: input.deliveryLocation?.trim().slice(0, 200) || null,
      source: "customer_portal",
      notes: input.notes?.trim().slice(0, 1000) || null,
    })
    .select("id, quotation_number")
    .single();

  if (error || !quote) return { success: false, error: toUserMessage(error, "Failed to submit quotation request.") };

  await supabase.from("quotation_items").insert(
    input.items.map((it) => ({
      quotation_id: quote.id,
      variant_id: it.variantId && isValidUuid(it.variantId) ? it.variantId : null,
      custom_item_name: it.itemName.trim().slice(0, 160),
      quantity: Math.max(0.001, Number(it.quantity) || 1),
      unit: normalizeMeasurementUnit(it.unit),
      unit_price: 0,
      tax_rate: 18,
      total_price: 0,
    }))
  );

  await recordAuditLog(supabase, {
    actorId: session.userId,
    action: "portal_quotation.requested",
    resource: "quotations",
    entityId: quote.id,
    metadata: { quotation_number: quote.quotation_number, customer_id: session.customerId },
  });

  revalidatePath("/portal");
  return { success: true, quotationNumber: quote.quotation_number };
}

// -----------------------------------------------------------------------------
// Customer Order Placement (Server-Side Authoritative Pricing — NEVER trusts client prices!)
// -----------------------------------------------------------------------------
export async function placeCustomerPortalOrder(input: {
  addressId: string;
  customerNotes?: string;
  idempotencyKey?: string;
  items: Array<{ variantId: string; quantity: number }>;
}): Promise<{ success: boolean; orderNumber?: string; totalAmount?: string; error?: string }> {
  const session = await requireCustomerSession();
  const limit = checkRateLimit(
    `portal-order:${session.customerId}`,
    RATE_LIMIT_POLICIES.SENSITIVE_MUTATION
  );
  if (!limit.allowed) {
    return { success: false, error: `Rate limit exceeded. Retry in ${limit.retryAfterSeconds}s.` };
  }
  if (!isValidUuid(input.addressId)) return { success: false, error: "Select a valid delivery address." };
  if (!input.items.length) return { success: false, error: "Order must include at least one product." };

  const supabase = await createServerSupabaseClient();

  // Verify delivery address strictly belongs to caller
  const { data: addr } = await supabase
    .from("customer_addresses")
    .select("*")
    .eq("id", input.addressId)
    .eq("customer_id", session.customerId)
    .eq("is_active", true)
    .maybeSingle();

  if (!addr) return { success: false, error: "Selected delivery address was not found in your account." };

  // Fetch authoritative catalog prices from database (NEVER accept client prices!)
  const variantIds = input.items.map((i) => i.variantId).filter(isValidUuid);
  const { data: variants } = await supabase
    .from("product_variants")
    .select("id, product_id, sku, variant_name, primary_unit, selling_price")
    .in("id", variantIds)
    .eq("is_active", true);

  const productIds = Array.from(new Set((variants || []).map((v) => v.product_id)));
  const { data: products } = productIds.length
    ? await supabase.from("products").select("id, name, tax_rate").in("id", productIds)
    : { data: [] };

  const productMap = new Map<string, { name: string; taxRate: number }>();
  for (const p of products || []) {
    productMap.set(p.id, { name: p.name, taxRate: Number(p.tax_rate ?? 18) });
  }

  const variantMap = new Map<string, NonNullable<typeof variants>[number]>();
  for (const v of variants || []) variantMap.set(v.id, v);

  const orderLines: Array<{
    variantId: string;
    sku: string;
    itemName: string;
    quantity: number;
    unit: MeasurementUnit;
    unitPrice: number;
    taxRate: number;
  }> = [];

  for (const item of input.items) {
    const v = variantMap.get(item.variantId);
    const qty = Number(item.quantity);
    if (!v || !Number.isFinite(qty) || qty <= 0) {
      return { success: false, error: "One or more selected products or quantities are invalid." };
    }
    const unitPrice = Number(v.selling_price || 0);
    if (unitPrice <= 0) {
      return { success: false, error: `SKU ${v.sku} requires a custom quotation before ordering.` };
    }
    const prod = productMap.get(v.product_id);
    orderLines.push({
      variantId: v.id,
      sku: v.sku,
      itemName: `${prod?.name ?? ""} ${v.variant_name}`.trim(),
      quantity: qty,
      unit: v.primary_unit,
      unitPrice,
      taxRate: prod?.taxRate ?? 18,
    });
  }

  // Authoritative exact BigInt invoice total calculation
  const calc = calculateExactInvoice({
    isInterState: false,
    items: orderLines.map((l) => ({
      quantity: l.quantity,
      standardUnitPrice: l.unitPrice,
      unitPrice: l.unitPrice,
      taxRatePercent: l.taxRate,
    })),
  });

  const orderNum = `ORD-${new Date().getFullYear()}-${crypto.randomBytes(3).toString("hex").toUpperCase()}`;
  const addressSnapshot = `${addr.recipient_name}, ${addr.address_line1}${addr.address_line2 ? ", " + addr.address_line2 : ""}, ${addr.city}, ${addr.state} - ${addr.pincode} (${addr.phone})`;

  const { data: order, error: ordErr } = await supabase
    .from("customer_orders")
    .insert({
      order_number: orderNum,
      customer_id: session.customerId,
      delivery_address_id: addr.id,
      delivery_address_snapshot: addressSnapshot,
      status: "pending_review",
      subtotal: Number(formatPaise(calc.taxablePaise)),
      tax_amount: Number(formatPaise(calc.totalTaxPaise)),
      total_amount: Number(formatPaise(calc.grandTotalPaise)),
      customer_notes: input.customerNotes?.trim().slice(0, 600) || null,
      idempotency_key: input.idempotencyKey?.slice(0, 100) || null,
    })
    .select("id, order_number")
    .single();

  if (ordErr || !order) return { success: false, error: toUserMessage(ordErr, "Failed to place order.") };

  await supabase.from("customer_order_items").insert(
    orderLines.map((l, idx) => ({
      order_id: order.id,
      variant_id: l.variantId,
      sku: l.sku,
      item_name: l.itemName,
      quantity: l.quantity,
      unit: l.unit,
      unit_price: l.unitPrice,
      tax_rate: l.taxRate,
      line_total: Number(formatPaise(calc.lines[idx].totalWithTaxPaise)),
    }))
  );

  await recordAuditLog(supabase, {
    actorId: session.userId,
    action: "portal_order.placed",
    resource: "customer_orders",
    entityId: String(order.id),
    metadata: { order_number: orderNum, total_amount: formatPaise(calc.grandTotalPaise) },
  });

  revalidatePath("/portal");
  return { success: true, orderNumber: orderNum, totalAmount: formatPaise(calc.grandTotalPaise) };
}

// -----------------------------------------------------------------------------
// Delivery Addresses CRUD (Strictly scoped to session.customerId)
// -----------------------------------------------------------------------------
export async function addCustomerAddress(input: {
  label: string;
  recipientName: string;
  phone: string;
  addressLine1: string;
  addressLine2?: string;
  city: string;
  state: string;
  pincode: string;
  isDefault?: boolean;
}): Promise<{ success: boolean; error?: string }> {
  const session = await requireCustomerSession();
  if (!input.label.trim() || !input.recipientName.trim() || !input.addressLine1.trim() || !input.city.trim() || !input.state.trim()) {
    return { success: false, error: "All required address fields must be completed." };
  }
  if (!isValidPhone(input.phone)) return { success: false, error: "Enter a valid 10-digit phone number." };
  if (!/^\d{6}$/.test(input.pincode.trim())) return { success: false, error: "Enter a valid 6-digit Indian pincode." };

  const supabase = await createServerSupabaseClient();
  const { error } = await supabase.from("customer_addresses").insert({
    customer_id: session.customerId,
    label: input.label.trim().slice(0, 60),
    recipient_name: input.recipientName.trim().slice(0, 100),
    phone: input.phone.trim().slice(0, 20),
    address_line1: input.addressLine1.trim().slice(0, 200),
    address_line2: input.addressLine2?.trim().slice(0, 200) || null,
    city: input.city.trim().slice(0, 80),
    state: input.state.trim().slice(0, 80),
    pincode: input.pincode.trim(),
    is_default: Boolean(input.isDefault),
    is_active: true,
  });

  if (error) return { success: false, error: toUserMessage(error, "Failed to add address.") };
  revalidatePath("/portal");
  return { success: true };
}

export async function removeCustomerAddress(id: string): Promise<{ success: boolean; error?: string }> {
  const session = await requireCustomerSession();
  if (!isValidUuid(id)) return { success: false, error: "Invalid address ID." };
  const supabase = await createServerSupabaseClient();
  const { error } = await supabase
    .from("customer_addresses")
    .update({ is_active: false, updated_at: new Date().toISOString() })
    .eq("id", id)
    .eq("customer_id", session.customerId);
  if (error) return { success: false, error: toUserMessage(error, "Failed to remove address.") };
  revalidatePath("/portal");
  return { success: true };
}

// -----------------------------------------------------------------------------
// Support Requests (Strictly scoped to session.customerId)
// -----------------------------------------------------------------------------
export async function createCustomerSupportTicket(input: {
  category: "general" | "order_issue" | "delivery" | "billing" | "quality_mtc" | "returns";
  subject: string;
  message: string;
  referenceNumber?: string;
}): Promise<{ success: boolean; ticketNumber?: string; error?: string }> {
  const session = await requireCustomerSession();
  if (!input.subject.trim() || !input.message.trim()) {
    return { success: false, error: "Subject and details are required." };
  }
  const ticketNum = `SUP-${new Date().getFullYear()}-${crypto.randomBytes(2).toString("hex").toUpperCase()}`;
  const supabase = await createServerSupabaseClient();
  const { error } = await supabase.from("customer_support_tickets").insert({
    ticket_number: ticketNum,
    customer_id: session.customerId,
    category: input.category,
    subject: input.subject.trim().slice(0, 160),
    message: input.message.trim().slice(0, 2000),
    reference_number: input.referenceNumber?.trim().slice(0, 80) || null,
    status: "open",
  });
  if (error) return { success: false, error: toUserMessage(error, "Failed to create support request.") };
  revalidatePath("/portal");
  return { success: true, ticketNumber: ticketNum };
}

export async function getActiveCustomerBanner() {
  return getCurrentCustomerSession();
}

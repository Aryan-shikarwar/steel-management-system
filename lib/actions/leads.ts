"use server";

import crypto from "crypto";
import { headers } from "next/headers";
import { revalidatePath } from "next/cache";
import { createAdminClient, createServerSupabaseClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { authorizeStaffAction, requireStaffAccess } from "@/lib/auth/guards";
import { hasPermission } from "@/lib/auth/permissions";
import { toUserMessage } from "@/lib/errors";
import { recordAuditLog } from "@/lib/security/audit";
import {
  RATE_LIMIT_POLICIES,
  checkRateLimit,
  extractClientIp,
} from "@/lib/security/rate-limit";
import { isValidEmail, isValidPhone, isValidUuid } from "@/lib/validations/schemas";

export interface PublicLeadInput {
  name: string;
  phone: string;
  email?: string;
  companyName?: string;
  subject?: string;
  message: string;
  /** Anti-bot honeypot field — MUST remain empty */
  website?: string;
  /** Client form render timestamp (ms) for basic automated-bot submission timing defense */
  startedAtMs?: number;
}

export interface PublicLeadRecord {
  id: string;
  reference_number: string;
  name: string;
  phone: string;
  email: string | null;
  company_name: string | null;
  subject: string | null;
  message: string;
  source: string;
  status: "new" | "contacted" | "qualified" | "converted" | "spam" | "closed";
  created_at: string;
}

/**
 * Computes a deterministic 15-minute bucket idempotency key to prevent duplicate lead submissions.
 */
export async function buildLeadIdempotencyKey(params: {
  phone: string;
  message: string;
  nowMs?: number;
}): Promise<string> {
  const bucket = Math.floor((params.nowMs ?? Date.now()) / (15 * 60 * 1000));
  const normalizedPhone = params.phone.replace(/\D/g, "").slice(-10);
  const normalizedMsg = params.message.trim().toLowerCase().replace(/\s+/g, " ");
  return crypto
    .createHash("sha256")
    .update(`${normalizedPhone}|${normalizedMsg}|${bucket}`)
    .digest("hex");
}

/**
 * Public Enquiry Lead Submission Pipeline:
 * 1. Anti-spam honeypot + minimum elapsed-time check
 * 2. IP & phone sliding-window rate limiting
 * 3. Server-side validation
 * 4. Duplicate submission prevention (15-min idempotency key)
 * 5. Real DB insert (`public_leads`) + unique reference number (`LEAD-YYYY-XXXXXX`)
 * 6. Authorized sales staff notification queue entry
 */
export async function submitPublicLeadAction(input: PublicLeadInput): Promise<{
  success: boolean;
  referenceNumber?: string;
  duplicate?: boolean;
  error?: string;
}> {
  // 1. Spam / bot defense: honeypot MUST be blank
  if (input.website && input.website.trim().length > 0) {
    return {
      success: false,
      error: "Submission rejected by anti-spam verification.",
    };
  }
  if (typeof input.startedAtMs === "number" && Date.now() - input.startedAtMs < 1500) {
    return {
      success: false,
      error: "Submission sent too quickly. Please review your enquiry and try again.",
    };
  }

  // 2. Server-side validation
  const name = (input.name || "").trim();
  const phone = (input.phone || "").trim();
  const email = (input.email || "").trim();
  const companyName = (input.companyName || "").trim();
  const subject = (input.subject || "").trim();
  const message = (input.message || "").trim();

  if (name.length < 2 || name.length > 120) {
    return { success: false, error: "Please enter your full name (2–120 characters)." };
  }
  if (!isValidPhone(phone)) {
    return { success: false, error: "Please enter a valid 10-digit contact phone number." };
  }
  if (email && !isValidEmail(email)) {
    return { success: false, error: "Please enter a valid email address." };
  }
  if (message.length < 5 || message.length > 2000) {
    return { success: false, error: "Please provide enquiry details (5–2000 characters)." };
  }

  // 3. Rate limiting (IP + phone)
  let clientIp = "unknown";
  let userAgent = "";
  try {
    const hdrs = await headers();
    clientIp = extractClientIp((k) => hdrs.get(k));
    userAgent = (hdrs.get("user-agent") || "").slice(0, 300);
  } catch {
    // Non-request test context
  }

  const ipLimit = checkRateLimit(`lead:ip:${clientIp}`, RATE_LIMIT_POLICIES.PUBLIC_LEAD);
  if (!ipLimit.allowed) {
    return {
      success: false,
      error: `Too many enquiries submitted recently. Please wait ${ipLimit.retryAfterSeconds} seconds and try again.`,
    };
  }
  const phoneLimit = checkRateLimit(
    `lead:phone:${phone.replace(/\D/g, "").slice(-10)}`,
    RATE_LIMIT_POLICIES.PUBLIC_LEAD
  );
  if (!phoneLimit.allowed) {
    return {
      success: false,
      error: "We already received multiple enquiries from this phone number. Please try again later.",
    };
  }

  // 4. Require real database — NEVER simulate success
  if (!isSupabaseConfigured()) {
    return {
      success: false,
      error:
        "Live enquiry database is not configured in this environment. Please contact our sales desk directly by phone or WhatsApp.",
    };
  }

  const adminClient = createAdminClient() as any;
  if (!adminClient) {
    return {
      success: false,
      error: "Lead capture service is temporarily unavailable. Please call our sales desk directly.",
    };
  }

  const idempotencyKey = await buildLeadIdempotencyKey({ phone, message });

  // 5. Duplicate submission suppression
  const { data: existing } = await adminClient
    .from("public_leads")
    .select("reference_number")
    .eq("idempotency_key", idempotencyKey)
    .maybeSingle();

  if (existing?.reference_number) {
    return {
      success: true,
      referenceNumber: String(existing.reference_number),
      duplicate: true,
    };
  }

  const refNo = `LEAD-${new Date().getFullYear()}-${crypto.randomBytes(3).toString("hex").toUpperCase()}`;

  const { data: lead, error: insErr } = await adminClient
    .from("public_leads")
    .insert({
      reference_number: refNo,
      idempotency_key: idempotencyKey,
      name,
      phone,
      email: email || null,
      company_name: companyName || null,
      subject: subject || "Website Enquiry",
      message,
      source: "contact_form",
      status: "new",
      ip_address: clientIp !== "unknown" ? clientIp : null,
      user_agent: userAgent || null,
    })
    .select("id, reference_number")
    .single();

  if (insErr || !lead) {
    if (String((insErr as { code?: string })?.code) === "23505") {
      return { success: false, error: "Duplicate enquiry detected. Please wait a moment before resubmitting." };
    }
    return { success: false, error: toUserMessage(insErr, "Unable to save your enquiry right now.") };
  }

  // 6. Notify authorized sales staff via outbox queue + audit log
  try {
    await adminClient.from("notification_queue").insert({
      idempotency_key: `lead_new:in_app:${lead.id}`,
      event_type: "quote_sent",
      channel: "in_app",
      recipient: "sales_team",
      subject: `New Enquiry ${refNo} — ${name}`,
      body: `Lead ${refNo} from ${name} (${phone}): ${subject || "General Enquiry"}`,
      entity_type: "public_leads",
      entity_id: String(lead.id),
      status: "queued",
    });
    await recordAuditLog(adminClient, {
      actorId: null,
      action: "public_lead.created",
      resource: "public_leads",
      entityId: String(lead.id),
      ipAddress: clientIp,
      metadata: { reference_number: refNo, source: "contact_form" },
    });
  } catch (notifyErr) {
    console.warn("Lead notification enqueue skipped:", notifyErr);
  }

  revalidatePath("/admin/quotations");
  return { success: true, referenceNumber: String(lead.reference_number) };
}

export async function getPublicLeads(statusFilter?: string): Promise<PublicLeadRecord[]> {
  await requireStaffAccess((role) => hasPermission(role, "canAccessQuotations"));
  if (!isSupabaseConfigured()) return [];

  const supabase = (await createServerSupabaseClient()) as any;
  let query = supabase
    .from("public_leads")
    .select("id, reference_number, name, phone, email, company_name, subject, message, source, status, created_at")
    .order("created_at", { ascending: false })
    .limit(100);

  if (statusFilter && ["new", "contacted", "qualified", "converted", "spam", "closed"].includes(statusFilter)) {
    query = query.eq("status", statusFilter);
  }

  const { data, error } = await query;
  if (error) {
    console.error("getPublicLeads error:", error);
    return [];
  }
  return (data || []) as PublicLeadRecord[];
}

export async function updateLeadStatus(
  id: string,
  status: PublicLeadRecord["status"]
): Promise<{ success: boolean; error?: string }> {
  const auth = await authorizeStaffAction((role) => hasPermission(role, "canAccessQuotations"));
  if (!auth.ok) return { success: false, error: auth.error };
  if (!auth.isConfigured) return { success: false, error: "Database is not configured." };
  if (!isValidUuid(id)) return { success: false, error: "Invalid lead ID." };

  const supabase = (await createServerSupabaseClient()) as any;
  const { error } = await supabase
    .from("public_leads")
    .update({ status, updated_at: new Date().toISOString() })
    .eq("id", id);

  if (error) return { success: false, error: toUserMessage(error, "Failed to update lead status.") };

  await recordAuditLog(supabase, {
    actorId: auth.session?.userId ?? null,
    action: "public_lead.status_updated",
    resource: "public_leads",
    entityId: id,
    metadata: { status },
  });

  revalidatePath("/admin/quotations");
  return { success: true };
}

/**
 * Safe Automated Customer Notification Templates & Idempotency Helper.
 * Never evaluates code; escapes HTML entities for email outputs.
 */

export type NotificationEventType =
  | "quote_sent"
  | "quote_approved"
  | "invoice_issued"
  | "payment_received"
  | "payment_overdue"
  | "dispatch_created"
  | "delivery_update"
  | "mtc_verified";

export type NotificationChannel = "whatsapp" | "email" | "in_app";

export const DEFAULT_TEMPLATES: Record<
  NotificationEventType,
  { subject: string; body: string }
> = {
  quote_sent: {
    subject: "Quotation {{ref}} from SteelCore",
    body: "Hello {{customer}}, your steel quotation {{ref}} for ₹{{amount}} is ready (valid {{days}} days).",
  },
  quote_approved: {
    subject: "Quotation {{ref}} Approved",
    body: "Hello {{customer}}, quotation {{ref}} has been approved. Our dispatch team is preparing next steps.",
  },
  invoice_issued: {
    subject: "Tax Invoice {{ref}} Issued",
    body: "Hello {{customer}}, tax invoice {{ref}} for ₹{{amount}} has been issued. Due date: {{dueDate}}.",
  },
  payment_received: {
    subject: "Payment Receipt for {{ref}}",
    body: "Hello {{customer}}, we received ₹{{amount}} against {{ref}}. Remaining balance: ₹{{balance}}.",
  },
  payment_overdue: {
    subject: "Payment Reminder — Invoice {{ref}}",
    body: "Hello {{customer}}, invoice {{ref}} has an overdue balance of ₹{{balance}} (due {{dueDate}}). Please arrange settlement.",
  },
  dispatch_created: {
    subject: "Steel Dispatch {{ref}} Scheduled",
    body: "Hello {{customer}}, dispatch {{ref}} (Vehicle {{vehicle}}) is scheduled. Track live: {{trackingCode}}.",
  },
  delivery_update: {
    subject: "Delivery Status Update — {{ref}}",
    body: "Hello {{customer}}, update for dispatch {{ref}}: status is now {{status}} ({{location}}).",
  },
  mtc_verified: {
    subject: "Mill Test Certificate Verified — Heat {{heat}}",
    body: "Hello {{customer}}, MTC {{ref}} for heat number {{heat}} has been verified and attached to your order.",
  },
};

function escapeHtml(input: string): string {
  return input
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/**
 * Interpolates {{variable}} placeholders safely without dynamic eval.
 * Escapes HTML when rendering for email channel.
 */
export function renderNotificationTemplate(
  template: string,
  variables: Record<string, string | number | null | undefined>,
  channel: NotificationChannel
): string {
  return template.replace(/\{\{\s*([a-zA-Z0-9_]+)\s*\}\}/g, (_match, key: string) => {
    const raw = variables[key];
    const text = raw === null || raw === undefined ? "" : String(raw).slice(0, 240);
    return channel === "email" ? escapeHtml(text) : text;
  });
}

export function buildNotificationIdempotencyKey(params: {
  eventType: NotificationEventType;
  channel: NotificationChannel;
  entityId: string;
  discriminator?: string;
}): string {
  const parts = [
    params.eventType,
    params.channel,
    params.entityId.replace(/[^a-zA-Z0-9_-]/g, ""),
  ];
  if (params.discriminator) {
    parts.push(params.discriminator.replace(/[^a-zA-Z0-9_-]/g, ""));
  }
  return parts.join(":").slice(0, 128);
}

/** Validates an Indian vehicle registration plate loosely (e.g., KA01AB1234 or MH-12-DE-1433). */
export function isValidIndianPlate(value: string): boolean {
  const normalized = value.replace(/[\s-]/g, "").toUpperCase();
  return /^[A-Z]{2}\d{1,2}[A-Z]{0,3}\d{4}$/.test(normalized);
}

/** Checks dispatch payload weight against vehicle capacity (strict safety limit). */
export function checkVehiclePayload(params: {
  loadedWeightKg: number;
  maxPayloadTonnes: number;
}): { allowed: boolean; maxPayloadKg: number; utilizationPercent: number; overloadKg: number } {
  const maxPayloadKg = Math.round(params.maxPayloadTonnes * 1000 * 1000) / 1000;
  if (maxPayloadKg <= 0) {
    throw new Error("Vehicle maximum payload must be positive.");
  }
  const utilizationPercent = Math.round((params.loadedWeightKg / maxPayloadKg) * 10000) / 100;
  const overloadKg = Math.max(0, Math.round((params.loadedWeightKg - maxPayloadKg) * 1000) / 1000);
  return {
    allowed: params.loadedWeightKg <= maxPayloadKg,
    maxPayloadKg,
    utilizationPercent,
    overloadKg,
  };
}

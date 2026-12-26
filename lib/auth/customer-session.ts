import { createServerSupabaseClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { AppError } from "@/lib/errors";

export interface CurrentCustomerSession {
  userId: string;
  customerId: string;
  email: string;
  companyName: string;
  customerName: string;
}

/**
 * Resolves the authenticated customer portal session from `auth.uid()` -> `customer_accounts`.
 * NEVER accepts a customerId from client input — guaranteeing tenant isolation.
 */
export async function getCurrentCustomerSession(): Promise<CurrentCustomerSession | null> {
  if (!isSupabaseConfigured()) return null;

  try {
    const supabase = await createServerSupabaseClient();
    const {
      data: { user },
      error: authErr,
    } = await supabase.auth.getUser();

    if (authErr || !user) return null;

    const { data: acct, error: acctErr } = await supabase
      .from("customer_accounts")
      .select("customer_id, email, is_active")
      .eq("user_id", user.id)
      .eq("is_active", true)
      .maybeSingle();

    if (acctErr || !acct || !acct.customer_id) return null;

    const { data: cust } = await supabase
      .from("customers")
      .select("name, company_name")
      .eq("id", acct.customer_id)
      .maybeSingle();

    return {
      userId: user.id,
      customerId: acct.customer_id,
      email: acct.email || user.email || "",
      customerName: cust?.name || "Valued Customer",
      companyName: cust?.company_name || cust?.name || "Customer Account",
    };
  } catch {
    return null;
  }
}

export async function requireCustomerSession(): Promise<CurrentCustomerSession> {
  const session = await getCurrentCustomerSession();
  if (!session) {
    throw new AppError(
      "UNAUTHORIZED",
      "Customer portal sign-in required. Please sign in with an active customer account."
    );
  }
  return session;
}

/**
 * Pure stock authorization bucket helper — prevents exposing exact internal
 * warehouse counts, margins, or supplier lots to external customers.
 */
export function toAuthorizedStockLabel(rawQty: number, reorderLevel: number = 10): {
  status: "in_stock" | "limited" | "made_to_order";
  label: string;
} {
  const qty = Number(rawQty) || 0;
  if (qty <= 0) {
    return { status: "made_to_order", label: "Confirm Lead Time" };
  }
  if (qty <= Math.max(1, reorderLevel)) {
    return { status: "limited", label: "Limited Stock" };
  }
  return { status: "in_stock", label: "In Stock" };
}

/**
 * Honest payment gateway configuration detector.
 * Only enables online checkout if provider key, secret, AND webhook secret are all configured.
 */
export function getPaymentGatewayStatus(): {
  configured: boolean;
  provider: string | null;
  mode: "online_verified" | "offline_settlement";
} {
  const rzpKey = process.env.RAZORPAY_KEY_ID?.trim();
  const rzpSecret = process.env.RAZORPAY_KEY_SECRET?.trim();
  const rzpWebhook = process.env.RAZORPAY_WEBHOOK_SECRET?.trim();

  if (rzpKey && rzpSecret && rzpWebhook) {
    return { configured: true, provider: "razorpay", mode: "online_verified" };
  }

  return { configured: false, provider: null, mode: "offline_settlement" };
}

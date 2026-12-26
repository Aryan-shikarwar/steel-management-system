"use server";

import { headers } from "next/headers";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import {
  isValidEmail,
  normalizeSafeRedirectPath,
} from "@/lib/validations/schemas";
import {
  RATE_LIMIT_POLICIES,
  checkRateLimit,
  extractClientIp,
  resetRateLimit,
} from "@/lib/security/rate-limit";
import { recordAuditLog } from "@/lib/security/audit";

const GENERIC_LOGIN_ERROR = "Invalid email or password. Please verify your credentials.";
const GENERIC_RESET_MESSAGE =
  "If an account matches that email address, a password reset link has been sent.";

export async function loginWithPasswordAction(input: {
  email: string;
  password: string;
  redirectTo?: string | null;
}): Promise<{
  success: boolean;
  redirectTo?: string;
  error?: string;
}> {
  if (!isSupabaseConfigured()) {
    return {
      success: false,
      error: "Authentication service is not configured.",
    };
  }

  const reqHeaders = headers();
  const ip = extractClientIp((name) => reqHeaders.get(name));
  const userAgent = reqHeaders.get("user-agent") || null;

  const normalizedEmail = (input.email || "").trim().toLowerCase();
  const password = typeof input.password === "string" ? input.password : "";

  if (!normalizedEmail || !password || !isValidEmail(normalizedEmail)) {
    return { success: false, error: GENERIC_LOGIN_ERROR };
  }

  const ipLimit = checkRateLimit(`login:ip:${ip}`, {
    ...RATE_LIMIT_POLICIES.LOGIN,
    maxAttempts: 15,
  });
  const accountLimit = checkRateLimit(
    `login:acct:${normalizedEmail}:${ip}`,
    RATE_LIMIT_POLICIES.LOGIN
  );

  if (!ipLimit.allowed || !accountLimit.allowed) {
    const retryAfter = Math.max(ipLimit.retryAfterSeconds, accountLimit.retryAfterSeconds);
    return {
      success: false,
      error: `Too many login attempts. Please wait ${retryAfter} seconds before trying again.`,
    };
  }

  try {
    const supabase = await createServerSupabaseClient();
    const { data, error: authError } = await supabase.auth.signInWithPassword({
      email: normalizedEmail,
      password,
    });

    if (authError || !data.user) {
      await recordAuditLog(supabase as any, {
        actorId: null,
        action: "AUTH_LOGIN_FAILED",
        resource: "auth",
        ipAddress: ip,
        userAgent,
        metadata: { email_domain: normalizedEmail.split("@")[1] || "unknown" },
      });
      return { success: false, error: GENERIC_LOGIN_ERROR };
    }

    // Verify staff profile is active before granting admin access
    const { data: profile } = await supabase
      .from("profiles")
      .select("is_active")
      .eq("id", data.user.id)
      .maybeSingle();

    if (!profile || !profile.is_active) {
      await supabase.auth.signOut({ scope: "local" });
      await recordAuditLog(supabase as any, {
        actorId: data.user.id,
        action: "AUTH_LOGIN_DENIED_INACTIVE",
        resource: "auth",
        entityId: data.user.id,
        ipAddress: ip,
        userAgent,
      });
      return { success: false, error: GENERIC_LOGIN_ERROR };
    }

    resetRateLimit(`login:acct:${normalizedEmail}:${ip}`);

    await recordAuditLog(supabase as any, {
      actorId: data.user.id,
      action: "AUTH_LOGIN_SUCCESS",
      resource: "auth",
      entityId: data.user.id,
      ipAddress: ip,
      userAgent,
    });

    return {
      success: true,
      redirectTo: normalizeSafeRedirectPath(input.redirectTo, "/admin"),
    };
  } catch (err) {
    console.error("Login action error:", err);
    return { success: false, error: GENERIC_LOGIN_ERROR };
  }
}

export async function requestPasswordResetAction(input: {
  email: string;
}): Promise<{
  success: boolean;
  message: string;
}> {
  if (!isSupabaseConfigured()) {
    return {
      success: false,
      message: "Password reset service is not configured.",
    };
  }

  const reqHeaders = headers();
  const ip = extractClientIp((name) => reqHeaders.get(name));
  const userAgent = reqHeaders.get("user-agent") || null;
  const normalizedEmail = (input.email || "").trim().toLowerCase();

  const limit = checkRateLimit(
    `reset:${ip}:${normalizedEmail}`,
    RATE_LIMIT_POLICIES.PASSWORD_RESET
  );
  if (!limit.allowed) {
    // Still return generic phrasing without leaking whether account exists
    return {
      success: false,
      message: `Too many reset requests. Please try again in ${limit.retryAfterSeconds} seconds.`,
    };
  }

  if (!normalizedEmail || !isValidEmail(normalizedEmail)) {
    return { success: true, message: GENERIC_RESET_MESSAGE };
  }

  try {
    const siteUrl = process.env.NEXT_PUBLIC_SITE_URL?.trim() || "";
    const host = reqHeaders.get("x-forwarded-host") || reqHeaders.get("host") || "";
    const proto = reqHeaders.get("x-forwarded-proto") || "https";
    const baseOrigin = siteUrl || (host ? `${proto}://${host}` : "");
    const redirectTo = baseOrigin
      ? `${baseOrigin.replace(/\/$/, "")}/auth/callback?next=/admin/settings`
      : undefined;

    const supabase = await createServerSupabaseClient();
    await supabase.auth.resetPasswordForEmail(normalizedEmail, {
      redirectTo,
    });

    await recordAuditLog(supabase as any, {
      actorId: null,
      action: "AUTH_PASSWORD_RESET_REQUESTED",
      resource: "auth",
      ipAddress: ip,
      userAgent,
      metadata: { email_domain: normalizedEmail.split("@")[1] || "unknown" },
    });
  } catch (err) {
    console.error("Password reset request error:", err);
  }

  // Always return identical generic message to prevent account enumeration
  return { success: true, message: GENERIC_RESET_MESSAGE };
}

export async function logoutSessionAction(): Promise<{ success: boolean }> {
  if (!isSupabaseConfigured()) {
    return { success: true };
  }

  const reqHeaders = headers();
  const ip = extractClientIp((name) => reqHeaders.get(name));
  const userAgent = reqHeaders.get("user-agent") || null;

  try {
    const supabase = await createServerSupabaseClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (user) {
      await recordAuditLog(supabase as any, {
        actorId: user.id,
        action: "AUTH_LOGOUT_GLOBAL",
        resource: "auth",
        entityId: user.id,
        ipAddress: ip,
        userAgent,
      });
    }

    await supabase.auth.signOut({ scope: "global" });
    return { success: true };
  } catch (err) {
    console.error("Global logout error:", err);
    return { success: false };
  }
}

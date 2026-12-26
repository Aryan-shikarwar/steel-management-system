import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { cookies } from "next/headers";
import { createClient as createSupabaseClient, SupabaseClient } from "@supabase/supabase-js";
import { Database } from "@/types/database.types";
import { COOKIE_SECURITY_OPTIONS } from "@/lib/security/http";
import { getSupabaseEnv, getServiceRoleKey, isSupabaseConfigured } from "./env";

/**
 * Server-side Supabase client using cookie authentication.
 * Throws an explicit configuration error if credentials are missing.
 * No mock client or dummy keys are permitted.
 */
export async function createClient(): Promise<SupabaseClient<Database>> {
  const cookieStore = cookies();
  const { url, anonKey, isConfigured } = getSupabaseEnv();

  if (!isConfigured) {
    throw new Error(
      "Supabase server client initialization failed: Missing NEXT_PUBLIC_SUPABASE_URL or NEXT_PUBLIC_SUPABASE_ANON_KEY. Please provide valid environment variables in .env.local."
    );
  }

  return createServerClient<Database>(url, anonKey, {
    cookies: {
      get(name: string) {
        return cookieStore.get(name)?.value;
      },
      set(name: string, value: string, options: CookieOptions) {
        try {
          cookieStore.set({
            name,
            value,
            ...options,
            httpOnly: options.httpOnly ?? COOKIE_SECURITY_OPTIONS.httpOnly,
            sameSite: options.sameSite ?? COOKIE_SECURITY_OPTIONS.sameSite,
            secure: options.secure ?? COOKIE_SECURITY_OPTIONS.secure,
            path: options.path ?? COOKIE_SECURITY_OPTIONS.path,
          });
        } catch {
          // Handled via middleware
        }
      },
      remove(name: string, options: CookieOptions) {
        try {
          cookieStore.set({
            name,
            value: "",
            ...options,
            httpOnly: options.httpOnly ?? COOKIE_SECURITY_OPTIONS.httpOnly,
            sameSite: options.sameSite ?? COOKIE_SECURITY_OPTIONS.sameSite,
            secure: options.secure ?? COOKIE_SECURITY_OPTIONS.secure,
            path: options.path ?? COOKIE_SECURITY_OPTIONS.path,
          });
        } catch {
          // Handled via middleware
        }
      },
    },
  });
}

// Alias for server components and routes
export const createServerSupabaseClient = createClient;

/**
 * Public Server Supabase Client
 * Safe for static site generation (SSG) and unauthenticated public queries.
 * Does not read or write cookies.
 */
export function createPublicClient(): SupabaseClient<Database> {
  const { url, anonKey, isConfigured } = getSupabaseEnv();

  if (!isConfigured) {
    throw new Error(
      "Supabase public client initialization failed: Missing NEXT_PUBLIC_SUPABASE_URL or NEXT_PUBLIC_SUPABASE_ANON_KEY."
    );
  }

  return createSupabaseClient<Database>(url, anonKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });
}

/**
 * Privileged Service-Role Supabase Client
 * USE WITH EXTREME CAUTION: Bypasses Row Level Security (RLS).
 * Only to be used in verified internal administrative background routines.
 * NEVER call or expose to browser code.
 */
export function createAdminClient(): SupabaseClient<Database> {
  const { url } = getSupabaseEnv();
  const serviceRoleKey = getServiceRoleKey();

  if (!url || !serviceRoleKey || !isSupabaseConfigured()) {
    throw new Error(
      "Supabase Service Role client initialization failed: NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY must be configured."
    );
  }

  return createSupabaseClient<Database>(url, serviceRoleKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });
}

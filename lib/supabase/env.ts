/**
 * Supabase Environment Configuration Helper
 * Validates presence of Supabase keys and provides safe runtime access.
 */

export function isSupabaseConfigured(): boolean {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!url || !anonKey) return false;
  if (url.includes("your-project-id") || anonKey.includes("...")) return false;

  return url.startsWith("https://") && anonKey.length > 20;
}

export function getSupabaseEnv() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  return {
    url: url || "",
    anonKey: anonKey || "",
    isConfigured: isSupabaseConfigured(),
  };
}

export function getServiceRoleKey(): string {
  if (typeof window !== "undefined") {
    throw new Error("CRITICAL SECURITY VIOLATION: SUPABASE_SERVICE_ROLE_KEY cannot be accessed in the browser!");
  }
  return process.env.SUPABASE_SERVICE_ROLE_KEY || "";
}


import { NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { normalizeSafeRedirectPath } from "@/lib/validations/schemas";

export async function GET(request: Request) {
  const requestUrl = new URL(request.url);
  const code = requestUrl.searchParams.get("code");
  const next = normalizeSafeRedirectPath(requestUrl.searchParams.get("next"), "/admin");

  if (code) {
    try {
      const supabase = await createServerSupabaseClient();
      const { error } = await supabase.auth.exchangeCodeForSession(code);
      if (!error) {
        return NextResponse.redirect(new URL(next, requestUrl.origin));
      }
    } catch (err) {
      console.error("Auth callback error:", err);
    }
  }

  // Return user to login with error parameter if code exchange fails
  return NextResponse.redirect(
    new URL(`/admin/login?error=Could not authenticate session`, requestUrl.origin)
  );
}

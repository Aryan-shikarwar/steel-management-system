import { NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { normalizeSafeRedirectPath } from "@/lib/validations/schemas";

export async function GET(request: Request) {
  const requestUrl = new URL(request.url);
  const code = requestUrl.searchParams.get("code");
  const next = normalizeSafeRedirectPath(requestUrl.searchParams.get("next"), "/admin");

  const buildRedirect = (path: string) => {
    const res = NextResponse.redirect(new URL(path, requestUrl.origin));
    res.headers.set("Cache-Control", "private, no-store, max-age=0, must-revalidate");
    res.headers.set("X-Content-Type-Options", "nosniff");
    return res;
  };

  if (code) {
    try {
      const supabase = await createServerSupabaseClient();
      const { error } = await supabase.auth.exchangeCodeForSession(code);
      if (!error) {
        return buildRedirect(next);
      }
    } catch (err) {
      console.error("Auth callback error:", err);
    }
  }

  return buildRedirect("/admin/login?error=auth_failed");
}

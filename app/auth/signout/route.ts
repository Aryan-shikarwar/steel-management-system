import { NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { verifySameOrigin } from "@/lib/security/http";
import { recordAuditLog } from "@/lib/security/audit";
import { extractClientIp } from "@/lib/security/rate-limit";

export async function POST(request: Request) {
  if (!verifySameOrigin(request)) {
    return NextResponse.json({ error: "Cross-origin signout rejected." }, { status: 403 });
  }

  const requestUrl = new URL(request.url);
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
        ipAddress: extractClientIp((name) => request.headers.get(name)),
        userAgent: request.headers.get("user-agent"),
      });
    }

    await supabase.auth.signOut({ scope: "global" });
  } catch (err) {
    console.error("Signout error:", err);
  }

  const response = NextResponse.redirect(new URL("/admin/login", requestUrl.origin), {
    status: 302,
  });
  response.headers.set("Cache-Control", "private, no-store");
  return response;
}

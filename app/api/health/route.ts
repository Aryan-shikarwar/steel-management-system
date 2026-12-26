import { NextResponse } from "next/server";
import { isSupabaseConfigured } from "@/lib/supabase/env";

export const dynamic = "force-dynamic";

/**
 * Lightweight uptime monitoring endpoint.
 * Intentionally exposes NO secret values, internal hosts, stack traces,
 * or specific security-control posture (e.g., backup key / cron secret presence).
 */
export async function GET() {
  const dbConfigured = isSupabaseConfigured();

  return NextResponse.json(
    {
      status: dbConfigured ? "ok" : "degraded",
      timestamp: new Date().toISOString(),
      checks: {
        app: "up",
        database: dbConfigured ? "configured" : "unconfigured",
      },
    },
    {
      status: dbConfigured ? 200 : 503,
      headers: {
        "Cache-Control": "private, no-store, max-age=0, must-revalidate",
        "X-Content-Type-Options": "nosniff",
      },
    }
  );
}

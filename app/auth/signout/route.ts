import { NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";

export async function POST(request: Request) {
  const requestUrl = new URL(request.url);
  try {
    const supabase = await createServerSupabaseClient();
    await supabase.auth.signOut();
  } catch (err) {
    console.error("Signout error:", err);
  }

  return NextResponse.redirect(new URL("/admin/login", requestUrl.origin), {
    status: 302,
  });
}

export async function GET(request: Request) {
  return POST(request);
}

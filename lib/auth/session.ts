import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import {
  resolveStaffSessionFromRows,
  type ResolvedStaffSession,
} from "./roles.ts";

export type CurrentStaffSession = ResolvedStaffSession;
export { resolveStaffSessionFromRows };

export async function getCurrentStaffSession(): Promise<CurrentStaffSession | null> {
  if (!isSupabaseConfigured()) {
    return null;
  }

  try {
    const supabase = await createClient();
    const {
      data: { user },
      error: userError,
    } = await supabase.auth.getUser();

    if (userError || !user) {
      return null;
    }

    // Retrieve staff profile and ALL assigned roles (multi-role safe — never .maybeSingle())
    const [{ data: profile }, { data: roleRows, error: roleError }] = await Promise.all([
      supabase
        .from("profiles")
        .select("full_name, department, is_active")
        .eq("id", user.id)
        .maybeSingle(),
      supabase.from("user_roles").select("role").eq("user_id", user.id),
    ]);

    if (roleError) {
      console.error("Error retrieving user roles:", roleError);
      return null;
    }

    return resolveStaffSessionFromRows(user, profile, roleRows);
  } catch (err) {
    console.error("Error retrieving staff session:", err);
    return null;
  }
}

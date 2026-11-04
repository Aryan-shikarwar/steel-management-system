import { createClient } from "@/lib/supabase/server";
import { UserRoleType } from "@/types/database.types";
import { isSupabaseConfigured } from "@/lib/supabase/env";

export interface CurrentStaffSession {
  userId: string;
  email: string;
  fullName: string;
  department: string | null;
  role: UserRoleType;
  isConfigured: boolean;
}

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

    // Retrieve staff profile and role
    const { data: profile } = await supabase
      .from("profiles")
      .select("full_name, department, is_active")
      .eq("id", user.id)
      .maybeSingle();

    const { data: userRole } = await supabase
      .from("user_roles")
      .select("role")
      .eq("user_id", user.id)
      .maybeSingle();

    // Inactive staff members or users without verified roles are strictly denied access
    if (!profile || !profile.is_active || !userRole?.role) {
      return null;
    }

    return {
      userId: user.id,
      email: user.email || "",
      fullName: profile.full_name || user.email?.split("@")[0] || "Staff Member",
      department: profile.department || null,
      role: userRole.role as UserRoleType,
      isConfigured: true,
    };
  } catch (err) {
    console.error("Error retrieving staff session:", err);
    return null;
  }
}

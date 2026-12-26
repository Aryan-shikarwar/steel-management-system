import { AppError } from "@/lib/errors";
import { getCurrentStaffSession, type CurrentStaffSession } from "@/lib/auth/session";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import type { UserRoleType } from "@/types/database.types";

export type RolePredicate = (role: UserRoleType | null | undefined) => boolean;

/**
 * Centralized server-side authorization guard for Server Actions returning `{ success, error }`.
 * - When Supabase is configured: strictly requires an active staff session and passing role check.
 * - When Supabase is NOT configured (local preview mode): returns `{ ok: true, session: null }`
 *   so existing offline preview flows continue to function without dummy credentials.
 */
export async function authorizeStaffAction(
  predicate?: RolePredicate,
  forbiddenMessage: string = "You do not have permission to perform this action."
): Promise<
  | { ok: true; session: CurrentStaffSession | null; isConfigured: boolean }
  | { ok: false; error: string; code: "UNAUTHORIZED" | "FORBIDDEN" }
> {
  const isConfigured = isSupabaseConfigured();
  if (!isConfigured) {
    // Fail closed unconditionally in production; only allow offline preview in non-production
    if (process.env.NODE_ENV === "production") {
      return {
        ok: false,
        code: "UNAUTHORIZED",
        error: "Authentication service is unavailable. Access denied.",
      };
    }
    return { ok: true, session: null, isConfigured: false };
  }

  const session = await getCurrentStaffSession();
  if (!session) {
    return {
      ok: false,
      code: "UNAUTHORIZED",
      error: "Authentication required. Please sign in with an active staff account.",
    };
  }

  if (predicate && !predicate(session.role)) {
    return {
      ok: false,
      code: "FORBIDDEN",
      error: forbiddenMessage,
    };
  }

  return { ok: true, session, isConfigured: true };
}

/**
 * Throwing variant for read Server Actions that return data payloads directly.
 */
export async function requireStaffAccess(
  predicate?: RolePredicate,
  forbiddenMessage: string = "Forbidden: insufficient role permissions."
): Promise<{ session: CurrentStaffSession | null; isConfigured: boolean }> {
  const result = await authorizeStaffAction(predicate, forbiddenMessage);
  if (!result.ok) {
    throw new AppError(result.code, result.error);
  }
  return { session: result.session, isConfigured: result.isConfigured };
}

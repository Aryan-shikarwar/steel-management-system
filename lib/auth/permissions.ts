import type { UserRoleType } from "@/types/database.types";
import { ROLE_PERMISSIONS } from "./roles.ts";

export function hasPermission(
  role: UserRoleType | null | undefined,
  permission: keyof (typeof ROLE_PERMISSIONS)["owner"]
): boolean {
  if (!role) return false;
  const def = ROLE_PERMISSIONS[role];
  if (!def) return false;
  return Boolean(def[permission]);
}

export function isOwnerOrAdmin(role: UserRoleType | null | undefined): boolean {
  return role === "owner" || role === "admin";
}

export function canManageSettings(role: UserRoleType | null | undefined): boolean {
  return role === "owner" || role === "admin";
}

export function canCreateStockMovement(role: UserRoleType | null | undefined): boolean {
  return role === "owner" || role === "admin" || role === "inventory_staff";
}

export function canManageQuotations(role: UserRoleType | null | undefined): boolean {
  return role === "owner" || role === "admin" || role === "sales_staff";
}

export function canManageBilling(role: UserRoleType | null | undefined): boolean {
  return role === "owner" || role === "admin" || role === "sales_staff";
}


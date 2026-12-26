import type { UserRoleType } from "@/types/database.types";
import { CANONICAL_ROLE_PERMISSIONS, normalizeRole, type RoleDefinition } from "./roles.ts";

export type PermissionKey = Exclude<keyof RoleDefinition, "name" | "description" | "maxDiscountPercent">;

export function hasPermission(
  role: UserRoleType | null | undefined,
  permission: PermissionKey
): boolean {
  const canonical = normalizeRole(role);
  if (!canonical) return false;
  return Boolean(CANONICAL_ROLE_PERMISSIONS[canonical][permission]);
}

export function getRoleMaxDiscountPercent(role: UserRoleType | null | undefined): number {
  const canonical = normalizeRole(role);
  if (!canonical) return 0;
  return CANONICAL_ROLE_PERMISSIONS[canonical].maxDiscountPercent;
}

export function isSuperAdmin(role: UserRoleType | null | undefined): boolean {
  return normalizeRole(role) === "super_admin";
}

export function isOwnerOrAdmin(role: UserRoleType | null | undefined): boolean {
  const canonical = normalizeRole(role);
  return canonical === "super_admin" || canonical === "owner";
}

export function isExecutiveOrManager(role: UserRoleType | null | undefined): boolean {
  const canonical = normalizeRole(role);
  return canonical === "super_admin" || canonical === "owner" || canonical === "manager";
}

export function canManageSettings(role: UserRoleType | null | undefined): boolean {
  return hasPermission(role, "canManageSettings");
}

export function canManageUsers(role: UserRoleType | null | undefined): boolean {
  return hasPermission(role, "canManageUsers");
}

export function canViewAuditLogs(role: UserRoleType | null | undefined): boolean {
  return hasPermission(role, "canViewAuditLogs");
}

export function canCreateStockMovement(role: UserRoleType | null | undefined): boolean {
  return hasPermission(role, "canRecordStockMovement");
}

export function canOverrideNegativeStock(role: UserRoleType | null | undefined): boolean {
  return hasPermission(role, "canOverrideNegativeStock");
}

export function canApproveLargeStockAdjustment(role: UserRoleType | null | undefined): boolean {
  return hasPermission(role, "canApproveLargeStockAdjustment");
}

export function canManageCatalog(role: UserRoleType | null | undefined): boolean {
  return hasPermission(role, "canCreateProduct") || hasPermission(role, "canEditProduct");
}

export function canManageSuppliers(role: UserRoleType | null | undefined): boolean {
  return hasPermission(role, "canManageSuppliers");
}

export function canViewSuppliers(role: UserRoleType | null | undefined): boolean {
  return hasPermission(role, "canAccessSuppliers");
}

export function canCreatePurchase(role: UserRoleType | null | undefined): boolean {
  return hasPermission(role, "canCreatePurchase");
}

export function canManageQuotations(role: UserRoleType | null | undefined): boolean {
  return hasPermission(role, "canAccessQuotations");
}

export function canManageBilling(role: UserRoleType | null | undefined): boolean {
  return hasPermission(role, "canCreateInvoice") || hasPermission(role, "canFinalizeInvoice");
}

export function canViewBilling(role: UserRoleType | null | undefined): boolean {
  return hasPermission(role, "canAccessInvoicing");
}

export function canCancelInvoice(role: UserRoleType | null | undefined): boolean {
  return hasPermission(role, "canCancelInvoice");
}

export function canApproveDiscount(role: UserRoleType | null | undefined): boolean {
  return hasPermission(role, "canApproveDiscount");
}

export function canRecordPayment(role: UserRoleType | null | undefined): boolean {
  return hasPermission(role, "canRecordPayment");
}

export function canViewPayments(role: UserRoleType | null | undefined): boolean {
  return hasPermission(role, "canViewPayments");
}

export function canManageCustomers(role: UserRoleType | null | undefined): boolean {
  return hasPermission(role, "canManageCustomers");
}

export function canViewCustomers(role: UserRoleType | null | undefined): boolean {
  return hasPermission(role, "canViewCustomers");
}

export function canDispatchWhatsApp(role: UserRoleType | null | undefined): boolean {
  return hasPermission(role, "canDispatchWhatsApp");
}

export function canViewStorage(role: UserRoleType | null | undefined): boolean {
  return hasPermission(role, "canViewStorage");
}

export function canManageStorage(role: UserRoleType | null | undefined): boolean {
  return hasPermission(role, "canManageStorage");
}

export function canManageBackups(role: UserRoleType | null | undefined): boolean {
  return hasPermission(role, "canManageBackups");
}

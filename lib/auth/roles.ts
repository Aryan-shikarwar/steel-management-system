import type { CanonicalUserRoleType, UserRoleType } from "@/types/database.types";

export const ROLES = {
  SUPER_ADMIN: "super_admin",
  OWNER: "owner",
  MANAGER: "manager",
  ACCOUNTANT: "accountant",
  INVENTORY_MANAGER: "inventory_manager",
  SALES_EXECUTIVE: "sales_executive",
  WAREHOUSE_STAFF: "warehouse_staff",
  AUDITOR: "auditor",
  // Legacy aliases retained for backwards compatibility with pre-013 database rows
  ADMIN: "admin",
  SALES: "sales_staff",
  INVENTORY: "inventory_staff",
} as const satisfies Record<string, UserRoleType>;

/**
 * Normalizes legacy DB role names into the 8 canonical RBAC roles.
 */
export function normalizeRole(
  role: UserRoleType | string | null | undefined
): CanonicalUserRoleType | null {
  if (!role) return null;
  switch (role) {
    case "super_admin":
    case "owner":
    case "manager":
    case "accountant":
    case "inventory_manager":
    case "sales_executive":
    case "warehouse_staff":
    case "auditor":
      return role;
    case "admin":
      return "manager";
    case "sales_staff":
      return "sales_executive";
    case "inventory_staff":
      return "inventory_manager";
    default:
      return null;
  }
}

export const ROLE_RANK: Record<CanonicalUserRoleType, number> = {
  super_admin: 100,
  owner: 90,
  manager: 70,
  accountant: 55,
  inventory_manager: 50,
  sales_executive: 40,
  warehouse_staff: 20,
  auditor: 10,
};

/**
 * Exact mirror of PostgreSQL `public.current_user_role()` ORDER BY CASE precedence
 * (Migration 014: 20261225000014_security_hardening_rbac_rls.sql).
 * Lower number = higher authority.
 */
export const DB_ROLE_PRECEDENCE: Record<UserRoleType, number> = {
  super_admin: 1,
  owner: 2,
  manager: 3,
  admin: 4,
  accountant: 5,
  inventory_manager: 6,
  inventory_staff: 7,
  sales_executive: 8,
  sales_staff: 9,
  warehouse_staff: 10,
  auditor: 11,
};

export interface ResolvedStaffRoles {
  /** Highest-authority canonical role (matches PostgreSQL current_user_role()). */
  role: CanonicalUserRoleType;
  /** Highest-authority raw DB role before legacy normalization. */
  rawRole: UserRoleType;
  /** Deduplicated authorized canonical roles sorted highest-authority first. */
  roles: CanonicalUserRoleType[];
  /** Deduplicated authorized raw DB roles sorted highest-authority first. */
  rawRoles: UserRoleType[];
}

/**
 * Deterministically resolves a user's multi-role assignment into a single
 * primary canonical role matching PostgreSQL precedence.
 * Unknown/unrecognized role strings are discarded (never escalated).
 */
export function resolveHighestStaffRole(
  rawInputs: readonly (string | null | undefined)[] | null | undefined
): ResolvedStaffRoles | null {
  if (!rawInputs || rawInputs.length === 0) return null;

  const validRawSet = new Set<UserRoleType>();
  for (const item of rawInputs) {
    if (!item || typeof item !== "string") continue;
    const trimmed = item.trim();
    if (Object.prototype.hasOwnProperty.call(DB_ROLE_PRECEDENCE, trimmed)) {
      validRawSet.add(trimmed as UserRoleType);
    }
  }

  if (validRawSet.size === 0) return null;

  const sortedRaw = Array.from(validRawSet).sort(
    (a, b) => DB_ROLE_PRECEDENCE[a] - DB_ROLE_PRECEDENCE[b]
  );

  const canonicalSet = new Set<CanonicalUserRoleType>();
  for (const raw of sortedRaw) {
    const normalized = normalizeRole(raw);
    if (normalized) canonicalSet.add(normalized);
  }

  const sortedCanonical = Array.from(canonicalSet).sort(
    (a, b) => DB_ROLE_PRECEDENCE[a] - DB_ROLE_PRECEDENCE[b]
  );

  if (sortedCanonical.length === 0) return null;

  return {
    role: sortedCanonical[0],
    rawRole: sortedRaw[0],
    roles: sortedCanonical,
    rawRoles: sortedRaw,
  };
}

export interface ResolvedStaffSession {
  userId: string;
  email: string;
  fullName: string;
  department: string | null;
  role: CanonicalUserRoleType;
  roles: CanonicalUserRoleType[];
  rawRoles: UserRoleType[];
  isConfigured: boolean;
}

/**
 * Pure deterministic session resolver — directly unit-testable (zero Next/Supabase
 * runtime imports) and mirrors PostgreSQL `public.current_user_role()` semantics.
 */
export function resolveStaffSessionFromRows(
  user: { id: string; email?: string | null } | null | undefined,
  profile: { full_name?: string | null; department?: string | null; is_active?: boolean | null } | null | undefined,
  roleRows: readonly { role?: string | null }[] | null | undefined
): ResolvedStaffSession | null {
  if (!user?.id) return null;
  if (!profile || profile.is_active !== true) return null;

  const resolved = resolveHighestStaffRole((roleRows || []).map((r) => r?.role));
  if (!resolved) return null;

  return {
    userId: user.id,
    email: user.email || "",
    fullName: profile.full_name || user.email?.split("@")[0] || "Staff Member",
    department: profile.department || null,
    role: resolved.role,
    roles: resolved.roles,
    rawRoles: resolved.rawRoles,
    isConfigured: true,
  };
}

export interface RoleDefinition {
  name: string;
  description: string;
  maxDiscountPercent: number;
  // Core module access
  canAccessInventory: boolean;
  canAccessQuotations: boolean;
  canAccessInvoicing: boolean;
  canAccessSuppliers: boolean;
  canAccessSettings: boolean;
  canAccessAuditLogs: boolean;
  // Granular sensitive action permissions
  canManageUsers: boolean;
  canCreateProduct: boolean;
  canEditProduct: boolean;
  canArchiveProduct: boolean;
  canRecordStockMovement: boolean;
  canOverrideNegativeStock: boolean;
  canApproveLargeStockAdjustment: boolean;
  canCreatePurchase: boolean;
  canManageSuppliers: boolean;
  canManageCustomers: boolean;
  canViewCustomers: boolean;
  canCreateInvoice: boolean;
  canFinalizeInvoice: boolean;
  canCancelInvoice: boolean;
  canApproveDiscount: boolean;
  canRecordPayment: boolean;
  canViewPayments: boolean;
  canDispatchWhatsApp: boolean;
  canManageStorage: boolean;
  canViewStorage: boolean;
  canManageBackups: boolean;
  canManageSettings: boolean;
  canViewAuditLogs: boolean;
}

export const CANONICAL_ROLE_PERMISSIONS: Record<CanonicalUserRoleType, RoleDefinition> = {
  super_admin: {
    name: "Super Admin",
    description: "Unrestricted platform security, RBAC governance, backups, and ERP administration.",
    maxDiscountPercent: 100,
    canAccessInventory: true,
    canAccessQuotations: true,
    canAccessInvoicing: true,
    canAccessSuppliers: true,
    canAccessSettings: true,
    canAccessAuditLogs: true,
    canManageUsers: true,
    canCreateProduct: true,
    canEditProduct: true,
    canArchiveProduct: true,
    canRecordStockMovement: true,
    canOverrideNegativeStock: true,
    canApproveLargeStockAdjustment: true,
    canCreatePurchase: true,
    canManageSuppliers: true,
    canManageCustomers: true,
    canViewCustomers: true,
    canCreateInvoice: true,
    canFinalizeInvoice: true,
    canCancelInvoice: true,
    canApproveDiscount: true,
    canRecordPayment: true,
    canViewPayments: true,
    canDispatchWhatsApp: true,
    canManageStorage: true,
    canViewStorage: true,
    canManageBackups: true,
    canManageSettings: true,
    canViewAuditLogs: true,
  },
  owner: {
    name: "Business Owner",
    description: "Full business authority across financials, approvals, GST settings, backups, and staff.",
    maxDiscountPercent: 100,
    canAccessInventory: true,
    canAccessQuotations: true,
    canAccessInvoicing: true,
    canAccessSuppliers: true,
    canAccessSettings: true,
    canAccessAuditLogs: true,
    canManageUsers: true,
    canCreateProduct: true,
    canEditProduct: true,
    canArchiveProduct: true,
    canRecordStockMovement: true,
    canOverrideNegativeStock: true,
    canApproveLargeStockAdjustment: true,
    canCreatePurchase: true,
    canManageSuppliers: true,
    canManageCustomers: true,
    canViewCustomers: true,
    canCreateInvoice: true,
    canFinalizeInvoice: true,
    canCancelInvoice: true,
    canApproveDiscount: true,
    canRecordPayment: true,
    canViewPayments: true,
    canDispatchWhatsApp: true,
    canManageStorage: true,
    canViewStorage: true,
    canManageBackups: true,
    canManageSettings: true,
    canViewAuditLogs: true,
  },
  manager: {
    name: "Operations Manager",
    description: "Manages daily operations, discount/stock approvals, invoicing, inventory, and suppliers.",
    maxDiscountPercent: 15,
    canAccessInventory: true,
    canAccessQuotations: true,
    canAccessInvoicing: true,
    canAccessSuppliers: true,
    canAccessSettings: false,
    canAccessAuditLogs: true,
    canManageUsers: false,
    canCreateProduct: true,
    canEditProduct: true,
    canArchiveProduct: true,
    canRecordStockMovement: true,
    canOverrideNegativeStock: false,
    canApproveLargeStockAdjustment: true,
    canCreatePurchase: true,
    canManageSuppliers: true,
    canManageCustomers: true,
    canViewCustomers: true,
    canCreateInvoice: true,
    canFinalizeInvoice: true,
    canCancelInvoice: true,
    canApproveDiscount: true,
    canRecordPayment: true,
    canViewPayments: true,
    canDispatchWhatsApp: true,
    canManageStorage: false,
    canViewStorage: true,
    canManageBackups: false,
    canManageSettings: false,
    canViewAuditLogs: true,
  },
  accountant: {
    name: "Accountant",
    description: "Manages payments, billing verification, GST reconciliation, and financial reporting.",
    maxDiscountPercent: 0,
    canAccessInventory: true,
    canAccessQuotations: false,
    canAccessInvoicing: true,
    canAccessSuppliers: true,
    canAccessSettings: false,
    canAccessAuditLogs: true,
    canManageUsers: false,
    canCreateProduct: false,
    canEditProduct: false,
    canArchiveProduct: false,
    canRecordStockMovement: false,
    canOverrideNegativeStock: false,
    canApproveLargeStockAdjustment: false,
    canCreatePurchase: false,
    canManageSuppliers: false,
    canManageCustomers: false,
    canViewCustomers: true,
    canCreateInvoice: false,
    canFinalizeInvoice: true,
    canCancelInvoice: false,
    canApproveDiscount: false,
    canRecordPayment: true,
    canViewPayments: true,
    canDispatchWhatsApp: true,
    canManageStorage: false,
    canViewStorage: true,
    canManageBackups: false,
    canManageSettings: false,
    canViewAuditLogs: true,
  },
  inventory_manager: {
    name: "Inventory Manager",
    description: "Owns catalog, inward purchases, suppliers, stock reconciliations, and warehouse allocations.",
    maxDiscountPercent: 0,
    canAccessInventory: true,
    canAccessQuotations: false,
    canAccessInvoicing: false,
    canAccessSuppliers: true,
    canAccessSettings: false,
    canAccessAuditLogs: false,
    canManageUsers: false,
    canCreateProduct: true,
    canEditProduct: true,
    canArchiveProduct: true,
    canRecordStockMovement: true,
    canOverrideNegativeStock: false,
    canApproveLargeStockAdjustment: true,
    canCreatePurchase: true,
    canManageSuppliers: true,
    canManageCustomers: false,
    canViewCustomers: false,
    canCreateInvoice: false,
    canFinalizeInvoice: false,
    canCancelInvoice: false,
    canApproveDiscount: false,
    canRecordPayment: false,
    canViewPayments: false,
    canDispatchWhatsApp: false,
    canManageStorage: false,
    canViewStorage: false,
    canManageBackups: false,
    canManageSettings: false,
    canViewAuditLogs: false,
  },
  sales_executive: {
    name: "Sales Executive",
    description: "Handles customer enquiries, quotations, drafts, and standard-rate invoices (up to 5% discount).",
    maxDiscountPercent: 5,
    canAccessInventory: true,
    canAccessQuotations: true,
    canAccessInvoicing: true,
    canAccessSuppliers: false,
    canAccessSettings: false,
    canAccessAuditLogs: false,
    canManageUsers: false,
    canCreateProduct: false,
    canEditProduct: false,
    canArchiveProduct: false,
    canRecordStockMovement: false,
    canOverrideNegativeStock: false,
    canApproveLargeStockAdjustment: false,
    canCreatePurchase: false,
    canManageSuppliers: false,
    canManageCustomers: true,
    canViewCustomers: true,
    canCreateInvoice: true,
    canFinalizeInvoice: false,
    canCancelInvoice: false,
    canApproveDiscount: false,
    canRecordPayment: false,
    canViewPayments: true,
    canDispatchWhatsApp: true,
    canManageStorage: false,
    canViewStorage: false,
    canManageBackups: false,
    canManageSettings: false,
    canViewAuditLogs: false,
  },
  warehouse_staff: {
    name: "Warehouse Staff",
    description: "Records physical stock movements and inward goods receipts within standard thresholds.",
    maxDiscountPercent: 0,
    canAccessInventory: true,
    canAccessQuotations: false,
    canAccessInvoicing: false,
    canAccessSuppliers: false,
    canAccessSettings: false,
    canAccessAuditLogs: false,
    canManageUsers: false,
    canCreateProduct: false,
    canEditProduct: false,
    canArchiveProduct: false,
    canRecordStockMovement: true,
    canOverrideNegativeStock: false,
    canApproveLargeStockAdjustment: false,
    canCreatePurchase: true,
    canManageSuppliers: false,
    canManageCustomers: false,
    canViewCustomers: false,
    canCreateInvoice: false,
    canFinalizeInvoice: false,
    canCancelInvoice: false,
    canApproveDiscount: false,
    canRecordPayment: false,
    canViewPayments: false,
    canDispatchWhatsApp: false,
    canManageStorage: false,
    canViewStorage: false,
    canManageBackups: false,
    canManageSettings: false,
    canViewAuditLogs: false,
  },
  auditor: {
    name: "Auditor",
    description: "Strictly read-only access to invoices, payments, inventory, storage status, and audit logs.",
    maxDiscountPercent: 0,
    canAccessInventory: true,
    canAccessQuotations: true,
    canAccessInvoicing: true,
    canAccessSuppliers: true,
    canAccessSettings: false,
    canAccessAuditLogs: true,
    canManageUsers: false,
    canCreateProduct: false,
    canEditProduct: false,
    canArchiveProduct: false,
    canRecordStockMovement: false,
    canOverrideNegativeStock: false,
    canApproveLargeStockAdjustment: false,
    canCreatePurchase: false,
    canManageSuppliers: false,
    canManageCustomers: false,
    canViewCustomers: true,
    canCreateInvoice: false,
    canFinalizeInvoice: false,
    canCancelInvoice: false,
    canApproveDiscount: false,
    canRecordPayment: false,
    canViewPayments: true,
    canDispatchWhatsApp: false,
    canManageStorage: false,
    canViewStorage: true,
    canManageBackups: false,
    canManageSettings: false,
    canViewAuditLogs: true,
  },
};

export const ROLE_PERMISSIONS: Record<UserRoleType, RoleDefinition> = {
  ...CANONICAL_ROLE_PERMISSIONS,
  admin: CANONICAL_ROLE_PERMISSIONS.manager,
  sales_staff: CANONICAL_ROLE_PERMISSIONS.sales_executive,
  inventory_staff: CANONICAL_ROLE_PERMISSIONS.inventory_manager,
};

/**
 * Prevents privilege escalation when granting or revoking roles.
 * - Only `super_admin` may grant/revoke `super_admin`.
 * - Only `super_admin` or `owner` may grant/revoke `owner`.
 * - No user may grant a role strictly higher than their own.
 */
export function canGrantRole(
  actorRole: UserRoleType | null | undefined,
  targetRole: UserRoleType | null | undefined
): boolean {
  const actor = normalizeRole(actorRole);
  const target = normalizeRole(targetRole);
  if (!actor || !target) return false;
  if (!CANONICAL_ROLE_PERMISSIONS[actor].canManageUsers) return false;
  if (target === "super_admin") return actor === "super_admin";
  if (target === "owner") return actor === "super_admin" || actor === "owner";
  return ROLE_RANK[actor] > ROLE_RANK[target];
}

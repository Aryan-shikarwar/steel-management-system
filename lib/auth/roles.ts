import type { UserRoleType } from "@/types/database.types";

export const ROLES: Record<string, UserRoleType> = {
  OWNER: "owner",
  ADMIN: "admin",
  SALES: "sales_staff",
  INVENTORY: "inventory_staff",
} as const;

export interface RoleDefinition {
  name: string;
  description: string;
  canAccessInventory: boolean;
  canAccessQuotations: boolean;
  canAccessInvoicing: boolean;
  canAccessSuppliers: boolean;
  canAccessSettings: boolean;
  canAccessAuditLogs: boolean;
}

export const ROLE_PERMISSIONS: Record<UserRoleType, RoleDefinition> = {
  owner: {
    name: "Business Owner",
    description: "Full organizational authority across ERP, GST settings, financial reports and user provisioning.",
    canAccessInventory: true,
    canAccessQuotations: true,
    canAccessInvoicing: true,
    canAccessSuppliers: true,
    canAccessSettings: true,
    canAccessAuditLogs: true,
  },
  admin: {
    name: "System Administrator",
    description: "Manages day-to-day operations, inventory, customer accounts, and staff permissions.",
    canAccessInventory: true,
    canAccessQuotations: true,
    canAccessInvoicing: true,
    canAccessSuppliers: true,
    canAccessSettings: true,
    canAccessAuditLogs: true,
  },
  sales_staff: {
    name: "Sales Desk Officer",
    description: "Handles customer inquiries, builds formal quotations, and creates invoices.",
    canAccessInventory: true, // View stock availability only
    canAccessQuotations: true,
    canAccessInvoicing: true,
    canAccessSuppliers: false,
    canAccessSettings: false,
    canAccessAuditLogs: false,
  },
  inventory_staff: {
    name: "Yard & Inventory Clerk",
    description: "Records inward steel consignments, physical weighment logs, and yard stock movements.",
    canAccessInventory: true,
    canAccessQuotations: false,
    canAccessInvoicing: false,
    canAccessSuppliers: true,
    canAccessSettings: false,
    canAccessAuditLogs: false,
  },
};


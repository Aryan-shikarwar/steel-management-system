import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { canGrantRole, normalizeRole } from "../../lib/auth/roles.ts";
import {
  canApproveDiscount,
  canApproveLargeStockAdjustment,
  canCancelInvoice,
  canCreatePurchase,
  canCreateStockMovement,
  canManageBackups,
  canManageCatalog,
  canManageCustomers,
  canManageSettings,
  canManageStorage,
  canManageSuppliers,
  canOverrideNegativeStock,
  canRecordPayment,
  canViewAuditLogs,
  canViewBilling,
  canViewPayments,
  canViewStorage,
  getRoleMaxDiscountPercent,
  hasPermission,
  isOwnerOrAdmin,
  isSuperAdmin,
} from "../../lib/auth/permissions.ts";

describe("8-role granular RBAC matrix", () => {
  it("normalizes all 8 canonical roles and 3 legacy DB aliases", () => {
    assert.equal(normalizeRole("super_admin"), "super_admin");
    assert.equal(normalizeRole("owner"), "owner");
    assert.equal(normalizeRole("manager"), "manager");
    assert.equal(normalizeRole("accountant"), "accountant");
    assert.equal(normalizeRole("inventory_manager"), "inventory_manager");
    assert.equal(normalizeRole("sales_executive"), "sales_executive");
    assert.equal(normalizeRole("warehouse_staff"), "warehouse_staff");
    assert.equal(normalizeRole("auditor"), "auditor");
    assert.equal(normalizeRole("admin"), "manager");
    assert.equal(normalizeRole("sales_staff"), "sales_executive");
    assert.equal(normalizeRole("inventory_staff"), "inventory_manager");
    assert.equal(normalizeRole("unknown_role" as any), null);
  });

  it("enforces least-privilege separation of duties", () => {
    // Super Admin & Owner
    assert.equal(isSuperAdmin("super_admin"), true);
    assert.equal(isSuperAdmin("owner"), false);
    assert.equal(isOwnerOrAdmin("owner"), true);
    assert.equal(isOwnerOrAdmin("manager"), false);
    assert.equal(canManageSettings("owner"), true);
    assert.equal(canManageSettings("manager"), false);
    assert.equal(canManageBackups("super_admin"), true);
    assert.equal(canManageBackups("accountant"), false);
    assert.equal(canManageStorage("owner"), true);
    assert.equal(canManageStorage("manager"), false);

    // Accountant: payments/finalize/read, NO inventory/customer/cancel/discount approval
    assert.equal(canRecordPayment("accountant"), true);
    assert.equal(hasPermission("accountant", "canFinalizeInvoice"), true);
    assert.equal(canCancelInvoice("accountant"), false);
    assert.equal(canCreateStockMovement("accountant"), false);
    assert.equal(canManageCustomers("accountant"), false);
    assert.equal(canApproveDiscount("accountant"), false);
    assert.equal(canViewAuditLogs("accountant"), true);

    // Sales Executive: draft/create invoice + customers, NO payments/cancel/stock/suppliers
    assert.equal(hasPermission("sales_executive", "canCreateInvoice"), true);
    assert.equal(canManageCustomers("sales_executive"), true);
    assert.equal(canRecordPayment("sales_executive"), false);
    assert.equal(canCancelInvoice("sales_executive"), false);
    assert.equal(canCreateStockMovement("sales_executive"), false);
    assert.equal(canManageSuppliers("sales_executive"), false);
    assert.equal(getRoleMaxDiscountPercent("sales_executive"), 5);

    // Inventory Manager: catalog + suppliers + stock + large adj approval, NO billing/payments
    assert.equal(canManageCatalog("inventory_manager"), true);
    assert.equal(canManageSuppliers("inventory_manager"), true);
    assert.equal(canApproveLargeStockAdjustment("inventory_manager"), true);
    assert.equal(canOverrideNegativeStock("inventory_manager"), false);
    assert.equal(canViewBilling("inventory_manager"), false);
    assert.equal(canRecordPayment("inventory_manager"), false);

    // Warehouse Staff: stock movements & purchases only
    assert.equal(canCreateStockMovement("warehouse_staff"), true);
    assert.equal(canCreatePurchase("warehouse_staff"), true);
    assert.equal(canApproveLargeStockAdjustment("warehouse_staff"), false);
    assert.equal(canOverrideNegativeStock("warehouse_staff"), false);
    assert.equal(canManageCatalog("warehouse_staff"), false);
    assert.equal(canViewPayments("warehouse_staff"), false);

    // Auditor: strictly read-only
    assert.equal(canViewBilling("auditor"), true);
    assert.equal(canViewPayments("auditor"), true);
    assert.equal(canViewStorage("auditor"), true);
    assert.equal(canViewAuditLogs("auditor"), true);
    assert.equal(hasPermission("auditor", "canCreateInvoice"), false);
    assert.equal(canRecordPayment("auditor"), false);
    assert.equal(canCreateStockMovement("auditor"), false);
    assert.equal(canManageSettings("auditor"), false);
    assert.equal(canManageStorage("auditor"), false);
    assert.equal(canManageBackups("auditor"), false);
  });

  it("blocks privilege escalation in role assignment hierarchy", () => {
    assert.equal(canGrantRole("super_admin", "super_admin"), true);
    assert.equal(canGrantRole("super_admin", "owner"), true);
    assert.equal(canGrantRole("owner", "super_admin"), false);
    assert.equal(canGrantRole("owner", "owner"), true);
    assert.equal(canGrantRole("owner", "manager"), true);
    assert.equal(canGrantRole("manager", "owner"), false);
    assert.equal(canGrantRole("manager", "accountant"), false);
    assert.equal(canGrantRole("sales_executive", "sales_executive"), false);
    assert.equal(canGrantRole("auditor", "owner"), false);
  });
});

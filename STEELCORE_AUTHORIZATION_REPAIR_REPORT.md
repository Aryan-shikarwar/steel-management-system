# SteelCore ERP — Authorization Repair Report (P1-02 & P1-03)

**Date:** 2026-12-25  
**Scope:** Fix **`P1-02`** (multi-role `.maybeSingle()` failure & precedence divergence) and **`P1-03`** (`createAdminClient()` exposed inside non-`"use server"` `lib/inventory/allocation.ts`) from [STEELCORE_INDEPENDENT_RELEASE_REVIEW.md](file:///Users/aryan/steel-management-system/STEELCORE_INDEPENDENT_RELEASE_REVIEW.md).

---

## 1. Executive Summary

| Finding | Status | Summary of Fix |
|---|---|---|
| **P1-02 — Multi-Role Authentication** | **FIXED** | Replaced `.maybeSingle()` on `user_roles` with deterministic multi-role resolution (`resolveHighestStaffRole` / `resolveStaffSessionFromRows`) matching PostgreSQL `public.current_user_role()` exact precedence, normalizing legacy aliases, discarding unknown roles, and enforcing `profiles.is_active === true`. |
| **P1-03 — Admin Client Isolation (`allocation.ts`)** | **FIXED** | Added runtime `assertServerOnly()` boundary, removed **all 5** `createAdminClient()` calls (replaced with least-privileged RLS-enforced `createServerSupabaseClient()`), added explicit `requireStaffAccess()` authorization boundaries on **all 5** exported functions, and converted all 3 client page imports to `import type`. |

---

## 2. Part A — Multi-Role Authentication (`P1-02`)

### Exact Precedence Alignment (`lib/auth/roles.ts` ↔ PostgreSQL `Migration 014`)
Previously, `ROLE_RANK` tied `accountant` (`50`) with `inventory_manager` (`50`), and `lib/auth/session.ts` called `.maybeSingle()` with no ordering (causing PostgREST `PGRST116` errors for multi-role staff accounts).

Now [lib/auth/roles.ts](file:///Users/aryan/steel-management-system/lib/auth/roles.ts) defines `DB_ROLE_PRECEDENCE` mirroring PostgreSQL `public.current_user_role()` verbatim (`ROLE_RANK.accountant` updated to `55` > `inventory_manager: 50`):

| Precedence | Raw DB Role | Normalized Canonical Role |
|---:|---|---|
| 1 | `super_admin` | `super_admin` |
| 2 | `owner` | `owner` |
| 3 | `manager` | `manager` |
| 4 | `admin` *(legacy)* | `manager` |
| 5 | `accountant` | `accountant` |
| 6 | `inventory_manager` | `inventory_manager` |
| 7 | `inventory_staff` *(legacy)* | `inventory_manager` |
| 8 | `sales_executive` | `sales_executive` |
| 9 | `sales_staff` *(legacy)* | `sales_executive` |
| 10 | `warehouse_staff` | `warehouse_staff` |
| 11 | `auditor` | `auditor` |
| Any other | *(discarded)* | `null` (never escalated) |

### Session Resolution ([lib/auth/session.ts](file:///Users/aryan/steel-management-system/lib/auth/session.ts))
- Queries `profiles (full_name, department, is_active)` and **all** `user_roles (role)` rows in parallel via `Promise.all` (never `.maybeSingle()` on `user_roles`).
- Checks `roleError` explicitly and fails closed (`return null`).
- Delegates to pure, directly unit-tested `resolveStaffSessionFromRows(user, profile, roleRows)`:
  - Rejects missing `user.id`, missing `profile`, or `profile.is_active !== true` (even for `super_admin`).
  - Filters out unknown/unauthorized role strings before normalization and ranking.
  - Exposes `role` (highest canonical role), `roles` (deduplicated sorted canonical roles), and `rawRoles`.

---

## 3. Part B — Admin Client Isolation & Complete Import Audit (`P1-03`)

### Changes to [lib/inventory/allocation.ts](file:///Users/aryan/steel-management-system/lib/inventory/allocation.ts)
- **Server-Only Boundary:** Added `assertServerOnly()` (throws immediately if `typeof window !== "undefined"`) invoked at module load and at entry of every exported function — zero new npm dependencies added.
- **Least-Privilege Client:** Removed `createAdminClient` import and **all 5** `createAdminClient()` calls. Every database query now uses `await createServerSupabaseClient()` (subject to PostgreSQL RLS).
- **Explicit Authorization Boundaries (5/5 Exported Functions):**
  1. `getWarehouseStockForVariant()` → `requireStaffAccess(canAccessInventory || canAccessInvoicing)`
  2. `calculateMultiWarehouseAllocation()` → `requireStaffAccess(canAccessInventory || canAccessInvoicing)`
  3. `persistInvoiceStockAllocations()` → `requireStaffAccess(canManageBilling)`
  4. `releaseInvoiceStockAllocations()` → `requireStaffAccess(canCancelInvoice)`
  5. `getInvoiceInternalDispatchDetails()` → `requireStaffAccess(canAccessInvoicing || canAccessInventory)`

### Complete Repository Import Audit of `lib/inventory/allocation.ts`
| Importing File | Import Kind | Execution Boundary | Fix Applied |
|---|---|---|---|
| [lib/actions/billing.ts](file:///Users/aryan/steel-management-system/lib/actions/billing.ts) | Value (5 functions) | Server Action (`"use server"`) | Already RBAC-guarded; now double-guarded by `allocation.ts` + RLS. |
| [lib/actions/traceability.ts](file:///Users/aryan/steel-management-system/lib/actions/traceability.ts) | Value (`getWarehouseStockForVariant`) | Server Action (`"use server"`) | Already RBAC-guarded; now double-guarded by `allocation.ts` + RLS. |
| [app/admin/billing/new/page.tsx](file:///Users/aryan/steel-management-system/app/admin/billing/new/page.tsx) | Types only | Client Component | Changed to **`import type { ... }`** |
| [app/admin/billing/[id]/print/page.tsx](file:///Users/aryan/steel-management-system/app/admin/billing/%5Bid%5D/print/page.tsx) | Type only | Client Component | Changed to **`import type { ... }`** |
| [app/admin/billing/page.tsx](file:///Users/aryan/steel-management-system/app/admin/billing/page.tsx) | Type only | Client Component | Changed to **`import type { ... }`** |

Zero browser bundles can import runtime code from `allocation.ts`, and zero service-role keys are touched by `allocation.ts`.

---

## 4. Verification Results

Added [tests/security/authorization-repair.test.ts](file:///Users/aryan/steel-management-system/tests/security/authorization-repair.test.ts) testing single-role users (canonical + legacy), multi-role precedence (`accountant` > `inventory_manager`, `admin` + `inventory_staff` → `manager`, `owner` combos), conflicting/unknown role rejection & deduplication, inactive/missing profile rejection (even with `super_admin`), absence of `.maybeSingle()` on `user_roles`, absence of `createAdminClient()` in `allocation.ts`, presence of all 5 `requireStaffAccess()` guards, and `import type` enforcement on all 3 client pages.

| Check | Result |
|---|---|
| `npm run lint` | **PASS** (`0` warnings, `0` errors) |
| `npm run typecheck` | **PASS** (`0` errors) |
| `npm test` | **95 passed / 0 failed / 2 skipped** (`schema-alignment.db.test.ts` & `atomic-rpcs.db.test.ts` skipped pending staging DB) |
| `npm run build` | **PASS** (**52/52** static pages generated) |

*(Note: Staging PostgreSQL multi-user RLS execution against live `user_roles` rows remains part of the staging verification gate before Production promotion.)*

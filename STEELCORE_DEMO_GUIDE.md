# SteelCore ERP — Guided Demonstration Environment Guide

**Route:** `/demo` ([app/demo/page.tsx](file:///Users/aryan/steel-management-system/app/demo/page.tsx))  
**Dataset:** [lib/demo/dataset.ts](file:///Users/aryan/steel-management-system/lib/demo/dataset.ts) (strictly in-memory fictional data, prefixed `DM-` / `DEMO-`)

---

## 1. Security & Isolation Guarantees
- **Zero Production Database Touch:** `/demo` reads solely from `lib/demo/dataset.ts` — it never queries, inserts, or seeds Supabase.
- **Zero Auth Bypass:** `/admin/*` and `/portal/*` remain strictly protected by authentication middleware and RBAC checks. `/demo` grants zero privileged sessions or API tokens.
- **Zero Exposed Credentials or Default Privileged Accounts:** No demo admin passwords, API keys, or service-role keys exist anywhere in the bundle.
- **Read-Only Educational RBAC Explorer:** Reads the real `CANONICAL_ROLE_PERMISSIONS` matrix from `lib/auth/roles.ts` to show reviewers how permissions differ across roles without modifying state.

---

## 2. Included Fictional Demonstration Entities
- **Products & Variants** (`DM-SHS-50X50-25`, `DM-ISMC-100`, `DM-ANG-50X50X6`, `DM-TMT-16`, `DM-HRS-30`)
- **Warehouses** (`DM-YARD-N`, `DM-YARD-W`, `DM-SHED-B`)
- **Stock Movements** (purchase receipt, balanced transfer, sales deduction)
- **Purchase Orders** (`DM-PO-2026-014`, `DM-PO-2026-019`)
- **Suppliers & Customers** (`Deccan Rolling Mill (Demo)`, `Kaveri Tubes Corp (Demo)`, `Meridian Fabricators (Demo)`, `Vanguard Infra Works (Demo)`)
- **Quotations** (`DM-QTN-2026-041` approved w/ SoD, `DM-QTN-2026-042` pending)
- **Invoices & Payments** (`DM-INV-2026-101` / `102`, `DM-PAY-2026-088`)
- **Heat Batches** (`HT-DEMO-4410`, `HT-DEMO-4428`)
- **Dispatches** (`DM-DSP-2026-031`, `DM-DSP-2026-032`)
- **Audit Logs** (with automatic `[REDACTED]` example)

---

## 3. 10-Step Guided Product Tour
1. Product Management
2. Receiving Purchased Material
3. Recording Inventory
4. Creating a Quotation
5. Approving a Quotation
6. Creating an Invoice
7. Recording a Payment
8. Allocating Stock
9. Dispatching an Order
10. Examining Audit History

Plus the **Live RBAC Permission Explorer** (7 operational role views) and **Technical Architecture Reference** (System Architecture, RBAC, Append-Only Ledger, Transaction/Idempotency, BigInt Financial Engine, Steel Weight Engine, Security Architecture).

---

## 4. Honest Limitations
- Data inside `/demo` is **read-only and non-persistent** (no live DB mutations, PDF downloads, or real notifications occur from `/demo`).
- Real ERP CRUD workflows require a configured staging/production Supabase project with migrations `001`–`017` applied (after fixing the `013` enum transaction split documented in [STEELCORE_INDEPENDENT_RELEASE_REVIEW.md](file:///Users/aryan/steel-management-system/STEELCORE_INDEPENDENT_RELEASE_REVIEW.md)).
- Visual inspection screenshots require a Playwright/Chromium browser runner (not installed locally).

/**
 * ISOLATED FICTIONAL DEMONSTRATION DATASET
 * Strictly read-only in-memory portfolio data for `/demo`.
 * NEVER imported by production server actions, NEVER written to Supabase.
 */

export const DEMO_WAREHOUSES = [
  { code: "DM-YARD-N", name: "North Demo Yard (Fictional)", capacityMt: 850, physicalUnits: 420, availableUnits: 360 },
  { code: "DM-YARD-W", name: "West Demo Depot (Fictional)", capacityMt: 600, physicalUnits: 290, availableUnits: 250 },
  { code: "DM-SHED-B", name: "Bay B Covered Shed (Fictional)", capacityMt: 350, physicalUnits: 145, availableUnits: 145 },
];

export const DEMO_PRODUCTS = [
  { sku: "DM-SHS-50X50-25", name: "SHS Tube 50×50×2.5 mm", category: "Hollow Sections", grade: "IS 4923 YST 210", lengthM: 6, stock: 240, unit: "piece", unitPrice: 1480, unitCost: 1290 },
  { sku: "DM-ISMC-100", name: "Channel ISMC 100×50 mm", category: "Channels", grade: "IS 2062 E250", lengthM: 6, stock: 185, unit: "piece", unitPrice: 3620, unitCost: 3180 },
  { sku: "DM-ANG-50X50X6", name: "Equal Angle 50×50×6 mm", category: "Angles", grade: "IS 2062 E250", lengthM: 6, stock: 310, unit: "piece", unitPrice: 1890, unitCost: 1620 },
  { sku: "DM-TMT-16", name: "TMT Rebar 16 mm", category: "Rebar", grade: "IS 1786 Fe 500D", lengthM: 12, stock: 80, unit: "bundle", unitPrice: 5400, unitCost: 4820 },
  { sku: "DM-HRS-30", name: "HR Sheet 1250×2500×3.0 mm", category: "Sheets", grade: "IS 2062 E250", lengthM: 2.5, stock: 40, unit: "piece", unitPrice: 4650, unitCost: 4010 },
];

export const DEMO_SUPPLIERS = [
  { code: "DM-SUP-01", name: "Deccan Rolling Mill (Demo)", leadDays: 5, rating: 92, grade: "IS 2062 / IS 808" },
  { code: "DM-SUP-02", name: "Kaveri Tubes Corp (Demo)", leadDays: 4, rating: 88, grade: "IS 4923 / IS 1239" },
];

export const DEMO_CUSTOMERS = [
  { code: "DM-CUS-01", name: "Meridian Fabricators (Demo)", gstin: "29DEMOA0000A1Z1", creditLimit: 1500000, outstanding: 245000 },
  { code: "DM-CUS-02", name: "Vanguard Infra Works (Demo)", gstin: "29DEMOB0000B1Z2", creditLimit: 2500000, outstanding: 412000 },
];

export const DEMO_PURCHASES = [
  { ref: "DM-PO-2026-014", supplier: "Deccan Rolling Mill (Demo)", item: "DM-ISMC-100 × 60 pcs", amount: 190800, status: "received", date: "2026-12-12" },
  { ref: "DM-PO-2026-019", supplier: "Kaveri Tubes Corp (Demo)", item: "DM-SHS-50X50-25 × 120 pcs", amount: 154800, status: "in_transit", date: "2026-12-22" },
];

export const DEMO_MOVEMENTS = [
  { ref: "DM-MOV-401", sku: "DM-ISMC-100", type: "purchase_receipt", qty: "+60 piece", yard: "DM-YARD-N", note: "Against DM-PO-2026-014" },
  { ref: "DM-MOV-402", sku: "DM-SHS-50X50-25", type: "warehouse_transfer", qty: "−40 / +40 piece", yard: "DM-YARD-N → DM-YARD-W", note: "Balanced depot replenishment" },
  { ref: "DM-MOV-403", sku: "DM-ANG-50X50X6", type: "sales_deduction", qty: "−50 piece", yard: "DM-YARD-N", note: "Against DM-INV-2026-101" },
];

export const DEMO_QUOTATIONS = [
  { ref: "DM-QTN-2026-041", customer: "Meridian Fabricators (Demo)", subtotal: 215000, discountPct: 4.5, status: "approved", approver: "Manager (SoD verified)" },
  { ref: "DM-QTN-2026-042", customer: "Vanguard Infra Works (Demo)", subtotal: 380000, discountPct: 9.2, status: "pending_approval", approver: "Awaiting Owner approval" },
];

export const DEMO_INVOICES = [
  { ref: "DM-INV-2026-101", customer: "Meridian Fabricators (Demo)", taxable: 205325, gst18: 36958.5, total: 242283.5, paid: 150000, balance: 92283.5, status: "partially_paid" },
  { ref: "DM-INV-2026-102", customer: "Vanguard Infra Works (Demo)", taxable: 349152.54, gst18: 62847.46, total: 412000, paid: 0, balance: 412000, status: "issued" },
];

export const DEMO_PAYMENTS = [
  { ref: "DM-PAY-2026-088", invoice: "DM-INV-2026-101", mode: "RTGS", utr: "DEMO-UTR-884100", amount: 150000, date: "2026-12-19" },
];

export const DEMO_BATCHES = [
  { batchCode: "DM-BCH-901", heatNumber: "HT-DEMO-4410", sku: "DM-ISMC-100", mill: "Deccan Rolling Mill (Demo)", weightKg: 3441.6, mtcStatus: "verified" },
  { batchCode: "DM-BCH-902", heatNumber: "HT-DEMO-4428", sku: "DM-SHS-50X50-25", mill: "Kaveri Tubes Corp (Demo)", weightKg: 2150.4, mtcStatus: "pending" },
];

export const DEMO_DISPATCHES = [
  { ref: "DM-DSP-2026-031", tracking: "TRK-DEMO001031", vehicle: "KA01DM4400 (16 MT)", loadedKg: 11200, state: "DISPATCHED", destination: "Industrial Layout Site A (Demo)" },
  { ref: "DM-DSP-2026-032", tracking: "TRK-DEMO001032", vehicle: "KA02DM8820 (10 MT)", loadedKg: 6450, state: "READY_FOR_LOADING", destination: "Fabrication Bay 4 (Demo)" },
];

export const DEMO_AUDIT_LOGS = [
  { ts: "2026-12-22 14:10 UTC", actor: "manager@demo.local", action: "approval_request.approved", resource: "quotations/DM-QTN-2026-041", meta: "discount_pct=4.5, sod_check=pass" },
  { ts: "2026-12-22 11:05 UTC", actor: "inventory@demo.local", action: "steel_batch.created", resource: "steel_batches/DM-BCH-901", meta: "heat=HT-DEMO-4410, weight_kg=3441.6" },
  { ts: "2026-12-19 16:42 UTC", actor: "accountant@demo.local", action: "payment.recorded", resource: "invoices/DM-INV-2026-101", meta: "amount=150000.00, mode=RTGS, token=[REDACTED]" },
  { ts: "2026-12-18 09:20 UTC", actor: "sales@demo.local", action: "quotation.created", resource: "quotations/DM-QTN-2026-042", meta: "margin_alert=true, routed_to=approval_requests" },
];

export const GUIDED_TOUR_STEPS = [
  { id: 1, shortLabel: "Products", title: "Product Management", module: "Catalog", explain: "Products map to dimensional variants with SKU codes, IS grades, unit conversion bases (piece, bundle, meter, kg, tonne), and HSN/GST metadata. Soft-archiving preserves historical invoices." },
  { id: 2, shortLabel: "Inward", title: "Receiving Purchased Material", module: "Procurement", explain: "Inbound mill deliveries log against supplier purchase orders with Goods Receipt Notes, landed cost components (material + freight + handling), and optional heat/batch numbers." },
  { id: 3, shortLabel: "Ledger", title: "Recording Stock Movements", module: "Stock Ledger", explain: "Stock balances are never blindly overwritten. Every receipt, transfer, return, scrap, and sale appends an immutable ledger row protected by database triggers and idempotency keys." },
  { id: 4, shortLabel: "Quote", title: "Creating a Quotation", module: "Sales", explain: "Sales executives assemble quotes from live catalog or human-verified BOQs. Margin protection evaluates exact BigInt gross margin against cost floors before allowing issuance." },
  { id: 5, shortLabel: "Approval", title: "Approving a Quotation", module: "SoD Governance", explain: "Discounts beyond role caps or below-floor margins trigger an approval request. Separation of Duties ensures the requester cannot approve their own quote (DB CHECK constraint + server check)." },
  { id: 6, shortLabel: "Invoice", title: "Creating a GST Invoice", module: "GST Billing", explain: "Approved quotes convert into exact integer-paise GST tax invoices (CGST + SGST === totalTax, or IGST inter-state), eliminating floating-point rounding discrepancies." },
  { id: 7, shortLabel: "Payment", title: "Recording a Payment", module: "Accounts", explain: "Partial or full payments lock the invoice row (FOR UPDATE inside rpc_record_payment_atomic), prevent overpayments, write payment allocations, and track exact outstanding balances." },
  { id: 8, shortLabel: "Transfer", title: "Allocating & Transferring Stock", module: "Multi-Warehouse", explain: "Orders split cleanly across yards and storage bins using single-warehouse-first or largest-stock-first strategies, with paired atomic transfers conserving stock across warehouses." },
  { id: 9, shortLabel: "Dispatch", title: "Batch Traceability & Dispatch", module: "Logistics", explain: "Dispatch manifests enforce vehicle payload capacity limits, link heat batches and MTC status, record append-only delivery milestones, and generate opaque customer tracking codes." },
  { id: 10, shortLabel: "Audit", title: "Examining Audit History", module: "Security", explain: "Security-sensitive and financial mutations write redacted audit logs capturing actor, action, resource, timestamp, and request metadata. Sensitive keys are scrubbed automatically." },
] as const;

export const RECRUITER_ARCHITECTURE = [
  { title: "System Architecture", summary: "Next.js 14 App Router + TypeScript + Server Actions + Supabase PostgreSQL with migrations 001–018 and rollback scripts for pending migrations 013–018." },
  { title: "Role-Based Authorization", summary: "8 canonical RBAC roles (Super Admin, Owner, Manager, Accountant, Inventory Manager, Sales Executive, Warehouse Staff, Auditor) enforced in Server Actions, multi-role resolution (lib/auth/roles.ts), and PostgreSQL RLS." },
  { title: "Append-Only Inventory Ledger", summary: "stock_movements blocks UPDATE/DELETE via trigger; paired warehouse transfers conserve total stock across yards and support 5 measurement units." },
  { title: "Atomic Transactions & Idempotency", summary: "Inventory, transfers, payments, and credit notes wire to atomic PostgreSQL RPCs (rpc_record_stock_movement, rpc_transfer_stock, rpc_record_payment_atomic, rpc_issue_credit_note_atomic). Staging PostgreSQL execution pending." },
  { title: "Financial Calculation Engine", summary: "Zero floating-point math for authoritative INR money: BigInt integer-paise arithmetic handles GST splits, discounts, credit notes, landed costs, supplier RFQ comparisons, and aging." },
  { title: "Steel Weight Engine", summary: "13 parametric profiles (bars, angles, channels, I-beams, T-sections, SHS/RHS, pipes, TMT rebar d²/162.2, plates/sheets) with explicit densities, SVG cross-section schematics, and weighbridge variance checks." },
  { title: "Security Architecture", summary: "Fail-closed middleware (503 + private, no-store when auth unconfigured), timing-safe CRON_SECRET, AES-256-GCM backups, CSRF origin checks, SSRF guards, HSTS/CSP, magic-byte MTC validation, and tenant-isolated customer portal." },
];

/**
 * ISOLATED FICTIONAL DEMONSTRATION DATASET
 * Strictly read-only in-memory portfolio data for `/demo` and `/demo/admin`.
 * NEVER imported by production server actions, NEVER written to Supabase.
 */

export const DEMO_WAREHOUSES = [
  { code: "DM-YARD-N", name: "North Main Yard (Demo)", capacityMt: 950, physicalUnits: 610, availableUnits: 530 },
  { code: "DM-YARD-W", name: "West Transit Depot (Demo)", capacityMt: 700, physicalUnits: 445, availableUnits: 390 },
  { code: "DM-SHED-B", name: "Bay B Covered Shed (Demo)", capacityMt: 500, physicalUnits: 318, availableUnits: 295 },
  { code: "DM-YARD-S", name: "South Rebar Yard (Demo)", capacityMt: 600, physicalUnits: 280, availableUnits: 240 },
  { code: "DM-BAY-E", name: "East Coil & Sheet Bay (Demo)", capacityMt: 450, physicalUnits: 195, availableUnits: 185 },
];

export const DEMO_PRODUCTS = [
  { sku: "DM-SHS-50X50-25", name: "SHS Tube 50×50×2.5 mm", category: "Hollow Sections", grade: "IS 4923 YST 210", lengthM: 6, stock: 240, unit: "piece", unitPrice: 1480, unitCost: 1290 },
  { sku: "DM-RHS-80X40-32", name: "RHS Tube 80×40×3.2 mm", category: "Hollow Sections", grade: "IS 4923 YST 240", lengthM: 6, stock: 165, unit: "piece", unitPrice: 2340, unitCost: 2020 },
  { sku: "DM-ISMC-100", name: "Channel ISMC 100×50 mm", category: "Channels", grade: "IS 2062 E250", lengthM: 6, stock: 185, unit: "piece", unitPrice: 3620, unitCost: 3180 },
  { sku: "DM-ISMC-150", name: "Channel ISMC 150×75 mm", category: "Channels", grade: "IS 2062 E250", lengthM: 6, stock: 94, unit: "piece", unitPrice: 5980, unitCost: 5250 },
  { sku: "DM-ISMB-200", name: "I-Beam ISMB 200×100 mm", category: "Beams", grade: "IS 2062 E250", lengthM: 12, stock: 62, unit: "piece", unitPrice: 16800, unitCost: 14950 },
  { sku: "DM-ANG-50X50X6", name: "Equal Angle 50×50×6 mm", category: "Angles", grade: "IS 2062 E250", lengthM: 6, stock: 310, unit: "piece", unitPrice: 1890, unitCost: 1620 },
  { sku: "DM-ANG-75X75X8", name: "Equal Angle 75×75×8 mm", category: "Angles", grade: "IS 2062 E250", lengthM: 6, stock: 142, unit: "piece", unitPrice: 3420, unitCost: 2990 },
  { sku: "DM-TMT-16", name: "TMT Rebar 16 mm", category: "Rebar", grade: "IS 1786 Fe 500D", lengthM: 12, stock: 80, unit: "bundle", unitPrice: 5400, unitCost: 4820 },
  { sku: "DM-TMT-12", name: "TMT Rebar 12 mm", category: "Rebar", grade: "IS 1786 Fe 500D", lengthM: 12, stock: 126, unit: "bundle", unitPrice: 5180, unitCost: 4610 },
  { sku: "DM-HRS-30", name: "HR Sheet 1250×2500×3.0 mm", category: "Sheets", grade: "IS 2062 E250", lengthM: 2.5, stock: 74, unit: "piece", unitPrice: 4650, unitCost: 4010 },
  { sku: "DM-GPS-12", name: "GP Sheet 1220×2440×1.2 mm", category: "Sheets", grade: "IS 277 Z120", lengthM: 2.44, stock: 215, unit: "piece", unitPrice: 2190, unitCost: 1880 },
  { sku: "DM-PIP-50M", name: "MS Circular Pipe 50 NB (Med)", category: "Pipes", grade: "IS 1239 Part 1", lengthM: 6, stock: 155, unit: "piece", unitPrice: 1960, unitCost: 1690 },
];

export const DEMO_SUPPLIERS = [
  { code: "DM-SUP-01", name: "Deccan Rolling Mill (Demo)", leadDays: 5, rating: 94, grade: "IS 2062 / IS 808" },
  { code: "DM-SUP-02", name: "Kaveri Tubes Corp (Demo)", leadDays: 4, rating: 90, grade: "IS 4923 / IS 1239" },
  { code: "DM-SUP-03", name: "Western TMT Forge (Demo)", leadDays: 3, rating: 96, grade: "IS 1786 Fe 500D/550D" },
  { code: "DM-SUP-04", name: "Bharat Flat Products (Demo)", leadDays: 6, rating: 87, grade: "IS 2062 HR / IS 277 GP" },
  { code: "DM-SUP-05", name: "Shivalik Structurals (Demo)", leadDays: 7, rating: 84, grade: "ISMB / ISMC Heavy" },
];

export const DEMO_CUSTOMERS = [
  { code: "DM-CUS-01", name: "Meridian Fabricators (Demo)", gstin: "29DEMOA0000A1Z1", creditLimit: 1500000, outstanding: 245000 },
  { code: "DM-CUS-02", name: "Vanguard Infra Works (Demo)", gstin: "29DEMOB0000B1Z2", creditLimit: 2500000, outstanding: 412000 },
  { code: "DM-CUS-03", name: "Apex Pre-Engineered Buildings (Demo)", gstin: "27DEMOC0000C1Z3", creditLimit: 3200000, outstanding: 890000 },
  { code: "DM-CUS-04", name: "Surya Solar Mounting Ltd (Demo)", gstin: "24DEMOD0000D1Z4", creditLimit: 1800000, outstanding: 156000 },
  { code: "DM-CUS-05", name: "Narmada Logistics Parks (Demo)", gstin: "23DEMOE0000E1Z5", creditLimit: 2000000, outstanding: 1720000 },
  { code: "DM-CUS-06", name: "Crest Bridge Contractors (Demo)", gstin: "29DEMOF0000F1Z6", creditLimit: 1200000, outstanding: 0 },
];

export const DEMO_PURCHASES = [
  { ref: "DM-PO-2026-014", supplier: "Deccan Rolling Mill (Demo)", item: "DM-ISMC-100 × 60 pcs", amount: 190800, status: "received", date: "2026-12-10" },
  { ref: "DM-PO-2026-016", supplier: "Western TMT Forge (Demo)", item: "DM-TMT-12 × 40 bdl", amount: 184400, status: "received", date: "2026-12-14" },
  { ref: "DM-PO-2026-019", supplier: "Kaveri Tubes Corp (Demo)", item: "DM-SHS-50X50-25 × 120 pcs", amount: 154800, status: "in_transit", date: "2026-12-21" },
  { ref: "DM-PO-2026-021", supplier: "Bharat Flat Products (Demo)", item: "DM-GPS-12 × 100 pcs", amount: 188000, status: "in_transit", date: "2026-12-23" },
  { ref: "DM-PO-2026-024", supplier: "Shivalik Structurals (Demo)", item: "DM-ISMB-200 × 25 pcs", amount: 373750, status: "ordered", date: "2026-12-25" },
  { ref: "DM-PO-2026-026", supplier: "Deccan Rolling Mill (Demo)", item: "DM-ANG-75X75X8 × 80 pcs", amount: 239200, status: "received", date: "2026-12-18" },
];

export const DEMO_MOVEMENTS = [
  { ref: "DM-MOV-410", sku: "DM-ANG-75X75X8", type: "purchase_receipt", qty: "+80 piece", yard: "DM-YARD-N", note: "Against DM-PO-2026-026" },
  { ref: "DM-MOV-409", sku: "DM-ISMB-200", type: "sales_deduction", qty: "−18 piece", yard: "DM-YARD-N", note: "Against DM-INV-2026-105" },
  { ref: "DM-MOV-408", sku: "DM-GPS-12", type: "warehouse_transfer", qty: "−50 / +50 piece", yard: "DM-BAY-E → DM-SHED-B", note: "Covered storage relocation" },
  { ref: "DM-MOV-407", sku: "DM-TMT-12", type: "purchase_receipt", qty: "+40 bundle", yard: "DM-YARD-S", note: "Against DM-PO-2026-016" },
  { ref: "DM-MOV-406", sku: "DM-PIP-50M", type: "sales_deduction", qty: "−35 piece", yard: "DM-YARD-W", note: "Against DM-INV-2026-104" },
  { ref: "DM-MOV-405", sku: "DM-RHS-80X40-32", type: "sales_deduction", qty: "−28 piece", yard: "DM-SHED-B", note: "Against DM-INV-2026-103" },
  { ref: "DM-MOV-404", sku: "DM-HRS-30", type: "adjustment", qty: "+4 piece", yard: "DM-BAY-E", note: "Cycle count reconciliation approved" },
  { ref: "DM-MOV-403", sku: "DM-ANG-50X50X6", type: "sales_deduction", qty: "−50 piece", yard: "DM-YARD-N", note: "Against DM-INV-2026-101" },
  { ref: "DM-MOV-402", sku: "DM-SHS-50X50-25", type: "warehouse_transfer", qty: "−40 / +40 piece", yard: "DM-YARD-N → DM-YARD-W", note: "Balanced depot replenishment" },
  { ref: "DM-MOV-401", sku: "DM-ISMC-100", type: "purchase_receipt", qty: "+60 piece", yard: "DM-YARD-N", note: "Against DM-PO-2026-014" },
];

export const DEMO_QUOTATIONS = [
  { ref: "DM-QTN-2026-041", customer: "Meridian Fabricators (Demo)", subtotal: 215000, discountPct: 4.5, status: "approved", approver: "Manager (SoD verified)" },
  { ref: "DM-QTN-2026-042", customer: "Vanguard Infra Works (Demo)", subtotal: 380000, discountPct: 9.2, status: "pending_approval", approver: "Awaiting Owner approval" },
  { ref: "DM-QTN-2026-043", customer: "Apex Pre-Engineered Buildings (Demo)", subtotal: 840000, discountPct: 6.5, status: "pending_approval", approver: "Awaiting Manager approval" },
  { ref: "DM-QTN-2026-044", customer: "Surya Solar Mounting Ltd (Demo)", subtotal: 312000, discountPct: 3.0, status: "approved", approver: "Sales desk (within cap)" },
  { ref: "DM-QTN-2026-045", customer: "Narmada Logistics Parks (Demo)", subtotal: 625000, discountPct: 2.0, status: "sent", approver: "Shared with buyer" },
  { ref: "DM-QTN-2026-046", customer: "Crest Bridge Contractors (Demo)", subtotal: 492000, discountPct: 0.0, status: "draft", approver: "Internal preparation" },
];

export const DEMO_INVOICES = [
  { ref: "DM-INV-2026-101", customer: "Meridian Fabricators (Demo)", taxable: 205325, gst18: 36958.5, total: 242283.5, paid: 150000, balance: 92283.5, status: "partially_paid" },
  { ref: "DM-INV-2026-102", customer: "Vanguard Infra Works (Demo)", taxable: 349152.54, gst18: 62847.46, total: 412000, paid: 0, balance: 412000, status: "issued" },
  { ref: "DM-INV-2026-103", customer: "Apex Pre-Engineered Buildings (Demo)", taxable: 754237.29, gst18: 135762.71, total: 890000, paid: 390000, balance: 500000, status: "partially_paid" },
  { ref: "DM-INV-2026-104", customer: "Surya Solar Mounting Ltd (Demo)", taxable: 132203.39, gst18: 23796.61, total: 156000, paid: 156000, balance: 0, status: "paid" },
  { ref: "DM-INV-2026-105", customer: "Narmada Logistics Parks (Demo)", taxable: 593220.34, gst18: 106779.66, total: 700000, paid: 250000, balance: 450000, status: "overdue" },
  { ref: "DM-INV-2026-106", customer: "Crest Bridge Contractors (Demo)", taxable: 268000, gst18: 48240, total: 316240, paid: 316240, balance: 0, status: "paid" },
];

export const DEMO_PAYMENTS = [
  { ref: "DM-PAY-2026-092", invoice: "DM-INV-2026-106", mode: "RTGS", utr: "DEMO-UTR-912440", amount: 316240, date: "2026-12-24" },
  { ref: "DM-PAY-2026-091", invoice: "DM-INV-2026-105", mode: "NEFT", utr: "DEMO-UTR-908312", amount: 250000, date: "2026-12-22" },
  { ref: "DM-PAY-2026-090", invoice: "DM-INV-2026-103", mode: "RTGS", utr: "DEMO-UTR-901508", amount: 390000, date: "2026-12-20" },
  { ref: "DM-PAY-2026-089", invoice: "DM-INV-2026-104", mode: "UPI", utr: "DEMO-UPI-895021", amount: 156000, date: "2026-12-19" },
  { ref: "DM-PAY-2026-088", invoice: "DM-INV-2026-101", mode: "RTGS", utr: "DEMO-UTR-884100", amount: 150000, date: "2026-12-17" },
];

export const DEMO_BATCHES = [
  { batchCode: "DM-BCH-901", heatNumber: "HT-DEMO-4410", sku: "DM-ISMC-100", mill: "Deccan Rolling Mill (Demo)", weightKg: 3441.6, mtcStatus: "verified" },
  { batchCode: "DM-BCH-902", heatNumber: "HT-DEMO-4428", sku: "DM-SHS-50X50-25", mill: "Kaveri Tubes Corp (Demo)", weightKg: 2150.4, mtcStatus: "pending" },
  { batchCode: "DM-BCH-903", heatNumber: "HT-DEMO-4435", sku: "DM-TMT-12", mill: "Western TMT Forge (Demo)", weightKg: 4280.0, mtcStatus: "verified" },
  { batchCode: "DM-BCH-904", heatNumber: "HT-DEMO-4441", sku: "DM-ISMB-200", mill: "Shivalik Structurals (Demo)", weightKg: 5480.2, mtcStatus: "pending" },
  { batchCode: "DM-BCH-905", heatNumber: "HT-DEMO-4450", sku: "DM-GPS-12", mill: "Bharat Flat Products (Demo)", weightKg: 3125.0, mtcStatus: "verified" },
  { batchCode: "DM-BCH-906", heatNumber: "HT-DEMO-4459", sku: "DM-ANG-75X75X8", mill: "Deccan Rolling Mill (Demo)", weightKg: 2890.5, mtcStatus: "verified" },
];

export const DEMO_DISPATCHES = [
  { ref: "DM-DSP-2026-031", tracking: "TRK-DEMO001031", vehicle: "KA01DM4400 (16 MT)", loadedKg: 11200, state: "DISPATCHED", destination: "Industrial Layout Site A (Demo)" },
  { ref: "DM-DSP-2026-032", tracking: "TRK-DEMO001032", vehicle: "KA02DM8820 (10 MT)", loadedKg: 6450, state: "READY_FOR_LOADING", destination: "Fabrication Bay 4 (Demo)" },
  { ref: "DM-DSP-2026-033", tracking: "TRK-DEMO001033", vehicle: "MH12DM7104 (20 MT)", loadedKg: 16800, state: "LOADED", destination: "PEB Assembly Plant, Pune (Demo)" },
  { ref: "DM-DSP-2026-034", tracking: "TRK-DEMO001034", vehicle: "GJ01DM3319 (12 MT)", loadedKg: 9320, state: "DELIVERED", destination: "Solar Park Block C (Demo)" },
  { ref: "DM-DSP-2026-035", tracking: "TRK-DEMO001035", vehicle: "KA05DM2908 (16 MT)", loadedKg: 12450, state: "DISPATCHED", destination: "Logistics Hub Gate 2 (Demo)" },
];

export const DEMO_AUDIT_LOGS = [
  { ts: "2026-12-25 09:40 UTC", actor: "inventory@demo.local", action: "purchase.received_grn", resource: "purchases/DM-PO-2026-026", meta: "qty=+80, landed_cost=2990.00" },
  { ts: "2026-12-24 16:18 UTC", actor: "accountant@demo.local", action: "payment.recorded", resource: "invoices/DM-INV-2026-106", meta: "amount=316240.00, mode=RTGS, token=[REDACTED]" },
  { ts: "2026-12-23 13:55 UTC", actor: "logistics@demo.local", action: "dispatch.transition", resource: "dispatches/DM-DSP-2026-034", meta: "DISPATCHED -> DELIVERED" },
  { ts: "2026-12-22 14:10 UTC", actor: "manager@demo.local", action: "approval_request.approved", resource: "quotations/DM-QTN-2026-041", meta: "discount_pct=4.5, sod_check=pass" },
  { ts: "2026-12-22 11:05 UTC", actor: "inventory@demo.local", action: "steel_batch.created", resource: "steel_batches/DM-BCH-901", meta: "heat=HT-DEMO-4410, weight_kg=3441.6" },
  { ts: "2026-12-20 10:12 UTC", actor: "accountant@demo.local", action: "payment.recorded", resource: "invoices/DM-INV-2026-103", meta: "amount=390000.00, mode=RTGS, token=[REDACTED]" },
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
  { title: "System Architecture", summary: "Next.js 14 App Router + TypeScript + Server Actions + Supabase PostgreSQL with migrations 001–019 and rollback scripts for pending migrations 013–019." },
  { title: "Role-Based Authorization", summary: "8 canonical RBAC roles (Super Admin, Owner, Manager, Accountant, Inventory Manager, Sales Executive, Warehouse Staff, Auditor) enforced in Server Actions, multi-role resolution (lib/auth/roles.ts), and PostgreSQL RLS." },
  { title: "Append-Only Inventory Ledger", summary: "stock_movements blocks UPDATE/DELETE via trigger; paired warehouse transfers conserve total stock across yards and support 5 measurement units." },
  { title: "Atomic Transactions & Idempotency", summary: "Inventory, transfers, payments, and credit notes wire to atomic PostgreSQL RPCs (rpc_record_stock_movement, rpc_transfer_stock, rpc_record_payment_atomic, rpc_issue_credit_note_atomic). Staging PostgreSQL execution pending." },
  { title: "Financial Calculation Engine", summary: "Zero floating-point math for authoritative INR money: BigInt integer-paise arithmetic handles GST splits, discounts, credit notes, landed costs, supplier RFQ comparisons, and aging." },
  { title: "Steel Weight Engine", summary: "13 parametric profiles (bars, angles, channels, I-beams, T-sections, SHS/RHS, pipes, TMT rebar d²/162.2, plates/sheets) with explicit densities, SVG cross-section schematics, and weighbridge variance checks." },
  { title: "Security Architecture", summary: "Fail-closed middleware (503 + private, no-store when auth unconfigured), timing-safe CRON_SECRET, AES-256-GCM backups, CSRF origin checks, SSRF guards, HSTS/CSP, magic-byte MTC validation, and tenant-isolated customer portal." },
];

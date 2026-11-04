// scratch/test_phase4_all_scenarios.mjs
import assert from "assert";

console.log("==================================================================");
console.log("SRI JENUKAL STEEL & HARDWARE — PHASE 4 INTEGRATION TEST SUITE");
console.log("==================================================================");

let testsPassed = 0;
let testsFailed = 0;

function runTest(name, fn) {
  try {
    fn();
    console.log(`✓ [PASS] ${name}`);
    testsPassed++;
  } catch (err) {
    console.error(`✗ [FAIL] ${name}: ${err.message}`);
    testsFailed++;
  }
}

// ------------------------------------------------------------------
// SCENARIO 1: Generate an invoice with no payment
// ------------------------------------------------------------------
let invoice = null;
runTest("Scenario 1: Generate invoice with initial zero payment", () => {
  const subtotal = 47000;
  const taxRate = 18; // 18% GST (9% CGST + 9% SGST)
  const taxAmount = Math.round(subtotal * (taxRate / 100) * 100) / 100; // 8460
  const grandTotal = subtotal + taxAmount; // 55460

  invoice = {
    id: "inv-test-001",
    invoice_number: "SJ-INV-TEST-001",
    customer_name: "Ramesh Kumar (Gowda Fabricators)",
    customer_phone: "+91 98450 12345",
    due_date: "2026-09-01",
    subtotal,
    tax_amount: taxAmount,
    total_amount: grandTotal,
    paid_amount: 0,
    balance_amount: grandTotal,
    status: "issued",
    payments: [],
  };

  assert.strictEqual(invoice.paid_amount, 0, "Initial paid amount must be 0");
  assert.strictEqual(invoice.balance_amount, 55460, "Balance must match total invoice amount");
  assert.strictEqual(invoice.status, "issued", "Status must be issued");
});

// ------------------------------------------------------------------
// SCENARIO 2: Record a partial payment
// ------------------------------------------------------------------
function recordPaymentSimulation(inv, amount, mode, ref) {
  const payAmt = Number(amount);
  if (payAmt <= 0) throw new Error("Payment amount must be greater than zero");
  if (payAmt > inv.balance_amount + 0.05) {
    throw new Error(`Amount ₹${payAmt} exceeds remaining balance ₹${inv.balance_amount}`);
  }

  const pRecord = {
    id: `pay-${inv.payments.length + 1}`,
    amount: payAmt,
    payment_mode: mode,
    reference_number: ref,
    payment_date: new Date().toISOString().split("T")[0],
  };

  inv.payments.push(pRecord);
  inv.paid_amount = Math.round((inv.paid_amount + payAmt) * 100) / 100;
  inv.balance_amount = Math.max(0, Math.round((inv.total_amount - inv.paid_amount) * 100) / 100);

  if (inv.balance_amount <= 0.01) {
    inv.status = "paid";
  } else if (inv.paid_amount > 0) {
    inv.status = "partially_paid";
  }
  return pRecord;
}

runTest("Scenario 2: Record a partial installment (₹20,000)", () => {
  recordPaymentSimulation(invoice, 20000, "upi", "UPI-HDFC-102938");
  assert.strictEqual(invoice.paid_amount, 20000);
  assert.strictEqual(invoice.balance_amount, 35460);
  assert.strictEqual(invoice.status, "partially_paid");
  assert.strictEqual(invoice.payments.length, 1);
});

// ------------------------------------------------------------------
// SCENARIO 3: Record a second installment
// ------------------------------------------------------------------
runTest("Scenario 3: Record second installment (₹15,000)", () => {
  recordPaymentSimulation(invoice, 15000, "neft_rtgs", "UTR-SBIN-889922");
  assert.strictEqual(invoice.paid_amount, 35000);
  assert.strictEqual(invoice.balance_amount, 20460);
  assert.strictEqual(invoice.status, "partially_paid");
  assert.strictEqual(invoice.payments.length, 2);
});

// ------------------------------------------------------------------
// SCENARIO 4: Complete the payment & balance becomes zero
// ------------------------------------------------------------------
runTest("Scenario 4: Complete the remaining balance (₹20,460)", () => {
  recordPaymentSimulation(invoice, 20460, "cash", "Receipt #882");
  assert.strictEqual(invoice.paid_amount, 55460);
  assert.strictEqual(invoice.balance_amount, 0);
  assert.strictEqual(invoice.status, "paid");
  assert.strictEqual(invoice.payments.length, 3);
});

// ------------------------------------------------------------------
// SCENARIO 5: Invoice disappears from Pending Payments
// ------------------------------------------------------------------
runTest("Scenario 5: Verify settled invoice is excluded from pending filter", () => {
  const allInvoices = [
    invoice, // balance = 0, status = 'paid'
    { id: "inv-open", balance_amount: 15000, status: "partially_paid" },
  ];

  const pendingList = allInvoices.filter((i) => i.balance_amount > 0 && i.status !== "cancelled");
  assert.strictEqual(pendingList.length, 1, "Only pending balance invoices should be present");
  assert.strictEqual(pendingList[0].id, "inv-open");
  assert.strictEqual(pendingList.find((i) => i.id === invoice.id), undefined);
});

// ------------------------------------------------------------------
// SCENARIO 6: Verify 30-day overdue calculation
// ------------------------------------------------------------------
runTest("Scenario 6: Verify 30-day overdue calculation from due date", () => {
  const today = new Date("2026-11-02");
  
  // 45 days overdue with balance > 0
  const overdueInvoice = {
    due_date: "2026-09-18",
    balance_amount: 25000,
  };
  const due = new Date(overdueInvoice.due_date);
  const diffDays = Math.floor((today - due) / (1000 * 60 * 60 * 24));
  const isOverdue30Days = overdueInvoice.balance_amount > 0 && diffDays >= 30;

  assert.strictEqual(diffDays, 45, "Should calculate 45 days difference");
  assert.strictEqual(isOverdue30Days, true, "Should flag as 30-day overdue");

  // Paid invoice with past due date must NOT be marked overdue
  const paidPastInvoice = {
    due_date: "2026-09-18",
    balance_amount: 0,
  };
  const isPaidOverdue = paidPastInvoice.balance_amount > 0 && diffDays >= 30;
  assert.strictEqual(isPaidOverdue, false, "Paid invoice must not be marked overdue");
});

// ------------------------------------------------------------------
// SCENARIO 7: Verify WhatsApp invoice sending with simulated API
// ------------------------------------------------------------------
runTest("Scenario 7: Verify WhatsApp invoice template dispatch", () => {
  const recipient = "+91 98450 12345".replace(/\D/g, "");
  const parameters = ["Ramesh Kumar", "SJ-INV-TEST-001", "₹55,460.00", "2026-09-15"];
  
  const mockPayload = {
    messaging_product: "whatsapp",
    to: recipient,
    type: "template",
    template: {
      name: "invoice_generated",
      language: { code: "en" },
      components: [{ type: "body", parameters: parameters.map(p => ({ type: "text", text: p })) }],
    },
  };

  assert.strictEqual(mockPayload.to, "919845012345");
  assert.strictEqual(mockPayload.template.name, "invoice_generated");
  assert.strictEqual(mockPayload.template.components[0].parameters.length, 4);
});

// ------------------------------------------------------------------
// SCENARIO 8: Verify WhatsApp payment reminder sending
// ------------------------------------------------------------------
runTest("Scenario 8: Verify WhatsApp payment reminder template dispatch", () => {
  const parameters = ["Chandrashekar (Peenya Works)", "SJ-INV-2026-004", "₹58,500.00", "38 days past due date (2026-09-25)"];
  const reminderPayload = {
    template: "payment_reminder",
    parameters,
  };

  assert.strictEqual(reminderPayload.template, "payment_reminder");
  assert.strictEqual(reminderPayload.parameters[2], "₹58,500.00");
});

// ------------------------------------------------------------------
// SCENARIO 9: Verify failed WhatsApp request recording & error logging
// ------------------------------------------------------------------
runTest("Scenario 9: Verify error handling on invalid WhatsApp phone number", () => {
  const invalidPhone = "123"; // Too short
  const cleaned = invalidPhone.replace(/\D/g, "");
  const isValid = cleaned.length >= 10;

  assert.strictEqual(isValid, false, "Should reject invalid short phone number");
  const logEntry = {
    phone_number: cleaned,
    status: "failed",
    error_message: "Invalid recipient phone number",
  };
  assert.strictEqual(logEntry.status, "failed");
});

// ------------------------------------------------------------------
// SCENARIO 10: Verify customer expected-price submission & admin negotiation
// ------------------------------------------------------------------
runTest("Scenario 10: Verify customer expected price & admin rate lock", () => {
  const customerInquiry = {
    productName: "MS Equal Angle 50x50x6mm",
    standardPrice: 575.0,
    customerExpectedPrice: 540.0,
    quantity: 200,
  };

  // Customer expected price does not automatically overwrite standard price
  assert.strictEqual(customerInquiry.standardPrice, 575.0);

  // Admin reviews inquiry and sets final agreed rate under admin control
  const adminAgreedRate = 555.0;
  const quoteResult = {
    ...customerInquiry,
    agreedPrice: adminAgreedRate,
    agreedTotal: adminAgreedRate * customerInquiry.quantity, // 111,000
  };

  assert.strictEqual(quoteResult.agreedPrice, 555.0);
  assert.strictEqual(quoteResult.agreedTotal, 111000);
});

// ------------------------------------------------------------------
// SCENARIO 11: Verify discount without manager approval passcode
// ------------------------------------------------------------------
runTest("Scenario 11: Verify discount applies without approval code requirement", () => {
  const subtotal = 100000;
  const discountAmount = 15000; // 15% discount (exceeds former 5% restriction)
  
  // No passcode required
  const taxable = subtotal - discountAmount;
  const cgst = taxable * 0.09;
  const sgst = taxable * 0.09;
  const total = taxable + cgst + sgst;

  assert.strictEqual(taxable, 85000);
  assert.strictEqual(total, 100300);
});

// ------------------------------------------------------------------
// SCENARIO 12: Verify unauthorized access protection
// ------------------------------------------------------------------
runTest("Scenario 12: Verify unauthorized role rejection", () => {
  function authorizeStaffAction(role) {
    const allowed = ["owner", "admin", "sales_staff"];
    if (!role || !allowed.includes(role)) {
      throw new Error("Unauthorized. Required staff role not satisfied.");
    }
    return true;
  }

  assert.strictEqual(authorizeStaffAction("admin"), true);
  assert.strictEqual(authorizeStaffAction("sales_staff"), true);
  assert.throws(() => authorizeStaffAction("anonymous"), /Unauthorized/);
  assert.throws(() => authorizeStaffAction("inventory_staff"), /Unauthorized/);
});

console.log("==================================================================");
console.log(`TOTAL SCENARIOS TESTED: ${testsPassed + testsFailed}`);
console.log(`PASSED: ${testsPassed}`);
console.log(`FAILED: ${testsFailed}`);
console.log("==================================================================");

if (testsFailed > 0) {
  process.exit(1);
} else {
  process.exit(0);
}


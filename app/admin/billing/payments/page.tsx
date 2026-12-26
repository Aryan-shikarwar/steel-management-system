"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import {
  CreditCard,
  AlertCircle,
  CheckCircle2,
  Clock,
  Send,
  History,
  ArrowRight,
  Filter,
  DollarSign,
  Users,
  AlertTriangle,
  Receipt,
  Printer,
  Calendar,
  Check,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Modal } from "@/components/ui/modal";
import {
  getOutstandingInvoices,
  recordPayment,
  getInvoicePayments,
  OutstandingInvoiceItem,
  PaymentRecord,
} from "@/lib/actions/payments";
import { dispatchWhatsAppPaymentReminder } from "@/lib/actions/whatsapp";
import { PaymentMode } from "@/types/database.types";

export default function PendingPaymentsPage() {
  const [loading, setLoading] = useState(true);
  const [invoices, setInvoices] = useState<OutstandingInvoiceItem[]>([]);
  const [totalOutstanding, setTotalOutstanding] = useState(0);
  const [pendingCustomers, setPendingCustomers] = useState(0);
  const [overdueCount, setOverdueCount] = useState(0);

  const [activeTab, setActiveTab] = useState<
    "pending" | "overdue" | "partial" | "unpaid" | "all"
  >("pending");

  // Payment Recording Modal State
  const [paymentModalOpen, setPaymentModalOpen] = useState(false);
  const [selectedInvoice, setSelectedInvoice] = useState<OutstandingInvoiceItem | null>(null);
  const [payAmount, setPayAmount] = useState<string>("");
  const [payDate, setPayDate] = useState<string>(new Date().toISOString().split("T")[0]);
  const [payMode, setPayMode] = useState<PaymentMode>("upi");
  const [payRef, setPayRef] = useState<string>("");
  const [payNotes, setPayNotes] = useState<string>("");
  const [savingPayment, setSavingPayment] = useState(false);
  const [paymentError, setPaymentError] = useState("");
  const [paymentSuccess, setPaymentSuccess] = useState("");

  // Payment History Modal State
  const [historyModalOpen, setHistoryModalOpen] = useState(false);
  const [historyList, setHistoryList] = useState<PaymentRecord[]>([]);
  const [historyLoading, setHistoryLoading] = useState(false);

  // WhatsApp Reminder State
  const [reminderLoadingId, setReminderLoadingId] = useState<string | null>(null);
  const [actionNotice, setActionNotice] = useState<{
    type: "success" | "error" | "info";
    message: string;
  } | null>(null);

  const loadData = async () => {
    setLoading(true);
    try {
      const summary = await getOutstandingInvoices();
      setInvoices(summary.invoices);
      setTotalOutstanding(summary.totalOutstandingAmount);
      setPendingCustomers(summary.pendingCustomersCount);
      setOverdueCount(summary.overdueCount);
    } catch (err) {
      console.error("Error loading pending payments:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const openRecordModal = (inv: OutstandingInvoiceItem) => {
    setSelectedInvoice(inv);
    setPayAmount(inv.balance_amount.toString());
    setPayDate(new Date().toISOString().split("T")[0]);
    setPayMode("upi");
    setPayRef("");
    setPayNotes("");
    setPaymentError("");
    setPaymentSuccess("");
    setPaymentModalOpen(true);
  };

  const handleRecordPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedInvoice) return;

    setPaymentError("");
    setPaymentSuccess("");

    const numAmount = parseFloat(payAmount);
    if (isNaN(numAmount) || numAmount <= 0) {
      setPaymentError("Please enter a valid payment amount greater than zero.");
      return;
    }

    if (numAmount > selectedInvoice.balance_amount + 0.05) {
      setPaymentError(
        `Amount (₹${numAmount}) cannot exceed remaining balance of ₹${selectedInvoice.balance_amount}.`
      );
      return;
    }

    setSavingPayment(true);
    try {
      const res = await recordPayment({
        invoiceId: selectedInvoice.id,
        amount: numAmount,
        paymentDate: payDate,
        paymentMode: payMode,
        referenceNumber: payRef,
        notes: payNotes,
      });

      if (!res.success) {
        setPaymentError(res.error || "Failed to record payment.");
        setSavingPayment(false);
        return;
      }

      setPaymentSuccess(
        `Payment of ₹${numAmount.toLocaleString("en-IN")} recorded successfully! Remaining balance: ₹${(res.remainingBalance || 0).toLocaleString("en-IN")}`
      );

      await loadData();
      setTimeout(() => {
        setPaymentModalOpen(false);
        setSelectedInvoice(null);
      }, 1500);
    } catch (err: any) {
      setPaymentError(err?.message || "An unexpected error occurred.");
    } finally {
      setSavingPayment(false);
    }
  };

  const openHistoryModal = async (inv: OutstandingInvoiceItem) => {
    setSelectedInvoice(inv);
    setHistoryLoading(true);
    setHistoryModalOpen(true);
    try {
      const records = await getInvoicePayments(inv.id);
      setHistoryList(records);
    } catch (err) {
      console.error("Failed to load payment history:", err);
    } finally {
      setHistoryLoading(false);
    }
  };

  const handleSendReminder = async (inv: OutstandingInvoiceItem) => {
    setReminderLoadingId(inv.id);
    setActionNotice(null);

    try {
      const res = await dispatchWhatsAppPaymentReminder(inv.id);

      if (res.success) {
        setActionNotice({
          type: "success",
          message:
            res.status === "simulated_test"
              ? `[Development Test Mode] Payment reminder simulated for ${inv.customer_name} (${res.recipientPhone}). Message format and balance parameters verified.`
              : `WhatsApp payment reminder sent successfully to ${inv.customer_name} (${res.recipientPhone})!`,
        });
        await loadData();
      } else {
        setActionNotice({
          type: "error",
          message: res.error || "Failed to send WhatsApp payment reminder.",
        });
      }
    } catch (err: any) {
      setActionNotice({
        type: "error",
        message: err?.message || "An error occurred while sending WhatsApp reminder.",
      });
    } finally {
      setReminderLoadingId(null);
    }
  };

  // Filtered Invoices
  const filteredInvoices = invoices.filter((inv) => {
    if (activeTab === "pending") return inv.balance_amount > 0;
    if (activeTab === "overdue") return inv.is_overdue_30_days && inv.balance_amount > 0;
    if (activeTab === "partial") return inv.status === "partially_paid" && inv.balance_amount > 0;
    if (activeTab === "unpaid") return inv.paid_amount === 0 && inv.balance_amount > 0;
    return true; // "all"
  });

  return (
    <div className="space-y-6 max-w-7xl mx-auto font-sans">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="text-[11px] font-bold uppercase tracking-widest text-slate-500">
            Cash Flow &amp; Credit Management
          </span>
          <h1 className="text-2xl font-black text-steel-navy">
            Pending Payments &amp; Outstanding Dues
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Record customer installments, monitor 30-day overdue accounts, and send official WhatsApp reminders.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Link href="/admin/billing/new">
            <Button size="sm" className="bg-steel-navy text-white hover:bg-steel-navy-dark">
              + New Tax Invoice
            </Button>
          </Link>
        </div>
      </div>

      {/* Action Notification Banner */}
      {actionNotice && (
        <div
          className={`p-3.5 rounded text-xs border flex items-center justify-between ${
            actionNotice.type === "success"
              ? "bg-emerald-50 border-emerald-300 text-emerald-900"
              : actionNotice.type === "error"
              ? "bg-rose-50 border-rose-300 text-rose-900"
              : "bg-blue-50 border-blue-300 text-blue-900"
          }`}
        >
          <div className="flex items-center gap-2 font-medium">
            {actionNotice.type === "success" ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
            ) : (
              <AlertCircle className="w-4 h-4 text-rose-600 flex-shrink-0" />
            )}
            <span>{actionNotice.message}</span>
          </div>
          <button
            onClick={() => setActionNotice(null)}
            className="text-xs underline text-slate-500 hover:text-slate-800 ml-4"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white p-4 rounded border border-slate-200 shadow-sm flex items-center gap-4">
          <div className="w-12 h-12 rounded bg-rose-50 text-rose-700 flex items-center justify-center font-bold">
            <DollarSign className="w-6 h-6" />
          </div>
          <div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 block">
              Total Outstanding Balance
            </span>
            <span className="text-2xl font-black text-rose-700 font-mono">
              ₹{totalOutstanding.toLocaleString("en-IN", { minimumFractionDigits: 2 })}
            </span>
            <span className="text-[10px] text-slate-400 block mt-0.5">Across active customer ledgers</span>
          </div>
        </div>

        <div className="bg-white p-4 rounded border border-slate-200 shadow-sm flex items-center gap-4">
          <div className="w-12 h-12 rounded bg-amber-50 text-amber-700 flex items-center justify-center font-bold">
            <Users className="w-6 h-6" />
          </div>
          <div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 block">
              Customers With Due Balances
            </span>
            <span className="text-2xl font-black text-slate-800 font-mono">
              {pendingCustomers}
            </span>
            <span className="text-[10px] text-slate-400 block mt-0.5">Fabricators &amp; contractors</span>
          </div>
        </div>

        <div className="bg-white p-4 rounded border border-slate-200 shadow-sm flex items-center gap-4">
          <div className={`w-12 h-12 rounded flex items-center justify-center font-bold ${
            overdueCount > 0 ? "bg-red-100 text-red-800" : "bg-emerald-50 text-emerald-700"
          }`}>
            <AlertTriangle className="w-6 h-6" />
          </div>
          <div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 block">
              30-Day Overdue Accounts
            </span>
            <span className={`text-2xl font-black font-mono ${
              overdueCount > 0 ? "text-red-700" : "text-emerald-700"
            }`}>
              {overdueCount}
            </span>
            <span className="text-[10px] text-slate-400 block mt-0.5">
              {overdueCount > 0 ? "Requires WhatsApp reminder" : "All payments current"}
            </span>
          </div>
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="flex border-b border-slate-200 gap-2 overflow-x-auto text-xs font-semibold">
        <button
          onClick={() => setActiveTab("pending")}
          className={`pb-2.5 px-3.5 border-b-2 transition-colors whitespace-nowrap ${
            activeTab === "pending"
              ? "border-rose-600 text-rose-700 font-bold"
              : "border-transparent text-slate-600 hover:text-slate-900"
          }`}
        >
          All Pending Balances ({invoices.filter((i) => i.balance_amount > 0).length})
        </button>

        <button
          onClick={() => setActiveTab("overdue")}
          className={`pb-2.5 px-3.5 border-b-2 transition-colors whitespace-nowrap ${
            activeTab === "overdue"
              ? "border-red-600 text-red-700 font-bold"
              : "border-transparent text-slate-600 hover:text-slate-900"
          }`}
        >
          30-Day Overdue ({overdueCount})
        </button>

        <button
          onClick={() => setActiveTab("partial")}
          className={`pb-2.5 px-3.5 border-b-2 transition-colors whitespace-nowrap ${
            activeTab === "partial"
              ? "border-amber-600 text-amber-700 font-bold"
              : "border-transparent text-slate-600 hover:text-slate-900"
          }`}
        >
          Partially Paid ({invoices.filter((i) => i.status === "partially_paid").length})
        </button>

        <button
          onClick={() => setActiveTab("unpaid")}
          className={`pb-2.5 px-3.5 border-b-2 transition-colors whitespace-nowrap ${
            activeTab === "unpaid"
              ? "border-blue-600 text-blue-700 font-bold"
              : "border-transparent text-slate-600 hover:text-slate-900"
          }`}
        >
          Unpaid / Issued ({invoices.filter((i) => i.paid_amount === 0 && i.balance_amount > 0).length})
        </button>

        <button
          onClick={() => setActiveTab("all")}
          className={`pb-2.5 px-3.5 border-b-2 transition-colors whitespace-nowrap ${
            activeTab === "all"
              ? "border-steel-navy text-steel-navy font-bold"
              : "border-transparent text-slate-600 hover:text-slate-900"
          }`}
        >
          All Invoices (Inc. Fully Paid) ({invoices.length})
        </button>
      </div>

      {/* Main Table */}
      <div className="bg-white rounded-sm border border-slate-200 shadow-sm overflow-hidden">
        {loading ? (
          <div className="p-12 text-center text-xs text-slate-500">Loading outstanding ledger...</div>
        ) : filteredInvoices.length === 0 ? (
          <div className="p-12 text-center space-y-2">
            <CheckCircle2 className="w-10 h-10 text-emerald-500 mx-auto" />
            <h3 className="font-bold text-slate-800 text-sm">No Outstanding Invoices in This View</h3>
            <p className="text-xs text-slate-500">
              {activeTab === "pending"
                ? "All invoices have been settled in full!"
                : "No matching records found for this filter."}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-steel-navy text-white font-semibold uppercase tracking-wider text-[11px]">
                  <th className="py-3 px-4">Invoice #</th>
                  <th className="py-3 px-4">Customer Account</th>
                  <th className="py-3 px-4">Due Date &amp; Overdue Status</th>
                  <th className="py-3 px-4 text-right">Invoice Total</th>
                  <th className="py-3 px-4 text-right">Amount Paid</th>
                  <th className="py-3 px-4 text-right">Remaining Balance</th>
                  <th className="py-3 px-4 text-center">Status</th>
                  <th className="py-3 px-4 text-center">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-slate-700">
                {filteredInvoices.map((inv) => (
                  <tr
                    key={inv.id}
                    className={`hover:bg-slate-50 transition-colors ${
                      inv.is_overdue_30_days ? "bg-rose-50/40" : ""
                    }`}
                  >
                    {/* Invoice # */}
                    <td className="py-3 px-4">
                      <span className="font-mono font-bold text-steel-navy block">
                        {inv.invoice_number}
                      </span>
                      <span className="text-[10px] text-slate-400">Issued: {inv.issue_date}</span>
                    </td>

                    {/* Customer */}
                    <td className="py-3 px-4">
                      <p className="font-bold text-steel-navy">{inv.customer_name}</p>
                      {inv.customer_phone && (
                        <span className="text-[11px] text-slate-500 block font-mono">
                          {inv.customer_phone}
                        </span>
                      )}
                    </td>

                    {/* Due Date & Overdue */}
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-1.5">
                        <Calendar className="w-3.5 h-3.5 text-slate-400" />
                        <span className="font-medium">{inv.due_date}</span>
                      </div>
                      {inv.balance_amount > 0 ? (
                        inv.days_overdue > 0 ? (
                          <span
                            className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-bold mt-1 ${
                              inv.is_overdue_30_days
                                ? "bg-rose-100 text-rose-900 border border-rose-300"
                                : "bg-amber-100 text-amber-900 border border-amber-300"
                            }`}
                          >
                            <Clock className="w-3 h-3" />
                            <span>
                              {inv.days_overdue} days overdue
                              {inv.is_overdue_30_days ? " (30-day+)" : ""}
                            </span>
                          </span>
                        ) : (
                          <span className="text-[10px] text-slate-400 block mt-1">Payment within terms</span>
                        )
                      ) : (
                        <span className="text-[10px] text-emerald-700 font-bold block mt-1">Settled</span>
                      )}
                    </td>

                    {/* Total */}
                    <td className="py-3 px-4 text-right font-mono text-slate-600">
                      ₹{inv.total_amount.toLocaleString("en-IN", { minimumFractionDigits: 2 })}
                    </td>

                    {/* Paid */}
                    <td className="py-3 px-4 text-right font-mono text-emerald-700 font-semibold">
                      ₹{inv.paid_amount.toLocaleString("en-IN", { minimumFractionDigits: 2 })}
                      {inv.payments_count > 0 && (
                        <span className="text-[10px] text-slate-400 block">
                          ({inv.payments_count} installment{inv.payments_count > 1 ? "s" : ""})
                        </span>
                      )}
                    </td>

                    {/* Balance */}
                    <td className="py-3 px-4 text-right font-mono font-black text-rose-700 text-sm">
                      ₹{inv.balance_amount.toLocaleString("en-IN", { minimumFractionDigits: 2 })}
                    </td>

                    {/* Status Badge */}
                    <td className="py-3 px-4 text-center">
                      <span
                        className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider border ${
                          inv.balance_amount <= 0
                            ? "bg-emerald-50 text-emerald-800 border-emerald-300"
                            : inv.status === "partially_paid"
                            ? "bg-amber-50 text-amber-800 border-amber-300"
                            : "bg-blue-50 text-blue-800 border-blue-300"
                        }`}
                      >
                        {inv.balance_amount <= 0 ? "Paid" : inv.status === "partially_paid" ? "Partially Paid" : "Unpaid"}
                      </span>
                    </td>

                    {/* Actions */}
                    <td className="py-3 px-4">
                      <div className="flex items-center justify-center gap-1.5 flex-wrap">
                        {inv.balance_amount > 0 && (
                          <Button
                            type="button"
                            size="sm"
                            variant="primary"
                            onClick={() => openRecordModal(inv)}
                            className="h-7 text-[11px] px-2.5 bg-emerald-600 hover:bg-emerald-700 border-none"
                            title="Record customer payment"
                          >
                            <CreditCard className="w-3.5 h-3.5 mr-1" />
                            <span>Record Pay</span>
                          </Button>
                        )}

                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          onClick={() => openHistoryModal(inv)}
                          className="h-7 text-[11px] px-2 text-slate-700"
                          title="View payment installment history"
                        >
                          <History className="w-3.5 h-3.5 mr-1" />
                          <span>History</span>
                        </Button>

                        {inv.balance_amount > 0 && (
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            onClick={() => handleSendReminder(inv)}
                            isLoading={reminderLoadingId === inv.id}
                            className={`h-7 text-[11px] px-2 border-emerald-500 text-emerald-700 hover:bg-emerald-50 ${
                              inv.is_overdue_30_days ? "font-bold bg-emerald-50/60" : ""
                            }`}
                            title="Send WhatsApp payment reminder"
                          >
                            <Send className="w-3 h-3 mr-1 text-emerald-600" />
                            <span>Reminder</span>
                          </Button>
                        )}

                        <Link href={`/admin/billing/${inv.id}/print`} target="_blank" rel="noopener noreferrer">
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            className="h-7 text-[11px] px-2 text-slate-600 hover:text-steel-navy"
                            title="Print / View Invoice PDF"
                          >
                            <Printer className="w-3.5 h-3.5" />
                          </Button>
                        </Link>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Record Payment Modal */}
      <Modal
        isOpen={paymentModalOpen}
        onClose={() => setPaymentModalOpen(false)}
        title={selectedInvoice ? `Record Payment — Invoice ${selectedInvoice.invoice_number}` : "Record Payment"}
        subtitle={selectedInvoice ? `Customer: ${selectedInvoice.customer_name}` : ""}
        maxWidth="md"
      >
        {selectedInvoice && (
          <form onSubmit={handleRecordPayment} className="space-y-4 text-xs">
            {paymentError && (
              <div className="p-3 bg-red-50 border border-red-200 text-red-700 rounded flex items-center gap-2 font-medium">
                <AlertCircle className="w-4 h-4 flex-shrink-0" />
                <span>{paymentError}</span>
              </div>
            )}

            {paymentSuccess && (
              <div className="p-3 bg-emerald-50 border border-emerald-300 text-emerald-800 rounded flex items-center gap-2 font-bold">
                <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
                <span>{paymentSuccess}</span>
              </div>
            )}

            {/* Financial Overview Card */}
            <div className="p-3 bg-slate-50 border border-slate-200 rounded grid grid-cols-3 gap-2 text-center">
              <div>
                <span className="text-[10px] text-slate-500 block uppercase font-bold">Total Bill</span>
                <span className="font-mono font-bold text-steel-navy">
                  ₹{selectedInvoice.total_amount.toLocaleString("en-IN", { minimumFractionDigits: 2 })}
                </span>
              </div>
              <div>
                <span className="text-[10px] text-slate-500 block uppercase font-bold">Already Paid</span>
                <span className="font-mono font-bold text-emerald-700">
                  ₹{selectedInvoice.paid_amount.toLocaleString("en-IN", { minimumFractionDigits: 2 })}
                </span>
              </div>
              <div>
                <span className="text-[10px] text-slate-500 block uppercase font-bold">Remaining Due</span>
                <span className="font-mono font-black text-rose-700">
                  ₹{selectedInvoice.balance_amount.toLocaleString("en-IN", { minimumFractionDigits: 2 })}
                </span>
              </div>
            </div>

            {/* Amount input & Quick Full Payment */}
            <div className="space-y-1">
              <div className="flex justify-between items-center">
                <label className="font-bold text-steel-navy">
                  Payment Amount Received (₹) <span className="text-red-500">*</span>
                </label>
                <button
                  type="button"
                  onClick={() => setPayAmount(selectedInvoice.balance_amount.toString())}
                  className="text-[11px] text-emerald-700 font-bold hover:underline"
                >
                  Pay Full Balance (₹{selectedInvoice.balance_amount.toLocaleString("en-IN")})
                </button>
              </div>
              <Input
                type="number"
                step="0.01"
                min="0.01"
                max={selectedInvoice.balance_amount}
                required
                value={payAmount}
                onChange={(e) => setPayAmount(e.target.value)}
                placeholder="Enter received amount..."
                className="text-base font-bold font-mono"
              />
              {payAmount && !isNaN(parseFloat(payAmount)) && (
                <div className="text-[11px] text-slate-500 flex justify-between pt-1">
                  <span>Balance after payment:</span>
                  <strong className="font-mono text-steel-navy">
                    ₹{Math.max(0, selectedInvoice.balance_amount - parseFloat(payAmount)).toLocaleString("en-IN", {
                      minimumFractionDigits: 2,
                    })}
                  </strong>
                </div>
              )}
            </div>

            {/* Payment Date & Mode */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="font-bold text-steel-navy block mb-1">
                  Payment Date <span className="text-red-500">*</span>
                </label>
                <Input
                  type="date"
                  required
                  value={payDate}
                  onChange={(e) => setPayDate(e.target.value)}
                />
              </div>

              <div>
                <Select
                  label="Payment Method"
                  required
                  options={[
                    { label: "UPI (GooglePay / PhonePe / Paytm)", value: "upi" },
                    { label: "Cash Payment", value: "cash" },
                    { label: "Bank Transfer (NEFT / RTGS / IMPS)", value: "neft_rtgs" },
                    { label: "Cheque Deposit", value: "cheque" },
                    { label: "Card Swipe", value: "card" },
                  ]}
                  value={payMode}
                  onChange={(e) => setPayMode(e.target.value as PaymentMode)}
                />
              </div>
            </div>

            {/* Reference Number */}
            <div>
              <Input
                label="Transaction Reference / Cheque No / UTR (Optional)"
                placeholder="e.g. UPI Ref #49281729 or Cheque #102934"
                value={payRef}
                onChange={(e) => setPayRef(e.target.value)}
              />
            </div>

            {/* Notes */}
            <div>
              <Input
                label="Payment Notes (Optional)"
                placeholder="e.g. First installment cleared against site delivery..."
                value={payNotes}
                onChange={(e) => setPayNotes(e.target.value)}
              />
            </div>

            <div className="pt-2 flex justify-end gap-2 border-t border-slate-200">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setPaymentModalOpen(false)}
                disabled={savingPayment}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                variant="primary"
                size="sm"
                isLoading={savingPayment}
                className="bg-emerald-600 hover:bg-emerald-700 text-white border-none"
              >
                Confirm &amp; Record Payment
              </Button>
            </div>
          </form>
        )}
      </Modal>

      {/* Payment History Modal */}
      <Modal
        isOpen={historyModalOpen}
        onClose={() => setHistoryModalOpen(false)}
        title={selectedInvoice ? `Payment Ledger — Invoice ${selectedInvoice.invoice_number}` : "Payment History"}
        subtitle={selectedInvoice ? `Customer: ${selectedInvoice.customer_name}` : ""}
        maxWidth="lg"
      >
        {historyLoading ? (
          <div className="p-8 text-center text-xs text-slate-500">Loading installment ledger...</div>
        ) : historyList.length === 0 ? (
          <div className="p-8 text-center space-y-2">
            <CreditCard className="w-8 h-8 text-slate-300 mx-auto" />
            <p className="text-xs font-semibold text-slate-600">No payments recorded against this invoice yet.</p>
          </div>
        ) : (
          <div className="space-y-4 text-xs">
            <div className="overflow-x-auto border border-slate-200 rounded">
              <table className="w-full text-left border-collapse text-[11px]">
                <thead>
                  <tr className="bg-slate-100 text-slate-700 font-semibold uppercase tracking-wider">
                    <th className="py-2 px-3">Date</th>
                    <th className="py-2 px-3">Method</th>
                    <th className="py-2 px-3">Reference / UTR</th>
                    <th className="py-2 px-3">Notes</th>
                    <th className="py-2 px-3 text-right">Amount Paid</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 text-slate-700">
                  {historyList.map((p, idx) => (
                    <tr key={p.id || idx} className="hover:bg-slate-50">
                      <td className="py-2.5 px-3 font-medium text-steel-navy">{p.payment_date}</td>
                      <td className="py-2.5 px-3 uppercase font-bold text-slate-600">
                        {p.payment_mode === "neft_rtgs" ? "Bank Transfer" : p.payment_mode}
                      </td>
                      <td className="py-2.5 px-3 font-mono text-slate-500">{p.reference_number || "—"}</td>
                      <td className="py-2.5 px-3 text-slate-600 italic">{p.notes || "—"}</td>
                      <td className="py-2.5 px-3 text-right font-mono font-bold text-emerald-700">
                        ₹{p.amount.toLocaleString("en-IN", { minimumFractionDigits: 2 })}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="p-3 bg-slate-50 rounded border border-slate-200 flex justify-between items-center text-xs">
              <span className="font-bold text-steel-navy">Total Verified Payments Received:</span>
              <span className="font-mono font-black text-emerald-800 text-sm">
                ₹{historyList.reduce((acc, p) => acc + p.amount, 0).toLocaleString("en-IN", {
                  minimumFractionDigits: 2,
                })}
              </span>
            </div>

            <div className="pt-2 flex justify-end">
              <Button type="button" variant="outline" size="sm" onClick={() => setHistoryModalOpen(false)}>
                Close
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}


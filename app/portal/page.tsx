"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Boxes,
  FileText,
  Receipt,
  CreditCard,
  Truck,
  MapPin,
  LifeBuoy,
  LogOut,
  ShoppingCart,
  ShieldCheck,
  AlertCircle,
  Download,
  Trash2,
} from "lucide-react";
import {
  addCustomerAddress,
  createCustomerSupportTicket,
  customerLogoutAction,
  getCustomerPortalDashboard,
  getPortalAuthorizedCatalog,
  placeCustomerPortalOrder,
  removeCustomerAddress,
  submitPortalQuotationRequest,
} from "@/lib/actions/customer-portal";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";

type TabKey =
  | "overview"
  | "catalog"
  | "quotations"
  | "orders"
  | "invoices"
  | "payments"
  | "addresses"
  | "support";

export default function CustomerPortalPage() {
  const router = useRouter();
  const [tab, setTab] = useState<TabKey>("overview");
  const [loading, setLoading] = useState(true);
  const [authError, setAuthError] = useState("");
  const [feedback, setFeedback] = useState<{ tone: "ok" | "err"; text: string } | null>(null);
  const [dashboard, setDashboard] = useState<Awaited<ReturnType<typeof getCustomerPortalDashboard>> | null>(null);
  const [catalog, setCatalog] = useState<Awaited<ReturnType<typeof getPortalAuthorizedCatalog>>>([]);

  // Quick order & quote states
  const [selectedVariantId, setSelectedVariantId] = useState("");
  const [orderQty, setOrderQty] = useState("1");
  const [orderAddrId, setOrderAddrId] = useState("");
  const [quoteItem, setQuoteItem] = useState("");
  const [quoteQty, setQuoteQty] = useState("1");
  const [quoteNotes, setQuoteNotes] = useState("");

  // Address form
  const [addrLabel, setAddrLabel] = useState("");
  const [addrRecip, setAddrRecip] = useState("");
  const [addrPhone, setAddrPhone] = useState("");
  const [addrLine1, setAddrLine1] = useState("");
  const [addrCity, setAddrCity] = useState("");
  const [addrState, setAddrState] = useState("Karnataka");
  const [addrPin, setAddrPin] = useState("");

  // Support ticket form
  const [tktCat, setTktCat] = useState<"general" | "order_issue" | "delivery" | "billing" | "quality_mtc" | "returns">("general");
  const [tktSubj, setTktSubj] = useState("");
  const [tktMsg, setTktMsg] = useState("");

  const load = async () => {
    setLoading(true);
    setAuthError("");
    try {
      const [d, c] = await Promise.all([
        getCustomerPortalDashboard(),
        getPortalAuthorizedCatalog(),
      ]);
      setDashboard(d);
      setCatalog(c);
      if (c[0] && !selectedVariantId) setSelectedVariantId(c[0].id);
      if (d.addresses[0] && !orderAddrId) setOrderAddrId(String(d.addresses[0].id));
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : "Please sign in to access the customer portal.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleLogout = async () => {
    await customerLogoutAction();
    router.push("/portal/login");
  };

  if (loading) {
    return <div className="min-h-screen surface-brushed-steel p-12 text-center text-xs font-mono text-ink-muted">Loading your customer portal…</div>;
  }

  if (authError || !dashboard) {
    return (
      <div className="min-h-screen surface-brushed-steel flex items-center justify-center p-6">
        <div className="max-w-md w-full surface-industrial-light border border-silver rounded-md shadow-elevation-2 p-6 text-center space-y-4">
          <AlertCircle className="w-8 h-8 text-copper-dark mx-auto" />
          <h1 className="font-heading text-xl font-semibold uppercase text-ink">Customer Portal Sign-In Required</h1>
          <p className="text-xs text-ink-muted">{authError}</p>
          <Link href="/portal/login">
            <Button variant="primary">Go to Customer Login</Button>
          </Link>
        </div>
      </div>
    );
  }

  const tabs: Array<{ key: TabKey; label: string; icon: React.ComponentType<{ className?: string }> }> = [
    { key: "overview", label: "Overview", icon: ShieldCheck },
    { key: "catalog", label: "Catalog", icon: Boxes },
    { key: "quotations", label: "Quotes", icon: FileText },
    { key: "orders", label: "Orders", icon: ShoppingCart },
    { key: "invoices", label: "Invoices", icon: Receipt },
    { key: "payments", label: "Payments", icon: CreditCard },
    { key: "addresses", label: "Addresses", icon: MapPin },
    { key: "support", label: "Support", icon: LifeBuoy },
  ];

  return (
    <div className="min-h-screen surface-brushed-steel text-ink">
      <header className="surface-gunmetal text-[#F2F4F5] border-b border-white/10 px-6 py-4 flex items-center justify-between gap-4">
        <div>
          <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-copper-light">
            SteelCore Customer Portal
          </p>
          <h1 className="font-heading text-2xl font-semibold uppercase tracking-wide">{dashboard.session.companyName}</h1>
        </div>
        <div className="flex items-center gap-3">
          <span className="hidden sm:inline font-mono text-xs text-[#CBD3D7]">{dashboard.session.email}</span>
          <Button size="sm" variant="outline" className="border-white/25 bg-transparent text-[#F2F4F5] hover:bg-white/10 hover:border-white/40" onClick={handleLogout}>
            <LogOut className="w-3.5 h-3.5 mr-1.5" /> Sign Out
          </Button>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 space-y-6">
        <nav className="flex flex-wrap gap-2">
          {tabs.map((t) => {
            const Icon = t.icon;
            return (
              <Button key={t.key} size="sm" variant={tab === t.key ? "primary" : "outline"} onClick={() => setTab(t.key)}>
                <Icon className="w-3.5 h-3.5 mr-1.5" /> {t.label}
              </Button>
            );
          })}
        </nav>

        {feedback && (
          <div className={`px-4 py-3 rounded-sm border text-xs flex items-center gap-2 ${feedback.tone === "ok" ? "bg-emerald-50 border-emerald-200 text-emerald-900" : "bg-red-50 border-red-200 text-red-900"}`}>
            {feedback.tone === "ok" ? <ShieldCheck className="w-4 h-4" /> : <AlertCircle className="w-4 h-4" />}
            <span>{feedback.text}</span>
          </div>
        )}

        {tab === "overview" && (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white border border-mist-border rounded-sm p-5">
              <p className="font-mono text-[10px] uppercase text-slate-500">Outstanding Balance</p>
              <p className="font-mono text-2xl font-bold text-copper-dark mt-1">₹{dashboard.outstandingBalance}</p>
            </div>
            <div className="bg-white border border-mist-border rounded-sm p-5">
              <p className="font-mono text-[10px] uppercase text-slate-500">Active Orders</p>
              <p className="font-mono text-2xl font-bold mt-1">{dashboard.orders.length}</p>
            </div>
            <div className="bg-white border border-mist-border rounded-sm p-5">
              <p className="font-mono text-[10px] uppercase text-slate-500">Quotations</p>
              <p className="font-mono text-2xl font-bold mt-1">{dashboard.quotations.length}</p>
            </div>
            <div className="bg-white border border-mist-border rounded-sm p-5">
              <p className="font-mono text-[10px] uppercase text-slate-500">In Transit Dispatches</p>
              <p className="font-mono text-2xl font-bold mt-1">{dashboard.dispatches.length}</p>
            </div>
          </div>
        )}

        {tab === "catalog" && (
          <div className="bg-white border border-mist-border rounded-sm overflow-x-auto">
            <table className="w-full text-xs">
              <thead className="bg-mist-soft font-mono text-[10px] uppercase text-slate-500 text-left">
                <tr>
                  <th className="px-4 py-3">SKU</th>
                  <th className="px-4 py-3">Product</th>
                  <th className="px-4 py-3 text-right">Indicative Rate</th>
                  <th className="px-4 py-3">Availability</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-mist-border">
                {catalog.length === 0 ? (
                  <tr><td colSpan={4} className="px-4 py-8 text-center text-slate-500">No published catalog items available.</td></tr>
                ) : (
                  catalog.map((c) => (
                    <tr key={c.id}>
                      <td className="px-4 py-3 font-mono font-semibold">{c.sku}</td>
                      <td className="px-4 py-3">{c.productName} <span className="text-slate-500">{c.variantName}</span></td>
                      <td className="px-4 py-3 text-right font-mono">₹{c.unitPrice.toLocaleString("en-IN")} / {c.unit}</td>
                      <td className="px-4 py-3">
                        <Badge variant={c.availabilityStatus === "in_stock" ? "success" : c.availabilityStatus === "limited" ? "warning" : "default"}>
                          {c.availabilityLabel}
                        </Badge>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}

        {tab === "quotations" && (
          <div className="space-y-6">
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                const res = await submitPortalQuotationRequest({
                  notes: quoteNotes,
                  items: [{ itemName: quoteItem, quantity: Number(quoteQty) || 1, unit: "tonne" }],
                });
                if (res.success) {
                  setFeedback({ tone: "ok", text: `Quotation request ${res.quotationNumber} submitted.` });
                  setQuoteItem("");
                  setQuoteNotes("");
                  load();
                } else setFeedback({ tone: "err", text: res.error || "Failed." });
              }}
              className="bg-white border border-mist-border rounded-sm p-5 grid grid-cols-1 md:grid-cols-4 gap-3 items-end"
            >
              <Input label="Steel Section / Grade" required value={quoteItem} onChange={(e) => setQuoteItem(e.target.value)} placeholder="e.g., ISMB 200 E250" />
              <Input label="Quantity (MT)" type="number" step="0.1" value={quoteQty} onChange={(e) => setQuoteQty(e.target.value)} />
              <Input label="Notes / Delivery City" value={quoteNotes} onChange={(e) => setQuoteNotes(e.target.value)} />
              <Button type="submit" variant="primary">Request Quote</Button>
            </form>
            <div className="bg-white border border-mist-border rounded-sm overflow-x-auto">
              <table className="w-full text-xs">
                <thead className="bg-mist-soft font-mono text-[10px] uppercase text-slate-500 text-left">
                  <tr><th className="px-4 py-3">Quote #</th><th className="px-4 py-3">Status</th><th className="px-4 py-3 text-right">Total</th><th className="px-4 py-3">Date</th></tr>
                </thead>
                <tbody className="divide-y divide-mist-border">
                  {dashboard.quotations.map((q) => (
                    <tr key={String(q.id)}>
                      <td className="px-4 py-3 font-mono font-semibold">{String(q.quotation_number)}</td>
                      <td className="px-4 py-3"><Badge variant="default">{String(q.status)}</Badge></td>
                      <td className="px-4 py-3 text-right font-mono">₹{Number(q.total_amount || 0).toLocaleString("en-IN")}</td>
                      <td className="px-4 py-3 font-mono text-[11px]">{new Date(String(q.created_at)).toLocaleDateString("en-IN")}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {tab === "orders" && (
          <div className="space-y-6">
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                const res = await placeCustomerPortalOrder({
                  addressId: orderAddrId,
                  items: [{ variantId: selectedVariantId, quantity: Number(orderQty) || 1 }],
                });
                if (res.success) {
                  setFeedback({ tone: "ok", text: `Order ${res.orderNumber} placed (Server-verified total: ₹${res.totalAmount}).` });
                  load();
                } else setFeedback({ tone: "err", text: res.error || "Order failed." });
              }}
              className="bg-white border border-mist-border rounded-sm p-5 grid grid-cols-1 md:grid-cols-4 gap-3 items-end"
            >
              <Select
                label="Product SKU"
                value={selectedVariantId}
                onChange={(e) => setSelectedVariantId(e.target.value)}
                options={catalog.length ? catalog.map((c) => ({ label: `${c.sku} (₹${c.unitPrice})`, value: c.id })) : [{ label: "No products", value: "" }]}
              />
              <Input label="Quantity" type="number" step="1" min="1" value={orderQty} onChange={(e) => setOrderQty(e.target.value)} />
              <Select
                label="Delivery Address"
                value={orderAddrId}
                onChange={(e) => setOrderAddrId(e.target.value)}
                options={dashboard.addresses.length ? dashboard.addresses.map((a) => ({ label: `${String(a.label)} (${String(a.city)})`, value: String(a.id) })) : [{ label: "Add address first", value: "" }]}
              />
              <Button type="submit" variant="primary" disabled={!selectedVariantId || !orderAddrId}>Place Order</Button>
            </form>

            <div className="bg-white border border-mist-border rounded-sm overflow-x-auto">
              <table className="w-full text-xs">
                <thead className="bg-mist-soft font-mono text-[10px] uppercase text-slate-500 text-left">
                  <tr><th className="px-4 py-3">Order #</th><th className="px-4 py-3">Status</th><th className="px-4 py-3 text-right">Total</th><th className="px-4 py-3">Delivery Address</th></tr>
                </thead>
                <tbody className="divide-y divide-mist-border">
                  {dashboard.orders.map((o) => (
                    <tr key={String(o.id)}>
                      <td className="px-4 py-3 font-mono font-semibold">{String(o.order_number)}</td>
                      <td className="px-4 py-3"><Badge variant="default">{String(o.status)}</Badge></td>
                      <td className="px-4 py-3 text-right font-mono">₹{Number(o.total_amount || 0).toLocaleString("en-IN")}</td>
                      <td className="px-4 py-3 text-[11px] max-w-xs truncate">{String(o.delivery_address_snapshot)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {dashboard.dispatches.length > 0 && (
              <div className="bg-white border border-mist-border rounded-sm p-5 space-y-2">
                <h2 className="font-heading text-sm font-bold flex items-center gap-2"><Truck className="w-4 h-4 text-copper" /> Active Dispatches & Tracking</h2>
                {dashboard.dispatches.map((d) => (
                  <div key={String(d.id)} className="flex items-center justify-between py-2 border-b border-mist-border last:border-0 text-xs">
                    <span className="font-mono">{String(d.dispatch_number)} · <strong className="text-copper-dark">{String(d.tracking_code)}</strong></span>
                    <Badge variant="default">{String(d.status)}</Badge>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {tab === "invoices" && (
          <div className="bg-white border border-mist-border rounded-sm overflow-x-auto">
            <table className="w-full text-xs">
              <thead className="bg-mist-soft font-mono text-[10px] uppercase text-slate-500 text-left">
                <tr><th className="px-4 py-3">Invoice #</th><th className="px-4 py-3">Date</th><th className="px-4 py-3 text-right">Total</th><th className="px-4 py-3 text-right">Balance</th><th className="px-4 py-3 text-right">Download</th></tr>
              </thead>
              <tbody className="divide-y divide-mist-border">
                {dashboard.invoices.length === 0 ? (
                  <tr><td colSpan={5} className="px-4 py-8 text-center text-slate-500">No issued invoices yet.</td></tr>
                ) : (
                  dashboard.invoices.map((i) => (
                    <tr key={i.id}>
                      <td className="px-4 py-3 font-mono font-semibold">{i.invoice_number}</td>
                      <td className="px-4 py-3 font-mono text-[11px]">{i.issue_date}</td>
                      <td className="px-4 py-3 text-right font-mono">₹{Number(i.total_amount || 0).toLocaleString("en-IN")}</td>
                      <td className="px-4 py-3 text-right font-mono">₹{Number(i.balance_amount || 0).toLocaleString("en-IN")}</td>
                      <td className="px-4 py-3 text-right">
                        <Link href={`/portal/invoices/${i.id}`} className="inline-flex items-center gap-1 text-copper-dark font-semibold hover:underline">
                          <Download className="w-3.5 h-3.5" /> View / Print PDF
                        </Link>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}

        {tab === "payments" && (
          <div className="space-y-4">
            <div className="bg-white border border-mist-border rounded-sm p-5 text-xs space-y-1">
              <p className="font-bold text-graphite">
                Outstanding Balance: <span className="font-mono text-copper-dark">₹{dashboard.outstandingBalance}</span>
              </p>
              <p className="text-slate-600">
                {dashboard.paymentGateway.configured
                  ? "Verified online payment gateway configured (webhook signature verification enabled)."
                  : "Online payment gateway is not configured in this environment. Please settle via NEFT / RTGS / UPI and share your UTR reference via a Support Ticket for accounts verification."}
              </p>
            </div>
            <div className="bg-white border border-mist-border rounded-sm overflow-x-auto">
              <table className="w-full text-xs">
                <thead className="bg-mist-soft font-mono text-[10px] uppercase text-slate-500 text-left">
                  <tr><th className="px-4 py-3">Date</th><th className="px-4 py-3">Mode</th><th className="px-4 py-3">Reference</th><th className="px-4 py-3 text-right">Amount</th></tr>
                </thead>
                <tbody className="divide-y divide-mist-border">
                  {dashboard.payments.map((p) => (
                    <tr key={String(p.id)}>
                      <td className="px-4 py-3 font-mono text-[11px]">{String(p.payment_date)}</td>
                      <td className="px-4 py-3 capitalize">{String(p.payment_mode || "bank")}</td>
                      <td className="px-4 py-3 font-mono">{String(p.reference_number || "—")}</td>
                      <td className="px-4 py-3 text-right font-mono font-semibold">₹{Number(p.amount || 0).toLocaleString("en-IN")}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {tab === "addresses" && (
          <div className="space-y-4">
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                const res = await addCustomerAddress({
                  label: addrLabel,
                  recipientName: addrRecip,
                  phone: addrPhone,
                  addressLine1: addrLine1,
                  city: addrCity,
                  state: addrState,
                  pincode: addrPin,
                });
                if (res.success) {
                  setFeedback({ tone: "ok", text: "Delivery address added." });
                  setAddrLabel(""); setAddrRecip(""); setAddrPhone(""); setAddrLine1(""); setAddrCity(""); setAddrPin("");
                  load();
                } else setFeedback({ tone: "err", text: res.error || "Failed." });
              }}
              className="bg-white border border-mist-border rounded-sm p-5 grid grid-cols-1 md:grid-cols-3 gap-3"
            >
              <Input label="Label" required value={addrLabel} onChange={(e) => setAddrLabel(e.target.value)} placeholder="Site / Warehouse" />
              <Input label="Recipient Name" required value={addrRecip} onChange={(e) => setAddrRecip(e.target.value)} />
              <Input label="Phone" required value={addrPhone} onChange={(e) => setAddrPhone(e.target.value)} />
              <Input label="Address Line 1" required value={addrLine1} onChange={(e) => setAddrLine1(e.target.value)} />
              <Input label="City" required value={addrCity} onChange={(e) => setAddrCity(e.target.value)} />
              <Input label="State" required value={addrState} onChange={(e) => setAddrState(e.target.value)} />
              <Input label="Pincode" required value={addrPin} onChange={(e) => setAddrPin(e.target.value)} placeholder="560058" />
              <div className="md:col-span-2 flex items-end"><Button type="submit" variant="primary">Save Delivery Address</Button></div>
            </form>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {dashboard.addresses.map((a) => (
                <div key={String(a.id)} className="bg-white border border-mist-border rounded-sm p-4 flex items-start justify-between gap-2 text-xs">
                  <div>
                    <p className="font-bold">{String(a.label)}</p>
                    <p className="text-slate-600 mt-0.5">{String(a.recipient_name)} · {String(a.phone)}</p>
                    <p className="text-slate-600">{String(a.address_line1)}, {String(a.city)}, {String(a.state)} - {String(a.pincode)}</p>
                  </div>
                  <button
                    type="button"
                    aria-label="Remove address"
                    onClick={async () => { await removeCustomerAddress(String(a.id)); load(); }}
                    className="text-red-600 hover:text-red-800 p-1"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {tab === "support" && (
          <div className="space-y-6">
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                const res = await createCustomerSupportTicket({ category: tktCat, subject: tktSubj, message: tktMsg });
                if (res.success) {
                  setFeedback({ tone: "ok", text: `Support ticket ${res.ticketNumber} created.` });
                  setTktSubj(""); setTktMsg("");
                  load();
                } else setFeedback({ tone: "err", text: res.error || "Failed." });
              }}
              className="bg-white border border-mist-border rounded-sm p-5 space-y-3"
            >
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <Select
                  label="Category"
                  value={tktCat}
                  onChange={(e) => setTktCat(e.target.value as typeof tktCat)}
                  options={[
                    { label: "General", value: "general" },
                    { label: "Order Issue", value: "order_issue" },
                    { label: "Delivery", value: "delivery" },
                    { label: "Billing / Payment UTR", value: "billing" },
                    { label: "Quality / MTC Request", value: "quality_mtc" },
                    { label: "Returns", value: "returns" },
                  ]}
                />
                <Input label="Subject" required value={tktSubj} onChange={(e) => setTktSubj(e.target.value)} />
              </div>
              <Textarea label="Message" required rows={3} value={tktMsg} onChange={(e) => setTktMsg(e.target.value)} />
              <Button type="submit" variant="primary">Submit Support Request</Button>
            </form>
            <div className="space-y-3">
              {dashboard.tickets.map((t) => (
                <div key={String(t.id)} className="bg-white border border-mist-border rounded-sm p-4 text-xs space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="font-mono font-bold">{String(t.ticket_number)} — {String(t.subject)}</span>
                    <Badge variant="default">{String(t.status)}</Badge>
                  </div>
                  <p className="text-slate-600">{String(t.message)}</p>
                  {t.staff_response ? <p className="mt-2 p-2 bg-mist-soft border border-mist-border rounded-sm"><strong>Reply:</strong> {String(t.staff_response)}</p> : null}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

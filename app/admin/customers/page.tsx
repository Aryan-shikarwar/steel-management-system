"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import {
  Users,
  Search,
  Plus,
  Building,
  Phone,
  Mail,
  CreditCard,
  CheckCircle2,
  AlertCircle,
  FileText,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Modal } from "@/components/ui/modal";
import { BaselineCustomer } from "@/lib/data/inventory-baseline";
import { getCustomers, createCustomer, CreateCustomerInput } from "@/lib/actions/customers";

export default function CustomersPage() {
  const [customers, setCustomers] = useState<BaselineCustomer[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [isConfigured, setIsConfigured] = useState(false);

  // Modal & form state
  const [modalOpen, setModalOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState("");
  const [formSuccess, setFormSuccess] = useState(false);

  const [formData, setFormData] = useState<CreateCustomerInput>({
    name: "",
    companyName: "",
    customerType: "fabricator",
    phone: "",
    whatsapp: "",
    email: "",
    gstin: "",
    billingAddress: "",
    creditLimit: 0,
    creditDays: 0,
  });

  const loadData = async (query?: string) => {
    setLoading(true);
    try {
      const res = await getCustomers(query);
      setCustomers(res.customers);
      setIsConfigured(res.isConfigured);
    } catch (err) {
      console.error("Failed to load customers:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    loadData(search);
  };

  const handleCreateCustomer = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError("");

    if (!formData.name.trim() || !formData.phone.trim()) {
      setFormError("Customer name and contact phone are required.");
      return;
    }

    setSaving(true);
    try {
      const res = await createCustomer(formData);
      if (!res.success) {
        setFormError(res.error || "Failed to create customer.");
        setSaving(false);
        return;
      }

      setFormSuccess(true);
      setTimeout(() => {
        setModalOpen(false);
        setFormSuccess(false);
        setFormData({
          name: "",
          companyName: "",
          customerType: "fabricator",
          phone: "",
          whatsapp: "",
          email: "",
          gstin: "",
          billingAddress: "",
          creditLimit: 0,
          creditDays: 0,
        });
        loadData();
      }, 1000);
    } catch (err: any) {
      setFormError(err?.message || "An unexpected error occurred.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto font-sans">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="text-[11px] font-bold uppercase tracking-widest text-slate-500">
            Accounts &amp; Client Ledger
          </span>
          <h1 className="text-2xl font-black text-steel-navy">
            Customers &amp; Commercial Accounts
          </h1>
        </div>

        <Button
          onClick={() => setModalOpen(true)}
          className="bg-steel-navy hover:bg-steel-navy-light text-white"
        >
          <Plus className="w-4 h-4 mr-1.5" />
          <span>Add New Customer</span>
        </Button>
      </div>

      {/* Filter / Search Bar */}
      <div className="bg-white p-4 rounded-sm border border-slate-200 shadow-sm flex flex-col sm:flex-row items-center justify-between gap-4">
        <form onSubmit={handleSearch} className="flex-1 flex items-center gap-2 w-full">
          <div className="relative flex-1">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder="Search by client name, company, phone, or GSTIN..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-9 pr-4 py-2 bg-slate-50 border border-slate-300 rounded text-xs focus:ring-1 focus:ring-steel-navy focus:outline-none"
            />
          </div>
          <Button type="submit" variant="outline" size="sm">
            Search
          </Button>
        </form>

        <span className="text-xs text-slate-500 whitespace-nowrap">
          Total Accounts: <strong className="text-steel-navy">{customers.length}</strong>
        </span>
      </div>

      {/* Customers Table */}
      <div className="bg-white rounded-sm border border-slate-200 shadow-sm overflow-hidden">
        {loading ? (
          <div className="p-8 text-center text-xs text-slate-500">Loading customer accounts...</div>
        ) : customers.length === 0 ? (
          <div className="p-12 text-center space-y-3">
            <Users className="w-10 h-10 text-slate-300 mx-auto" />
            <p className="text-sm font-semibold text-slate-700">No customer records found.</p>
            <Button size="sm" onClick={() => setModalOpen(true)}>
              Register First Customer
            </Button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-steel-navy text-white font-semibold uppercase tracking-wider text-[11px]">
                  <th className="py-3 px-4">Client / Firm Name</th>
                  <th className="py-3 px-4">Segment Type</th>
                  <th className="py-3 px-4">Contact Phone</th>
                  <th className="py-3 px-4">GSTIN Identification</th>
                  <th className="py-3 px-4">Credit Terms</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-slate-700">
                {customers.map((c) => (
                  <tr key={c.id} className="hover:bg-slate-50 transition-colors">
                    <td className="py-3.5 px-4">
                      <p className="font-bold text-steel-navy">{c.name}</p>
                      {c.company_name && (
                        <span className="text-[11px] text-slate-500 block">{c.company_name}</span>
                      )}
                    </td>
                    <td className="py-3.5 px-4">
                      <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider bg-slate-100 text-slate-800 border border-slate-200">
                        {c.customer_type}
                      </span>
                    </td>
                    <td className="py-3.5 px-4">
                      <span className="font-semibold text-slate-800">{c.phone}</span>
                      {c.email && <span className="text-[11px] text-slate-500 block">{c.email}</span>}
                    </td>
                    <td className="py-3.5 px-4 font-mono font-semibold text-slate-700">
                      {c.gstin || <span className="text-slate-400 font-normal italic">Unregistered</span>}
                    </td>
                    <td className="py-3.5 px-4">
                      {Number(c.credit_limit || 0) > 0 ? (
                        <div className="text-[11px]">
                          <strong className="text-emerald-700">₹{Number(c.credit_limit).toLocaleString("en-IN")}</strong>
                          <span className="text-slate-500 block">{c.credit_days || 0} Days Credit</span>
                        </div>
                      ) : (
                        <span className="text-[11px] text-slate-400">Advance / Cash only</span>
                      )}
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <Link href={`/admin/billing/new?customerId=${c.id}`}>
                        <Button variant="outline" size="sm" className="text-[11px] py-1 px-2.5">
                          <FileText className="w-3.5 h-3.5 mr-1" />
                          <span>Create Bill</span>
                        </Button>
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* New Customer Modal */}
      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Register New Customer / Account"
        subtitle="Captures billing particulars, GST identification, and credit limits for invoice generation."
        maxWidth="lg"
      >
        <form onSubmit={handleCreateCustomer} className="space-y-4 text-xs">
          {formError && (
            <div className="p-3 bg-red-50 border border-red-200 text-red-700 rounded flex items-center gap-2">
              <AlertCircle className="w-4 h-4 flex-shrink-0" />
              <span>{formError}</span>
            </div>
          )}

          {formSuccess && (
            <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded flex items-center gap-2 font-bold">
              <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
              <span>Customer registered successfully! Updating list...</span>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="Contact / Representative Name"
              required
              placeholder="e.g. Ramesh Gowda"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
            />

            <Input
              label="Firm / Trade Company Name"
              placeholder="e.g. Gowda Steel Fabricators"
              value={formData.companyName}
              onChange={(e) => setFormData({ ...formData, companyName: e.target.value })}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="space-y-1.5 text-left">
              <label className="block text-xs font-bold uppercase tracking-wider text-steel-navy">
                Customer Category <span className="text-red-500 font-bold ml-1">*</span>
              </label>
              <select
                value={formData.customerType}
                onChange={(e) => setFormData({ ...formData, customerType: e.target.value as any })}
                className="w-full px-4 py-2.5 bg-white border border-slate-300 rounded-sm text-steel-navy focus:outline-none focus:ring-2 focus:ring-steel-yellow focus:border-steel-navy transition-all text-sm"
                required
              >
                <option value="fabricator">Fabricator / Welder Workshop</option>
                <option value="builder_contractor">Building Contractor / Infrastructure</option>
                <option value="retail_walkin">Retail Walk-in Client</option>
                <option value="institutional">Institutional / Government / PEB</option>
              </select>
            </div>

            <Input
              label="Primary Phone Number"
              required
              placeholder="e.g. 98450 12345"
              value={formData.phone}
              onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
            />

            <Input
              label="WhatsApp Number (Optional)"
              placeholder="e.g. 98450 12345"
              value={formData.whatsapp}
              onChange={(e) => setFormData({ ...formData, whatsapp: e.target.value })}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="GSTIN (15 Characters)"
              placeholder="e.g. 29ABCDE1234F1Z5"
              value={formData.gstin}
              onChange={(e) => setFormData({ ...formData, gstin: e.target.value.toUpperCase() })}
            />

            <Input
              label="Billing Email Address (Optional)"
              type="email"
              placeholder="e.g. accounts@firm.in"
              value={formData.email}
              onChange={(e) => setFormData({ ...formData, email: e.target.value })}
            />
          </div>

          <Input
            label="Billing / Depot Address"
            placeholder="e.g. Plot 42, Laggere Industrial Main Road, Bengaluru 560058"
            value={formData.billingAddress}
            onChange={(e) => setFormData({ ...formData, billingAddress: e.target.value })}
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-slate-200">
            <Input
              label="Approved Credit Limit (₹)"
              type="number"
              placeholder="0 for Advance/Cash"
              value={formData.creditLimit ? String(formData.creditLimit) : ""}
              onChange={(e) => setFormData({ ...formData, creditLimit: parseFloat(e.target.value) || 0 })}
            />

            <Input
              label="Credit Days Period"
              type="number"
              placeholder="e.g. 15 or 30 days"
              value={formData.creditDays ? String(formData.creditDays) : ""}
              onChange={(e) => setFormData({ ...formData, creditDays: parseInt(e.target.value) || 0 })}
            />
          </div>

          <div className="pt-4 border-t border-slate-200 flex justify-end gap-2">
            <Button type="button" variant="outline" size="sm" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button
              type="submit"
              size="sm"
              disabled={saving}
              className="bg-steel-navy hover:bg-steel-navy-light text-white"
            >
              {saving ? "Registering..." : "Register Customer"}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

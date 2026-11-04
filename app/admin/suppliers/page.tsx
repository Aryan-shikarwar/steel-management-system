"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import {
  Truck,
  Search,
  Plus,
  Building2,
  Phone,
  Mail,
  FileText,
  CheckCircle2,
  AlertCircle,
  PackageCheck,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Modal } from "@/components/ui/modal";
import { BaselineSupplier } from "@/lib/data/inventory-baseline";
import { getSuppliers, createSupplier } from "@/lib/actions/inventory";

export default function SuppliersPage() {
  const [suppliers, setSuppliers] = useState<BaselineSupplier[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [isConfigured, setIsConfigured] = useState(false);

  // Modal & form state
  const [modalOpen, setModalOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState("");
  const [formSuccess, setFormSuccess] = useState(false);

  const [formData, setFormData] = useState({
    name: "",
    contactPerson: "",
    phone: "",
    email: "",
    gstin: "",
    address: "",
    materialsText: "",
  });

  const loadData = async (query?: string) => {
    setLoading(true);
    try {
      const res = await getSuppliers(query);
      setSuppliers(res.suppliers);
      setIsConfigured(res.isConfigured);
    } catch (err) {
      console.error("Failed to load suppliers:", err);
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

  const handleCreateSupplier = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError("");

    if (!formData.name.trim() || !formData.phone.trim()) {
      setFormError("Supplier / Mill name and phone number are required.");
      return;
    }

    setSaving(true);
    try {
      const materials = formData.materialsText
        .split(",")
        .map((m) => m.trim())
        .filter(Boolean);

      const res = await createSupplier({
        name: formData.name.trim(),
        contactPerson: formData.contactPerson.trim(),
        phone: formData.phone.trim(),
        email: formData.email.trim(),
        gstin: formData.gstin.trim().toUpperCase(),
        address: formData.address.trim(),
        materialsSupplied: materials,
      });

      if (!res.success) {
        setFormError(res.error || "Failed to register supplier.");
        setSaving(false);
        return;
      }

      setFormSuccess(true);
      setTimeout(() => {
        setModalOpen(false);
        setFormSuccess(false);
        setFormData({
          name: "",
          contactPerson: "",
          phone: "",
          email: "",
          gstin: "",
          address: "",
          materialsText: "",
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
            Procurement &amp; Mill Network
          </span>
          <h1 className="text-2xl font-black text-steel-navy">
            Suppliers, Mills &amp; Stockyards
          </h1>
        </div>

        <div className="flex items-center gap-2">
          <Link href="/admin/inventory/purchases/new">
            <Button variant="outline" size="sm">
              <PackageCheck className="w-4 h-4 mr-1.5" />
              <span>Record Purchase Consignment</span>
            </Button>
          </Link>
          <Button
            onClick={() => setModalOpen(true)}
            className="bg-steel-navy hover:bg-steel-navy-light text-white"
          >
            <Plus className="w-4 h-4 mr-1.5" />
            <span>Add New Mill / Supplier</span>
          </Button>
        </div>
      </div>

      {/* Filter / Search Bar */}
      <div className="bg-white p-4 rounded-sm border border-slate-200 shadow-sm flex flex-col sm:flex-row items-center justify-between gap-4">
        <form onSubmit={handleSearch} className="flex-1 flex items-center gap-2 w-full">
          <div className="relative flex-1">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder="Search by mill name, contact phone, or GSTIN..."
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
          Active Mills: <strong className="text-steel-navy">{suppliers.length}</strong>
        </span>
      </div>

      {/* Suppliers Table */}
      <div className="bg-white rounded-sm border border-slate-200 shadow-sm overflow-hidden">
        {loading ? (
          <div className="p-8 text-center text-xs text-slate-500">Loading suppliers directory...</div>
        ) : suppliers.length === 0 ? (
          <div className="p-12 text-center space-y-3">
            <Truck className="w-10 h-10 text-slate-300 mx-auto" />
            <p className="text-sm font-semibold text-slate-700">No mill records found.</p>
            <Button size="sm" onClick={() => setModalOpen(true)}>
              Register Primary Steel Mill
            </Button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-steel-navy text-white font-semibold uppercase tracking-wider text-[11px]">
                  <th className="py-3 px-4">Mill / Supplier Name</th>
                  <th className="py-3 px-4">Contact Details</th>
                  <th className="py-3 px-4">GSTIN Identification</th>
                  <th className="py-3 px-4">Materials Supplied</th>
                  <th className="py-3 px-4">Depot / Yard Address</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-slate-700">
                {suppliers.map((s) => (
                  <tr key={s.id} className="hover:bg-slate-50 transition-colors">
                    <td className="py-3.5 px-4">
                      <p className="font-bold text-steel-navy">{s.name}</p>
                      {s.contact_person && (
                        <span className="text-[11px] text-slate-500 block">Attn: {s.contact_person}</span>
                      )}
                    </td>
                    <td className="py-3.5 px-4">
                      <span className="font-semibold text-slate-800">{s.phone}</span>
                      {s.email && <span className="text-[11px] text-slate-500 block">{s.email}</span>}
                    </td>
                    <td className="py-3.5 px-4 font-mono font-semibold text-slate-700">
                      {s.gstin || <span className="text-slate-400 font-normal italic">Unregistered</span>}
                    </td>
                    <td className="py-3.5 px-4">
                      {s.materials_supplied && s.materials_supplied.length > 0 ? (
                        <div className="flex flex-wrap gap-1">
                          {s.materials_supplied.map((mat, i) => (
                            <span
                              key={i}
                              className="px-1.5 py-0.5 rounded text-[10px] bg-slate-100 text-slate-700 border border-slate-200 font-medium"
                            >
                              {mat}
                            </span>
                          ))}
                        </div>
                      ) : (
                        <span className="text-slate-400 italic">General Steel</span>
                      )}
                    </td>
                    <td className="py-3.5 px-4 text-slate-600 max-w-xs truncate">
                      {s.address || "Bengaluru Yard"}
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <Link href={`/admin/inventory/purchases/new?supplierId=${s.id}`}>
                        <Button variant="outline" size="sm" className="text-[11px] py-1 px-2.5">
                          <PackageCheck className="w-3.5 h-3.5 mr-1" />
                          <span>Inward</span>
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

      {/* New Supplier Modal */}
      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Register New Primary Mill or Stockyard"
        subtitle="Adds a steel mill or hardware vendor to the procurement directory with validated GST credentials."
        maxWidth="lg"
      >
        <form onSubmit={handleCreateSupplier} className="space-y-4 text-xs">
          {formError && (
            <div className="p-3 bg-red-50 border border-red-200 text-red-700 rounded flex items-center gap-2">
              <AlertCircle className="w-4 h-4 flex-shrink-0" />
              <span>{formError}</span>
            </div>
          )}

          {formSuccess && (
            <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded flex items-center gap-2 font-bold">
              <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
              <span>Supplier registered successfully! Updating list...</span>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="Mill / Company Name"
              required
              placeholder="e.g. Jindal Steel & Power Ltd"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
            />

            <Input
              label="Contact Person / Representative"
              placeholder="e.g. Regional Commercial Desk"
              value={formData.contactPerson}
              onChange={(e) => setFormData({ ...formData, contactPerson: e.target.value })}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <Input
              label="Primary Phone Number"
              required
              placeholder="e.g. 080 2222 4500 or 98450 12345"
              value={formData.phone}
              onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
            />

            <Input
              label="Mill Email Address (Optional)"
              type="email"
              placeholder="e.g. bangalore.sales@jindalsteel.com"
              value={formData.email}
              onChange={(e) => setFormData({ ...formData, email: e.target.value })}
            />

            <Input
              label="GSTIN (15 Digits)"
              placeholder="e.g. 29AABCJ1234F1Z5"
              value={formData.gstin}
              onChange={(e) => setFormData({ ...formData, gstin: e.target.value.toUpperCase() })}
            />
          </div>

          <Input
            label="Materials Supplied (Comma-separated)"
            placeholder="e.g. MS Angles, ISMC Channels, HR Plates, Beams"
            value={formData.materialsText}
            onChange={(e) => setFormData({ ...formData, materialsText: e.target.value })}
          />

          <Input
            label="Yard / Dispatch Address"
            placeholder="e.g. Peenya Industrial Area, Bengaluru, Karnataka 560058"
            value={formData.address}
            onChange={(e) => setFormData({ ...formData, address: e.target.value })}
          />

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
              {saving ? "Registering..." : "Register Mill / Supplier"}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}


"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Truck,
  ArrowLeft,
  Plus,
  Trash2,
  CheckCircle2,
  AlertCircle,
  Calculator,
  ShieldCheck,
  Receipt,
  Building2,
  Search,
  UserPlus,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Modal } from "@/components/ui/modal";
import { BASELINE_LOCATIONS, BaselineSupplier } from "@/lib/data/inventory-baseline";
import {
  createPurchaseReceipt,
  getSuppliers,
  createSupplier,
  getInventoryProducts,
  PurchaseItemInput,
} from "@/lib/actions/inventory";

interface VariantOption {
  id: string;
  sku: string;
  name: string;
  unit: any;
  defaultCost: number;
}

export default function NewPurchasePage() {
  const router = useRouter();

  // Suppliers state
  const [suppliers, setSuppliers] = useState<BaselineSupplier[]>([]);
  const [supplierMode, setSupplierMode] = useState<"existing" | "new">("existing");
  const [selectedSupplierId, setSelectedSupplierId] = useState("");
  const [supplierSearch, setSupplierSearch] = useState("");

  // New supplier form
  const [newSupplier, setNewSupplier] = useState({
    name: "",
    contactPerson: "",
    phone: "",
    email: "",
    gstin: "",
    address: "",
  });

  // Variants state
  const [allVariants, setAllVariants] = useState<VariantOption[]>([]);

  // Consignment Header state
  const [header, setHeader] = useState({
    supplierInvoiceNumber: "",
    invoiceDate: new Date().toISOString().split("T")[0],
    locationId: BASELINE_LOCATIONS[0].id,
    notes: "",
  });

  // Line items state
  const [items, setItems] = useState<PurchaseItemInput[]>([
    {
      variantId: "",
      quantity: 50,
      unit: "piece",
      unitCost: 580,
    },
  ]);

  const [confirmModalOpen, setConfirmModalOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);

  // Load suppliers and variants on mount
  useEffect(() => {
    async function initData() {
      try {
        const [supRes, prodRes] = await Promise.all([
          getSuppliers(),
          getInventoryProducts(),
        ]);

        if (supRes.suppliers && supRes.suppliers.length > 0) {
          setSuppliers(supRes.suppliers);
          setSelectedSupplierId(supRes.suppliers[0].id);
        }

        const vList: VariantOption[] = [];
        (prodRes.products || []).forEach((p: any) => {
          (p.variants || []).forEach((v: any) => {
            vList.push({
              id: v.id,
              sku: v.sku,
              name: `${p.name} (${v.variant_name})`,
              unit: v.primary_unit || v.unit || "piece",
              defaultCost: Number(v.unit_cost_inr || 500),
            });
          });
        });

        if (vList.length > 0) {
          setAllVariants(vList);
          setItems([
            {
              variantId: vList[0].id,
              quantity: 50,
              unit: vList[0].unit,
              unitCost: vList[0].defaultCost,
            },
          ]);
        }
      } catch (err) {
        console.error("Initialization error for purchase page:", err);
      }
    }
    initData();
  }, []);

  const selectedSupplier = suppliers.find((s) => s.id === selectedSupplierId);

  // Line item helpers
  const handleAddItem = () => {
    const defaultVar = allVariants[0] || { id: "", unit: "piece", defaultCost: 500 };
    setItems((prev) => [
      ...prev,
      {
        variantId: defaultVar.id,
        quantity: 20,
        unit: defaultVar.unit,
        unitCost: defaultVar.defaultCost,
      },
    ]);
  };

  const handleRemoveItem = (index: number) => {
    if (items.length <= 1) return;
    setItems((prev) => prev.filter((_, idx) => idx !== index));
  };

  const handleVariantChange = (index: number, variantId: string) => {
    const sel = allVariants.find((v) => v.id === variantId);
    if (!sel) return;
    const updated = [...items];
    updated[index] = {
      ...updated[index],
      variantId: sel.id,
      unit: sel.unit,
      unitCost: sel.defaultCost,
    };
    setItems(updated);
  };

  const handleItemFieldChange = (index: number, field: "quantity" | "unitCost", value: number) => {
    const updated = [...items];
    updated[index] = {
      ...updated[index],
      [field]: value,
    };
    setItems(updated);
  };

  // Calculations
  const subtotal = items.reduce((acc, it) => acc + (it.quantity || 0) * (it.unitCost || 0), 0);
  const taxAmount = (subtotal * 18.0) / 100;
  const grandTotal = subtotal + taxAmount;

  // Filtered suppliers for select
  const filteredSuppliers = suppliers.filter((s) => {
    if (!supplierSearch.trim()) return true;
    const q = supplierSearch.toLowerCase().trim();
    return (
      s.name.toLowerCase().includes(q) ||
      s.phone.includes(q) ||
      (s.gstin && s.gstin.toLowerCase().includes(q))
    );
  });

  const handlePreSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    if (supplierMode === "existing" && !selectedSupplierId) {
      setError("Please select an existing supplier or switch to 'Create New Supplier'.");
      return;
    }

    if (supplierMode === "new") {
      if (!newSupplier.name.trim()) {
        setError("New supplier name is required.");
        return;
      }
      if (!newSupplier.phone.trim() || newSupplier.phone.replace(/[^0-9+]/g, "").length < 10) {
        setError("Valid supplier phone number (minimum 10 digits) is required.");
        return;
      }
      if (newSupplier.gstin && newSupplier.gstin.trim()) {
        const cleanGstin = newSupplier.gstin.trim().toUpperCase();
        if (!/^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/.test(cleanGstin)) {
          setError("Invalid GSTIN format. Expected 15-character Indian GST format (e.g., 29ABCDE1234F1Z5).");
          return;
        }
      }
    }

    if (!header.supplierInvoiceNumber.trim()) {
      setError("Supplier Invoice / Challan Number is required.");
      return;
    }

    if (items.some((it) => !it.variantId || it.quantity <= 0 || it.unitCost < 0)) {
      setError("All line items must have a valid steel variant, quantity > 0, and non-negative rate.");
      return;
    }

    setConfirmModalOpen(true);
  };

  const handleFinalSubmit = async () => {
    setLoading(true);
    setError("");

    try {
      let activeSupplierId = selectedSupplierId;
      let activeSupplierName = selectedSupplier?.name || "";

      // If creating new supplier first
      if (supplierMode === "new") {
        const createSupRes = await createSupplier({
          name: newSupplier.name.trim(),
          contactPerson: newSupplier.contactPerson.trim(),
          phone: newSupplier.phone.trim(),
          email: newSupplier.email.trim(),
          gstin: newSupplier.gstin.trim().toUpperCase(),
          address: newSupplier.address.trim(),
        });

        if (!createSupRes.success || !createSupRes.supplier) {
          setError(createSupRes.error || "Failed to create new supplier record.");
          setConfirmModalOpen(false);
          setLoading(false);
          return;
        }

        activeSupplierId = createSupRes.supplier.id;
        activeSupplierName = createSupRes.supplier.name;
      }

      const res = await createPurchaseReceipt({
        supplierId: activeSupplierId,
        supplierName: activeSupplierName,
        supplierInvoiceNumber: header.supplierInvoiceNumber.trim(),
        invoiceDate: header.invoiceDate,
        locationId: header.locationId,
        notes: header.notes,
        items,
      });

      if (!res.success) {
        setError(res.error || "Purchase entry failed.");
        setConfirmModalOpen(false);
        setLoading(false);
        return;
      }

      setSuccess(true);
      setConfirmModalOpen(false);
      setTimeout(() => {
        router.push("/admin/inventory/purchases");
      }, 1500);
    } catch (err: any) {
      setError(err?.message || "An unexpected error occurred.");
      setConfirmModalOpen(false);
      setLoading(false);
    }
  };

  const displaySupplierTitle =
    supplierMode === "existing"
      ? selectedSupplier?.name || "Selected Supplier"
      : newSupplier.name || "New Supplier";

  return (
    <div className="max-w-5xl mx-auto space-y-6 font-sans">
      {/* Top Header */}
      <div className="flex items-center justify-between">
        <Link
          href="/admin/inventory"
          className="text-xs font-semibold text-slate-500 hover:text-steel-navy flex items-center gap-1.5 transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to Inventory Overview</span>
        </Link>
        <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-300">
          Inward Yard Consignment
        </span>
      </div>

      <div className="bg-white rounded-sm border border-slate-200 shadow-sm overflow-hidden">
        {/* Card Banner */}
        <div className="p-6 bg-steel-navy text-white flex items-center justify-between border-b border-steel-graphite">
          <div>
            <h1 className="text-xl font-bold tracking-tight">Record Inward Purchase Consignment</h1>
            <p className="text-xs text-slate-300 mt-0.5">
              Updates purchase billing records and automatically posts positive stock receipts to the physical ledger.
            </p>
          </div>
          <Truck className="w-8 h-8 text-steel-yellow opacity-80" />
        </div>

        <form onSubmit={handlePreSubmit} className="p-6 sm:p-8 space-y-8">
          {error && (
            <div className="p-4 bg-red-50 border border-red-200 text-red-700 text-xs rounded flex items-center gap-2.5 font-medium">
              <AlertCircle className="w-4 h-4 text-red-600 flex-shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {success && (
            <div className="p-4 bg-emerald-50 border border-emerald-300 text-emerald-800 text-xs rounded flex items-center gap-2.5 font-bold">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
              <span>Purchase receipt recorded successfully. Stock balances updated in the ledger.</span>
            </div>
          )}

          {/* Supplier & Consignment Header */}
          <div className="space-y-4">
            <div className="flex items-center justify-between pb-1 border-b border-slate-200">
              <h2 className="text-sm font-bold text-steel-navy uppercase tracking-wider flex items-center gap-2">
                <Building2 className="w-4 h-4 text-steel-yellow" />
                <span>1. Supplier &amp; Consignment Details</span>
              </h2>

              {/* Mode Toggle */}
              <div className="flex items-center gap-1 bg-slate-100 p-0.5 rounded border border-slate-200 text-xs">
                <button
                  type="button"
                  onClick={() => setSupplierMode("existing")}
                  className={`px-3 py-1 font-semibold rounded-sm transition-all ${
                    supplierMode === "existing"
                      ? "bg-steel-navy text-white shadow-xs"
                      : "text-slate-600 hover:text-steel-navy"
                  }`}
                >
                  Select Existing Mill
                </button>
                <button
                  type="button"
                  onClick={() => setSupplierMode("new")}
                  className={`px-3 py-1 font-semibold rounded-sm transition-all ${
                    supplierMode === "new"
                      ? "bg-steel-navy text-white shadow-xs"
                      : "text-slate-600 hover:text-steel-navy"
                  }`}
                >
                  + Add New Supplier
                </button>
              </div>
            </div>

            {supplierMode === "existing" ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5 text-left">
                  <label className="block text-xs font-bold uppercase tracking-wider text-steel-navy">
                    Select Mill / Supplier <span className="text-red-500 font-bold ml-1">*</span>
                  </label>
                  <select
                    value={selectedSupplierId}
                    onChange={(e) => setSelectedSupplierId(e.target.value)}
                    className="w-full px-4 py-2.5 bg-white border border-slate-300 rounded-sm text-steel-navy focus:outline-none focus:ring-2 focus:ring-steel-yellow focus:border-steel-navy transition-all text-sm"
                    required
                  >
                    {filteredSuppliers.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name} {s.gstin ? `(GSTIN: ${s.gstin})` : `(${s.phone})`}
                      </option>
                    ))}
                  </select>
                </div>

                {selectedSupplier && (
                  <div className="p-3 bg-slate-50 border border-slate-200 rounded text-xs space-y-1">
                    <span className="font-bold text-steel-navy block">{selectedSupplier.name}</span>
                    <div className="text-slate-600 flex flex-wrap gap-x-4 gap-y-1">
                      <span>Phone: <strong>{selectedSupplier.phone}</strong></span>
                      {selectedSupplier.gstin && (
                        <span>GSTIN: <strong className="font-mono">{selectedSupplier.gstin}</strong></span>
                      )}
                    </div>
                    {selectedSupplier.address && (
                      <span className="text-slate-500 block truncate">{selectedSupplier.address}</span>
                    )}
                  </div>
                )}
              </div>
            ) : (
              <div className="p-4 bg-slate-50 border border-slate-200 rounded-sm space-y-4">
                <span className="text-xs font-bold uppercase tracking-wider text-steel-navy flex items-center gap-1.5">
                  <UserPlus className="w-4 h-4 text-steel-navy" />
                  <span>Enter New Supplier Particulars</span>
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <Input
                    label="Supplier / Mill Name"
                    required
                    placeholder="e.g. Apex Steel & Power Ltd"
                    value={newSupplier.name}
                    onChange={(e) => setNewSupplier({ ...newSupplier, name: e.target.value })}
                  />
                  <Input
                    label="Contact Phone"
                    required
                    placeholder="e.g. 90000 12345"
                    value={newSupplier.phone}
                    onChange={(e) => setNewSupplier({ ...newSupplier, phone: e.target.value })}
                  />
                  <Input
                    label="GSTIN (15 Digits)"
                    placeholder="e.g. 27ABCDE1234F1Z5"
                    value={newSupplier.gstin}
                    onChange={(e) => setNewSupplier({ ...newSupplier, gstin: e.target.value.toUpperCase() })}
                  />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <Input
                    label="Contact Person (Optional)"
                    placeholder="e.g. Regional Sales Executive"
                    value={newSupplier.contactPerson}
                    onChange={(e) => setNewSupplier({ ...newSupplier, contactPerson: e.target.value })}
                  />
                  <Input
                    label="Yard / Dispatch Address"
                    placeholder="e.g. Plot 8, Steel Manufacturing Zone, Sector 9"
                    value={newSupplier.address}
                    onChange={(e) => setNewSupplier({ ...newSupplier, address: e.target.value })}
                  />
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2">
              <Input
                label="Supplier Invoice / Challan No."
                required
                placeholder="e.g. MILL/IND/2026/8941"
                value={header.supplierInvoiceNumber}
                onChange={(e) => setHeader({ ...header, supplierInvoiceNumber: e.target.value })}
              />

              <Input
                label="Invoice Date"
                type="date"
                required
                value={header.invoiceDate}
                onChange={(e) => setHeader({ ...header, invoiceDate: e.target.value })}
              />

              <div className="space-y-1.5 text-left">
                <label className="block text-xs font-bold uppercase tracking-wider text-steel-navy">
                  Receiving Depot Location <span className="text-red-500 font-bold ml-1">*</span>
                </label>
                <select
                  value={header.locationId}
                  onChange={(e) => setHeader({ ...header, locationId: e.target.value })}
                  className="w-full px-4 py-2.5 bg-white border border-slate-300 rounded-sm text-steel-navy focus:outline-none focus:ring-2 focus:ring-steel-yellow focus:border-steel-navy transition-all text-sm"
                  required
                >
                  {BASELINE_LOCATIONS.map((loc) => (
                    <option key={loc.id} value={loc.id}>
                      {loc.name} ({loc.code})
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="pt-2">
              <Input
                label="Weighbridge / Dispatch Notes"
                placeholder="e.g. Weighbridge Slip #4412, Lorry KA-04-E-8819 (Gross: 24.5 MT, Tare: 8.2 MT)"
                value={header.notes}
                onChange={(e) => setHeader({ ...header, notes: e.target.value })}
              />
            </div>
          </div>

          {/* Line Items Table */}
          <div className="space-y-4">
            <div className="flex items-center justify-between pb-1 border-b border-slate-200">
              <h2 className="text-sm font-bold text-steel-navy uppercase tracking-wider flex items-center gap-2">
                <Receipt className="w-4 h-4 text-steel-yellow" />
                <span>2. Received Steel Consignment Items</span>
              </h2>

              <Button type="button" variant="outline" size="sm" onClick={handleAddItem}>
                <Plus className="w-3.5 h-3.5 mr-1" />
                <span>Add Item Line</span>
              </Button>
            </div>

            <div className="overflow-x-auto border border-slate-200 rounded-sm">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-100 text-slate-700 font-semibold uppercase tracking-wider text-[11px] border-b border-slate-200">
                    <th className="py-2.5 px-3">Product Variant &amp; SKU <span className="text-red-500 font-bold ml-1">*</span></th>
                    <th className="py-2.5 px-3 w-32">Received Qty <span className="text-red-500 font-bold ml-1">*</span></th>
                    <th className="py-2.5 px-3 w-28">Unit</th>
                    <th className="py-2.5 px-3 w-36">Rate / Unit (₹) <span className="text-red-500 font-bold ml-1">*</span></th>
                    <th className="py-2.5 px-3 w-36 text-right">Line Total (₹)</th>
                    <th className="py-2.5 px-3 w-16 text-center"></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {items.map((item, idx) => (
                    <tr key={idx} className="hover:bg-slate-50">
                      {/* Variant Selector */}
                      <td className="py-2.5 px-3">
                        <select
                          value={item.variantId}
                          onChange={(e) => handleVariantChange(idx, e.target.value)}
                          className="w-full py-1.5 px-2.5 bg-white border border-slate-300 rounded text-xs focus:ring-1 focus:ring-steel-navy focus:outline-none"
                          required
                        >
                          <option value="">-- Choose Steel Variant --</option>
                          {allVariants.map((v) => (
                            <option key={v.id} value={v.id}>
                              {v.sku} — {v.name}
                            </option>
                          ))}
                        </select>
                      </td>

                      {/* Quantity */}
                      <td className="py-2.5 px-3">
                        <input
                          type="number"
                          step="0.01"
                          min="0.01"
                          required
                          value={item.quantity}
                          onChange={(e) => handleItemFieldChange(idx, "quantity", parseFloat(e.target.value) || 0)}
                          className="w-full py-1.5 px-2 bg-white border border-slate-300 rounded text-xs font-mono font-bold text-steel-navy focus:ring-1 focus:ring-steel-navy focus:outline-none"
                        />
                      </td>

                      {/* Unit */}
                      <td className="py-2.5 px-3">
                        <span className="font-mono text-slate-600 bg-slate-100 px-2 py-1 rounded block text-center">
                          {item.unit}
                        </span>
                      </td>

                      {/* Rate */}
                      <td className="py-2.5 px-3">
                        <input
                          type="number"
                          step="0.01"
                          min="0"
                          required
                          value={item.unitCost}
                          onChange={(e) => handleItemFieldChange(idx, "unitCost", parseFloat(e.target.value) || 0)}
                          className="w-full py-1.5 px-2 bg-white border border-slate-300 rounded text-xs font-mono text-slate-700 focus:ring-1 focus:ring-steel-navy focus:outline-none"
                        />
                      </td>

                      {/* Total */}
                      <td className="py-2.5 px-3 text-right font-mono font-bold text-slate-800">
                        ₹{((item.quantity || 0) * (item.unitCost || 0)).toLocaleString("en-IN", { minimumFractionDigits: 2 })}
                      </td>

                      {/* Remove */}
                      <td className="py-2.5 px-3 text-center">
                        <button
                          type="button"
                          onClick={() => handleRemoveItem(idx)}
                          disabled={items.length <= 1}
                          className="text-slate-400 hover:text-red-600 disabled:opacity-30 transition-colors"
                          title="Remove row"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Summary Calculation Box */}
          <div className="bg-slate-50 p-6 rounded-sm border border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-6">
            <div className="text-xs text-slate-500 space-y-1">
              <span className="font-bold text-slate-700 block">Ledger Automation Notice:</span>
              <p className="max-w-md text-[11px] leading-relaxed">
                Submitting this consignment generates immutable records in both <code className="font-mono">purchases</code> and <code className="font-mono">stock_movements</code> with <span className="font-bold text-emerald-800">purchase_receipt</span> direction.
              </p>
            </div>

            <div className="w-full sm:w-72 space-y-2 text-xs">
              <div className="flex justify-between text-slate-600">
                <span>Items Subtotal:</span>
                <span className="font-mono font-semibold">₹{subtotal.toLocaleString("en-IN", { minimumFractionDigits: 2 })}</span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>Applicable GST (18.0%):</span>
                <span className="font-mono font-semibold">₹{taxAmount.toLocaleString("en-IN", { minimumFractionDigits: 2 })}</span>
              </div>
              <div className="flex justify-between text-sm font-black text-steel-navy pt-2 border-t border-slate-300">
                <span>Grand Inward Total:</span>
                <span className="font-mono text-base text-emerald-700">₹{grandTotal.toLocaleString("en-IN", { minimumFractionDigits: 2 })}</span>
              </div>
            </div>
          </div>

          {/* Form Actions */}
          <div className="pt-4 border-t border-slate-200 flex items-center justify-between">
            <Link href="/admin/inventory">
              <Button type="button" variant="outline" size="sm">
                Cancel
              </Button>
            </Link>

            <Button
              type="submit"
              variant="primary"
              size="sm"
              className="px-6 bg-steel-navy hover:bg-steel-navy-light text-white"
            >
              <CheckCircle2 className="w-4 h-4 mr-2" />
              <span>Review &amp; Confirm Inward Receipt</span>
            </Button>
          </div>
        </form>
      </div>

      {/* Confirmation Modal */}
      <Modal
        isOpen={confirmModalOpen}
        onClose={() => setConfirmModalOpen(false)}
        title="Confirm Inward Purchase Receipt"
        subtitle={`Invoice #${header.supplierInvoiceNumber || "N/A"} from ${displaySupplierTitle}`}
      >
        <div className="space-y-4 text-xs text-slate-700">
          <div className="p-3 bg-amber-50 border border-amber-200 rounded text-amber-900 leading-relaxed text-[11px]">
            Please confirm that physical weighment has been verified at the receiving weighbridge. Once confirmed, stock quantities will immediately increment on the live ledger.
          </div>

          <div className="space-y-2 border border-slate-200 rounded p-3 bg-slate-50">
            <div className="flex justify-between">
              <span className="text-slate-500">Supplier:</span>
              <strong className="text-steel-navy">{displaySupplierTitle}</strong>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Invoice / Challan:</span>
              <strong className="font-mono text-steel-navy">{header.supplierInvoiceNumber}</strong>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Invoice Date:</span>
              <span>{header.invoiceDate}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Consignment Lines:</span>
              <strong>{items.length} item(s)</strong>
            </div>
            <div className="flex justify-between border-t border-slate-200 pt-2 text-sm font-bold text-steel-navy">
              <span>Total Value:</span>
              <span className="font-mono text-emerald-700">₹{grandTotal.toLocaleString("en-IN", { minimumFractionDigits: 2 })}</span>
            </div>
          </div>

          <div className="pt-3 border-t border-slate-200 flex justify-end gap-2">
            <Button variant="outline" size="sm" onClick={() => setConfirmModalOpen(false)}>
              Back to Edit
            </Button>
            <Button
              variant="primary"
              size="sm"
              disabled={loading}
              onClick={handleFinalSubmit}
              className="bg-steel-navy hover:bg-steel-navy-light text-white"
            >
              <ShieldCheck className="w-4 h-4 mr-1.5" />
              <span>{loading ? "Posting to Ledger..." : "Confirm & Post to Ledger"}</span>
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}

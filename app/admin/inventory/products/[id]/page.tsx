"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import {
  Package,
  ArrowLeft,
  Plus,
  Layers,
  Archive,
  RotateCcw,
  AlertTriangle,
  CheckCircle2,
  AlertCircle,
  FileText,
  History,
  X,
  Save,
  ExternalLink,
  Edit,
  DollarSign,
  Truck,
  Building,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Modal } from "@/components/ui/modal";
import { BASELINE_LOCATIONS } from "@/lib/data/inventory-baseline";
import {
  getProductDetails,
  updateProductMaster,
  archiveProduct,
  createProductVariant,
  recordOpeningStockForVariant,
  getProductCategories,
  ProductMasterItem,
  CategoryItem,
} from "@/lib/actions/products";

export default function ProductDetailPage() {
  const params = useParams();
  const router = useRouter();
  const idOrSlug = params?.id as string;

  const [product, setProduct] = useState<ProductMasterItem | null>(null);
  const [categories, setCategories] = useState<CategoryItem[]>([]);
  const [loading, setLoading] = useState(true);

  // Edit Product Modal
  const [editProductOpen, setEditProductOpen] = useState(false);
  const [editForm, setEditForm] = useState({
    name: "",
    categoryId: "",
    grade: "",
    material: "",
    standardCode: "",
    hsnCode: "",
    taxRate: "18.0",
    shortDescription: "",
    description: "",
    imageUrl: "",
    isActive: true,
  });

  // Add Variant Modal
  const [variantModalOpen, setVariantModalOpen] = useState(false);
  const [newVariant, setNewVariant] = useState({
    sku: "",
    variantName: "",
    dimensionText: "",
    thicknessMm: "",
    lengthMeters: "6.0",
    grade: "",
    weightKgPerMeter: "",
    primaryUnit: "piece" as "piece" | "kg" | "meter" | "bundle" | "tonne",
    purchaseCost: "580",
    sellingPrice: "680",
    minReorderLevel: "20",
  });

  // Opening Stock Modal
  const [openingStockModalOpen, setOpeningStockModalOpen] = useState(false);
  const [stockVariantId, setStockVariantId] = useState("");
  const [stockQty, setStockQty] = useState("50");
  const [stockLocationId, setStockLocationId] = useState(BASELINE_LOCATIONS[0].id);
  const [stockReason, setStockReason] = useState("Initial physical yard audit verification");

  const [actionError, setActionError] = useState("");
  const [actionSuccess, setActionSuccess] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let isMounted = true;
    async function fetchData() {
      setLoading(true);
      try {
        const [prodRes, catRes] = await Promise.all([
          getProductDetails(idOrSlug),
          getProductCategories(),
        ]);

        if (isMounted && prodRes.product) {
          setProduct(prodRes.product);
          setEditForm({
            name: prodRes.product.name,
            categoryId: prodRes.product.categoryId,
            grade: prodRes.product.grade,
            material: prodRes.product.material,
            standardCode: prodRes.product.standardCode || "",
            hsnCode: prodRes.product.hsnCode || "7216",
            taxRate: String(prodRes.product.taxRate || 18),
            shortDescription: prodRes.product.shortDescription || "",
            description: prodRes.product.description || "",
            imageUrl: prodRes.product.imageUrl || "",
            isActive: prodRes.product.isActive,
          });
          if (prodRes.product.variants.length > 0) {
            setStockVariantId(prodRes.product.variants[0].id);
          }
        }
        if (isMounted) {
          setCategories(catRes.categories);
        }
      } catch (err) {
        console.error("Failed to load product details:", err);
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    }
    fetchData();
    return () => {
      isMounted = false;
    };
  }, [idOrSlug]);

  const loadData = async () => {
    setLoading(true);
    try {
      const [prodRes, catRes] = await Promise.all([
        getProductDetails(idOrSlug),
        getProductCategories(),
      ]);

      if (prodRes.product) {
        setProduct(prodRes.product);
        setEditForm({
          name: prodRes.product.name,
          categoryId: prodRes.product.categoryId,
          grade: prodRes.product.grade,
          material: prodRes.product.material,
          standardCode: prodRes.product.standardCode || "",
          hsnCode: prodRes.product.hsnCode || "7216",
          taxRate: String(prodRes.product.taxRate || 18),
          shortDescription: prodRes.product.shortDescription || "",
          description: prodRes.product.description || "",
          imageUrl: prodRes.product.imageUrl || "",
          isActive: prodRes.product.isActive,
        });
        if (prodRes.product.variants.length > 0) {
          setStockVariantId(prodRes.product.variants[0].id);
        }
      }
      setCategories(catRes.categories);
    } catch (err) {
      console.error("Failed to load product details:", err);
    } finally {
      setLoading(false);
    }
  };

  const handleToggleArchive = async () => {
    if (!product) return;
    const isCurrentlyActive = product.isActive;
    const confirmed = window.confirm(
      isCurrentlyActive
        ? `Archive '${product.name}'? It will be unpublished from the public website.`
        : `Reactivate '${product.name}' in active catalog?`
    );
    if (!confirmed) return;

    try {
      await archiveProduct(product.id, isCurrentlyActive);
      setActionSuccess(
        isCurrentlyActive
          ? "Product archived and hidden from public website."
          : "Product reactivated and published to website."
      );
      loadData();
      setTimeout(() => setActionSuccess(""), 3000);
    } catch (err: any) {
      setActionError(err?.message || "Operation failed");
    }
  };

  const handleUpdateProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!product) return;
    setActionError("");

    setSaving(true);
    try {
      const res = await updateProductMaster({
        id: product.id,
        name: editForm.name.trim(),
        categoryId: editForm.categoryId,
        grade: editForm.grade.trim(),
        material: editForm.material.trim(),
        standardCode: editForm.standardCode.trim() || undefined,
        hsnCode: editForm.hsnCode.trim() || undefined,
        taxRate: parseFloat(editForm.taxRate) || 18.0,
        shortDescription: editForm.shortDescription.trim() || undefined,
        description: editForm.description.trim() || undefined,
        imageUrl: editForm.imageUrl.trim() || undefined,
        isActive: editForm.isActive,
      });

      if (!res.success) {
        setActionError(res.error || "Failed to update product.");
        setSaving(false);
        return;
      }

      setEditProductOpen(false);
      setActionSuccess("Product specifications updated successfully!");
      loadData();
      setTimeout(() => setActionSuccess(""), 3000);
    } catch (err: any) {
      setActionError(err?.message || "Update failed");
    } finally {
      setSaving(false);
    }
  };

  const handleCreateVariant = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!product) return;
    setActionError("");

    if (!newVariant.sku.trim() || !newVariant.variantName.trim() || !newVariant.dimensionText.trim()) {
      setActionError("Variant SKU, Name, and Dimensions are required.");
      return;
    }

    setSaving(true);
    try {
      const res = await createProductVariant({
        productId: product.id,
        sku: newVariant.sku.trim().toUpperCase(),
        variantName: newVariant.variantName.trim(),
        dimensionText: newVariant.dimensionText.trim(),
        thicknessMm: newVariant.thicknessMm ? parseFloat(newVariant.thicknessMm) : undefined,
        lengthMeters: newVariant.lengthMeters ? parseFloat(newVariant.lengthMeters) : 6.0,
        grade: newVariant.grade.trim() || product.grade,
        weightKgPerMeter: newVariant.weightKgPerMeter ? parseFloat(newVariant.weightKgPerMeter) : undefined,
        primaryUnit: newVariant.primaryUnit,
        purchaseCost: parseFloat(newVariant.purchaseCost) || 0,
        sellingPrice: parseFloat(newVariant.sellingPrice) || 0,
        minReorderLevel: parseFloat(newVariant.minReorderLevel) || 0,
      });

      if (!res.success) {
        setActionError(res.error || "Failed to add variant.");
        setSaving(false);
        return;
      }

      setVariantModalOpen(false);
      setNewVariant({
        sku: "",
        variantName: "",
        dimensionText: "",
        thicknessMm: "",
        lengthMeters: "6.0",
        grade: "",
        weightKgPerMeter: "",
        primaryUnit: "piece",
        purchaseCost: "580",
        sellingPrice: "680",
        minReorderLevel: "20",
      });
      setActionSuccess("New SKU variant registered successfully!");
      loadData();
      setTimeout(() => setActionSuccess(""), 3000);
    } catch (err: any) {
      setActionError(err?.message || "Failed to create variant");
    } finally {
      setSaving(false);
    }
  };

  const handleRecordOpeningStock = async (e: React.FormEvent) => {
    e.preventDefault();
    setActionError("");

    const targetVar = product?.variants.find((v) => v.id === stockVariantId);
    if (!targetVar) {
      setActionError("Please select a valid variant.");
      return;
    }

    const qty = parseFloat(stockQty);
    if (qty <= 0) {
      setActionError("Quantity must be greater than zero.");
      return;
    }

    setSaving(true);
    try {
      const res = await recordOpeningStockForVariant({
        variantId: targetVar.id,
        locationId: stockLocationId,
        quantity: qty,
        unit: targetVar.primaryUnit,
        reason: stockReason.trim(),
      });

      if (!res.success) {
        setActionError(res.error || "Failed to record opening stock.");
        setSaving(false);
        return;
      }

      setOpeningStockModalOpen(false);
      setActionSuccess(`Opening stock of ${qty} ${targetVar.primaryUnit} recorded in physical ledger.`);
      loadData();
      setTimeout(() => setActionSuccess(""), 3000);
    } catch (err: any) {
      setActionError(err?.message || "Stock entry failed.");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <div className="p-8 text-center text-xs text-slate-500">Loading product master hub...</div>;
  }

  if (!product) {
    return (
      <div className="p-8 text-center space-y-3">
        <p className="text-sm font-semibold text-steel-navy">Product not found</p>
        <p className="text-xs text-slate-500">The requested product record does not exist or could not be loaded.</p>
        <Link href="/admin/inventory/products" className="inline-block text-xs font-semibold text-amber-700 hover:underline">
          Back to Products &amp; Items
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-7xl mx-auto font-sans">
      {/* Top Header & Breadcrumb */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <Link
          href="/admin/inventory/products"
          className="text-xs font-semibold text-slate-500 hover:text-steel-navy flex items-center gap-1.5 transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to Products &amp; Items</span>
        </Link>

        <div className="flex items-center gap-2">
          {product.isActive && (
            <Link
              href={`/products/${product.slug}`}
              target="_blank"
              rel="noopener noreferrer"
              className="text-xs font-bold text-steel-navy hover:text-amber-800 flex items-center gap-1 bg-white border border-slate-300 px-3 py-1.5 rounded transition-colors"
            >
              <span>View in Public Website</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </Link>
          )}

          <Button
            variant="outline"
            size="sm"
            onClick={() => setEditProductOpen(true)}
            className="border-slate-300"
          >
            <Edit className="w-3.5 h-3.5 mr-1 text-steel-navy" />
            <span>Edit Specifications</span>
          </Button>

          <Button
            variant="outline"
            size="sm"
            onClick={handleToggleArchive}
            className={product.isActive ? "border-red-300 text-red-700 hover:bg-red-50" : "border-emerald-300 text-emerald-800 hover:bg-emerald-50"}
          >
            {product.isActive ? <Archive className="w-3.5 h-3.5 mr-1" /> : <RotateCcw className="w-3.5 h-3.5 mr-1" />}
            <span>{product.isActive ? "Archive Product" : "Publish to Website"}</span>
          </Button>

          <Button
            onClick={() => setVariantModalOpen(true)}
            className="bg-steel-navy hover:bg-steel-navy-light text-white"
          >
            <Plus className="w-4 h-4 mr-1.5" />
            <span>Add New Variant</span>
          </Button>
        </div>
      </div>

      {actionSuccess && (
        <div className="p-4 bg-emerald-50 border border-emerald-300 text-emerald-800 text-xs rounded flex items-center gap-2 font-bold">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
          <span>{actionSuccess}</span>
        </div>
      )}

      {actionError && (
        <div className="p-4 bg-red-50 border border-red-200 text-red-700 text-xs rounded flex items-center gap-2 font-medium">
          <AlertCircle className="w-4 h-4 text-red-600 flex-shrink-0" />
          <span>{actionError}</span>
        </div>
      )}

      {/* Product Overview Card */}
      <div className="bg-white rounded-sm border border-slate-200 shadow-sm overflow-hidden">
        <div className="p-6 bg-steel-navy text-white flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-steel-graphite">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-bold uppercase tracking-widest text-steel-yellow bg-steel-graphite px-2 py-0.5 rounded">
                {product.categoryName}
              </span>
              {product.isActive ? (
                <span className="text-[10px] font-bold uppercase tracking-wider bg-emerald-500/20 text-emerald-300 border border-emerald-400/30 px-2 py-0.5 rounded">
                  Published Publicly
                </span>
              ) : (
                <span className="text-[10px] font-bold uppercase tracking-wider bg-slate-500/20 text-slate-300 border border-slate-400/30 px-2 py-0.5 rounded">
                  Staff Only (Archived)
                </span>
              )}
            </div>
            <h1 className="text-2xl font-black tracking-tight">{product.name}</h1>
            <p className="text-xs text-slate-300 max-w-2xl">{product.shortDescription}</p>
          </div>

          <div className="text-right sm:border-l sm:border-steel-graphite sm:pl-6">
            <span className="text-[10px] font-bold uppercase tracking-widest text-slate-400 block">
              Physical Yard Stock
            </span>
            <span className="text-3xl font-black text-white font-mono mt-0.5 block">
              {product.totalStock.toLocaleString("en-IN")}
            </span>
            <span className="text-[10px] text-steel-yellow uppercase font-semibold">
              Across {product.variants.length} SKU(s)
            </span>
          </div>
        </div>

        {/* Technical Specification Matrix */}
        <div className="p-6 grid grid-cols-2 sm:grid-cols-5 gap-4 border-b border-slate-200 bg-slate-50 text-xs">
          <div>
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
              Manufacturing Grade
            </span>
            <strong className="text-steel-navy block font-semibold">{product.grade}</strong>
          </div>
          <div>
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
              Base Material
            </span>
            <strong className="text-steel-navy block font-semibold">{product.material}</strong>
          </div>
          <div>
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
              IS Standard
            </span>
            <strong className="text-steel-navy block font-semibold">{product.standardCode || "IS Standard"}</strong>
          </div>
          <div>
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
              HSN Code
            </span>
            <strong className="text-steel-navy block font-mono font-semibold">{product.hsnCode}</strong>
          </div>
          <div>
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
              Applicable Tax
            </span>
            <strong className="text-steel-navy block font-mono font-semibold">{product.taxRate}% GST</strong>
          </div>
        </div>
      </div>

      {/* Associated Variants Table */}
      <div className="bg-white rounded-sm border border-slate-200 shadow-sm overflow-hidden space-y-4 p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-slate-200">
          <div>
            <h2 className="text-base font-bold text-steel-navy flex items-center gap-2">
              <Layers className="w-5 h-5 text-steel-yellow" />
              <span>Registered Dimensional Variants &amp; Inventory SKUs</span>
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Each variant is independently tracked across yard storage locations and procurement bills.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setOpeningStockModalOpen(true)}
              className="text-emerald-800 border-emerald-300 bg-emerald-50 hover:bg-emerald-100"
            >
              <Truck className="w-3.5 h-3.5 mr-1" />
              <span>Record Opening Stock</span>
            </Button>
            <Button
              size="sm"
              onClick={() => setVariantModalOpen(true)}
              className="bg-steel-navy hover:bg-steel-navy-light text-white"
            >
              <Plus className="w-4 h-4 mr-1" />
              <span>Add Variant</span>
            </Button>
          </div>
        </div>

        <div className="overflow-x-auto border border-slate-200 rounded">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-steel-navy text-white font-semibold uppercase tracking-wider text-[11px]">
                <th className="py-3 px-4">SKU Code</th>
                <th className="py-3 px-4">Variant Name</th>
                <th className="py-3 px-4">Dimensions</th>
                <th className="py-3 px-4">Length &amp; Weight</th>
                <th className="py-3 px-4">Unit</th>
                <th className="py-3 px-4">Purchase Rate (₹)</th>
                <th className="py-3 px-4">Selling Rate (₹)</th>
                <th className="py-3 px-4 text-right">Physical Stock</th>
                <th className="py-3 px-4 text-right">Quick Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 text-slate-700">
              {product.variants.map((v) => (
                <tr key={v.id} className="hover:bg-slate-50 transition-colors">
                  <td className="py-3.5 px-4 font-mono font-bold text-steel-navy">
                    {v.sku}
                  </td>
                  <td className="py-3.5 px-4 font-semibold text-steel-navy">
                    {v.variantName}
                  </td>
                  <td className="py-3.5 px-4">
                    <span>{v.dimensionText}</span>
                    {v.thicknessMm > 0 && (
                      <span className="text-[10px] text-slate-500 block">Thick: {v.thicknessMm} mm</span>
                    )}
                  </td>
                  <td className="py-3.5 px-4 text-[11px]">
                    <span>{v.lengthMeters} m standard</span>
                    {v.weightKgPerMeter > 0 && (
                      <span className="text-slate-500 block">{v.weightKgPerMeter} kg/m</span>
                    )}
                  </td>
                  <td className="py-3.5 px-4">
                    <span className="bg-slate-100 text-slate-700 px-2 py-0.5 rounded font-mono uppercase text-[10px] font-bold">
                      {v.primaryUnit}
                    </span>
                  </td>
                  <td className="py-3.5 px-4 font-mono font-semibold text-slate-600">
                    ₹{v.purchaseCost.toLocaleString("en-IN")}
                  </td>
                  <td className="py-3.5 px-4 font-mono font-bold text-emerald-800">
                    ₹{v.sellingPrice.toLocaleString("en-IN")}
                  </td>
                  <td className="py-3.5 px-4 text-right font-mono">
                    <strong className="text-sm font-black text-steel-navy">
                      {v.currentStock.toLocaleString("en-IN")}
                    </strong>
                    <span className="text-[10px] text-slate-500 block">{v.primaryUnit}</span>
                  </td>
                  <td className="py-3.5 px-4 text-right">
                    <Link href={`/admin/inventory/adjust?sku=${v.sku}`}>
                      <Button variant="outline" size="sm" className="text-[11px] py-1 px-2.5">
                        Adjust
                      </Button>
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Edit Product Specifications Modal */}
      <Modal
        isOpen={editProductOpen}
        onClose={() => setEditProductOpen(false)}
        title="Edit Product Technical Specifications"
        subtitle={`Updating master information for '${product.name}'`}
        maxWidth="lg"
      >
        <form onSubmit={handleUpdateProduct} className="space-y-4 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="Product Name"
              required
              value={editForm.name}
              onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
            />

            <div className="space-y-1.5 text-left">
              <label className="block text-xs font-bold uppercase tracking-wider text-steel-navy">
                Category <span className="text-red-500 font-bold ml-1">*</span>
              </label>
              <select
                value={editForm.categoryId}
                onChange={(e) => setEditForm({ ...editForm, categoryId: e.target.value })}
                className="w-full px-4 py-2.5 bg-white border border-slate-300 rounded-sm text-steel-navy focus:outline-none focus:ring-2 focus:ring-steel-yellow focus:border-steel-navy transition-all text-sm"
                required
              >
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <Input
              label="Grade"
              required
              value={editForm.grade}
              onChange={(e) => setEditForm({ ...editForm, grade: e.target.value })}
            />
            <Input
              label="Material"
              required
              value={editForm.material}
              onChange={(e) => setEditForm({ ...editForm, material: e.target.value })}
            />
            <Input
              label="Standard Specification"
              value={editForm.standardCode}
              onChange={(e) => setEditForm({ ...editForm, standardCode: e.target.value })}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="HSN Code"
              value={editForm.hsnCode}
              onChange={(e) => setEditForm({ ...editForm, hsnCode: e.target.value })}
            />
            <Input
              label="Tax Rate (%)"
              type="number"
              step="0.5"
              value={editForm.taxRate}
              onChange={(e) => setEditForm({ ...editForm, taxRate: e.target.value })}
            />
          </div>

          <Textarea
            label="Short Commercial Description"
            rows={2}
            value={editForm.shortDescription}
            onChange={(e) => setEditForm({ ...editForm, shortDescription: e.target.value })}
          />

          <div className="pt-2">
            <label className="flex items-center gap-2 cursor-pointer font-semibold text-slate-700">
              <input
                type="checkbox"
                checked={editForm.isActive}
                onChange={(e) => setEditForm({ ...editForm, isActive: e.target.checked })}
                className="w-4 h-4 rounded text-steel-navy"
              />
              <span>Published on public website catalog</span>
            </label>
          </div>

          <div className="pt-4 border-t border-slate-200 flex justify-end gap-2">
            <Button type="button" variant="outline" size="sm" onClick={() => setEditProductOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" size="sm" disabled={saving}>
              {saving ? "Saving..." : "Save Changes"}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Add Variant Modal */}
      <Modal
        isOpen={variantModalOpen}
        onClose={() => setVariantModalOpen(false)}
        title="Add New Dimensional Variant / SKU"
        subtitle={`Creates an additional tracked SKU under '${product.name}' with globally unique code.`}
        maxWidth="lg"
      >
        <form onSubmit={handleCreateVariant} className="space-y-4 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <Input
              label="Unique SKU Code"
              required
              placeholder="e.g. SHS-50x50x3.0"
              value={newVariant.sku}
              onChange={(e) => setNewVariant({ ...newVariant, sku: e.target.value.toUpperCase() })}
            />
            <Input
              label="Variant Title / Name"
              required
              placeholder="e.g. 50 x 50 mm - 3.0mm"
              value={newVariant.variantName}
              onChange={(e) => setNewVariant({ ...newVariant, variantName: e.target.value })}
            />
            <Input
              label="Dimensions"
              required
              placeholder="e.g. 50x50mm"
              value={newVariant.dimensionText}
              onChange={(e) => setNewVariant({ ...newVariant, dimensionText: e.target.value })}
            />
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <Input
              label="Thickness (mm)"
              type="number"
              step="0.01"
              value={newVariant.thicknessMm}
              onChange={(e) => setNewVariant({ ...newVariant, thicknessMm: e.target.value })}
            />
            <Input
              label="Length (meters)"
              type="number"
              step="0.1"
              value={newVariant.lengthMeters}
              onChange={(e) => setNewVariant({ ...newVariant, lengthMeters: e.target.value })}
            />
            <Input
              label="Weight (kg/m)"
              type="number"
              step="0.001"
              value={newVariant.weightKgPerMeter}
              onChange={(e) => setNewVariant({ ...newVariant, weightKgPerMeter: e.target.value })}
            />
            <div className="space-y-1.5 text-left">
              <label className="block text-xs font-bold uppercase tracking-wider text-steel-navy">
                Primary Unit <span className="text-red-500 font-bold ml-1">*</span>
              </label>
              <select
                value={newVariant.primaryUnit}
                onChange={(e) => setNewVariant({ ...newVariant, primaryUnit: e.target.value as any })}
                className="w-full px-4 py-2.5 bg-white border border-slate-300 rounded-sm text-steel-navy focus:outline-none focus:ring-2 focus:ring-steel-yellow focus:border-steel-navy transition-all text-sm"
                required
              >
                <option value="piece">Pieces (Nos)</option>
                <option value="kg">Kilograms (kg)</option>
                <option value="meter">Meters (m)</option>
                <option value="bundle">Bundles</option>
                <option value="tonne">Metric Tonnes</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-slate-200">
            <Input
              label="Standard Purchase Rate (₹)"
              type="number"
              step="0.01"
              value={newVariant.purchaseCost}
              onChange={(e) => setNewVariant({ ...newVariant, purchaseCost: e.target.value })}
            />
            <Input
              label="Selling / Catalog Rate (₹)"
              type="number"
              step="0.01"
              value={newVariant.sellingPrice}
              onChange={(e) => setNewVariant({ ...newVariant, sellingPrice: e.target.value })}
            />
          </div>

          <div className="pt-4 border-t border-slate-200 flex justify-end gap-2">
            <Button type="button" variant="outline" size="sm" onClick={() => setVariantModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" size="sm" disabled={saving}>
              {saving ? "Registering..." : "Add Variant"}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Opening Stock Workflow Modal */}
      <Modal
        isOpen={openingStockModalOpen}
        onClose={() => setOpeningStockModalOpen(false)}
        title="Record Audited Opening Yard Stock"
        subtitle="Posts an immutable opening_stock movement directly into the physical ledger."
        maxWidth="md"
      >
        <form onSubmit={handleRecordOpeningStock} className="space-y-4 text-xs">
          <div className="space-y-1.5 text-left">
            <label className="block text-xs font-bold uppercase tracking-wider text-steel-navy">
              Select Variant SKU <span className="text-red-500 font-bold ml-1">*</span>
            </label>
            <select
              value={stockVariantId}
              onChange={(e) => setStockVariantId(e.target.value)}
              className="w-full px-4 py-2.5 bg-white border border-slate-300 rounded-sm text-steel-navy focus:outline-none focus:ring-2 focus:ring-steel-yellow focus:border-steel-navy transition-all text-sm"
              required
            >
              {product.variants.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.sku} — {v.variantName} (Current: {v.currentStock} {v.primaryUnit})
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="Verified Physical Quantity"
              type="number"
              step="0.01"
              required
              value={stockQty}
              onChange={(e) => setStockQty(e.target.value)}
            />

            <div className="space-y-1.5 text-left">
              <label className="block text-xs font-bold uppercase tracking-wider text-steel-navy">
                Receiving Yard Location <span className="text-red-500 font-bold ml-1">*</span>
              </label>
              <select
                value={stockLocationId}
                onChange={(e) => setStockLocationId(e.target.value)}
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

          <Input
            label="Audit Slip / Reason"
            required
            value={stockReason}
            onChange={(e) => setStockReason(e.target.value)}
          />

          <div className="pt-4 border-t border-slate-200 flex justify-end gap-2">
            <Button type="button" variant="outline" size="sm" onClick={() => setOpeningStockModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" size="sm" disabled={saving}>
              {saving ? "Posting to Ledger..." : "Commit Opening Stock"}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

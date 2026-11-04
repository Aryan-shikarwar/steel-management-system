"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Package,
  ArrowLeft,
  Plus,
  Save,
  AlertCircle,
  CheckCircle2,
  Layers,
  Upload,
  Image as ImageIcon,
  Tag,
  DollarSign,
  ShieldCheck,
  Scale,
  Ruler,
  Info,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Modal } from "@/components/ui/modal";
import { BASELINE_LOCATIONS } from "@/lib/data/inventory-baseline";
import {
  createProductMaster,
  getProductCategories,
  createCategory,
  CategoryItem,
} from "@/lib/actions/products";
import { uploadProductImage } from "@/lib/supabase/storage";

export default function NewProductMasterPage() {
  const router = useRouter();

  // Categories
  const [categories, setCategories] = useState<CategoryItem[]>([]);
  const [categoryModalOpen, setCategoryModalOpen] = useState(false);
  const [newCatName, setNewCatName] = useState("");
  const [catSaving, setCatSaving] = useState(false);

  // Product Form state
  const [form, setForm] = useState({
    name: "",
    categoryId: "",
    slug: "",
    material: "Mild Steel",
    grade: "IS 2062 E250",
    standardCode: "IS 808",
    hsnCode: "7216",
    taxRate: "18.0",
    shortDescription: "",
    description: "",
    imageUrl: "",
    isActive: true,
    reorderThreshold: "20",
    // Initial Variant Specs
    sku: "",
    variantName: "",
    dimensionText: "",
    thicknessMm: "",
    lengthMeters: "6.0",
    variantGrade: "",
    weightKgPerMeter: "",
    primaryUnit: "piece" as "piece" | "kg" | "meter" | "bundle" | "tonne",
    purchaseCost: "580",
    sellingPrice: "680",
    minReorderLevel: "20",
  });

  // Separate Opening Stock Workflow state
  const [includeOpeningStock, setIncludeOpeningStock] = useState(false);
  const [openingStockQty, setOpeningStockQty] = useState("0");
  const [openingLocationId, setOpeningLocationId] = useState(BASELINE_LOCATIONS[0].id);
  const [openingReason, setOpeningReason] = useState("Initial physical yard audit verification");

  // Image upload state
  const [uploadingImage, setUploadingImage] = useState(false);
  const [imagePreview, setImagePreview] = useState<string | null>(null);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);
  const [loading, setLoading] = useState(false);

  // Load categories on mount
  useEffect(() => {
    async function loadCats() {
      try {
        const res = await getProductCategories();
        setCategories(res.categories);
        if (res.categories.length > 0) {
          setForm((prev) => ({ ...prev, categoryId: res.categories[0].id }));
        }
      } catch (err) {
        console.error("Failed to load categories:", err);
      }
    }
    loadCats();
  }, []);

  // Auto-slug generator from name
  const handleNameChange = (val: string) => {
    const slug = val
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "");
    setForm((prev) => ({ ...prev, name: val, slug }));
  };

  // Image file handler with Supabase Storage upload
  const handleImageFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Local preview immediately
    setImagePreview(URL.createObjectURL(file));
    setUploadingImage(true);
    setError("");

    try {
      const res = await uploadProductImage(file);
      if (res.success && res.publicUrl) {
        setForm((prev) => ({ ...prev, imageUrl: res.publicUrl || "" }));
      } else {
        setError(res.error || "Failed to upload image. You can continue with manual URL.");
      }
    } catch (err: any) {
      setError(err?.message || "Image upload failed.");
    } finally {
      setUploadingImage(false);
    }
  };

  const handleQuickCreateCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCatName.trim()) return;

    setCatSaving(true);
    try {
      const res = await createCategory({ name: newCatName.trim() });
      if (res.success && res.category) {
        const catRes = await getProductCategories();
        setCategories(catRes.categories);
        setForm((prev) => ({ ...prev, categoryId: res.category.id }));
        setCategoryModalOpen(false);
        setNewCatName("");
      }
    } catch (err) {
      console.error("Quick category creation error:", err);
    } finally {
      setCatSaving(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    if (!form.name.trim() || !form.categoryId) {
      setError("Product name and steel category are required.");
      return;
    }

    if (!form.sku.trim() || !form.variantName.trim() || !form.dimensionText.trim()) {
      setError("Initial variant SKU, name, and dimension specifications are required.");
      return;
    }

    if (includeOpeningStock && parseFloat(openingStockQty) <= 0) {
      setError("Opening stock quantity must be greater than zero when opening stock is selected.");
      return;
    }

    setLoading(true);

    try {
      const res = await createProductMaster({
        name: form.name.trim(),
        categoryId: form.categoryId,
        slug: form.slug.trim(),
        material: form.material.trim(),
        grade: form.grade.trim(),
        standardCode: form.standardCode.trim(),
        hsnCode: form.hsnCode.trim(),
        taxRate: parseFloat(form.taxRate) || 18.0,
        shortDescription: form.shortDescription.trim() || `${form.name} commercial steel section.`,
        description: form.description.trim() || form.shortDescription.trim(),
        imageUrl: form.imageUrl.trim() || undefined,
        isActive: form.isActive,
        reorderThreshold: parseFloat(form.reorderThreshold) || 20,
        initialVariant: {
          sku: form.sku.trim().toUpperCase(),
          variantName: form.variantName.trim(),
          dimensionText: form.dimensionText.trim(),
          thicknessMm: form.thicknessMm ? parseFloat(form.thicknessMm) : undefined,
          lengthMeters: form.lengthMeters ? parseFloat(form.lengthMeters) : 6.0,
          grade: form.variantGrade.trim() || form.grade.trim(),
          weightKgPerMeter: form.weightKgPerMeter ? parseFloat(form.weightKgPerMeter) : undefined,
          primaryUnit: form.primaryUnit,
          purchaseCost: parseFloat(form.purchaseCost) || 0,
          sellingPrice: parseFloat(form.sellingPrice) || 0,
          minReorderLevel: parseFloat(form.minReorderLevel) || 0,
        },
        openingStock: includeOpeningStock && parseFloat(openingStockQty) > 0
          ? {
              quantity: parseFloat(openingStockQty),
              locationId: openingLocationId,
              reason: openingReason.trim(),
            }
          : undefined,
      });

      if (!res.success) {
        setError(res.error || "Failed to create product master.");
        setLoading(false);
        return;
      }

      setSuccess(true);
      setTimeout(() => {
        router.push("/admin/inventory/products");
      }, 1200);
    } catch (err: any) {
      setError(err?.message || "An unexpected error occurred.");
      setLoading(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6 font-sans">
      {/* Top Breadcrumb */}
      <div className="flex items-center justify-between">
        <Link
          href="/admin/inventory/products"
          className="text-xs font-semibold text-slate-500 hover:text-steel-navy flex items-center gap-1.5 transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to Products Directory</span>
        </Link>
        <span className="text-[11px] font-bold uppercase tracking-wider text-amber-800 bg-amber-50 px-2.5 py-1 rounded border border-amber-200">
          Catalog Master Entry
        </span>
      </div>

      <div className="bg-white rounded-sm border border-slate-200 shadow-sm overflow-hidden">
        {/* Card Header */}
        <div className="p-6 bg-steel-navy text-white flex items-center justify-between border-b border-steel-graphite">
          <div>
            <h1 className="text-xl font-bold tracking-tight">Register New Steel Product &amp; Item</h1>
            <p className="text-xs text-slate-300 mt-0.5">
              Creates the master technical specification and initial SKU in the database with strict zero-stock default policy.
            </p>
          </div>
          <Package className="w-8 h-8 text-steel-yellow opacity-80" />
        </div>

        {/* Content Body */}
        <form onSubmit={handleSubmit} className="p-6 sm:p-8 space-y-8">
          {error && (
            <div className="p-4 bg-red-50 border border-red-200 text-red-700 text-xs rounded flex items-center gap-2.5 font-medium">
              <AlertCircle className="w-4 h-4 text-red-600 flex-shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {success && (
            <div className="p-4 bg-emerald-50 border border-emerald-300 text-emerald-800 text-xs rounded flex items-center gap-2.5 font-bold">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
              <span>Product &amp; SKU successfully created. Updating catalog directory...</span>
            </div>
          )}

          {/* Section 1: Product Master Information */}
          <div className="space-y-4">
            <h2 className="text-sm font-bold text-steel-navy uppercase tracking-wider pb-1 border-b border-slate-200 flex items-center gap-2">
              <span className="w-5 h-5 rounded-full bg-steel-yellow text-steel-navy text-xs flex items-center justify-center font-black">
                1
              </span>
              <span>Product Classification, Tax &amp; Standards</span>
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5 text-left">
                <div className="flex items-center justify-between">
                  <label className="block text-xs font-bold uppercase tracking-wider text-steel-navy">
                    Steel Category <span className="text-red-500 font-bold ml-1">*</span>
                  </label>
                  <button
                    type="button"
                    onClick={() => setCategoryModalOpen(true)}
                    className="text-[11px] font-bold text-amber-800 hover:underline"
                  >
                    + New Category
                  </button>
                </div>
                <select
                  value={form.categoryId}
                  onChange={(e) => setForm({ ...form, categoryId: e.target.value })}
                  className="w-full px-4 py-2.5 bg-white border border-slate-300 rounded-sm text-steel-navy focus:outline-none focus:ring-2 focus:ring-steel-yellow focus:border-steel-navy transition-all text-sm"
                  required
                >
                  {categories.map((cat) => (
                    <option key={cat.id} value={cat.id}>
                      {cat.name}
                    </option>
                  ))}
                </select>
              </div>

              <Input
                label="Product Name"
                placeholder="e.g. Mild Steel Square Hollow Section"
                required
                value={form.name}
                onChange={(e) => handleNameChange(e.target.value)}
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
              <Input
                label="Manufacturing Grade"
                placeholder="e.g. IS 2062 E250 / IS 4923"
                required
                value={form.grade}
                onChange={(e) => setForm({ ...form, grade: e.target.value })}
              />

              <Input
                label="Base Material"
                placeholder="e.g. Mild Steel"
                required
                value={form.material}
                onChange={(e) => setForm({ ...form, material: e.target.value })}
              />

              <Input
                label="Standard Specification"
                placeholder="e.g. IS 808 / IS 1239"
                value={form.standardCode}
                onChange={(e) => setForm({ ...form, standardCode: e.target.value })}
              />

              <Input
                label="HSN Classification Code"
                placeholder="e.g. 7216"
                value={form.hsnCode}
                onChange={(e) => setForm({ ...form, hsnCode: e.target.value })}
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <Input
                label="Applicable GST Rate (%)"
                type="number"
                step="0.5"
                value={form.taxRate}
                onChange={(e) => setForm({ ...form, taxRate: e.target.value })}
              />

              <Input
                label="Minimum Reorder Alert Level"
                type="number"
                value={form.reorderThreshold}
                onChange={(e) => setForm({ ...form, reorderThreshold: e.target.value })}
              />

              <div className="space-y-1.5 text-left">
                <label className="block text-xs font-bold uppercase tracking-wider text-steel-navy">
                  Public Catalogue Status
                </label>
                <div className="flex items-center gap-3 pt-2">
                  <label className="flex items-center gap-2 cursor-pointer text-xs font-semibold text-slate-700">
                    <input
                      type="checkbox"
                      checked={form.isActive}
                      onChange={(e) => setForm({ ...form, isActive: e.target.checked })}
                      className="w-4 h-4 rounded text-steel-navy focus:ring-steel-navy"
                    />
                    <span>Publish item on public website catalog</span>
                  </label>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Textarea
                label="Short Description (for quotes)"
                rows={2}
                placeholder="Brief commercial description for quotations..."
                value={form.shortDescription}
                onChange={(e) => setForm({ ...form, shortDescription: e.target.value })}
              />

              {/* Product Image Upload with Supabase Storage */}
              <div className="space-y-1.5 text-left">
                <label className="block text-xs font-bold uppercase tracking-wider text-steel-navy">
                  Product Image (Supabase Storage)
                </label>
                <div className="flex items-center gap-3">
                  <label className="flex-1 border-2 border-dashed border-slate-300 hover:border-steel-navy rounded p-3 text-center cursor-pointer bg-slate-50 transition-colors">
                    <Upload className="w-4 h-4 text-slate-400 mx-auto mb-1" />
                    <span className="text-xs text-slate-600 block">
                      {uploadingImage ? "Uploading to Storage..." : "Click to select and upload image"}
                    </span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleImageFileChange}
                      className="hidden"
                      disabled={uploadingImage}
                    />
                  </label>

                  {imagePreview && (
                    <div className="w-16 h-16 rounded border border-slate-200 overflow-hidden bg-slate-100 flex-shrink-0 relative">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={imagePreview}
                        alt="Preview"
                        className="w-full h-full object-cover"
                      />
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Section 2: Initial Variant Specification */}
          <div className="space-y-4">
            <h2 className="text-sm font-bold text-steel-navy uppercase tracking-wider pb-1 border-b border-slate-200 flex items-center gap-2">
              <span className="w-5 h-5 rounded-full bg-steel-yellow text-steel-navy text-xs flex items-center justify-center font-black">
                2
              </span>
              <span>Initial Dimensional Variant, Pricing &amp; SKU</span>
            </h2>

            <div className="p-3 bg-slate-50 border border-slate-200 rounded text-xs text-slate-600 flex items-start gap-2">
              <Info className="w-4 h-4 text-slate-400 flex-shrink-0 mt-0.5" />
              <span>
                Each product must have at least one dimensional variant. Additional SKUs can be added at any time from the product detail hub.
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <Input
                label="Unique SKU Code"
                placeholder="e.g. SHS-40x40x2.0"
                required
                value={form.sku}
                onChange={(e) => setForm({ ...form, sku: e.target.value.toUpperCase() })}
              />

              <Input
                label="Variant Name"
                placeholder="e.g. 40 x 40 mm - 2.0mm"
                required
                value={form.variantName}
                onChange={(e) => setForm({ ...form, variantName: e.target.value })}
              />

              <Input
                label="Dimension Specification"
                placeholder="e.g. 40x40mm or 1.5 inch"
                required
                value={form.dimensionText}
                onChange={(e) => setForm({ ...form, dimensionText: e.target.value })}
              />
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              <Input
                label="Thickness (mm)"
                type="number"
                step="0.01"
                placeholder="e.g. 2.0"
                value={form.thicknessMm}
                onChange={(e) => setForm({ ...form, thicknessMm: e.target.value })}
              />

              <Input
                label="Length (meters)"
                type="number"
                step="0.1"
                placeholder="6.0"
                value={form.lengthMeters}
                onChange={(e) => setForm({ ...form, lengthMeters: e.target.value })}
              />

              <Input
                label="Weight (kg/meter)"
                type="number"
                step="0.001"
                placeholder="e.g. 2.38"
                value={form.weightKgPerMeter}
                onChange={(e) => setForm({ ...form, weightKgPerMeter: e.target.value })}
              />

              <div className="space-y-1.5 text-left">
                <label className="block text-xs font-bold uppercase tracking-wider text-steel-navy">
                  Primary Unit <span className="text-red-500 font-bold ml-1">*</span>
                </label>
                <select
                  value={form.primaryUnit}
                  onChange={(e) => setForm({ ...form, primaryUnit: e.target.value as any })}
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

            {/* Commercial Pricing */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-slate-200">
              <Input
                label="Standard Purchase Cost / Mill Rate (₹)"
                type="number"
                step="0.01"
                placeholder="e.g. 580.00"
                value={form.purchaseCost}
                onChange={(e) => setForm({ ...form, purchaseCost: e.target.value })}
              />

              <Input
                label="Standard Selling / Catalog Price (₹)"
                type="number"
                step="0.01"
                placeholder="e.g. 680.00"
                value={form.sellingPrice}
                onChange={(e) => setForm({ ...form, sellingPrice: e.target.value })}
              />
            </div>
          </div>

          {/* Section 3: Strict Stock Integration & Opening Stock Workflow */}
          <div className="bg-slate-50 p-6 rounded-sm border border-slate-200 space-y-4">
            <div className="flex items-start justify-between">
              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-steel-navy">
                  3. Separate Opening Physical Stock Workflow
                </h3>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  Policy rule: Creating a product does <strong>not</strong> automatically add physical inventory. Stock must be verified through an auditable opening ledger entry.
                </p>
              </div>
            </div>

            <label className="flex items-center gap-2.5 cursor-pointer pt-2">
              <input
                type="checkbox"
                checked={includeOpeningStock}
                onChange={(e) => setIncludeOpeningStock(e.target.checked)}
                className="w-4 h-4 rounded text-steel-navy focus:ring-steel-navy"
              />
              <span className="text-xs font-bold text-steel-navy">
                Record verified physical opening stock for this variant now
              </span>
            </label>

            {includeOpeningStock && (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-3 border-t border-slate-300">
                <Input
                  label={`Opening Quantity (${form.primaryUnit})`}
                  type="number"
                  step="0.01"
                  required={includeOpeningStock}
                  value={openingStockQty}
                  onChange={(e) => setOpeningStockQty(e.target.value)}
                />

                <div className="space-y-1.5 text-left">
                  <label className="block text-xs font-bold uppercase tracking-wider text-steel-navy">
                    Receiving Yard Storage Location <span className="text-red-500 font-bold ml-1">*</span>
                  </label>
                  <select
                    value={openingLocationId}
                    onChange={(e) => setOpeningLocationId(e.target.value)}
                    className="w-full px-4 py-2.5 bg-white border border-slate-300 rounded-sm text-steel-navy focus:outline-none focus:ring-2 focus:ring-steel-yellow focus:border-steel-navy transition-all text-sm"
                    required={includeOpeningStock}
                  >
                    {BASELINE_LOCATIONS.map((loc) => (
                      <option key={loc.id} value={loc.id}>
                        {loc.name} ({loc.code})
                      </option>
                    ))}
                  </select>
                </div>

                <Input
                  label="Audit Slip / Reason"
                  required={includeOpeningStock}
                  value={openingReason}
                  onChange={(e) => setOpeningReason(e.target.value)}
                />
              </div>
            )}
          </div>

          {/* Form Actions */}
          <div className="pt-4 border-t border-slate-200 flex items-center justify-between">
            <Link href="/admin/inventory/products">
              <Button type="button" variant="outline" size="sm">
                Cancel
              </Button>
            </Link>

            <Button
              type="submit"
              disabled={loading || uploadingImage}
              className="bg-steel-navy hover:bg-steel-navy-light text-white px-8"
            >
              <Save className="w-4 h-4 mr-2" />
              <span>{loading ? "Registering Item..." : "Register Product Master"}</span>
            </Button>
          </div>
        </form>
      </div>

      {/* Quick Category Modal */}
      <Modal
        isOpen={categoryModalOpen}
        onClose={() => setCategoryModalOpen(false)}
        title="Add New Steel Category"
        subtitle="Quickly register an industry category for this product."
        maxWidth="sm"
      >
        <form onSubmit={handleQuickCreateCategory} className="space-y-4 text-xs">
          <Input
            label="Category Name"
            required
            placeholder="e.g. Mild Steel Square Hollow Sections"
            value={newCatName}
            onChange={(e) => setNewCatName(e.target.value)}
          />
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" size="sm" onClick={() => setCategoryModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" size="sm" disabled={catSaving}>
              {catSaving ? "Saving..." : "Create Category"}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import {
  Package,
  Plus,
  Search,
  Filter,
  CheckCircle2,
  AlertCircle,
  Eye,
  Archive,
  RotateCcw,
  Tag,
  Layers,
  ArrowRight,
  ExternalLink,
  FolderPlus,
  Trash2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Modal } from "@/components/ui/modal";
import {
  getProductsMaster,
  getProductCategories,
  createCategory,
  deleteCategory,
  archiveProduct,
  ProductMasterItem,
  CategoryItem,
} from "@/lib/actions/products";

export default function ProductsMasterPage() {
  const [products, setProducts] = useState<ProductMasterItem[]>([]);
  const [categories, setCategories] = useState<CategoryItem[]>([]);
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [statusFilter, setStatusFilter] = useState<"all" | "active" | "inactive">("all");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);

  // Category management modal
  const [categoryModalOpen, setCategoryModalOpen] = useState(false);
  const [newCatName, setNewCatName] = useState("");
  const [newCatSlug, setNewCatSlug] = useState("");
  const [newCatDesc, setNewCatDesc] = useState("");
  const [catSaving, setCatSaving] = useState(false);
  const [catError, setCatError] = useState("");
  const [catSuccess, setCatSuccess] = useState("");

  useEffect(() => {
    let isMounted = true;
    async function fetchData() {
      setLoading(true);
      try {
        const [prodRes, catRes] = await Promise.all([
          getProductsMaster({
            categoryId: selectedCategory !== "all" ? selectedCategory : undefined,
            status: statusFilter,
          }),
          getProductCategories(),
        ]);
        if (isMounted) {
          setProducts(prodRes.products);
          setCategories(catRes.categories);
        }
      } catch (err) {
        console.error("Failed to load products master:", err);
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
  }, [selectedCategory, statusFilter]);

  const loadData = async (query?: string) => {
    setLoading(true);
    try {
      const [prodRes, catRes] = await Promise.all([
        getProductsMaster({
          categoryId: selectedCategory !== "all" ? selectedCategory : undefined,
          status: statusFilter,
          search: (query !== undefined ? query : search).trim() || undefined,
        }),
        getProductCategories(),
      ]);

      setProducts(prodRes.products);
      setCategories(catRes.categories);
    } catch (err) {
      console.error("Failed to load products master:", err);
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    loadData(search);
  };

  const handleToggleArchive = async (prod: ProductMasterItem) => {
    const isCurrentlyActive = prod.isActive;
    const confirmed = window.confirm(
      isCurrentlyActive
        ? `Archive '${prod.name}'? It will be unpublished from the public website while preserving all historical stock and billing transactions.`
        : `Reactivate '${prod.name}' and publish to the active catalog?`
    );
    if (!confirmed) return;

    try {
      await archiveProduct(prod.id, isCurrentlyActive);
      loadData();
    } catch (err: any) {
      alert(err?.message || "Failed to toggle status");
    }
  };

  const handleCreateCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    setCatError("");
    setCatSuccess("");

    if (!newCatName.trim()) {
      setCatError("Category name is required.");
      return;
    }

    setCatSaving(true);
    try {
      const res = await createCategory({
        name: newCatName.trim(),
        slug: newCatSlug.trim() || undefined,
        description: newCatDesc.trim() || undefined,
      });

      if (!res.success) {
        setCatError(res.error || "Failed to create category.");
        setCatSaving(false);
        return;
      }

      setCatSuccess("Category created successfully!");
      setNewCatName("");
      setNewCatSlug("");
      setNewCatDesc("");
      const catRes = await getProductCategories();
      setCategories(catRes.categories);
      setTimeout(() => setCatSuccess(""), 2000);
    } catch (err: any) {
      setCatError(err?.message || "An unexpected error occurred.");
    } finally {
      setCatSaving(false);
    }
  };

  const handleDeleteCategory = async (cat: CategoryItem) => {
    if (cat.productCount > 0) {
      alert(`Cannot delete category '${cat.name}': It is referenced by ${cat.productCount} existing product(s).`);
      return;
    }

    const confirmed = window.confirm(`Permanently delete empty category '${cat.name}'?`);
    if (!confirmed) return;

    try {
      const res = await deleteCategory(cat.id);
      if (!res.success) {
        alert(res.error || "Failed to delete category.");
        return;
      }
      const catRes = await getProductCategories();
      setCategories(catRes.categories);
    } catch (err: any) {
      alert(err?.message || "Error deleting category.");
    }
  };

  const totalVariants = products.reduce((acc, p) => acc + p.variants.length, 0);
  const activeProductsCount = products.filter((p) => p.isActive).length;

  return (
    <div className="space-y-6 max-w-7xl mx-auto font-sans">
      {/* Header with Prominent Add New Item Button */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="text-[11px] font-bold uppercase tracking-widest text-slate-500">
            Catalog Master &amp; Item Registry
          </span>
          <h1 className="text-2xl font-black text-steel-navy">
            Products &amp; Items Management
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Maintain structural steel items, dimensional variants, IS specifications, HSN tax rates, and public catalogue publishing.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setCategoryModalOpen(true)}
            className="border-slate-300"
          >
            <Tag className="w-3.5 h-3.5 mr-1.5 text-steel-navy" />
            <span>Manage Categories ({categories.length})</span>
          </Button>

          <Link href="/admin/inventory/products/new">
            <Button className="bg-steel-yellow hover:bg-amber-400 text-steel-navy font-black shadow-sm px-4">
              <Plus className="w-4 h-4 mr-1.5 stroke-[3]" />
              <span>Add New Item</span>
            </Button>
          </Link>
        </div>
      </div>

      {/* KPI Metric Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
        <div className="bg-white p-4 rounded-sm border border-slate-200 shadow-sm">
          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block">
            Catalog Products
          </span>
          <span className="text-2xl font-black text-steel-navy mt-1 block">
            {products.length}
          </span>
          <span className="text-[10px] text-slate-400 mt-0.5 block">{activeProductsCount} Published on Public Website</span>
        </div>

        <div className="bg-white p-4 rounded-sm border border-slate-200 shadow-sm">
          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block">
            Active Variants / SKUs
          </span>
          <span className="text-2xl font-black text-steel-navy mt-1 block font-mono">
            {totalVariants}
          </span>
          <span className="text-[10px] text-slate-400 mt-0.5 block">Unique dimensional codes</span>
        </div>

        <div className="bg-white p-4 rounded-sm border border-slate-200 shadow-sm">
          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block">
            Product Categories
          </span>
          <span className="text-2xl font-black text-steel-navy mt-1 block">
            {categories.length}
          </span>
          <span className="text-[10px] text-slate-400 mt-0.5 block">Steel classifications</span>
        </div>

        <div className="bg-white p-4 rounded-sm border border-slate-200 shadow-sm">
          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block">
            Opening Stock Integration
          </span>
          <span className="text-2xl font-black text-emerald-700 mt-1 block font-mono">
            Audited
          </span>
          <span className="text-[10px] text-emerald-800 mt-0.5 block">Zero default stock policy</span>
        </div>
      </div>

      {/* Filter / Search Bar */}
      <div className="bg-white p-4 rounded-sm border border-slate-200 shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
          <form onSubmit={handleSearch} className="flex items-center gap-2 w-full sm:w-96">
            <div className="relative flex-1">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                placeholder="Search products by name, grade, SKU..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full pl-9 pr-3 py-1.5 bg-slate-50 border border-slate-300 rounded text-xs focus:ring-1 focus:ring-steel-navy focus:outline-none"
              />
            </div>
            <Button type="submit" variant="outline" size="sm">
              Search
            </Button>
          </form>

          {/* Status Tabs */}
          <div className="flex items-center gap-1 bg-slate-100 p-0.5 rounded border border-slate-200 text-xs">
            <button
              onClick={() => setStatusFilter("all")}
              className={`px-3 py-1 font-semibold rounded-sm transition-all ${
                statusFilter === "all" ? "bg-steel-navy text-white shadow-xs" : "text-slate-600 hover:text-steel-navy"
              }`}
            >
              All Items ({products.length})
            </button>
            <button
              onClick={() => setStatusFilter("active")}
              className={`px-3 py-1 font-semibold rounded-sm transition-all ${
                statusFilter === "active" ? "bg-steel-navy text-white shadow-xs" : "text-slate-600 hover:text-steel-navy"
              }`}
            >
              Published Only
            </button>
            <button
              onClick={() => setStatusFilter("inactive")}
              className={`px-3 py-1 font-semibold rounded-sm transition-all ${
                statusFilter === "inactive" ? "bg-steel-navy text-white shadow-xs" : "text-slate-600 hover:text-steel-navy"
              }`}
            >
              Archived / Inactive
            </button>
          </div>
        </div>

        {/* Category Filter Pills */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 text-xs">
          <button
            onClick={() => setSelectedCategory("all")}
            className={`px-3 py-1 rounded border whitespace-nowrap font-medium transition-colors ${
              selectedCategory === "all"
                ? "bg-steel-navy text-white border-steel-navy"
                : "bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100"
            }`}
          >
            All Categories
          </button>
          {categories.map((cat) => (
            <button
              key={cat.id}
              onClick={() => setSelectedCategory(cat.id)}
              className={`px-3 py-1 rounded border whitespace-nowrap font-medium transition-colors ${
                selectedCategory === cat.id
                  ? "bg-steel-navy text-white border-steel-navy"
                  : "bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100"
              }`}
            >
              {cat.name} ({cat.productCount})
            </button>
          ))}
        </div>
      </div>

      {/* Products Master Table */}
      <div className="bg-white rounded-sm border border-slate-200 shadow-sm overflow-hidden">
        {loading ? (
          <div className="p-8 text-center text-xs text-slate-500">Loading catalog items...</div>
        ) : products.length === 0 ? (
          <div className="p-12 text-center space-y-3">
            <Package className="w-10 h-10 text-slate-300 mx-auto" />
            <p className="text-sm font-semibold text-slate-700">No products match your criteria.</p>
            <Link href="/admin/inventory/products/new">
              <Button size="sm">Register New Item</Button>
            </Link>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-steel-navy text-white font-semibold uppercase tracking-wider text-[11px]">
                  <th className="py-3 px-4">Steel Product &amp; Category</th>
                  <th className="py-3 px-4">Standard &amp; Grade</th>
                  <th className="py-3 px-4">HSN &amp; GST</th>
                  <th className="py-3 px-4">Variants / SKUs</th>
                  <th className="py-3 px-4 text-right">Physical Yard Stock</th>
                  <th className="py-3 px-4">Catalogue Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-slate-700">
                {products.map((p) => (
                  <tr key={p.id} className="hover:bg-slate-50 transition-colors">
                    <td className="py-3.5 px-4">
                      <Link
                        href={`/admin/inventory/products/${p.id}`}
                        className="font-bold text-steel-navy hover:text-amber-800 hover:underline block"
                      >
                        {p.name}
                      </Link>
                      <span className="text-[10px] text-slate-500 uppercase font-semibold">
                        {p.categoryName}
                      </span>
                    </td>

                    <td className="py-3.5 px-4">
                      <span className="font-semibold text-slate-800 block">{p.grade}</span>
                      <span className="text-[10px] text-slate-500">{p.standardCode || p.material}</span>
                    </td>

                    <td className="py-3.5 px-4 font-mono">
                      <span className="text-slate-800 font-bold block">{p.hsnCode || "7216"}</span>
                      <span className="text-[10px] text-slate-500">{p.taxRate}% GST</span>
                    </td>

                    <td className="py-3.5 px-4">
                      <span className="font-bold text-steel-navy">{p.variants.length} SKU(s)</span>
                      <div className="text-[10px] text-slate-500 max-w-xs truncate">
                        {p.variants.map((v) => v.sku).slice(0, 3).join(", ")}
                        {p.variants.length > 3 && ` +${p.variants.length - 3} more`}
                      </div>
                    </td>

                    <td className="py-3.5 px-4 text-right font-mono">
                      <strong className="text-sm font-black text-steel-navy">
                        {p.totalStock.toLocaleString("en-IN")}
                      </strong>
                      <span className="text-[10px] text-slate-500 block">
                        {p.variants[0]?.primaryUnit || "units"}
                      </span>
                    </td>

                    <td className="py-3.5 px-4">
                      {p.isActive ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider bg-emerald-100 text-emerald-800 border border-emerald-300">
                          <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                          <span>Published</span>
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider bg-slate-100 text-slate-600 border border-slate-300">
                          <Archive className="w-3 h-3 text-slate-400" />
                          <span>Staff Only</span>
                        </span>
                      )}
                    </td>

                    <td className="py-3.5 px-4 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <Link href={`/admin/inventory/products/${p.id}`}>
                          <Button variant="outline" size="sm" className="text-[11px] py-1 px-2.5">
                            <Eye className="w-3 h-3 mr-1" />
                            <span>Details</span>
                          </Button>
                        </Link>

                        <button
                          type="button"
                          onClick={() => handleToggleArchive(p)}
                          className={`p-1.5 rounded text-xs transition-colors ${
                            p.isActive
                              ? "text-slate-400 hover:text-red-700 hover:bg-red-50"
                              : "text-emerald-700 hover:bg-emerald-50"
                          }`}
                          title={p.isActive ? "Soft-archive product" : "Reactivate product"}
                        >
                          {p.isActive ? <Archive className="w-3.5 h-3.5" /> : <RotateCcw className="w-3.5 h-3.5" />}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Categories Management Modal */}
      <Modal
        isOpen={categoryModalOpen}
        onClose={() => setCategoryModalOpen(false)}
        title="Product Categories Directory"
        subtitle="Organize structural steel products into commercial industry categories."
        maxWidth="lg"
      >
        <div className="space-y-6 text-xs text-slate-700">
          {catError && (
            <div className="p-3 bg-red-50 border border-red-200 text-red-700 rounded flex items-center gap-2">
              <AlertCircle className="w-4 h-4 flex-shrink-0" />
              <span>{catError}</span>
            </div>
          )}

          {catSuccess && (
            <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded flex items-center gap-2 font-bold">
              <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
              <span>{catSuccess}</span>
            </div>
          )}

          {/* Add Category Subform */}
          <form onSubmit={handleCreateCategory} className="p-4 bg-slate-50 border border-slate-200 rounded space-y-3">
            <span className="font-bold text-steel-navy uppercase tracking-wider block">
              + Register New Category
            </span>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <Input
                label="Category Name"
                required
                placeholder="e.g. Mild Steel Square Rods"
                value={newCatName}
                onChange={(e) => setNewCatName(e.target.value)}
              />
              <Input
                label="URL Slug (Optional)"
                placeholder="e.g. ms-square-rods"
                value={newCatSlug}
                onChange={(e) => setNewCatSlug(e.target.value)}
              />
            </div>
            <Input
              label="Description (Optional)"
              placeholder="Commercial summary for quotations and public catalog..."
              value={newCatDesc}
              onChange={(e) => setNewCatDesc(e.target.value)}
            />
            <div className="flex justify-end pt-1">
              <Button type="submit" size="sm" disabled={catSaving}>
                {catSaving ? "Creating..." : "Save Category"}
              </Button>
            </div>
          </form>

          {/* Existing Categories Table */}
          <div className="space-y-2">
            <span className="font-bold text-steel-navy uppercase tracking-wider block">
              Configured Categories ({categories.length})
            </span>
            <div className="max-h-64 overflow-y-auto border border-slate-200 rounded divide-y divide-slate-200">
              {categories.map((c) => (
                <div key={c.id} className="p-3 flex items-center justify-between hover:bg-slate-50 text-xs">
                  <div>
                    <span className="font-bold text-steel-navy">{c.name}</span>
                    <span className="text-[10px] font-mono text-slate-400 block">/{c.slug}</span>
                    {c.description && <p className="text-[11px] text-slate-500 mt-0.5">{c.description}</p>}
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="text-[11px] font-semibold text-slate-600 bg-slate-100 px-2 py-0.5 rounded">
                      {c.productCount} Product(s)
                    </span>
                    <button
                      type="button"
                      disabled={c.productCount > 0}
                      onClick={() => handleDeleteCategory(c)}
                      className="p-1 text-slate-400 hover:text-red-600 disabled:opacity-20 transition-colors"
                      title={c.productCount > 0 ? "Cannot delete category with products" : "Delete category"}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </Modal>
    </div>
  );
}

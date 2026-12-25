"use server";

import { revalidatePath } from "next/cache";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { authorizeStaffAction, requireStaffAccess } from "@/lib/auth/guards";
import { canCreateStockMovement } from "@/lib/auth/permissions";
import { toUserMessage } from "@/lib/errors";
import {
  isValidUuid,
  parseTaxRate,
  sanitizePostgrestSearch,
} from "@/lib/validations/schemas";
import {
  BASELINE_PRODUCTS,
  BASELINE_CATEGORIES,
  BASELINE_LOCATIONS,
  BaselineProduct,
  BaselineVariant,
} from "@/lib/data/inventory-baseline";

// -----------------------------------------------------------------------------
// TYPES & CONTRACTS
// -----------------------------------------------------------------------------

export interface ProductVariantItem {
  id: string;
  productId: string;
  sku: string;
  variantName: string;
  dimensionText: string;
  thicknessMm: number;
  lengthMeters: number;
  grade?: string;
  weightKgPerMeter: number;
  primaryUnit: "piece" | "kg" | "meter" | "bundle" | "tonne";
  purchaseCost: number;
  sellingPrice: number;
  minReorderLevel: number;
  currentStock: number;
  isActive: boolean;
}

export interface ProductMasterItem {
  id: string;
  categoryId: string;
  categoryName: string;
  categorySlug: string;
  slug: string;
  name: string;
  shortDescription: string;
  description: string;
  brand?: string;
  grade: string;
  material: string;
  standardCode?: string;
  hsnCode?: string;
  taxRate: number;
  imageUrl?: string;
  isActive: boolean;
  isFeatured?: boolean;
  reorderThreshold: number;
  variants: ProductVariantItem[];
  totalStock: number;
  createdAt: string;
}

export interface CreateProductMasterInput {
  name: string;
  categoryId: string;
  slug?: string;
  shortDescription?: string;
  description?: string;
  brand?: string;
  grade: string;
  material: string;
  standardCode?: string;
  hsnCode?: string;
  taxRate?: number;
  imageUrl?: string;
  isActive: boolean;
  reorderThreshold?: number;
  initialVariant: {
    sku: string;
    variantName: string;
    dimensionText: string;
    thicknessMm?: number;
    lengthMeters?: number;
    grade?: string;
    weightKgPerMeter?: number;
    primaryUnit: "piece" | "kg" | "meter" | "bundle" | "tonne";
    purchaseCost?: number;
    sellingPrice?: number;
    minReorderLevel?: number;
  };
  openingStock?: {
    quantity: number;
    locationId: string;
    reason?: string;
  };
}

export interface UpdateProductMasterInput {
  id: string;
  name: string;
  categoryId: string;
  shortDescription?: string;
  description?: string;
  brand?: string;
  grade: string;
  material: string;
  standardCode?: string;
  hsnCode?: string;
  taxRate?: number;
  imageUrl?: string;
  isActive: boolean;
  reorderThreshold?: number;
}

export interface CreateVariantInput {
  productId: string;
  sku: string;
  variantName: string;
  dimensionText: string;
  thicknessMm?: number;
  lengthMeters?: number;
  grade?: string;
  weightKgPerMeter?: number;
  primaryUnit: "piece" | "kg" | "meter" | "bundle" | "tonne";
  purchaseCost?: number;
  sellingPrice?: number;
  minReorderLevel?: number;
}

export interface UpdateVariantInput {
  id: string;
  variantName: string;
  dimensionText: string;
  thicknessMm?: number;
  lengthMeters?: number;
  grade?: string;
  weightKgPerMeter?: number;
  primaryUnit: "piece" | "kg" | "meter" | "bundle" | "tonne";
  purchaseCost?: number;
  sellingPrice?: number;
  minReorderLevel?: number;
  isActive?: boolean;
}

export interface CategoryItem {
  id: string;
  slug: string;
  name: string;
  description?: string;
  imageUrl?: string;
  displayOrder: number;
  isActive: boolean;
  productCount: number;
}

// -----------------------------------------------------------------------------
// CATEGORIES ACTIONS
// -----------------------------------------------------------------------------

export async function getProductCategories(): Promise<{ categories: CategoryItem[]; isConfigured: boolean }> {
  await requireStaffAccess(undefined, "Authentication required to view product categories.");
  const configured = isSupabaseConfigured();

  if (!configured) {
    const list: CategoryItem[] = BASELINE_CATEGORIES.map((c, idx) => ({
      id: c.id,
      slug: c.slug,
      name: c.name,
      description: c.description || "",
      imageUrl: (c as any).image_url || "",
      displayOrder: idx,
      isActive: true,
      productCount: BASELINE_PRODUCTS.filter((p) => p.categoryId === c.id || p.categorySlug === c.slug).length,
    }));
    return { categories: list, isConfigured: false };
  }

  try {
    const supabase = await createServerSupabaseClient();
    const { data: cats, error: catErr } = await supabase
      .from("product_categories")
      .select(`
        id,
        slug,
        name,
        description,
        image_url,
        display_order,
        is_active,
        products (id)
      `)
      .order("display_order", { ascending: true })
      .order("name", { ascending: true });

    if (catErr) throw catErr;

    const list: CategoryItem[] = (cats || []).map((c: any) => ({
      id: c.id,
      slug: c.slug,
      name: c.name,
      description: c.description || "",
      imageUrl: c.image_url || "",
      displayOrder: c.display_order || 0,
      isActive: c.is_active,
      productCount: (c.products || []).length,
    }));

    return { categories: list, isConfigured: true };
  } catch (err) {
    console.error("Error fetching categories:", err);
    const list: CategoryItem[] = BASELINE_CATEGORIES.map((c, idx) => ({
      id: c.id,
      slug: c.slug,
      name: c.name,
      description: c.description || "",
      imageUrl: (c as any).image_url || "",
      displayOrder: idx,
      isActive: true,
      productCount: BASELINE_PRODUCTS.filter((p) => p.categoryId === c.id || p.categorySlug === c.slug).length,
    }));
    return { categories: list, isConfigured: false };
  }
}

export async function createCategory(input: {
  name: string;
  slug?: string;
  description?: string;
  imageUrl?: string;
}) {
  const auth = await authorizeStaffAction(
    canCreateStockMovement,
    "Unauthorized. Inventory permission is required to create categories."
  );
  if (!auth.ok) {
    return { success: false, error: auth.error };
  }
  const session = auth.session;
  const configured = auth.isConfigured;

  if (!input.name || !input.name.trim()) {
    return { success: false, error: "Category name is required." };
  }

  const generatedSlug = (input.slug && input.slug.trim())
    ? input.slug.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "")
    : input.name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");

  if (!configured) {
    const newCat = {
      id: `cat-${Date.now()}`,
      name: input.name.trim(),
      slug: generatedSlug,
      description: input.description?.trim() || "",
      image_url: input.imageUrl?.trim() || "",
    };
    BASELINE_CATEGORIES.push(newCat as any);
    return { success: true, category: newCat, isConfigured: false };
  }

  try {
    const supabase = await createServerSupabaseClient();

    // Check duplicate slug
    const { data: existing } = await supabase
      .from("product_categories")
      .select("id")
      .eq("slug", generatedSlug)
      .maybeSingle();

    if (existing) {
      return { success: false, error: `Category slug '${generatedSlug}' already exists. Please choose a distinct name or slug.` };
    }

    const { data: created, error } = await supabase
      .from("product_categories")
      .insert({
        name: input.name.trim(),
        slug: generatedSlug,
        description: input.description?.trim() || null,
        image_url: input.imageUrl?.trim() || null,
        is_active: true,
      })
      .select("*")
      .single();

    if (error) throw error;

    await supabase.from("audit_logs").insert({
      user_id: session?.userId || null,
      action: "CATEGORY_CREATED",
      entity_type: "product_categories",
      entity_id: created.id,
      details: { name: created.name, slug: created.slug },
    });

    revalidatePath("/admin/inventory/products");
    revalidatePath("/products");
    return { success: true, category: created, isConfigured: true };
  } catch (err: any) {
    return { success: false, error: err?.message || "Failed to create category." };
  }
}

export async function deleteCategory(id: string) {
  const auth = await authorizeStaffAction(
    canCreateStockMovement,
    "Unauthorized. Inventory permission is required to delete categories."
  );
  if (!auth.ok) {
    return { success: false, error: auth.error };
  }
  const configured = auth.isConfigured;
  if (!configured) {
    return { success: true, isConfigured: false };
  }
  if (!isValidUuid(id)) {
    return { success: false, error: "Invalid category identifier." };
  }

  try {
    const supabase = await createServerSupabaseClient();

    // Check if category has associated products
    const { count, error: countErr } = await supabase
      .from("products")
      .select("id", { count: "exact", head: true })
      .eq("category_id", id);

    if (countErr) throw countErr;

    if (count && count > 0) {
      return {
        success: false,
        error: `Cannot delete category: It is currently referenced by ${count} existing product(s). Reassign or archive the products first.`,
      };
    }

    const { error: delErr } = await supabase
      .from("product_categories")
      .delete()
      .eq("id", id);

    if (delErr) throw delErr;

    revalidatePath("/admin/inventory/products");
    revalidatePath("/products");
    return { success: true, isConfigured: true };
  } catch (err: any) {
    return { success: false, error: err?.message || "Failed to delete category." };
  }
}

// -----------------------------------------------------------------------------
// PRODUCTS MASTER CRUD
// -----------------------------------------------------------------------------

export async function getProductsMaster(filters?: {
  categoryId?: string;
  search?: string;
  status?: "all" | "active" | "inactive";
}): Promise<{ products: ProductMasterItem[]; isConfigured: boolean }> {
  await requireStaffAccess(undefined, "Authentication required to view product master.");
  const configured = isSupabaseConfigured();

  if (!configured) {
    let list: ProductMasterItem[] = BASELINE_PRODUCTS.map((p) => {
      const variants: ProductVariantItem[] = p.variants.map((v) => ({
        id: v.id,
        productId: p.id,
        sku: v.sku,
        variantName: v.variant_name,
        dimensionText: v.dimension_text,
        thicknessMm: v.thickness_mm,
        lengthMeters: v.length_meters,
        weightKgPerMeter: v.weight_kg_per_meter,
        primaryUnit: v.primary_unit,
        purchaseCost: v.unit_cost_inr,
        sellingPrice: Math.round(v.unit_cost_inr * 1.15),
        minReorderLevel: v.min_reorder_level,
        currentStock: v.current_stock,
        isActive: v.is_active,
      }));

      const totalStock = variants.reduce((acc, v) => acc + v.currentStock, 0);

      return {
        id: p.id,
        categoryId: p.categoryId,
        categoryName: p.categoryName,
        categorySlug: p.categorySlug,
        slug: p.slug,
        name: p.name,
        shortDescription: p.short_description || "",
        description: p.short_description || "",
        grade: p.grade,
        material: p.material,
        standardCode: p.standard_code,
        hsnCode: "7216",
        taxRate: 18.0,
        imageUrl: (p as any).imageUrl || "",
        isActive: p.is_active,
        reorderThreshold: 20,
        variants,
        totalStock,
        createdAt: new Date().toISOString(),
      };
    });

    if (filters?.categoryId && filters.categoryId !== "all") {
      list = list.filter((p) => p.categoryId === filters.categoryId || p.categorySlug === filters.categoryId);
    }
    if (filters?.status === "active") {
      list = list.filter((p) => p.isActive);
    } else if (filters?.status === "inactive") {
      list = list.filter((p) => !p.isActive);
    }
    if (filters?.search && filters.search.trim()) {
      const q = filters.search.toLowerCase().trim();
      list = list.filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.grade.toLowerCase().includes(q) ||
          p.material.toLowerCase().includes(q) ||
          p.variants.some((v) => v.sku.toLowerCase().includes(q) || v.variantName.toLowerCase().includes(q))
      );
    }

    return { products: list, isConfigured: false };
  }

  try {
    const supabase = await createServerSupabaseClient();
    let query: any = supabase
      .from("products")
      .select(`
        id,
        category_id,
        slug,
        name,
        short_description,
        description,
        brand,
        grade,
        material,
        standard_code,
        hsn_code,
        tax_rate,
        image_url,
        is_active,
        is_featured,
        created_at,
        product_categories (id, name, slug),
        product_variants (
          id,
          sku,
          variant_name,
          dimension_text,
          thickness_mm,
          length_meters,
          weight_kg_per_meter,
          primary_unit,
          purchase_cost,
          selling_price,
          min_reorder_level,
          is_active
        )
      `)
      .order("created_at", { ascending: false });

    if (filters?.categoryId && filters.categoryId !== "all") {
      query = query.eq("category_id", filters.categoryId);
    }
    if (filters?.status === "active") {
      query = query.eq("is_active", true);
    } else if (filters?.status === "inactive") {
      query = query.eq("is_active", false);
    }
    const cleanSearch = sanitizePostgrestSearch(filters?.search);
    if (cleanSearch) {
      query = query.or(`name.ilike.%${cleanSearch}%,grade.ilike.%${cleanSearch}%`);
    }

    const { data: prods, error: prodErr } = await query;
    if (prodErr) throw prodErr;

    // Fetch stock balances from view for live counts
    const { data: stockRows } = await supabase.from("v_inventory_stock_balances").select("variant_id, current_stock");
    const stockMap: Record<string, number> = {};
    (stockRows || []).forEach((row: any) => {
      stockMap[row.variant_id] = (stockMap[row.variant_id] || 0) + Number(row.current_stock || 0);
    });

    const products: ProductMasterItem[] = (prods || []).map((p: any) => {
      const variants: ProductVariantItem[] = (p.product_variants || []).map((v: any) => ({
        id: v.id,
        productId: p.id,
        sku: v.sku,
        variantName: v.variant_name,
        dimensionText: v.dimension_text,
        thicknessMm: Number(v.thickness_mm || 0),
        lengthMeters: Number(v.length_meters || 6),
        weightKgPerMeter: Number(v.weight_kg_per_meter || 0),
        primaryUnit: v.primary_unit,
        purchaseCost: Number(v.purchase_cost || 0),
        sellingPrice: Number(v.selling_price || 0),
        minReorderLevel: Number(v.min_reorder_level || 0),
        currentStock: stockMap[v.id] || 0,
        isActive: v.is_active,
      }));

      const totalStock = variants.reduce((acc, v) => acc + v.currentStock, 0);

      return {
        id: p.id,
        categoryId: p.category_id,
        categoryName: p.product_categories?.name || "General Steel",
        categorySlug: p.product_categories?.slug || "general",
        slug: p.slug,
        name: p.name,
        shortDescription: p.short_description || "",
        description: p.description || p.short_description || "",
        brand: p.brand || "",
        grade: p.grade,
        material: p.material,
        standardCode: p.standard_code || "",
        hsnCode: p.hsn_code || "7216",
        taxRate:
          p.tax_rate === null || p.tax_rate === undefined ? 18.0 : Number(p.tax_rate),
        imageUrl: p.image_url || "",
        isActive: p.is_active,
        isFeatured: p.is_featured,
        reorderThreshold: 20,
        variants,
        totalStock,
        createdAt: p.created_at,
      };
    });

    return { products, isConfigured: true };
  } catch (err) {
    console.error("Error fetching master products:", err);
    return { products: [], isConfigured: true };
  }
}

export async function getProductDetails(idOrSlug: string): Promise<{ product: ProductMasterItem | null; isConfigured: boolean }> {
  await requireStaffAccess(undefined, "Authentication required to view product details.");
  const configured = isSupabaseConfigured();

  if (!configured) {
    const res = await getProductsMaster();
    const found = res.products.find((p) => p.id === idOrSlug || p.slug === idOrSlug) || null;
    return { product: found, isConfigured: false };
  }

  try {
    const supabase = await createServerSupabaseClient();
    let query: any = supabase
      .from("products")
      .select(`
        id,
        category_id,
        slug,
        name,
        short_description,
        description,
        brand,
        grade,
        material,
        standard_code,
        hsn_code,
        tax_rate,
        image_url,
        is_active,
        is_featured,
        created_at,
        product_categories (id, name, slug),
        product_variants (
          id,
          sku,
          variant_name,
          dimension_text,
          thickness_mm,
          length_meters,
          weight_kg_per_meter,
          primary_unit,
          purchase_cost,
          selling_price,
          min_reorder_level,
          is_active
        )
      `);

    // Match UUID vs slug
    const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(idOrSlug);
    if (isUuid) {
      query = query.eq("id", idOrSlug);
    } else {
      query = query.eq("slug", idOrSlug);
    }

    const { data: p, error } = await query.maybeSingle();
    if (error || !p) return { product: null, isConfigured: true };

    const { data: stockRows } = await supabase.from("v_inventory_stock_balances").select("variant_id, current_stock");
    const stockMap: Record<string, number> = {};
    (stockRows || []).forEach((row: any) => {
      stockMap[row.variant_id] = (stockMap[row.variant_id] || 0) + Number(row.current_stock || 0);
    });

    const variants: ProductVariantItem[] = (p.product_variants || []).map((v: any) => ({
      id: v.id,
      productId: p.id,
      sku: v.sku,
      variantName: v.variant_name,
      dimensionText: v.dimension_text,
      thicknessMm: Number(v.thickness_mm || 0),
      lengthMeters: Number(v.length_meters || 6),
      weightKgPerMeter: Number(v.weight_kg_per_meter || 0),
      primaryUnit: v.primary_unit,
      purchaseCost: Number(v.purchase_cost || 0),
      sellingPrice: Number(v.selling_price || 0),
      minReorderLevel: Number(v.min_reorder_level || 0),
      currentStock: stockMap[v.id] || 0,
      isActive: v.is_active,
    }));

    const prod: ProductMasterItem = {
      id: p.id,
      categoryId: p.category_id,
      categoryName: p.product_categories?.name || "General Steel",
      categorySlug: p.product_categories?.slug || "general",
      slug: p.slug,
      name: p.name,
      shortDescription: p.short_description || "",
      description: p.description || p.short_description || "",
      brand: p.brand || "",
      grade: p.grade,
      material: p.material,
      standardCode: p.standard_code || "",
      hsnCode: p.hsn_code || "7216",
      taxRate: Number(p.tax_rate || 18.0),
      imageUrl: p.image_url || "",
      isActive: p.is_active,
      isFeatured: p.is_featured,
      reorderThreshold: 20,
      variants,
      totalStock: variants.reduce((acc, v) => acc + v.currentStock, 0),
      createdAt: p.created_at,
    };

    return { product: prod, isConfigured: true };
  } catch (err) {
    console.error("Error reading product details:", err);
    return { product: null, isConfigured: false };
  }
}

export async function createProductMaster(input: CreateProductMasterInput) {
  const auth = await authorizeStaffAction(
    canCreateStockMovement,
    "Unauthorized. Inventory permission is required to create products."
  );
  if (!auth.ok) {
    return { success: false, error: auth.error };
  }
  const session = auth.session;
  const configured = auth.isConfigured;

  if (!input.name || !input.name.trim()) {
    return { success: false, error: "Product name is required." };
  }
  if (!input.categoryId) {
    return { success: false, error: "Please select a product category." };
  }
  if (!input.initialVariant?.sku || !input.initialVariant?.variantName) {
    return { success: false, error: "Initial variant SKU and name are required." };
  }

  const cleanSku = input.initialVariant.sku.trim().toUpperCase();
  const cleanSlug = (input.slug && input.slug.trim())
    ? input.slug.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "")
    : input.name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");

  if (!configured) {
    const mockProdId = `d0000000-0000-0000-0000-${Date.now().toString(16).padStart(12, "0")}`;
    const mockVarId = `e0000000-0000-0000-0000-${Date.now().toString(16).padStart(12, "0")}`;

    const newProd: BaselineProduct = {
      id: mockProdId,
      categoryId: input.categoryId,
      categoryName: "Custom Steel",
      categorySlug: "custom",
      name: input.name.trim(),
      slug: cleanSlug,
      grade: input.grade || "IS 2062",
      material: input.material || "Mild Steel",
      standard_code: input.standardCode || "",
      short_description: input.shortDescription || "",
      is_active: input.isActive !== false,
      variants: [
        {
          id: mockVarId,
          productId: mockProdId,
          sku: cleanSku,
          variant_name: input.initialVariant.variantName,
          dimension_text: input.initialVariant.dimensionText,
          thickness_mm: input.initialVariant.thicknessMm || 0,
          length_meters: input.initialVariant.lengthMeters || 6.0,
          weight_kg_per_meter: input.initialVariant.weightKgPerMeter || 0,
          primary_unit: input.initialVariant.primaryUnit,
          min_reorder_level: input.initialVariant.minReorderLevel || 0,
          unit_cost_inr: input.initialVariant.purchaseCost || 0,
          current_stock: input.openingStock ? input.openingStock.quantity : 0,
          is_active: true,
        },
      ],
    };

    BASELINE_PRODUCTS.unshift(newProd);
    return { success: true, productId: mockProdId, isConfigured: false };
  }

  try {
    const supabase = await createServerSupabaseClient();

    // 1. Check duplicate SKU globally
    const { data: existingSku } = await supabase
      .from("product_variants")
      .select("id, sku")
      .ilike("sku", cleanSku)
      .maybeSingle();

    if (existingSku) {
      return {
        success: false,
        error: `Unique SKU collision: SKU '${cleanSku}' is already registered in the system. Each item must have a distinct SKU.`,
      };
    }

    // 2. Check duplicate product slug
    const { data: existingSlug } = await supabase
      .from("products")
      .select("id")
      .eq("slug", cleanSlug)
      .maybeSingle();

    const finalSlug = existingSlug ? `${cleanSlug}-${Date.now().toString().slice(-4)}` : cleanSlug;

    // 3. Insert product
    const parsedTaxRate = parseTaxRate(input.taxRate, 18.0);
    if (parsedTaxRate === null) {
      return { success: false, error: "Tax rate must be between 0% and 100%." };
    }

    const { data: product, error: prodErr } = await supabase
      .from("products")
      .insert({
        category_id: input.categoryId,
        name: input.name.trim(),
        slug: finalSlug,
        short_description: input.shortDescription?.trim() || null,
        description: input.description?.trim() || input.shortDescription?.trim() || null,
        brand: input.brand?.trim() || "SteelCore",
        grade: input.grade?.trim() || "IS 2062",
        material: input.material?.trim() || "Mild Steel",
        standard_code: input.standardCode?.trim() || null,
        hsn_code: input.hsnCode?.trim() || "7216",
        tax_rate: parsedTaxRate,
        image_url: input.imageUrl?.trim() || null,
        is_active: input.isActive !== false,
      })
      .select("id")
      .single();

    if (prodErr || !product) {
      throw prodErr || new Error("Failed to create product record");
    }

    // 4. Insert initial variant
    const { data: variant, error: varErr } = await supabase
      .from("product_variants")
      .insert({
        product_id: product.id,
        sku: cleanSku,
        variant_name: input.initialVariant.variantName.trim(),
        dimension_text: input.initialVariant.dimensionText.trim(),
        thickness_mm: input.initialVariant.thicknessMm || null,
        length_meters: input.initialVariant.lengthMeters || 6.0,
        weight_kg_per_meter: input.initialVariant.weightKgPerMeter || null,
        grade: input.initialVariant.grade?.trim() || null,
        primary_unit: input.initialVariant.primaryUnit,
        purchase_cost: input.initialVariant.purchaseCost || 0,
        selling_price: input.initialVariant.sellingPrice || 0,
        min_reorder_level: input.initialVariant.minReorderLevel || 0,
        is_active: true,
      })
      .select("id")
      .single();

    if (varErr || !variant) {
      // Rollback product
      await supabase.from("products").delete().eq("id", product.id);
      throw varErr || new Error("Failed to register initial product variant");
    }

    // 5. Separate Opening Stock Workflow
    // Creating a product must NOT automatically add physical stock unless openingStock is explicitly provided
    if (input.openingStock && input.openingStock.quantity > 0) {
      let creatorId = session?.userId;
      if (!creatorId) {
        const { data: profile } = await supabase.from("profiles").select("id").limit(1).maybeSingle();
        creatorId = profile?.id;
      }

      const { error: stockErr } = await supabase.from("stock_movements").insert({
        variant_id: variant.id,
        location_id: input.openingStock.locationId || BASELINE_LOCATIONS[0].id,
        movement_type: "opening_stock",
        quantity: Math.abs(input.openingStock.quantity),
        unit: input.initialVariant.primaryUnit,
        reference_doc_type: "opening_stock",
        reason: input.openingStock.reason?.trim() || "Initial verified physical opening stock",
        recorded_by: creatorId || null,
      });
      if (stockErr) {
        throw stockErr;
      }
    }

    // 6. Audit Log
    await supabase.from("audit_logs").insert({
      user_id: session?.userId || null,
      action: "PRODUCT_CREATED",
      entity_type: "products",
      entity_id: product.id,
      details: {
        name: input.name,
        sku: cleanSku,
        category_id: input.categoryId,
        initial_variant_id: variant.id,
      },
    });

    revalidatePath("/admin/inventory/products");
    revalidatePath("/admin/inventory");
    revalidatePath("/products");
    return { success: true, productId: product.id, isConfigured: true };
  } catch (err: any) {
    return { success: false, error: err?.message || "Failed to create product master record." };
  }
}

export async function updateProductMaster(input: UpdateProductMasterInput) {
  const auth = await authorizeStaffAction(
    canCreateStockMovement,
    "Unauthorized. Inventory permission is required to update products."
  );
  if (!auth.ok) {
    return { success: false, error: auth.error };
  }
  const session = auth.session;
  const configured = auth.isConfigured;

  if (!input.name || !input.name.trim()) {
    return { success: false, error: "Product name is required." };
  }
  const parsedTaxRate = parseTaxRate(input.taxRate, 18.0);
  if (parsedTaxRate === null) {
    return { success: false, error: "Tax rate must be between 0% and 100%." };
  }

  if (!configured) {
    const idx = BASELINE_PRODUCTS.findIndex((p) => p.id === input.id);
    if (idx !== -1) {
      BASELINE_PRODUCTS[idx].name = input.name.trim();
      BASELINE_PRODUCTS[idx].grade = input.grade;
      BASELINE_PRODUCTS[idx].material = input.material;
      BASELINE_PRODUCTS[idx].short_description = input.shortDescription || "";
      BASELINE_PRODUCTS[idx].is_active = input.isActive;
    }
    return { success: true, isConfigured: false };
  }

  try {
    const supabase = await createServerSupabaseClient();
    const { error } = await supabase
      .from("products")
      .update({
        name: input.name.trim(),
        category_id: input.categoryId,
        short_description: input.shortDescription?.trim() || null,
        description: input.description?.trim() || input.shortDescription?.trim() || null,
        brand: input.brand?.trim() || "SteelCore",
        grade: input.grade.trim(),
        material: input.material.trim(),
        standard_code: input.standardCode?.trim() || null,
        hsn_code: input.hsnCode?.trim() || null,
        tax_rate: parsedTaxRate,
        image_url: input.imageUrl?.trim() || null,
        is_active: input.isActive,
        updated_at: new Date().toISOString(),
      })
      .eq("id", input.id);

    if (error) throw error;

    await supabase.from("audit_logs").insert({
      user_id: session?.userId || null,
      action: "PRODUCT_UPDATED",
      entity_type: "products",
      entity_id: input.id,
      details: { name: input.name, is_active: input.isActive },
    });

    revalidatePath("/admin/inventory/products");
    revalidatePath(`/admin/inventory/products/${input.id}`);
    revalidatePath("/products");
    return { success: true, isConfigured: true };
  } catch (err: any) {
    return { success: false, error: err?.message || "Failed to update product." };
  }
}

export async function archiveProduct(productId: string, currentActiveStatus: boolean) {
  const auth = await authorizeStaffAction(
    canCreateStockMovement,
    "Unauthorized. Inventory permission is required to archive products."
  );
  if (!auth.ok) {
    return { success: false, error: auth.error };
  }
  const session = auth.session;
  const configured = auth.isConfigured;
  const newStatus = !currentActiveStatus;

  if (!configured) {
    const found = BASELINE_PRODUCTS.find((p) => p.id === productId);
    if (found) found.is_active = newStatus;
    return { success: true, isConfigured: false };
  }

  try {
    const supabase = await createServerSupabaseClient();
    const { error } = await supabase
      .from("products")
      .update({
        is_active: newStatus,
        updated_at: new Date().toISOString(),
      })
      .eq("id", productId);

    if (error) throw error;

    await supabase.from("audit_logs").insert({
      user_id: session?.userId || null,
      action: newStatus ? "PRODUCT_REACTIVATED" : "PRODUCT_ARCHIVED",
      entity_type: "products",
      entity_id: productId,
      details: { new_status: newStatus },
    });

    revalidatePath("/admin/inventory/products");
    revalidatePath(`/admin/inventory/products/${productId}`);
    revalidatePath("/products");
    return { success: true, isConfigured: true };
  } catch (err: any) {
    return { success: false, error: err?.message || "Failed to toggle product status." };
  }
}

// -----------------------------------------------------------------------------
// PRODUCT VARIANTS CRUD
// -----------------------------------------------------------------------------

export async function createProductVariant(input: CreateVariantInput) {
  const auth = await authorizeStaffAction(
    canCreateStockMovement,
    "Unauthorized. Inventory permission is required to create product variants."
  );
  if (!auth.ok) {
    return { success: false, error: auth.error };
  }
  const session = auth.session;
  const configured = auth.isConfigured;

  if (!input.productId) {
    return { success: false, error: "Product reference is required." };
  }
  if (!input.sku || !input.sku.trim()) {
    return { success: false, error: "Variant SKU is required." };
  }
  if (!input.variantName || !input.variantName.trim()) {
    return { success: false, error: "Variant name is required." };
  }

  const cleanSku = input.sku.trim().toUpperCase();

  if (!configured) {
    const mockId = `e0000000-0000-0000-0000-${Date.now().toString(16).padStart(12, "0")}`;
    const prod = BASELINE_PRODUCTS.find((p) => p.id === input.productId);
    if (prod) {
      if (prod.variants.some((v) => v.sku.toUpperCase() === cleanSku)) {
        return { success: false, error: `SKU '${cleanSku}' already exists.` };
      }
      prod.variants.push({
        id: mockId,
        productId: prod.id,
        sku: cleanSku,
        variant_name: input.variantName.trim(),
        dimension_text: input.dimensionText.trim(),
        thickness_mm: input.thicknessMm || 0,
        length_meters: input.lengthMeters || 6.0,
        weight_kg_per_meter: input.weightKgPerMeter || 0,
        primary_unit: input.primaryUnit,
        min_reorder_level: input.minReorderLevel || 0,
        unit_cost_inr: input.purchaseCost || 0,
        current_stock: 0,
        is_active: true,
      });
    }
    return { success: true, variantId: mockId, isConfigured: false };
  }

  try {
    const supabase = await createServerSupabaseClient();

    // Check duplicate SKU globally
    const { data: existingSku } = await supabase
      .from("product_variants")
      .select("id, sku")
      .ilike("sku", cleanSku)
      .maybeSingle();

    if (existingSku) {
      return {
        success: false,
        error: `Unique SKU collision: SKU '${cleanSku}' is already assigned to another item. SKUs must be globally unique.`,
      };
    }

    const { data: variant, error } = await supabase
      .from("product_variants")
      .insert({
        product_id: input.productId,
        sku: cleanSku,
        variant_name: input.variantName.trim(),
        dimension_text: input.dimensionText.trim(),
        thickness_mm: input.thicknessMm || null,
        length_meters: input.lengthMeters || 6.0,
        weight_kg_per_meter: input.weightKgPerMeter || null,
        grade: input.grade?.trim() || null,
        primary_unit: input.primaryUnit,
        purchase_cost: input.purchaseCost || 0,
        selling_price: input.sellingPrice || 0,
        min_reorder_level: input.minReorderLevel || 0,
        is_active: true,
      })
      .select("id")
      .single();

    if (error) throw error;

    await supabase.from("audit_logs").insert({
      user_id: session?.userId || null,
      action: "VARIANT_CREATED",
      entity_type: "product_variants",
      entity_id: variant.id,
      details: { product_id: input.productId, sku: cleanSku },
    });

    revalidatePath("/admin/inventory/products");
    revalidatePath(`/admin/inventory/products/${input.productId}`);
    return { success: true, variantId: variant.id, isConfigured: true };
  } catch (err: any) {
    return { success: false, error: err?.message || "Failed to create variant." };
  }
}

export async function updateProductVariant(input: UpdateVariantInput) {
  const auth = await authorizeStaffAction(
    canCreateStockMovement,
    "Unauthorized. Inventory permission is required to update product variants."
  );
  if (!auth.ok) {
    return { success: false, error: auth.error };
  }
  const session = auth.session;
  const configured = auth.isConfigured;

  if (!input.variantName || !input.variantName.trim()) {
    return { success: false, error: "Variant name is required." };
  }

  if (!configured) {
    return { success: true, isConfigured: false };
  }

  try {
    const supabase = await createServerSupabaseClient();
    const { error } = await supabase
      .from("product_variants")
      .update({
        variant_name: input.variantName.trim(),
        dimension_text: input.dimensionText.trim(),
        thickness_mm: input.thicknessMm || null,
        length_meters: input.lengthMeters || 6.0,
        weight_kg_per_meter: input.weightKgPerMeter || null,
        grade: input.grade?.trim() || null,
        primary_unit: input.primaryUnit,
        purchase_cost: input.purchaseCost || 0,
        selling_price: input.sellingPrice || 0,
        min_reorder_level: input.minReorderLevel || 0,
        is_active: input.isActive !== undefined ? input.isActive : true,
        updated_at: new Date().toISOString(),
      })
      .eq("id", input.id);

    if (error) throw error;

    await supabase.from("audit_logs").insert({
      user_id: session?.userId || null,
      action: "VARIANT_UPDATED",
      entity_type: "product_variants",
      entity_id: input.id,
      details: { variant_name: input.variantName },
    });

    revalidatePath("/admin/inventory/products");
    return { success: true, isConfigured: true };
  } catch (err: any) {
    return { success: false, error: err?.message || "Failed to update variant." };
  }
}

// -----------------------------------------------------------------------------
// DEDICATED OPENING STOCK WORKFLOW
// -----------------------------------------------------------------------------

export async function recordOpeningStockForVariant(input: {
  variantId: string;
  locationId: string;
  quantity: number;
  unit: string;
  reason: string;
}) {
  const auth = await authorizeStaffAction(
    canCreateStockMovement,
    "Unauthorized. Inventory permission is required to record opening stock."
  );
  if (!auth.ok) {
    return { success: false, error: auth.error };
  }
  const session = auth.session;
  const configured = auth.isConfigured;

  if (!input.variantId || !input.locationId) {
    return { success: false, error: "Variant ID and Location ID are required." };
  }
  if (input.quantity <= 0) {
    return { success: false, error: "Opening stock quantity must be greater than zero." };
  }

  if (!configured) {
    return { success: true, isConfigured: false };
  }

  try {
    const supabase = await createServerSupabaseClient();
    let creatorId = session?.userId;
    if (!creatorId) {
      const { data: profile } = await supabase.from("profiles").select("id").limit(1).maybeSingle();
      creatorId = profile?.id;
    }

    const { data: movement, error } = await supabase
      .from("stock_movements")
      .insert({
        variant_id: input.variantId,
        location_id: input.locationId,
        movement_type: "opening_stock",
        quantity: Math.abs(input.quantity),
        unit: input.unit as any,
        reference_doc_type: "opening_stock",
        reason: input.reason.trim() || "Initial verified opening stock audit",
        recorded_by: creatorId,
      })
      .select("id")
      .single();

    if (error) throw error;

    await supabase.from("audit_logs").insert({
      user_id: creatorId,
      action: "OPENING_STOCK_RECORDED",
      entity_type: "stock_movements",
      entity_id: movement.id,
      details: {
        variant_id: input.variantId,
        location_id: input.locationId,
        quantity: input.quantity,
      },
    });

    revalidatePath("/admin/inventory");
    revalidatePath("/admin/inventory/products");
    revalidatePath("/admin/inventory/movements");
    return { success: true, movementId: movement.id, isConfigured: true };
  } catch (err: any) {
    return { success: false, error: err?.message || "Failed to record opening stock." };
  }
}

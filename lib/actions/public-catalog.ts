"use server";

import { cache } from "react";
import { createPublicClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { PRODUCTS_CATALOG, ProductItem } from "@/lib/data/products";
import { sanitizeImageUrl } from "@/lib/validations/schemas";

const DEFAULT_FALLBACK_IMAGE = "/images/products/pipes.svg";

/**
 * Fetches the public active product catalog with per-request React caching.
 * Maps database rows strictly onto the `ProductItem` contract.
 */
export const getPublicCatalogProducts = cache(async (): Promise<ProductItem[]> => {
  const configured = isSupabaseConfigured();

  if (!configured) {
    return PRODUCTS_CATALOG;
  }

  try {
    const supabase = createPublicClient();
    const { data: dbProducts, error } = await supabase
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
          is_active
        )
      `)
      .eq("is_active", true)
      .order("created_at", { ascending: false });

    if (error || !dbProducts || dbProducts.length === 0) {
      return PRODUCTS_CATALOG;
    }

    const items: ProductItem[] = dbProducts.map((p) => {
      const category = Array.isArray(p.product_categories)
        ? p.product_categories[0]
        : p.product_categories;
      const variants = Array.isArray(p.product_variants) ? p.product_variants : [];
      const activeVariants = variants.filter((v) => v.is_active);
      const firstVar = activeVariants[0];
      const safeImage = sanitizeImageUrl(p.image_url, DEFAULT_FALLBACK_IMAGE);

      return {
        id: p.id,
        name: p.name,
        slug: p.slug,
        category: category?.name || "General Steel",
        categorySlug: category?.slug || "general",
        description: p.description || p.short_description || "",
        shortDescription: p.short_description || "",
        grade: p.grade || "IS 2062",
        size: firstVar ? firstVar.dimension_text : "Standard Sizes Available",
        standardLength: firstVar ? `${firstVar.length_meters || 6.0} meters` : "6.0 meters",
        weightEst:
          firstVar && firstVar.weight_kg_per_meter
            ? `${firstVar.weight_kg_per_meter} kg/m`
            : "As per IS code",
        availableUnits: firstVar ? `${firstVar.primary_unit} (6m), Tonne, Kg` : "Piece (6m), Tonne, Kg",
        image: safeImage,
        fallbackImage: DEFAULT_FALLBACK_IMAGE,
        isDemonstration: false,
        applications: [
          "Structural Fabrication",
          "Building Construction",
          "Industrial Sheds",
          "Hardware Framework",
        ],
        specifications: {
          "Standard Specification": p.standard_code || "IS 2062",
          Material: p.material || "Mild Steel",
          "Manufacturing Grade": p.grade || "Commercial",
          "HSN Code": p.hsn_code || "7216",
          "Standard Length": firstVar ? `${firstVar.length_meters || 6.0} meters` : "6.0 meters",
          Thickness:
            firstVar && firstVar.thickness_mm ? `${firstVar.thickness_mm} mm` : "Standard",
          "Primary Unit": firstVar ? firstVar.primary_unit : "piece",
        },
      };
    });

    return items;
  } catch (err) {
    console.error("Public catalog fetch error:", err);
    return PRODUCTS_CATALOG;
  }
});

/**
 * Fetches a single public product directly by slug (avoids full catalog scans).
 */
export const getPublicProductBySlug = cache(async (slug: string): Promise<ProductItem | null> => {
  const cleanSlug = (slug || "").trim();
  if (!cleanSlug) return null;

  if (!isSupabaseConfigured()) {
    return PRODUCTS_CATALOG.find((p) => p.slug === cleanSlug) || null;
  }

  try {
    const supabase = createPublicClient();
    const { data: p, error } = await supabase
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
          is_active
        )
      `)
      .eq("slug", cleanSlug)
      .eq("is_active", true)
      .maybeSingle();

    if (error) {
      throw error;
    }
    if (!p) {
      return PRODUCTS_CATALOG.find((item) => item.slug === cleanSlug) || null;
    }

    const category = Array.isArray(p.product_categories)
      ? p.product_categories[0]
      : p.product_categories;
    const variants = Array.isArray(p.product_variants) ? p.product_variants : [];
    const firstVar = variants.find((v) => v.is_active);
    const safeImage = sanitizeImageUrl(p.image_url, DEFAULT_FALLBACK_IMAGE);

    return {
      id: p.id,
      name: p.name,
      slug: p.slug,
      category: category?.name || "General Steel",
      categorySlug: category?.slug || "general",
      description: p.description || p.short_description || "",
      shortDescription: p.short_description || "",
      grade: p.grade || "IS 2062",
      size: firstVar ? firstVar.dimension_text : "Standard Sizes Available",
      standardLength: firstVar ? `${firstVar.length_meters || 6.0} meters` : "6.0 meters",
      weightEst:
        firstVar && firstVar.weight_kg_per_meter
          ? `${firstVar.weight_kg_per_meter} kg/m`
          : "As per IS code",
      availableUnits: firstVar ? `${firstVar.primary_unit} (6m), Tonne, Kg` : "Piece (6m), Tonne, Kg",
      image: safeImage,
      fallbackImage: DEFAULT_FALLBACK_IMAGE,
      isDemonstration: false,
      applications: [
        "Structural Fabrication",
        "Building Construction",
        "Industrial Sheds",
        "Hardware Framework",
      ],
      specifications: {
        "Standard Specification": p.standard_code || "IS 2062",
        Material: p.material || "Mild Steel",
        "Manufacturing Grade": p.grade || "Commercial",
        "HSN Code": p.hsn_code || "7216",
        "Standard Length": firstVar ? `${firstVar.length_meters || 6.0} meters` : "6.0 meters",
        Thickness:
          firstVar && firstVar.thickness_mm ? `${firstVar.thickness_mm} mm` : "Standard",
        "Primary Unit": firstVar ? firstVar.primary_unit : "piece",
      },
    };
  } catch (err) {
    console.error("Public product lookup error:", err);
    return PRODUCTS_CATALOG.find((item) => item.slug === cleanSlug) || null;
  }
});

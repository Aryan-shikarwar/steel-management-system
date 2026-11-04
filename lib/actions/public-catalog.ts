"use server";

import { createPublicClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { PRODUCTS_CATALOG, PRODUCT_CATEGORIES, ProductItem } from "@/lib/data/products";

export async function getPublicCatalogProducts(): Promise<ProductItem[]> {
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
          selling_price,
          is_active
        )
      `)
      .eq("is_active", true)
      .order("created_at", { ascending: false });

    if (error || !dbProducts || dbProducts.length === 0) {
      return PRODUCTS_CATALOG;
    }

    const items: ProductItem[] = dbProducts.map((p: any) => {
      const activeVariants = (p.product_variants || []).filter((v: any) => v.is_active);
      const firstVar = activeVariants[0];

      return {
        id: p.id,
        name: p.name,
        slug: p.slug,
        category: p.product_categories?.name || "General Steel",
        categorySlug: p.product_categories?.slug || "general",
        description: p.description || p.short_description || "",
        shortDescription: p.short_description || "",
        grade: p.grade || "IS 2062",
        material: p.material || "Mild Steel",
        standardSpecification: p.standard_code || "IS Standard",
        size: firstVar ? firstVar.dimension_text : "Standard Sizes Available",
        length: firstVar ? `${firstVar.length_meters || 6.0} meters` : "6.0 meters",
        thickness: firstVar && firstVar.thickness_mm ? `${firstVar.thickness_mm} mm` : "Standard",
        weight: firstVar && firstVar.weight_kg_per_meter ? `${firstVar.weight_kg_per_meter} kg/m` : "As per IS code",
        unit: firstVar ? firstVar.primary_unit : "piece",
        availableUnits: "Piece (6m), Tonne, Kg",
        image: p.image_url || "/images/products/placeholder-steel.jpg",
        fallbackImage: "/images/products/placeholder-steel.jpg",
        isDemonstration: false,
        applications: [
          "Structural Fabrication",
          "Building Construction",
          "Industrial Sheds",
          "Hardware Framework",
        ],
        specifications: {
          "Standard Specification": p.standard_code || "IS 2062",
          "Manufacturing Grade": p.grade || "Commercial",
          "HSN Code": p.hsn_code || "7216",
          "Standard Length": firstVar ? `${firstVar.length_meters || 6.0} meters` : "6.0 meters",
          "Primary Unit": firstVar ? firstVar.primary_unit : "piece",
        },
      };
    });

    return items;
  } catch (err) {
    console.error("Public catalog fetch error:", err);
    return PRODUCTS_CATALOG;
  }
}

export async function getPublicProductBySlug(slug: string): Promise<ProductItem | null> {
  const all = await getPublicCatalogProducts();
  return all.find((p) => p.slug === slug) || null;
}

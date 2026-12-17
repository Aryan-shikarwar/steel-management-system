/**
 * SteelCore Industrial Systems — Baseline Inventory Domain Seeds
 * Provides realistic structural steel data matching PostgreSQL Migrations 001-003.
 * Used for validation, baseline bootstrapping, and graceful fallback when Supabase is unconfigured.
 */

export interface BaselineCategory {
  id: string;
  name: string;
  slug: string;
  description: string;
  display_order: number;
  image_url?: string;
}

export interface BaselineLocation {
  id: string;
  code: string;
  name: string;
  location_type: string;
  description: string;
}

export interface BaselineVariant {
  id: string;
  productId: string;
  sku: string;
  variant_name: string;
  dimension_text: string;
  thickness_mm: number;
  length_meters: number;
  weight_kg_per_meter: number;
  primary_unit: "piece" | "kg" | "meter" | "bundle" | "tonne";
  min_reorder_level: number;
  unit_cost_inr: number;
  current_stock: number;
  is_active: boolean;
  purchase_cost?: number;
  selling_price?: number;
  grade?: string;
}

export interface BaselineProduct {
  id: string;
  categoryId: string;
  categoryName: string;
  categorySlug: string;
  name: string;
  slug: string;
  grade: string;
  material: string;
  standard_code: string;
  short_description: string;
  is_active: boolean;
  imageUrl?: string;
  hsn_code?: string;
  tax_rate?: number;
  variants: BaselineVariant[];
}

export const BASELINE_CATEGORIES: BaselineCategory[] = [
  {
    id: "c0000000-0000-0000-0000-000000000001",
    name: "CR / HR Pipes & Tubes",
    slug: "cr-hr-pipes",
    description: "Cold Rolled and Hot Rolled structural and industrial hollow pipes.",
    display_order: 1,
  },
  {
    id: "c0000000-0000-0000-0000-000000000002",
    name: "Mild Steel Angles (MS Angles)",
    slug: "ms-angles",
    description: "Equal and unequal structural angles for framework and trusses.",
    display_order: 2,
  },
  {
    id: "c0000000-0000-0000-0000-000000000003",
    name: "Structural Steel Channels",
    slug: "steel-channels",
    description: "ISMC hot-rolled steel channels for heavy load distribution.",
    display_order: 3,
  },
  {
    id: "c0000000-0000-0000-0000-000000000004",
    name: "Bright & MS Square Rods",
    slug: "square-rods",
    description: "Solid steel square rods for fabrication and gates.",
    display_order: 4,
  },
  {
    id: "c0000000-0000-0000-0000-000000000005",
    name: "Mild Steel Flats",
    slug: "flats",
    description: "Hot-rolled flat bars for base plates, earthing, and brackets.",
    display_order: 5,
  },
  {
    id: "c0000000-0000-0000-0000-000000000006",
    name: "Hexagon Rods",
    slug: "hexagon-rods",
    description: "Precision hexagonal rods for fasteners, bolts, and hydraulics.",
    display_order: 6,
  },
  {
    id: "c0000000-0000-0000-0000-000000000007",
    name: "Commercial Round Bars",
    slug: "round-bars",
    description: "Solid circular steel round bars for shafts and machining.",
    display_order: 7,
  },
  {
    id: "c0000000-0000-0000-0000-000000000008",
    name: "Window Sections & Z-Angles",
    slug: "window-sections",
    description: "Cold-formed architectural window framing sections.",
    display_order: 8,
  },
  {
    id: "c0000000-0000-0000-0000-000000000009",
    name: "HR & CR Steel Sheets",
    slug: "hr-cr-sheets",
    description: "Hot-rolled and cold-rolled prime sheet metal plates.",
    display_order: 9,
  },
  {
    id: "c0000000-0000-0000-0000-000000000010",
    name: "Galvanized Plain (GP) Sheets",
    slug: "gp-sheets",
    description: "Zinc-coated corrosion-resistant plain sheets.",
    display_order: 10,
  },
];

export const BASELINE_LOCATIONS: BaselineLocation[] = [
  {
    id: "a0000000-0000-0000-0000-000000000001",
    code: "LAG-YARD-A",
    name: "Central Steel Yard A",
    location_type: "outdoor_yard",
    description: "Primary heavy steel storage and loading bay",
  },
  {
    id: "a0000000-0000-0000-0000-000000000002",
    code: "LAG-SHED-B",
    name: "Covered Shed B",
    location_type: "indoor_warehouse",
    description: "Covered storage for bright rods, cold-rolled sheets, and fasteners",
  },
  {
    id: "a0000000-0000-0000-0000-000000000003",
    code: "PEE-WH-C",
    name: "Regional Warehouse C",
    location_type: "indoor_warehouse",
    description: "Regional satellite warehouse for secondary stock and quick dispatch",
  },
];

export const BASELINE_PRODUCTS: BaselineProduct[] = [
  {
    id: "d0000000-0000-0000-0000-000000000001",
    categoryId: "c0000000-0000-0000-0000-000000000001",
    categoryName: "CR / HR Pipes & Tubes",
    categorySlug: "cr-hr-pipes",
    name: "MS Square Hollow Section (SHS)",
    slug: "ms-square-hollow-section",
    grade: "IS 4923 / YST 210",
    material: "Mild Steel",
    standard_code: "IS 4923",
    short_description: "Premium ERW square hollow section pipes for structural fabrication, columns, and railing support.",
    is_active: true,
    variants: [
      {
        id: "e0000000-0000-0000-0000-000000000001",
        productId: "d0000000-0000-0000-0000-000000000001",
        sku: "SHS-25x25x2.0",
        variant_name: "25 x 25 mm - 2.0mm",
        dimension_text: "25x25mm",
        thickness_mm: 2.0,
        length_meters: 6.0,
        weight_kg_per_meter: 1.42,
        primary_unit: "piece",
        min_reorder_level: 20,
        unit_cost_inr: 580.0,
        current_stock: 120,
        is_active: true,
      },
      {
        id: "e0000000-0000-0000-0000-000000000002",
        productId: "d0000000-0000-0000-0000-000000000001",
        sku: "SHS-50x50x2.5",
        variant_name: "50 x 50 mm - 2.5mm",
        dimension_text: "50x50mm",
        thickness_mm: 2.5,
        length_meters: 6.0,
        weight_kg_per_meter: 3.68,
        primary_unit: "piece",
        min_reorder_level: 15,
        unit_cost_inr: 1480.0,
        current_stock: 85,
        is_active: true,
      },
    ],
  },
  {
    id: "d0000000-0000-0000-0000-000000000002",
    categoryId: "c0000000-0000-0000-0000-000000000001",
    categoryName: "CR / HR Pipes & Tubes",
    categorySlug: "cr-hr-pipes",
    name: "MS Round ERW Pipe",
    slug: "ms-round-erw-pipe",
    grade: "IS 1239 / Class B",
    material: "Mild Steel",
    standard_code: "IS 1239 Part 1",
    short_description: "Standard circular electric resistance welded pipes for structural and fluid conveyance.",
    is_active: true,
    variants: [
      {
        id: "e0000000-0000-0000-0000-000000000003",
        productId: "d0000000-0000-0000-0000-000000000002",
        sku: "PIP-RND-1.5IN-B",
        variant_name: "1.5 inch NB Medium Class B",
        dimension_text: "48.3mm OD",
        thickness_mm: 3.25,
        length_meters: 6.0,
        weight_kg_per_meter: 3.6,
        primary_unit: "piece",
        min_reorder_level: 25,
        unit_cost_inr: 1420.0,
        current_stock: 60,
        is_active: true,
      },
    ],
  },
  {
    id: "d0000000-0000-0000-0000-000000000003",
    categoryId: "c0000000-0000-0000-0000-000000000002",
    categoryName: "Mild Steel Angles (MS Angles)",
    categorySlug: "ms-angles",
    name: "Equal MS Angle",
    slug: "equal-ms-angle",
    grade: "IS 2062 E250A",
    material: "Mild Steel",
    standard_code: "IS 808 / IS 2062",
    short_description: "Hot-rolled structural angle with equal leg lengths, standard in shed construction and industrial bracing.",
    is_active: true,
    variants: [
      {
        id: "e0000000-0000-0000-0000-000000000004",
        productId: "d0000000-0000-0000-0000-000000000003",
        sku: "ANG-50x50x5",
        variant_name: "50 x 50 x 5 mm Angle",
        dimension_text: "50x50mm",
        thickness_mm: 5.0,
        length_meters: 6.0,
        weight_kg_per_meter: 3.8,
        primary_unit: "kg",
        min_reorder_level: 500,
        unit_cost_inr: 68.0,
        current_stock: 1500,
        is_active: true,
      },
      {
        id: "e0000000-0000-0000-0000-000000000005",
        productId: "d0000000-0000-0000-0000-000000000003",
        sku: "ANG-75x75x6",
        variant_name: "75 x 75 x 6 mm Angle",
        dimension_text: "75x75mm",
        thickness_mm: 6.0,
        length_meters: 6.0,
        weight_kg_per_meter: 6.8,
        primary_unit: "kg",
        min_reorder_level: 500,
        unit_cost_inr: 69.5,
        current_stock: 2400,
        is_active: true,
      },
    ],
  },
  {
    id: "d0000000-0000-0000-0000-000000000004",
    categoryId: "c0000000-0000-0000-0000-000000000003",
    categoryName: "Structural Steel Channels",
    categorySlug: "steel-channels",
    name: "ISMC Structural Channel",
    slug: "ismc-structural-channel",
    grade: "IS 2062 E250",
    material: "Mild Steel",
    standard_code: "IS 808",
    short_description: "Standard medium weight Indian standard steel channel for purlins, frames, and trusses.",
    is_active: true,
    variants: [
      {
        id: "e0000000-0000-0000-0000-000000000006",
        productId: "d0000000-0000-0000-0000-000000000004",
        sku: "CHN-ISMC-100",
        variant_name: "ISMC 100 x 50 mm",
        dimension_text: "100x50mm",
        thickness_mm: 5.0,
        length_meters: 6.0,
        weight_kg_per_meter: 9.6,
        primary_unit: "kg",
        min_reorder_level: 1000,
        unit_cost_inr: 71.0,
        current_stock: 3200,
        is_active: true,
      },
    ],
  },
  {
    id: "d0000000-0000-0000-0000-000000000005",
    categoryId: "c0000000-0000-0000-0000-000000000005",
    categoryName: "Mild Steel Flats",
    categorySlug: "flats",
    name: "Hot Rolled MS Flat",
    slug: "hot-rolled-ms-flat",
    grade: "IS 2062",
    material: "Mild Steel",
    standard_code: "IS 1731",
    short_description: "Multi-purpose structural flat bars for fabrication, earthing, clamps, and base plates.",
    is_active: true,
    variants: [
      {
        id: "e0000000-0000-0000-0000-000000000007",
        productId: "d0000000-0000-0000-0000-000000000005",
        sku: "FLT-50x6",
        variant_name: "50 x 6 mm Flat",
        dimension_text: "50mm",
        thickness_mm: 6.0,
        length_meters: 6.0,
        weight_kg_per_meter: 2.36,
        primary_unit: "kg",
        min_reorder_level: 300,
        unit_cost_inr: 67.5,
        current_stock: 1800,
        is_active: true,
      },
    ],
  },
];

export interface BaselineMovement {
  id: string;
  variant_id: string;
  variant_name: string;
  sku: string;
  product_name: string;
  location_id?: string;
  location_name: string;
  movement_type: "opening_stock" | "purchase_receipt" | "sales_deduction" | "customer_return" | "supplier_return" | "damaged_scrap" | "inventory_adjustment";
  quantity: number;
  unit: string;
  reference_doc_type: string;
  reason: string;
  created_at: string;
}

export const BASELINE_MOVEMENTS: BaselineMovement[] = [
  {
    id: "m0000000-0000-0000-0000-000000000001",
    variant_id: "e0000000-0000-0000-0000-000000000001",
    variant_name: "25 x 25 mm - 2.0mm",
    sku: "SHS-25x25x2.0",
    product_name: "MS Square Hollow Section (SHS)",
    location_id: "a0000000-0000-0000-0000-000000000001",
    location_name: "Central Steel Yard A",
    movement_type: "opening_stock",
    quantity: 80,
    unit: "piece",
    reference_doc_type: "opening_stock",
    reason: "Initial physical yard audit for Central Steel Yard A",
    created_at: new Date(Date.now() - 86400000 * 3).toISOString(),
  },
  {
    id: "m0000000-0000-0000-0000-000000000001-pee",
    variant_id: "e0000000-0000-0000-0000-000000000001",
    variant_name: "25 x 25 mm - 2.0mm",
    sku: "SHS-25x25x2.0",
    product_name: "MS Square Hollow Section (SHS)",
    location_id: "a0000000-0000-0000-0000-000000000003",
    location_name: "Regional Warehouse C",
    movement_type: "opening_stock",
    quantity: 40,
    unit: "piece",
    reference_doc_type: "opening_stock",
    reason: "Initial satellite warehouse inventory for Regional Warehouse C",
    created_at: new Date(Date.now() - 86400000 * 3).toISOString(),
  },
  {
    id: "m0000000-0000-0000-0000-000000000002",
    variant_id: "e0000000-0000-0000-0000-000000000002",
    variant_name: "50 x 50 mm - 2.5mm",
    sku: "SHS-50x50x2.5",
    product_name: "MS Square Hollow Section (SHS)",
    location_id: "a0000000-0000-0000-0000-000000000001",
    location_name: "Central Steel Yard A",
    movement_type: "opening_stock",
    quantity: 50,
    unit: "piece",
    reference_doc_type: "opening_stock",
    reason: "Initial physical yard audit for Central Steel Yard A",
    created_at: new Date(Date.now() - 86400000 * 3).toISOString(),
  },
  {
    id: "m0000000-0000-0000-0000-000000000002-pee",
    variant_id: "e0000000-0000-0000-0000-000000000002",
    variant_name: "50 x 50 mm - 2.5mm",
    sku: "SHS-50x50x2.5",
    product_name: "MS Square Hollow Section (SHS)",
    location_id: "a0000000-0000-0000-0000-000000000003",
    location_name: "Regional Warehouse C",
    movement_type: "opening_stock",
    quantity: 35,
    unit: "piece",
    reference_doc_type: "opening_stock",
    reason: "Regional warehouse stock buffer consignment",
    created_at: new Date(Date.now() - 86400000 * 3).toISOString(),
  },
  {
    id: "m0000000-0000-0000-0000-000000000003",
    variant_id: "e0000000-0000-0000-0000-000000000004",
    variant_name: "50 x 50 x 5 mm Angle",
    sku: "ANG-50x50x5",
    product_name: "Equal MS Angle",
    location_id: "a0000000-0000-0000-0000-000000000001",
    location_name: "Central Steel Yard A",
    movement_type: "opening_stock",
    quantity: 1500,
    unit: "kg",
    reference_doc_type: "opening_stock",
    reason: "Initial physical yard audit for Central Steel Yard A (kg)",
    created_at: new Date(Date.now() - 86400000 * 2).toISOString(),
  },
  {
    id: "m0000000-0000-0000-0000-000000000004",
    variant_id: "e0000000-0000-0000-0000-000000000006",
    variant_name: "ISMC 100 x 50 mm",
    sku: "CHN-ISMC-100",
    product_name: "ISMC Structural Channel",
    location_id: "a0000000-0000-0000-0000-000000000001",
    location_name: "Central Steel Yard A",
    movement_type: "opening_stock",
    quantity: 3200,
    unit: "kg",
    reference_doc_type: "opening_stock",
    reason: "Initial baseline structural channel yard stock (kg)",
    created_at: new Date(Date.now() - 86400000 * 2).toISOString(),
  },
  {
    id: "m0000000-0000-0000-0000-000000000005",
    variant_id: "e0000000-0000-0000-0000-000000000007",
    variant_name: "50 x 6 mm Flat",
    sku: "FLT-50x6",
    product_name: "Hot Rolled MS Flat",
    location_id: "a0000000-0000-0000-0000-000000000001",
    location_name: "Central Steel Yard A",
    movement_type: "opening_stock",
    quantity: 1800,
    unit: "kg",
    reference_doc_type: "opening_stock",
    reason: "Initial baseline flat bar stock (kg)",
    created_at: new Date(Date.now() - 86400000 * 1).toISOString(),
  },
];

import { CustomerType } from "@/types/database.types";

// ============================================================================
// BASELINE SUPPLIERS
// ============================================================================

export interface BaselineSupplier {
  id: string;
  name: string;
  contact_person: string | null;
  phone: string;
  email: string | null;
  gstin: string | null;
  address: string | null;
  materials_supplied: string[] | null;
  is_active: boolean;
}

export const BASELINE_SUPPLIERS: BaselineSupplier[] = [
  {
    id: "f0000000-0000-0000-0000-000000000001",
    name: "Apex Steel & Power Ltd",
    contact_person: "Regional Sales Depot",
    phone: "+91 90000 22450",
    email: "sales@apexsteelmill.example.com",
    gstin: "27AABCA1234F1Z5",
    address: "Plot 8, Steel Manufacturing Zone, Sector 9",
    materials_supplied: ["MS Angles", "Beams & Columns", "Plates"],
    is_active: true,
  },
  {
    id: "f0000000-0000-0000-0000-000000000002",
    name: "Bharat Alloy & Rolling Mills",
    contact_person: "Commercial Dispatch Desk",
    phone: "+91 90000 23789",
    email: "commercial@bharatalloy.example.com",
    gstin: "27AAACB2727Q1ZW",
    address: "Industrial Goods Yard, Sector 12",
    materials_supplied: ["HR & CR Sheets", "Pipes & Tubes", "TMT Bars"],
    is_active: true,
  },
  {
    id: "f0000000-0000-0000-0000-000000000003",
    name: "National Structural Steels Ltd",
    contact_person: "Branch Sales Office",
    phone: "+91 90000 26123",
    email: "orders@nationalsteels.example.com",
    gstin: "27AAACN3456K1Z9",
    address: "Heavy Iron Market, Phase 2",
    materials_supplied: ["ISMC Channels", "Joists", "Angles"],
    is_active: true,
  },
  {
    id: "f0000000-0000-0000-0000-000000000004",
    name: "Standard Wire & Tube Corp",
    contact_person: "Depot Manager",
    phone: "+91 90000 29556",
    email: "depot@standardtubes.example.com",
    gstin: "27AABCS9876M1Z2",
    address: "Logistics Hub, Industrial Corridor 4",
    materials_supplied: ["Hollow Sections (SHS/RHS)", "MS Black Pipes", "GI Pipes"],
    is_active: true,
  },
];

// ============================================================================
// BASELINE CUSTOMERS
// ============================================================================

export interface BaselineCustomer {
  id: string;
  name: string;
  company_name: string | null;
  customer_type: CustomerType;
  phone: string;
  whatsapp: string | null;
  email: string | null;
  gstin: string | null;
  billing_address: string | null;
  credit_limit: number | null;
  credit_days: number | null;
  is_active: boolean;
}

export const BASELINE_CUSTOMERS: BaselineCustomer[] = [
  {
    id: "c0000000-0000-0000-0000-000000000001",
    name: "Vikram Sharma (Alpha Fabricators)",
    company_name: "Alpha Steel Fabricators",
    customer_type: "fabricator",
    phone: "+91 90000 12345",
    whatsapp: "+91 90000 12345",
    email: "vikram@alphafab.example.com",
    gstin: "27ABCDE1234F1Z5",
    billing_address: "Plot 42, Industrial Estate, Sector 4",
    credit_limit: 250000,
    credit_days: 15,
    is_active: true,
  },
  {
    id: "c0000000-0000-0000-0000-000000000002",
    name: "Rajesh Mehta",
    company_name: "Metro Infrastructure Pvt Ltd",
    customer_type: "builder_contractor",
    phone: "+91 90000 67890",
    whatsapp: "+91 90000 67890",
    email: "purchase@metroinfra.example.com",
    gstin: "27AAACM5678Q1Z2",
    billing_address: "14th Cross, Industrial Park Stage 2",
    credit_limit: 500000,
    credit_days: 30,
    is_active: true,
  },
  {
    id: "c0000000-0000-0000-0000-000000000003",
    name: "Arjun Nair (Walk-in)",
    company_name: "Apex Metal Works",
    customer_type: "retail_walkin",
    phone: "+91 90000 34567",
    whatsapp: "+91 90000 34567",
    email: null,
    gstin: null,
    billing_address: "Sector 5, Commercial Market Road",
    credit_limit: 0,
    credit_days: 0,
    is_active: true,
  },
];



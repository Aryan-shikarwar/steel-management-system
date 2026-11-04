-- ============================================================================
-- MIGRATION: 20261102000005_product_management.sql
-- SRI JENUKAL STEEL AND HARDWARE — PRODUCT & ITEM MANAGEMENT ENGINE
-- ============================================================================

-- 1. Add commercial pricing and grade columns to product_variants
ALTER TABLE public.product_variants
  ADD COLUMN IF NOT EXISTS purchase_cost NUMERIC(14,2) DEFAULT 0,
  ADD COLUMN IF NOT EXISTS selling_price NUMERIC(14,2) DEFAULT 0,
  ADD COLUMN IF NOT EXISTS grade TEXT DEFAULT NULL;

-- 2. Add reorder_threshold to products if not present
ALTER TABLE public.products
  ADD COLUMN IF NOT EXISTS reorder_threshold NUMERIC(12,2) DEFAULT 0;

-- 3. Ensure RLS policies on product_categories allow staff management
DROP POLICY IF EXISTS "Staff can manage categories" ON public.product_categories;
CREATE POLICY "Staff can manage categories"
  ON public.product_categories
  FOR ALL
  TO authenticated
  USING (
    public.is_active_staff() AND
    public.current_user_role() IN ('owner', 'admin', 'inventory_staff')
  )
  WITH CHECK (
    public.is_active_staff() AND
    public.current_user_role() IN ('owner', 'admin', 'inventory_staff')
  );

-- 4. Ensure RLS policies on products allow inventory_staff management
DROP POLICY IF EXISTS "Owner/Admin/Inventory can manage products" ON public.products;
CREATE POLICY "Owner/Admin/Inventory can manage products"
  ON public.products
  FOR ALL
  TO authenticated
  USING (
    public.is_active_staff() AND
    public.current_user_role() IN ('owner', 'admin', 'inventory_staff')
  )
  WITH CHECK (
    public.is_active_staff() AND
    public.current_user_role() IN ('owner', 'admin', 'inventory_staff')
  );

-- 5. Ensure RLS policies on product_variants allow inventory_staff management
DROP POLICY IF EXISTS "Owner/Admin/Inventory can manage variants" ON public.product_variants;
CREATE POLICY "Owner/Admin/Inventory can manage variants"
  ON public.product_variants
  FOR ALL
  TO authenticated
  USING (
    public.is_active_staff() AND
    public.current_user_role() IN ('owner', 'admin', 'inventory_staff')
  )
  WITH CHECK (
    public.is_active_staff() AND
    public.current_user_role() IN ('owner', 'admin', 'inventory_staff')
  );

-- 6. Indexes for fast search and SKU uniqueness
CREATE INDEX IF NOT EXISTS idx_products_is_active ON public.products (is_active);
CREATE INDEX IF NOT EXISTS idx_products_hsn ON public.products (hsn_code);
CREATE INDEX IF NOT EXISTS idx_variants_sku_lower ON public.product_variants (LOWER(sku));
CREATE INDEX IF NOT EXISTS idx_categories_slug ON public.product_categories (slug);

-- 7. Ensure Storage bucket for product images exists
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'product-images',
  'product-images',
  true,
  5242880, -- 5MB limit
  ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/svg+xml']
)
ON CONFLICT (id) DO NOTHING;

-- Storage public read policy
DROP POLICY IF EXISTS "Public can view product images" ON storage.objects;
CREATE POLICY "Public can view product images"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'product-images');

-- Storage authenticated staff upload policy
DROP POLICY IF EXISTS "Staff can upload product images" ON storage.objects;
CREATE POLICY "Staff can upload product images"
  ON storage.objects FOR INSERT
  TO authenticated
  WITH CHECK (bucket_id = 'product-images' AND public.is_active_staff());


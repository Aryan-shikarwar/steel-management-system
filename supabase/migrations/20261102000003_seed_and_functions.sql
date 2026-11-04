-- ==============================================================================
-- SRI JENUKAL STEEL & HARDWARE — SUPABASE MIGRATION 003
-- Security Hardened Triggers, Inventory Balances View & Verified Domain Seed Data
-- Migration: 20261102000003_seed_and_functions.sql
-- ==============================================================================

-- ------------------------------------------------------------------------------
-- 1. UTILITY TRIGGERS & TIMESTAMP MAINTENANCE
-- ------------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.handle_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
    NEW.updated_at = timezone('utc'::text, now());
    RETURN NEW;
END;
$$;

-- Apply updated_at trigger across mutable tables
DO $$
DECLARE
    t text;
BEGIN
    FOR t IN 
        SELECT table_name 
        FROM information_schema.columns 
        WHERE table_schema = 'public' 
          AND column_name = 'updated_at'
          AND table_name NOT IN ('stock_movements', 'audit_logs')
    LOOP
        EXECUTE format('
            DROP TRIGGER IF EXISTS tr_%I_updated_at ON public.%I;
            CREATE TRIGGER tr_%I_updated_at
                BEFORE UPDATE ON public.%I
                FOR EACH ROW
                EXECUTE FUNCTION public.handle_updated_at();
        ', t, t, t, t);
    END LOOP;
END;
$$;

-- ------------------------------------------------------------------------------
-- 2. AUTH USER SYNCHRONIZATION TRIGGER (SECURITY HARDENED)
-- ------------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
DECLARE
    is_first_user boolean;
    assigned_role public.user_role_type;
    user_active_state boolean;
BEGIN
    -- Strict Bootstrapping Check:
    -- An initial user only receives owner privileges if NO user profile exists
    -- AND NO user role has ever been assigned in the organization.
    SELECT (
        NOT EXISTS (SELECT 1 FROM public.profiles LIMIT 1) AND
        NOT EXISTS (SELECT 1 FROM public.user_roles WHERE role = 'owner')
    ) INTO is_first_user;
    
    IF is_first_user THEN
        -- Bootstrapping: The single initial registrant is provisioned as Owner
        assigned_role := 'owner';
        user_active_state := true;
    ELSE
        -- PRODUCTION HARDENED DEFENSE:
        -- All subsequent self-registered users are strictly DEACTIVATED by default
        -- and assigned NO role until verified and provisioned by the verified Owner.
        assigned_role := NULL;
        user_active_state := false;
    END IF;

    -- Insert into public.profiles
    INSERT INTO public.profiles (
        id,
        full_name,
        phone,
        department,
        is_active,
        created_at,
        updated_at
    ) VALUES (
        NEW.id,
        COALESCE(NEW.raw_user_meta_data->>'full_name', split_part(NEW.email, '@', 1)),
        NEW.raw_user_meta_data->>'phone',
        NEW.raw_user_meta_data->>'department',
        user_active_state,
        timezone('utc'::text, now()),
        timezone('utc'::text, now())
    )
    ON CONFLICT (id) DO NOTHING;

    -- Assign role only if this was the verified initial bootstrapping owner
    IF assigned_role IS NOT NULL THEN
        INSERT INTO public.user_roles (
            user_id,
            role,
            granted_by,
            created_at
        ) VALUES (
            NEW.id,
            assigned_role,
            NULL,
            timezone('utc'::text, now())
        )
        ON CONFLICT (user_id, role) DO NOTHING;

        -- Record audit event for owner bootstrap
        INSERT INTO public.audit_logs (
            user_id,
            action,
            entity_type,
            entity_id,
            details
        ) VALUES (
            NEW.id,
            'SYSTEM_INITIAL_OWNER_PROVISIONED',
            'user_roles',
            NEW.id,
            jsonb_build_object('email', NEW.email, 'status', 'bootstrap_success')
        );
    END IF;

    RETURN NEW;
END;
$$;

-- Attach trigger to auth.users if permissions allow (standard Supabase pattern)
DO $$
BEGIN
    IF EXISTS (
        SELECT 1 FROM information_schema.tables 
        WHERE table_schema = 'auth' AND table_name = 'users'
    ) THEN
        DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
        CREATE TRIGGER on_auth_user_created
            AFTER INSERT ON auth.users
            FOR EACH ROW
            EXECUTE FUNCTION public.handle_new_user();
    END IF;
END;
$$;

-- ------------------------------------------------------------------------------
-- 3. INVENTORY STOCK BALANCES VIEW (AUTHENTICATED STAFF ONLY)
-- Aggregates immutable stock_movements ledger into real-time balances.
-- ------------------------------------------------------------------------------

CREATE OR REPLACE VIEW public.v_inventory_stock_balances AS
SELECT
    v.id AS variant_id,
    v.product_id,
    p.category_id,
    c.name AS category_name,
    c.slug AS category_slug,
    p.name AS product_name,
    p.slug AS product_slug,
    v.sku,
    v.variant_name,
    v.dimension_text,
    v.thickness_mm,
    v.weight_kg_per_meter,
    v.primary_unit AS unit,
    v.min_reorder_level AS min_stock_alert,
    sl.id AS location_id,
    sl.code AS location_code,
    sl.name AS location_name,
    COALESCE(SUM(sm.quantity), 0) AS current_stock,
    CASE 
        WHEN COALESCE(SUM(sm.quantity), 0) <= 0 THEN 'OUT_OF_STOCK'
        WHEN COALESCE(SUM(sm.quantity), 0) <= v.min_reorder_level THEN 'LOW_STOCK'
        ELSE 'IN_STOCK'
    END AS stock_status,
    MAX(sm.created_at) AS last_movement_at,
    COUNT(sm.id) AS total_movement_entries
FROM public.product_variants v
JOIN public.products p ON v.product_id = p.id
JOIN public.product_categories c ON p.category_id = c.id
CROSS JOIN public.stock_locations sl
LEFT JOIN public.stock_movements sm 
    ON sm.variant_id = v.id 
    AND sm.location_id = sl.id
WHERE p.is_active = true 
  AND v.is_active = true 
  AND sl.is_active = true
GROUP BY
    v.id,
    v.product_id,
    p.category_id,
    c.name,
    c.slug,
    p.name,
    p.slug,
    v.sku,
    v.variant_name,
    v.dimension_text,
    v.thickness_mm,
    v.weight_kg_per_meter,
    v.primary_unit,
    v.min_reorder_level,
    sl.id,
    sl.code,
    sl.name;

-- SECURITY HARDENING: Deny anonymous access; grant view strictly to authenticated staff
REVOKE ALL ON public.v_inventory_stock_balances FROM anon;
GRANT SELECT ON public.v_inventory_stock_balances TO authenticated;

-- ------------------------------------------------------------------------------
-- 4. VERIFIED SEED DATA (EXACT COLUMN ALIGNMENT)
-- ------------------------------------------------------------------------------

-- 4.1 Business Settings (Production Bootstrap Shell)
-- Clean structure for Sri Jenukal Steel & Hardware in Laggere.
-- Verified legal identifiers (GSTIN, PAN) and contact details are left NULL
-- to be populated securely by the business owner upon verified administration setup.
INSERT INTO public.business_settings (
    id,
    business_name,
    trade_name,
    gstin,
    pan,
    address_line1,
    address_line2,
    city,
    state,
    pincode,
    primary_phone,
    whatsapp_number,
    email,
    default_tax_rate,
    invoice_prefix,
    quotation_prefix
) VALUES (
    'b0000000-0000-0000-0000-000000000001',
    'Sri Jenukal Steel and Hardware',
    'Sri Jenukal Steel',
    NULL, -- To be configured by verified business owner
    NULL, -- To be configured by verified business owner
    'Near Outer Ring Road Junction',
    'Laggere Industrial Main Road',
    'Bengaluru',
    'Karnataka',
    '560058',
    NULL, -- To be configured by verified business owner
    NULL, -- To be configured by verified business owner
    NULL, -- To be configured by verified business owner
    NULL, -- Configured dynamically per product/category HSN
    'SJ-INV-',
    'SJ-QTN-'
) ON CONFLICT (id) DO UPDATE SET 
    business_name = EXCLUDED.business_name,
    trade_name = EXCLUDED.trade_name,
    address_line1 = EXCLUDED.address_line1,
    address_line2 = EXCLUDED.address_line2,
    city = EXCLUDED.city,
    state = EXCLUDED.state,
    pincode = EXCLUDED.pincode;

-- 4.2 Stock Locations
INSERT INTO public.stock_locations (id, code, name, location_type, description, is_active)
VALUES
    ('a0000000-0000-0000-0000-000000000001', 'LAG-YARD-A', 'Laggere Central Yard', 'outdoor_yard', 'Primary heavy steel storage and loading bay in Laggere', true),
    ('a0000000-0000-0000-0000-000000000002', 'LAG-SHED-B', 'Laggere Covered Shed B', 'indoor_warehouse', 'Covered storage for bright rods, cold-rolled sheets, and fasteners', true)
ON CONFLICT (code) DO NOTHING;

-- 4.3 Product Categories (10 Core Steel Categories)
INSERT INTO public.product_categories (id, name, slug, description, display_order, is_active)
VALUES
    ('c0000000-0000-0000-0000-000000000001', 'CR / HR Pipes & Tubes', 'cr-hr-pipes', 'Cold Rolled and Hot Rolled structural and industrial steel pipes in round, square, and rectangular hollow sections.', 1, true),
    ('c0000000-0000-0000-0000-000000000002', 'Mild Steel Angles (MS Angles)', 'ms-angles', 'Equal and unequal L-profile structural angles engineered for framework, industrial trusses, and construction bracing.', 2, true),
    ('c0000000-0000-0000-0000-000000000003', 'Structural Steel Channels', 'steel-channels', 'ISMC hot-rolled structural steel channels manufactured for heavy structural load distribution and purlins.', 3, true),
    ('c0000000-0000-0000-0000-000000000004', 'Bright & MS Square Rods', 'square-rods', 'Solid steel square rods with clean dimensional accuracy for grills, industrial gates, and mechanical fabrication.', 4, true),
    ('c0000000-0000-0000-0000-000000000005', 'Mild Steel Flats', 'flats', 'Hot-rolled flat bars ideal for base plates, framework clamps, fabrication brackets, and architectural metalwork.', 5, true),
    ('c0000000-0000-0000-0000-000000000006', 'Hexagon Rods', 'hexagon-rods', 'Precision hexagonal steel rods suited for fasteners, bolts, precision turned components, and hydraulic fittings.', 6, true),
    ('c0000000-0000-0000-0000-000000000007', 'Commercial Round Bars', 'round-bars', 'Solid circular steel round bars in commercial and structural grades for machining, shafts, and fabrication pins.', 7, true),
    ('c0000000-0000-0000-0000-000000000008', 'Window Sections & Z-Angles', 'window-sections', 'Custom cold-formed steel window framing sections, T-sections, and Z-angles for durable architectural openings.', 8, true),
    ('c0000000-0000-0000-0000-000000000009', 'HR & CR Steel Sheets', 'hr-cr-sheets', 'Hot-rolled and cold-rolled prime sheet metal plates for tanks, body fabrication, presswork, and enclosures.', 9, true),
    ('c0000000-0000-0000-0000-000000000010', 'Galvanized Plain (GP) Sheets', 'gp-sheets', 'Zinc-coated corrosion-resistant plain sheets suited for ducting, roofing, paneling, and weather-exposed applications.', 10, true)
ON CONFLICT (slug) DO UPDATE SET 
    name = EXCLUDED.name,
    description = EXCLUDED.description,
    display_order = EXCLUDED.display_order;

-- 4.4 Standard Structural Products (Catalog Templates)
-- Mild steel structural items with statutory 18% GST (IS 2062 / IS 1239 / IS 4923)
INSERT INTO public.products (id, category_id, name, slug, grade, material, standard_code, tax_rate, short_description, is_active)
VALUES
    -- Pipes
    ('d0000000-0000-0000-0000-000000000001', 'c0000000-0000-0000-0000-000000000001', 'MS Square Hollow Section (SHS)', 'ms-square-hollow-section', 'IS 4923 / YST 210', 'Mild Steel', 'IS 4923', 18.00, 'Premium ERW square hollow section pipes for structural fabrication, columns, and railing support.', true),
    ('d0000000-0000-0000-0000-000000000002', 'c0000000-0000-0000-0000-000000000001', 'MS Round ERW Pipe', 'ms-round-erw-pipe', 'IS 1239 / Class B', 'Mild Steel', 'IS 1239 Part 1', 18.00, 'Standard circular electric resistance welded pipes for structural and fluid conveyance.', true),
    -- Angles
    ('d0000000-0000-0000-0000-000000000003', 'c0000000-0000-0000-0000-000000000002', 'Equal MS Angle', 'equal-ms-angle', 'IS 2062 E250A', 'Mild Steel', 'IS 808 / IS 2062', 18.00, 'Hot-rolled structural angle with equal leg lengths, standard in shed construction and industrial bracing.', true),
    -- Channels
    ('d0000000-0000-0000-0000-000000000004', 'c0000000-0000-0000-0000-000000000003', 'ISMC Structural Channel', 'ismc-structural-channel', 'IS 2062 E250', 'Mild Steel', 'IS 808', 18.00, 'Standard medium weight Indian standard steel channel for purlins, frames, and trusses.', true),
    -- Flats
    ('d0000000-0000-0000-0000-000000000005', 'c0000000-0000-0000-0000-000000000005', 'Hot Rolled MS Flat', 'hot-rolled-ms-flat', 'IS 2062', 'Mild Steel', 'IS 1731', 18.00, 'Multi-purpose structural flat bars for fabrication, earthing, clamps, and base plates.', true)
ON CONFLICT (slug) DO UPDATE SET
    name = EXCLUDED.name,
    grade = EXCLUDED.grade,
    material = EXCLUDED.material,
    standard_code = EXCLUDED.standard_code,
    tax_rate = EXCLUDED.tax_rate,
    short_description = EXCLUDED.short_description;

-- 4.5 Product Variants
INSERT INTO public.product_variants (id, product_id, sku, variant_name, dimension_text, thickness_mm, length_meters, weight_kg_per_meter, primary_unit, min_reorder_level, is_active)
VALUES
    -- Square Pipe variants
    ('e0000000-0000-0000-0000-000000000001', 'd0000000-0000-0000-0000-000000000001', 'SHS-25x25x2.0', '25 x 25 mm - 2.0mm', '25x25mm', 2.00, 6.00, 1.42, 'piece', 20.00, true),
    ('e0000000-0000-0000-0000-000000000002', 'd0000000-0000-0000-0000-000000000001', 'SHS-50x50x2.5', '50 x 50 mm - 2.5mm', '50x50mm', 2.50, 6.00, 3.68, 'piece', 15.00, true),
    -- Round Pipe variants
    ('e0000000-0000-0000-0000-000000000003', 'd0000000-0000-0000-0000-000000000002', 'PIP-RND-1.5IN-B', '1.5 inch NB Medium Class B', '48.3mm OD', 3.25, 6.00, 3.60, 'piece', 25.00, true),
    -- Angle variants
    ('e0000000-0000-0000-0000-000000000004', 'd0000000-0000-0000-0000-000000000003', 'ANG-50x50x5', '50 x 50 x 5 mm Angle', '50x50mm', 5.00, 6.00, 3.80, 'kg', 500.00, true),
    ('e0000000-0000-0000-0000-000000000005', 'd0000000-0000-0000-0000-000000000003', 'ANG-75x75x6', '75 x 75 x 6 mm Angle', '75x75mm', 6.00, 6.00, 6.80, 'kg', 500.00, true),
    -- Channel variants
    ('e0000000-0000-0000-0000-000000000006', 'd0000000-0000-0000-0000-000000000004', 'CHN-ISMC-100', 'ISMC 100 x 50 mm', '100x50mm', 5.00, 6.00, 9.60, 'kg', 1000.00, true),
    -- Flat variants
    ('e0000000-0000-0000-0000-000000000007', 'd0000000-0000-0000-0000-000000000005', 'FLT-50x6', '50 x 6 mm Flat', '50mm', 6.00, 6.00, 2.36, 'kg', 300.00, true)
ON CONFLICT (sku) DO NOTHING;

-- 4.6 Live Inventory Ledger (Zero Baseline)
-- PRODUCTION SAFETY NOTE:
-- Fictional opening stock entries have been completely removed for production safety.
-- All physical inventory must be entered through authorized inward consignments
-- (/admin/inventory/purchases/new) or verified yard physical audits (/admin/inventory/adjust).

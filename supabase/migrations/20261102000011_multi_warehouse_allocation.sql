-- ============================================================================
-- SRI JENUKAL STEEL AND HARDWARE — PHASE 6 MIGRATION
-- Migration 011: Automatic Multi-Warehouse Inventory Allocation & Dispatch
-- ============================================================================

-- 1. Ensure Peenya Industrial Warehouse is present in stock_locations
INSERT INTO public.stock_locations (id, code, name, location_type, description, is_active)
VALUES
    ('a0000000-0000-0000-0000-000000000003', 'PEE-WH-C', 'Peenya Industrial Warehouse', 'indoor_warehouse', 'Regional satellite warehouse in Peenya Industrial Area for secondary stock and quick dispatch', true)
ON CONFLICT (code) DO NOTHING;

-- 2. Create Invoice Item Warehouse Allocations Table
-- Stores internal warehouse-wise distribution per invoice line item
CREATE TABLE IF NOT EXISTS public.invoice_item_allocations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    invoice_id UUID NOT NULL REFERENCES public.invoices(id) ON DELETE CASCADE,
    invoice_item_id UUID REFERENCES public.invoice_items(id) ON DELETE CASCADE,
    variant_id UUID NOT NULL REFERENCES public.product_variants(id) ON DELETE RESTRICT,
    location_id UUID NOT NULL REFERENCES public.stock_locations(id) ON DELETE RESTRICT,
    allocated_quantity NUMERIC(14,3) NOT NULL CHECK (allocated_quantity > 0),
    unit measurement_unit NOT NULL,
    status TEXT NOT NULL DEFAULT 'allocated' CHECK (status IN ('reserved', 'allocated', 'dispatched', 'released')),
    stock_movement_id UUID REFERENCES public.stock_movements(id) ON DELETE SET NULL,
    notes TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 3. Optimization Indexes for Allocation & Concurrency Queries
CREATE INDEX IF NOT EXISTS idx_allocations_invoice ON public.invoice_item_allocations(invoice_id);
CREATE INDEX IF NOT EXISTS idx_allocations_item ON public.invoice_item_allocations(invoice_item_id);
CREATE INDEX IF NOT EXISTS idx_allocations_variant_location ON public.invoice_item_allocations(variant_id, location_id);
CREATE INDEX IF NOT EXISTS idx_allocations_status ON public.invoice_item_allocations(status);

-- 4. Enable Row Level Security (RLS)
ALTER TABLE public.invoice_item_allocations ENABLE ROW LEVEL SECURITY;

-- 5. RLS Policies for Logged-in Staff & Admins
CREATE POLICY "Staff can view invoice item allocations"
ON public.invoice_item_allocations
FOR SELECT
TO authenticated
USING (true);

CREATE POLICY "Staff can manage invoice item allocations"
ON public.invoice_item_allocations
FOR ALL
TO authenticated
USING (
    EXISTS (
        SELECT 1 FROM public.user_roles ur
        WHERE ur.user_id = auth.uid()
          AND ur.role IN ('owner', 'admin', 'sales_staff', 'inventory_manager')
    )
)
WITH CHECK (
    EXISTS (
        SELECT 1 FROM public.user_roles ur
        WHERE ur.user_id = auth.uid()
          AND ur.role IN ('owner', 'admin', 'sales_staff', 'inventory_manager')
    )
);

-- 6. Grants for authenticated and service_role
GRANT SELECT, INSERT, UPDATE, DELETE ON public.invoice_item_allocations TO authenticated;
GRANT ALL ON public.invoice_item_allocations TO service_role;

-- 7. Multi-Warehouse Available Stock Summary View
-- Computes real-time physical, reserved, and sellable available stock per warehouse
CREATE OR REPLACE VIEW public.v_warehouse_stock_summary AS
SELECT
    v.id AS variant_id,
    v.product_id,
    p.name AS product_name,
    v.sku,
    v.variant_name,
    v.primary_unit AS unit,
    sl.id AS location_id,
    sl.code AS location_code,
    sl.name AS location_name,
    -- Physical stock from movement ledger
    COALESCE(
        (SELECT SUM(sm.quantity) 
         FROM public.stock_movements sm 
         WHERE sm.variant_id = v.id AND sm.location_id = sl.id),
        0
    ) AS physical_stock,
    -- Active reservations from draft invoices
    COALESCE(
        (SELECT SUM(iia.allocated_quantity) 
         FROM public.invoice_item_allocations iia 
         WHERE iia.variant_id = v.id AND iia.location_id = sl.id AND iia.status = 'reserved'),
        0
    ) AS reserved_stock,
    -- Available sellable stock = physical - reserved
    GREATEST(
        0,
        COALESCE(
            (SELECT SUM(sm.quantity) 
             FROM public.stock_movements sm 
             WHERE sm.variant_id = v.id AND sm.location_id = sl.id),
            0
        ) - 
        COALESCE(
            (SELECT SUM(iia.allocated_quantity) 
             FROM public.invoice_item_allocations iia 
             WHERE iia.variant_id = v.id AND iia.location_id = sl.id AND iia.status = 'reserved'),
            0
        )
    ) AS available_stock
FROM public.product_variants v
JOIN public.products p ON v.product_id = p.id
CROSS JOIN public.stock_locations sl
WHERE p.is_active = true 
  AND v.is_active = true 
  AND sl.is_active = true;

GRANT SELECT ON public.v_warehouse_stock_summary TO authenticated;
GRANT SELECT ON public.v_warehouse_stock_summary TO service_role;


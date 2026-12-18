-- ============================================================================
-- SteelCore Industrial Systems — Universal Steel ERP Migration 012
-- Generalize Default Business Settings & Warehouse Location Labels
-- ============================================================================
-- Non-destructive migration updates the starter business profile and default
-- warehouse display labels to generic steel ERP values. Internal UUIDs and
-- warehouse codes remain unchanged.
-- ============================================================================

UPDATE public.business_settings
SET
  business_name = 'SteelCore Industrial Systems',
  trade_name = 'SteelCore Enterprise',
  address_line1 = 'Plot 14, Industrial Estate, Sector 4',
  address_line2 = 'Steel Logistics Zone',
  city = 'Metro Industrial Hub',
  state = 'State / Region',
  pincode = '400001',
  invoice_prefix = 'INV-',
  quotation_prefix = 'QTN-',
  updated_at = NOW()
WHERE business_name = 'Sri Jenukal Steel & Hardware'
   OR business_name = 'Sri Jenukal Steel and Hardware'
   OR business_name = 'Sri Jenukal Steel';

UPDATE public.stock_locations
SET
  name = 'Central Steel Yard A',
  description = 'Primary heavy steel storage and loading bay'
WHERE code = 'LAG-YARD-A'
  AND name = 'Laggere Central Yard';

UPDATE public.stock_locations
SET
  name = 'Covered Shed B',
  description = 'Covered storage for bright rods, cold-rolled sheets, and fasteners'
WHERE code = 'LAG-SHED-B'
  AND name = 'Laggere Covered Shed B';

UPDATE public.stock_locations
SET
  name = 'Regional Warehouse C',
  description = 'Regional satellite warehouse for secondary stock and quick dispatch'
WHERE code = 'PEE-WH-C'
  AND name = 'Peenya Regional Warehouse C';

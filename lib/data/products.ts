export interface ProductCategory {
  id: string;
  slug: string;
  name: string;
  shortDescription: string;
  detailedDescription: string;
  image: string;
  fallbackImage: string;
  featured: boolean;
  commonGrades: string[];
  applications: string[];
}

export interface ProductItem {
  id: string;
  slug: string;
  name: string;
  category: string;
  categorySlug: string;
  image: string;
  fallbackImage: string;
  shortDescription: string;
  description: string;
  size: string;
  grade: string;
  availableUnits: string; // e.g. "Piece (6m / 12m)", "Tonne", "Kg"
  weightEst?: string;
  standardLength?: string;
  isDemonstration: boolean;
  applications: string[];
  specifications: Record<string, string>;
}

export const PRODUCT_CATEGORIES: ProductCategory[] = [
  {
    id: "cr-hr-pipes",
    slug: "cr-hr-pipes",
    name: "CR / HR Pipes",
    shortDescription: "High-integrity cold-rolled and hot-rolled hollow sections for structural and conduit applications.",
    detailedDescription:
      "Precision-formed Cold Rolled (CR) and Hot Rolled (HR) circular, square, and rectangular hollow sections engineered for fabrication, structural frameworks, scaffolding, and mechanical piping.",
    image: "/images/products/pipes.jpg",
    fallbackImage: "/images/products/pipes.jpg",
    featured: true,
    commonGrades: ["IS 1239 Part 1", "IS 4923", "Fe 330 / Fe 410"],
    applications: ["Structural Frameworks", "Gates & Railings", "Furniture & Scaffolding", "Industrial Piping"],
  },
  {
    id: "ms-angles",
    slug: "ms-angles",
    name: "MS Angles",
    shortDescription: "Heavy-duty mild steel L-shaped angle sections for structural rigidity and frame fabrication.",
    detailedDescription:
      "Structural mild steel angles manufactured to national standards, providing superior load-bearing capacity for construction, telecommunication towers, trusses, and general engineering.",
    image: "/images/products/angles.jpg",
    fallbackImage: "/images/products/angles.jpg",
    featured: true,
    commonGrades: ["IS 2062 E250A / E250BR", "Fe 410"],
    applications: ["Industrial Sheds", "Power Transmission Towers", "Bridges & Trusses", "Equipment Base Frames"],
  },
  {
    id: "steel-channels",
    slug: "steel-channels",
    name: "Steel Channels",
    shortDescription: "Standard C & U cross-section channels for structural beams, purlins, and vehicle bodies.",
    detailedDescription:
      "Heavy commercial steel channels offering immense bending strength. Ideal for framing rafters, floor joists, vehicle chassis, and machinery supports.",
    image: "/images/products/channels.jpg",
    fallbackImage: "/images/products/channels.jpg",
    featured: true,
    commonGrades: ["IS 2062 Grade A", "IS 808 (ISMC)"],
    applications: ["Factory Purlins", "Column Framing", "Heavy Truck Chassis", "Conveyor Belt Supports"],
  },
  {
    id: "square-rods",
    slug: "square-rods",
    name: "Square Rods",
    shortDescription: "Solid square profile mild steel bars for ornamental fabrication, shafts, and security grilles.",
    detailedDescription:
      "Uniform solid square bars manufactured with tight dimensional tolerances for security grills, structural ties, machine components, and gates.",
    image: "/images/products/square-rods.jpg",
    fallbackImage: "/images/products/square-rods.jpg",
    featured: true,
    commonGrades: ["IS 2062", "Mild Steel Commercial"],
    applications: ["Window Grills & Balustrades", "Gate Infill", "Keyways & Machine Spindles", "General Forging"],
  },
  {
    id: "flats",
    slug: "flats",
    name: "Flats (MS Flat Bars)",
    shortDescription: "Versatile rectangular cross-section flat bars for brackets, baseplates, and base framing.",
    detailedDescription:
      "Wide range of hot rolled mild steel flat bars offering great machinability and weldability for architectural, industrial, and agricultural implement fabrication.",
    image: "/images/products/flats.jpg",
    fallbackImage: "/images/products/flats.jpg",
    featured: true,
    commonGrades: ["IS 2062 E250", "Commercial Mild Steel"],
    applications: ["Base Plates & Bracing", "Agricultural Implements", "Automotive Springs", "Fabrication Brackets"],
  },
  {
    id: "hexagon-rods",
    slug: "hexagon-rods",
    name: "Hexagon Rods",
    shortDescription: "Precision-drawn hexagonal steel bars for fastener turning, bolts, nuts, and hydraulic fittings.",
    detailedDescription:
      "Hexagonal cold-finished mild and alloy steel bars designed for CNC turning, bolt head fabrication, hydraulic plugs, and precision machinery tooling.",
    image: "/images/products/hex-rods.jpg",
    fallbackImage: "/images/products/hex-rods.jpg",
    featured: false,
    commonGrades: ["EN 1A (Non-Leaded / Leaded)", "IS 2062", "EN 8"],
    applications: ["Industrial Fasteners", "Hydraulic Manifold Fittings", "Automotive Turning Parts", "Machine Bolts"],
  },
  {
    id: "round-bars",
    slug: "round-bars",
    name: "Round Bars",
    shortDescription: "Solid circular bars for lathe turning, shafts, anchor bolts, and reinforcement applications.",
    detailedDescription:
      "Smooth finished hot rolled and bright round steel rods suitable for machining, threading, pump shafts, foundation anchor bolts, and industrial rollers.",
    image: "/images/products/round-bars.jpg",
    fallbackImage: "/images/products/round-bars.jpg",
    featured: true,
    commonGrades: ["IS 2062 Grade A/B", "EN 8 / AISI 1045", "Bright Bar Quality"],
    applications: ["Foundation Anchor Bolts", "Motor Shafts", "Turnbuckles & Ties", "Precision Machining"],
  },
  {
    id: "window-sections",
    slug: "window-sections",
    name: "Window Sections",
    shortDescription: "Pre-profiled steel sections (F4B, F7D, T-sections) for windows, ventilators, and casement doors.",
    detailedDescription:
      "Custom rolled steel window and door profiles ensuring weatherproof sealing, structural stability, and security for residential and industrial architectural glazing.",
    image: "/images/products/window-sections.png",
    fallbackImage: "/images/products/window-sections.png",
    featured: false,
    commonGrades: ["IS 1038 / IS 2062"],
    applications: ["Industrial Factory Glazing", "Residential Steel Casements", "Ventilator Grills", "Partition Frames"],
  },
  {
    id: "hr-cr-sheets",
    slug: "hr-cr-sheets",
    name: "HR / CR Sheets",
    shortDescription: "High-quality Hot Rolled and Cold Rolled flat sheets and coils for stamping, panels, and ducting.",
    detailedDescription:
      "Flat rolled steel sheets offering smooth finish, tight thickness tolerance, and exceptional formability for electrical enclosures, automobile panels, and storage bins.",
    image: "/images/products/hr-cr-sheets.jpg",
    fallbackImage: "/images/products/hr-cr-sheets.jpg",
    featured: true,
    commonGrades: ["CRCA IS 513", "HR IS 2062 / IS 1079"],
    applications: ["Control Panels & Enclosures", "Air Ducting Systems", "Storage Racks & Furniture", "Automotive Pressed Parts"],
  },
  {
    id: "gp-sheets",
    slug: "gp-sheets",
    name: "GP Sheets (Galvanized Plain)",
    shortDescription: "Zinc-coated corrosion resistant steel sheets for roofing, cladding, and HVAC ducting.",
    detailedDescription:
      "Hot-dip galvanized plain sheets providing long-lasting corrosion defense in humid and industrial environments. Highly ductile for crimping, fold forming, and seam jointing.",
    image: "/images/products/gp-sheets.jpg",
    fallbackImage: "/images/products/gp-sheets.jpg",
    featured: true,
    commonGrades: ["IS 277 (120 GSM / 275 GSM)"],
    applications: ["HVAC Ductwork", "Industrial Roofing & Cladding", "Grain Storage Silos", "Solar Structure Paneling"],
  },
];

export const PRODUCTS_CATALOG: ProductItem[] = [
  {
    id: "prod-cr-pipe-sq-50",
    slug: "cr-square-hollow-pipe-50x50",
    name: "CR Square Hollow Section 50x50mm",
    category: "CR / HR Pipes",
    categorySlug: "cr-hr-pipes",
    image: "/images/products/pipes.jpg",
    fallbackImage: "/images/products/pipes.jpg",
    shortDescription: "Precision cold-rolled square steel tube for clean architectural fabrication and frame assembly.",
    description:
      "Cold-rolled welded structural hollow section with a smooth surface finish. Ideal for powder coating, decorative gates, partitions, and light industrial racking.",
    size: "50mm x 50mm (Wall Thickness: 1.6mm - 3.2mm)",
    grade: "IS 4923 / Fe 330",
    availableUnits: "Per Piece (6m) / Bundle / Metric Tonne",
    weightEst: "~2.42 kg/m (at 2.0mm thickness)",
    standardLength: "6.0 Meters Standard",
    isDemonstration: true,
    applications: ["Industrial Racks", "Gate Framing", "Exhibition Stalls", "Mezzanine Handrails"],
    specifications: {
      "Outer Dimension": "50mm x 50mm",
      "Standard Thickness": "1.6mm, 2.0mm, 2.5mm, 3.2mm",
      "Yield Strength": "Min 310 MPa",
      "Tensile Strength": "Min 410 MPa",
      "Finish Type": "Mill Finish / Oil Coated",
    },
  },
  {
    id: "prod-ms-angle-50x50x6",
    slug: "ms-equal-angle-50x50x6",
    name: "MS Equal Angle 50x50x6mm",
    category: "MS Angles",
    categorySlug: "ms-angles",
    image: "/images/products/angles.jpg",
    fallbackImage: "/images/products/angles.jpg",
    shortDescription: "Hot rolled equal leg structural steel angle for heavy-duty trusses and base structures.",
    description:
      "Standard hot-rolled mild steel equal angle providing high torsional resistance and reliable weldability for primary structural engineering frameworks.",
    size: "50mm x 50mm x 6mm",
    grade: "IS 2062 E250 (Fe 410W)",
    availableUnits: "Per 6m / 12m Length / Tonne",
    weightEst: "4.50 kg/m",
    standardLength: "6m / 12m Standard",
    isDemonstration: true,
    applications: ["Warehouse Shed Trusses", "Transmission Towers", "Base Foundations", "Heavy Equipment Stands"],
    specifications: {
      Legs: "50mm x 50mm Equal",
      Thickness: "6.0 mm",
      "Sectional Weight": "4.5 kg/m",
      Standard: "IS 808 / IS 2062",
      Elongation: "Min 23%",
    },
  },
  {
    id: "prod-ismc-100-channel",
    slug: "steel-channel-ismc-100",
    name: "Structural Steel Channel ISMC 100",
    category: "Steel Channels",
    categorySlug: "steel-channels",
    image: "/images/products/channels.jpg",
    fallbackImage: "/images/products/channels.jpg",
    shortDescription: "Standard hot-rolled C-channel beam designed for structural purlins and vehicle framework.",
    description:
      "Hot-rolled structural steel channel conforming to ISMC 100 specifications. Offers exceptional longitudinal bending strength for commercial and industrial construction.",
    size: "100mm Web x 50mm Flange x 5mm Web Thickness",
    grade: "IS 2062 Grade E250A",
    availableUnits: "Per Piece (6m / 12m) / Metric Tonne",
    weightEst: "9.56 kg/m",
    standardLength: "6m & 11.5m - 12m",
    isDemonstration: true,
    applications: ["Industrial Purlins", "Civil Construction Beams", "Commercial Vehicle Bodies", "Conveyor Supports"],
    specifications: {
      "Web Depth": "100 mm",
      "Flange Width": "50 mm",
      "Web Thickness": "5.0 mm",
      "Flange Thickness": "7.5 mm",
      "Unit Weight": "9.56 kg/m",
    },
  },
  {
    id: "prod-ms-square-rod-16",
    slug: "ms-solid-square-rod-16mm",
    name: "MS Solid Square Rod 16x16mm",
    category: "Square Rods",
    categorySlug: "square-rods",
    image: "/images/products/square-rods.jpg",
    fallbackImage: "/images/products/square-rods.jpg",
    shortDescription: "Solid forged square steel bar for security window grills, main gates, and machine shafts.",
    description:
      "Solid mild steel square bar with sharp, clean corners and uniform density. Readily machinable, bendable, and weldable for fabrication and architectural works.",
    size: "16mm x 16mm Solid",
    grade: "IS 2062 Commercial Grade",
    availableUnits: "Per 6m Piece / Bundle / Metric Tonne",
    weightEst: "2.01 kg/m",
    standardLength: "6.0 Meters",
    isDemonstration: true,
    applications: ["Compound Wall Railings", "Security Window Grills", "Heavy-Duty Hinge Pins", "Agricultural Equipment"],
    specifications: {
      Dimension: "16.0mm x 16.0mm",
      Profile: "Solid Square Bar",
      Weldability: "Excellent (SMAW/MIG)",
      "Standard Tolerances": "+/- 0.4mm",
    },
  },
  {
    id: "prod-ms-flat-50x8",
    slug: "ms-flat-bar-50x8mm",
    name: "Mild Steel Flat Bar 50x8mm",
    category: "Flats",
    categorySlug: "flats",
    image: "/images/products/flats.jpg",
    fallbackImage: "/images/products/flats.jpg",
    shortDescription: "Heavy-duty MS flat strip for structural base plates, brackets, and machine clamps.",
    description:
      "Hot rolled mild steel flat bar offering consistent thickness and flat surface profile. Widely utilized in civil fabrication, grounding flats, and general engineering fixtures.",
    size: "50mm Width x 8mm Thickness",
    grade: "IS 2062 E250",
    availableUnits: "Per Piece (6m) / Tonne",
    weightEst: "3.14 kg/m",
    standardLength: "6.0 Meters",
    isDemonstration: true,
    applications: ["Earth Grounding Strips", "Column Base Plates", "Heavy Fabrication Flanges", "Truck Trailer Beds"],
    specifications: {
      Width: "50 mm",
      Thickness: "8.0 mm",
      "Cross-Section Area": "400 sq mm",
      "Unit Weight": "3.14 kg/m",
    },
  },
  {
    id: "prod-round-bar-25",
    slug: "ms-bright-round-bar-25mm",
    name: "MS Bright Round Bar 25mm",
    category: "Round Bars",
    categorySlug: "round-bars",
    image: "/images/products/round-bars.jpg",
    fallbackImage: "/images/products/round-bars.jpg",
    shortDescription: "Smooth ground solid round bar for lathe machining, stud bolts, and pin fabrication.",
    description:
      "High precision cold drawn bright round steel bar with tight diameter tolerances and polished surface finish. Designed for smooth lathe machining, shaft turning, and precision fasteners.",
    size: "25mm Diameter Solid",
    grade: "EN 1A / EN 8 / IS 2062",
    availableUnits: "Per 3m / 6m Bar / Kilogram",
    weightEst: "3.85 kg/m",
    standardLength: "3m - 6m",
    isDemonstration: true,
    applications: ["Motor Shafts", "Foundation Anchor Bolts", "Hydraulic Cylinder Rods", "Roller Conveyors"],
    specifications: {
      Diameter: "25.0 mm",
      Tolerance: "h9 / h11",
      Surface: "Bright Cold-Drawn",
      Machinability: "High Rating",
    },
  },
  {
    id: "prod-hex-rod-19",
    slug: "bright-hexagonal-rod-19mm",
    name: "Bright Hexagonal Rod 19mm A/F",
    category: "Hexagon Rods",
    categorySlug: "hexagon-rods",
    image: "/images/products/hex-rods.jpg",
    fallbackImage: "/images/products/hex-rods.jpg",
    shortDescription: "Precision cold drawn hexagonal steel bar for turning nuts, bolt heads, and pipe adapters.",
    description:
      "Drawn hexagonal steel rod with uniform across-flat (A/F) dimensions. Optimized for rapid CNC screw machining and custom fastener manufacturing.",
    size: "19mm Across Flats (A/F)",
    grade: "EN 1A (Free-Cutting)",
    availableUnits: "Per Meter / Kilogram / Tonne",
    weightEst: "2.45 kg/m",
    standardLength: "3.0 to 4.5 Meters",
    isDemonstration: true,
    applications: ["Hex Bolt Heads & Nuts", "Hydraulic Pipe Nipples", "Pressure Gauge Fittings", "Machined Sockets"],
    specifications: {
      "Across Flats": "19.0 mm",
      Grade: "Free Cutting Steel EN 1A",
      "Process Method": "Cold Drawn Bright",
    },
  },
  {
    id: "prod-window-sec-f7d",
    slug: "steel-window-section-f7d",
    name: "Steel Window Section F7D Profile",
    category: "Window Sections",
    categorySlug: "window-sections",
    image: "/images/products/window-sections.png",
    fallbackImage: "/images/products/window-sections.png",
    shortDescription: "Standard profile section for exterior glazed steel casement windows and ventilator shutters.",
    description:
      "Cold-roll formed specialized steel window section profile offering interlocking rebate for weather sealing, glass bead retention, and robust burglar resistance.",
    size: "Standard F7D Profile (1.2mm - 1.6mm Gauge)",
    grade: "IS 1038 Spec",
    availableUnits: "Per 6m Length / Bundle",
    weightEst: "1.25 kg/m",
    standardLength: "6.0 Meters",
    isDemonstration: true,
    applications: ["Ventilators", "Factory Glazing Frames", "Residential Steel Casements", "Office Partitions"],
    specifications: {
      Section: "F7D Type",
      Material: "Low Carbon Cold Rolled Steel",
      Profile: "Rebated Window Sash",
    },
  },
  {
    id: "prod-hr-sheet-3mm",
    slug: "hot-rolled-steel-sheet-3mm",
    name: "Hot Rolled Steel Sheet 3.0mm",
    category: "HR / CR Sheets",
    categorySlug: "hr-cr-sheets",
    image: "/images/products/hr-cr-sheets.jpg",
    fallbackImage: "/images/products/hr-cr-sheets.jpg",
    shortDescription: "Heavy commercial hot rolled steel plate for laser cutting, baseplates, and chassis panels.",
    description:
      "Premium hot-rolled structural steel plate with uniform surface quality. Excellent for laser and plasma profile cutting, heavy pressing, and machine bed manufacture.",
    size: "1250mm x 2500mm x 3.0mm Thickness",
    grade: "IS 2062 Grade E250",
    availableUnits: "Per Sheet / Metric Tonne",
    weightEst: "~73.5 kg per standard sheet (1.25m x 2.5m)",
    standardLength: "1250mm x 2500mm / Cut to size",
    isDemonstration: true,
    applications: ["Laser Cutting Profiles", "Storage Tank Shells", "Machine Bases", "Industrial Flooring"],
    specifications: {
      Thickness: "3.0 mm (+/- 0.15mm)",
      "Standard Sheet Size": "1250mm x 2500mm / 1500mm x 6000mm",
      "Steel Grade": "IS 2062 E250BR",
      Formability: "Suitable for 90-degree cold bending",
    },
  },
  {
    id: "prod-gp-sheet-08",
    slug: "galvanized-plain-gp-sheet-08mm",
    name: "Galvanized Plain (GP) Sheet 0.8mm (120 GSM)",
    category: "GP Sheets",
    categorySlug: "gp-sheets",
    image: "/images/products/gp-sheets.jpg",
    fallbackImage: "/images/products/gp-sheets.jpg",
    shortDescription: "Corrosion-resistant zinc-coated steel sheet for air ducts, roofing, and weather panels.",
    description:
      "Zero-spangle or regular spangle hot-dip galvanized steel sheet with 120 GSM protective zinc coating. Superior anti-rust longevity for air ducting, coolers, and outdoor housings.",
    size: "1220mm x 2440mm (4x8 ft) x 0.80mm Thickness",
    grade: "IS 277 / ASTM A653",
    availableUnits: "Per Sheet / Bundle / Metric Tonne",
    weightEst: "~19.2 kg per sheet",
    standardLength: "4ft x 8ft / Coils Available",
    isDemonstration: true,
    applications: ["HVAC Air Ducts", "Electrical Panel Cabinets", "Acoustic Enclosures", "Poultry Equipment"],
    specifications: {
      Thickness: "0.80 mm",
      "Zinc Coating": "120 GSM (Standard) / 275 GSM (Heavy)",
      Finish: "Chromated / Oiled Anti-Fingerprint",
      Lockseam: "Grade 0 Lockseam Quality",
    },
  },
];

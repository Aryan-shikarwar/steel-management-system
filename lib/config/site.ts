/**
 * Centralized site configuration for Sri Jenukal Steel & Hardware.
 * Keep all contact information, working hours, and location data in one place.
 * 
 * IMPORTANT:
 * Business contact information, exact coordinates, and registration credentials below
 * are configurable placeholders pending client verification and official onboarding.
 */

export const siteConfig = {
  name: "Sri Jenukal Steel & Hardware",
  shortName: "Sri Jenukal",
  tagline: "Steel That Builds Stronger Foundations.",
  description:
    "Your trusted destination for quality steel products, structural sections, pipes, sheets, and industrial hardware solutions in Laggere, Bengaluru.",
  url: "https://srijenukalsteel.com", // Configurable domain placeholder

  contact: {
    // Business locality in Laggere, Bengaluru
    address: {
      line1: "Near Outer Ring Road, Laggere",
      city: "Bengaluru",
      state: "Karnataka",
      postalCode: "560058",
      country: "India",
      display: "Laggere, Outer Ring Road, Bengaluru, Karnataka 560058",
      isVerified: false,
      verificationNote: "Locality reference — exact street number and building landmark to be confirmed by client",
    },
    // Configurable contact numbers
    phone: {
      primary: "+91 98450 00000",
      display: "+91 98450 00000",
      link: "tel:+919845000000",
      isVerified: false,
      note: "Client placeholder number — will connect to verified sales line upon handover",
    },
    whatsapp: {
      number: "919845000000", // E.164 format without '+'
      display: "+91 98450 00000",
      link: "https://wa.me/919845000000",
      isVerified: false,
      note: "WhatsApp order desk placeholder",
    },
    email: {
      primary: "info@srijenukalsteel.com",
      sales: "sales@srijenukalsteel.com",
      isVerified: false,
    },
    timings: {
      weekdays: "Monday – Saturday: 8:30 AM – 8:00 PM (Configurable)",
      sunday: "Sunday: 9:00 AM – 1:30 PM (Configurable)",
      isVerified: false,
      note: "Operating schedule placeholder — pending client schedule confirmation",
    },
    // Standard Google Maps search embed for Laggere, Bengaluru
    googleMaps: {
      destinationQuery: "Laggere, Bengaluru, Karnataka, India",
      embedUrl: "https://maps.google.com/maps?q=Laggere,+Bengaluru,+Karnataka,+India&t=&z=14&ie=UTF8&iwloc=&output=embed",
      isVerifiedLocality: true,
      isExactPinVerified: false,
      disclaimer: "Map displays Laggere commercial zone. Exact shop coordinate pin will be configured upon physical yard verification.",
    },
  },

  businessDetails: {
    natureOfBusiness: "Retailer, Wholesaler & Project Supplier of Iron, Steel & Hardware Materials",
    location: "Laggere, Outer Ring Road, Bengaluru, Karnataka",
    phaseNotice: "Phase 1.1 Design Refinement — Frontend and design foundation. ERP and database persistence scheduled for Phase 2.",
  },

  navigation: [
    { title: "Home", href: "/" },
    { title: "About Us", href: "/about" },
    { title: "Products", href: "/products" },
    { title: "Services", href: "/services" },
    { title: "Contact", href: "/contact" },
  ],

  erpNavigation: [
    { title: "Overview", href: "/admin", icon: "LayoutDashboard" },
    { title: "Inventory", href: "/admin/inventory", icon: "Package" },
    { title: "Quotations", href: "/admin/quotations", icon: "FileText" },
    { title: "Customers", href: "/admin/customers", icon: "Users" },
    { title: "Orders & Billing", href: "/admin/orders", icon: "Receipt" },
    { title: "Suppliers", href: "/admin/suppliers", icon: "Truck" },
    { title: "Settings", href: "/admin/settings", icon: "Settings" },
  ],
};

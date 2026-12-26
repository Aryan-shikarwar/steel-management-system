/**
 * Centralized site configuration for SteelCore ERP.
 * Software platform for steel distribution, inventory ledger control, procurement, and operations.
 * Contact details below are configurable template placeholders, not live SteelCore warehouse operations.
 */

export const siteConfig = {
  name: "SteelCore ERP",
  shortName: "SteelCore",
  initials: "SC",
  tagline: "Control Every Tonne. Connect Every Operation.",
  description:
    "Steel distribution ERP software for multi-warehouse inventory ledgers, Goods Receipt Notes, theoretical weight calculations, quotations, GST billing, and dispatch tracking.",
  url: process.env.NEXT_PUBLIC_SITE_URL || "https://steelcore-erp-two.vercel.app",

  contact: {
    address: {
      line1: "Template Yard Address (Configurable)",
      city: "Configurable City",
      state: "State / Region",
      postalCode: "400001",
      country: "India",
      display: "Configurable in Admin Settings (template placeholder)",
      isVerified: false,
      verificationNote: "Placeholder template — operators configure their own depot address in Admin Settings.",
    },
    phone: {
      primary: "+91 90000 00000",
      display: "+91 90000 00000 (template)",
      link: "tel:+919000000000",
      isVerified: false,
      note: "Placeholder telephone template — replace before production handover.",
    },
    whatsapp: {
      number: "919000000000", // E.164 format without '+'
      display: "+91 90000 00000",
      link: "https://wa.me/919000000000",
      isVerified: false,
      note: "Placeholder WhatsApp Business number template.",
    },
    email: {
      primary: "info@steelcore-erp.com",
      sales: "sales@steelcore-erp.com",
      isVerified: false,
    },
    timings: {
      weekdays: "Template schedule: Mon–Sat, 8:30 AM – 8:00 PM",
      sunday: "Template schedule: Sun, 9:00 AM – 1:30 PM",
      isVerified: false,
      note: "Configurable operating hours template.",
    },
    googleMaps: {
      destinationQuery: "Industrial Estate, Steel Market",
      embedUrl: "https://maps.google.com/maps?q=Industrial+Area,+Steel+Market&t=&z=13&ie=UTF8&iwloc=&output=embed",
      isVerifiedLocality: false,
      isExactPinVerified: false,
      disclaimer: "Generic industrial area map preview. Set your actual depot coordinates in Admin Settings.",
    },
  },

  businessDetails: {
    natureOfBusiness: "Steel Distribution & Operations Management Software",
    location: "Software Platform — Configurable Per Deployment",
    phaseNotice: "SteelCore ERP — Demonstrable software platform. Not an operating steel warehouse.",
  },

  navigation: [
    { title: "Overview", href: "/" },
    { title: "Catalogue", href: "/products" },
    { title: "Calculator", href: "/calculator" },
    { title: "BOQ Enquiry", href: "/boq" },
    { title: "Workflows", href: "/services" },
    { title: "Contact", href: "/contact" },
  ],

  erpNavigation: [
    { title: "Overview", href: "/admin", icon: "LayoutDashboard" },
    { title: "Inventory", href: "/admin/inventory", icon: "Package" },
    { title: "Quotations", href: "/admin/quotations", icon: "FileText" },
    { title: "Customers", href: "/admin/customers", icon: "Users" },
    { title: "Billing & Payments", href: "/admin/billing", icon: "Receipt" },
    { title: "Suppliers", href: "/admin/suppliers", icon: "Truck" },
    { title: "Settings", href: "/admin/settings", icon: "Settings" },
  ],
};

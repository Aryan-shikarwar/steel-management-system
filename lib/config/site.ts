/**
 * Centralized site configuration for ForgeFlow ERP.
 * Configurable template designed for steel suppliers, stockholders, and trading enterprises.
 */

export const siteConfig = {
  name: "ForgeFlow ERP",
  shortName: "ForgeFlow",
  initials: "FF",
  tagline: "Powering Every Link in the Steel Supply Chain.",
  description:
    "End-to-end steel trading, structural inventory management, multi-warehouse dispatch, and GST billing platform for steel distributors and hardware suppliers.",
  url: "https://forgeflow-erp.example.com",

  contact: {
    address: {
      line1: "Plot 14, Industrial Estate, Sector 4",
      city: "Metro Industrial Hub",
      state: "State / Region",
      postalCode: "400001",
      country: "India",
      display: "Plot 14, Industrial Estate, Sector 4, Metro Logistics Zone 400001",
      isVerified: false,
      verificationNote: "Configurable enterprise yard address template — customizable per business in Admin Settings",
    },
    phone: {
      primary: "+91 90000 00000",
      display: "+91 90000 00000",
      link: "tel:+919000000000",
      isVerified: false,
      note: "Configurable sales hotline template",
    },
    whatsapp: {
      number: "919000000000", // E.164 format without '+'
      display: "+91 90000 00000",
      link: "https://wa.me/919000000000",
      isVerified: false,
      note: "Configurable WhatsApp Business order desk",
    },
    email: {
      primary: "info@steelcore-erp.com",
      sales: "sales@steelcore-erp.com",
      isVerified: false,
    },
    timings: {
      weekdays: "Monday – Saturday: 8:30 AM – 8:00 PM",
      sunday: "Sunday: 9:00 AM – 1:30 PM",
      isVerified: false,
      note: "Standard commercial depot schedule",
    },
    googleMaps: {
      destinationQuery: "Industrial Estate, Steel Market",
      embedUrl: "https://maps.google.com/maps?q=Industrial+Area,+Steel+Market&t=&z=13&ie=UTF8&iwloc=&output=embed",
      isVerifiedLocality: true,
      isExactPinVerified: false,
      disclaimer: "Displays default industrial zone map. Update your exact depot coordinates in Admin Settings.",
    },
  },

  businessDetails: {
    natureOfBusiness: "Retailer, Wholesaler & Project Supplier of Structural Steel & Industrial Hardware",
    location: "Industrial Estate, Sector 4",
    phaseNotice: "ForgeFlow ERP — Steel Distribution & Operations Platform.",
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
    { title: "Orders & Billing", href: "/admin/billing", icon: "Receipt" },
    { title: "Suppliers", href: "/admin/suppliers", icon: "Truck" },
    { title: "Settings", href: "/admin/settings", icon: "Settings" },
  ],
};

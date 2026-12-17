import type { Metadata } from "next";
import "./globals.css";
import { siteConfig } from "@/lib/config/site";
import { PublicShell } from "@/components/layout/public-shell";

export const metadata: Metadata = {
  title: {
    default: `${siteConfig.name} | Steel Management & Inventory ERP`,
    template: `%s | ${siteConfig.name}`,
  },
  description: siteConfig.description,
  keywords: [
    "Steel Management ERP",
    "Structural Steel Inventory",
    "MS Angles Supply",
    "Steel Channels ISMC",
    "CR HR Pipes Distributor",
    "GP Sheets Supplier",
    "Industrial Hardware ERP",
    "Mild Steel Flat Bars",
    "Hexagon Rods Bright Bars",
    "Multi-Warehouse Steel Billing",
  ],
  authors: [{ name: "SteelCore Industrial Systems" }],
  openGraph: {
    title: siteConfig.name,
    description: siteConfig.description,
    url: siteConfig.url,
    siteName: siteConfig.name,
    locale: "en_IN",
    type: "website",
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="scroll-smooth">
      <body className="min-h-screen flex flex-col font-sans bg-white text-steel-navy">
        <PublicShell>{children}</PublicShell>
      </body>
    </html>
  );
}

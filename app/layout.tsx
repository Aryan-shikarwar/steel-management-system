import type { Metadata } from "next";
import "./globals.css";
import { siteConfig } from "@/lib/config/site";
import { PublicShell } from "@/components/layout/public-shell";

export const metadata: Metadata = {
  title: {
    default: `${siteConfig.name} | Steel & Hardware Supplies Bengaluru`,
    template: `%s | ${siteConfig.name}`,
  },
  description: siteConfig.description,
  keywords: [
    "Sri Jenukal Steel and Hardware",
    "Steel supplier Laggere Bengaluru",
    "MS Angles Bangalore",
    "Steel Channels ISMC",
    "CR HR Pipes Bengaluru",
    "GP Sheets Bangalore",
    "Industrial Hardware Laggere",
    "Mild Steel Flat Bars",
    "Hexagon Rods Bright Bars",
    "Wholesale Steel Karnataka",
  ],
  authors: [{ name: "Sri Jenukal Steel & Hardware" }],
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

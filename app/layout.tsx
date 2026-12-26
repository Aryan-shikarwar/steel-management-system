import type { Metadata, Viewport } from "next";
import { JetBrains_Mono, Newsreader, Work_Sans } from "next/font/google";
import { siteConfig } from "@/lib/config/site";
import { PublicShell } from "@/components/layout/public-shell";
import "./globals.css";

const newsreader = Newsreader({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  style: ["normal", "italic"],
  display: "swap",
  variable: "--font-newsreader",
  adjustFontFallback: true,
});

const workSans = Work_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
  variable: "--font-work-sans",
  adjustFontFallback: true,
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  weight: ["400", "500"],
  display: "swap",
  variable: "--font-jetbrains-mono",
  adjustFontFallback: true,
});

const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://steelcore-erp-two.vercel.app";

export const metadata: Metadata = {
  metadataBase: new URL(baseUrl),
  title: {
    default: `${siteConfig.name} | Structural Steel Distribution & Operations ERP`,
    template: `%s | ${siteConfig.shortName}`,
  },
  description: siteConfig.description,
  alternates: {
    canonical: "/",
  },
  keywords: [
    "SteelCore ERP",
    "Steel Management ERP",
    "Structural Steel Inventory",
    "Steel Weight Calculator",
    "BOQ Enquiry",
    "MS Angles Supply",
    "Steel Channels ISMC",
    "CR HR Pipes Distributor",
    "Multi-Warehouse Steel Billing",
  ],
  authors: [{ name: siteConfig.name }],
  openGraph: {
    type: "website",
    locale: "en_IN",
    url: baseUrl,
    title: siteConfig.name,
    description: siteConfig.description,
    siteName: siteConfig.name,
  },
  twitter: {
    card: "summary_large_image",
    title: siteConfig.name,
    description: siteConfig.description,
  },
};

export const viewport: Viewport = {
  themeColor: "#14213D",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${newsreader.variable} ${workSans.variable} ${jetbrainsMono.variable}`}
    >
      <body className="min-h-screen flex flex-col font-sans bg-mist text-ink antialiased selection:bg-steel selection:text-white">
        <a href="#main-content" className="skip-link">
          Skip to main content
        </a>
        <PublicShell>{children}</PublicShell>
      </body>
    </html>
  );
}

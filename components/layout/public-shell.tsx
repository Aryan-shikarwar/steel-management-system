"use client";

import { usePathname } from "next/navigation";
import { TopBar } from "./top-bar";
import { Navbar } from "./navbar";
import { Footer } from "./footer";
import { WhatsAppFloat } from "./whatsapp-float";

export function PublicShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const isAdminRoute = pathname?.startsWith("/admin");

  if (isAdminRoute) {
    return <>{children}</>;
  }

  return (
    <>
      <TopBar />
      <Navbar />
      <main className="flex-1">{children}</main>
      <Footer />
      <WhatsAppFloat />
    </>
  );
}


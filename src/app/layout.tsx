import "allo-font";
import type { Metadata, Viewport } from "next";
import type { CSSProperties } from "react";
import { NuqsAdapter } from "nuqs/adapters/next/app";
import { Toaster } from "@/components/ui/sonner";
import { ACTIVE_STORE } from "@/config/active-store";
import "./globals.css";

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  interactiveWidget: "resizes-content",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#FFFFFF" },
    { media: "(prefers-color-scheme: dark)", color: "#1D1D1F" },
  ],
};

export const metadata: Metadata = {
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000",
  ),
  title: "SpecEngine — Deterministic PC Quote Engine",
  description:
    "Enter a peso budget to compare three compatible PC builds from in-stock Cash and SRP parts, then send a shareable quote card to Messenger.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  const storeTheme = {
    "--primary": ACTIVE_STORE.theme.primaryHex,
  } as CSSProperties;

  return (
    <html lang="en" style={storeTheme} className="h-full antialiased">
      <body className="min-h-dvh flex flex-col bg-background text-foreground font-sans">
        <NuqsAdapter>{children}</NuqsAdapter>
        <Toaster position="top-center" />
      </body>
    </html>
  );
}

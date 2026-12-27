import "allo-font";
import type { Metadata, Viewport } from "next";
import type { CSSProperties } from "react";
import { NuqsAdapter } from "nuqs/adapters/next/app";
import { Toaster } from "@/components/ui/sonner";
import { ACTIVE_STORE } from "@/config/active-store";
import { IS_PREVIEW_DEPLOYMENT, SITE_URL } from "@/lib/site-url";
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

const DEFAULT_TITLE = "SpecEngine | Deterministic PC Quote Engine";
const DEFAULT_DESCRIPTION =
  "Enter a peso budget to compare three compatible PC builds from in-stock Cash and SRP parts, then send a quote card to Messenger.";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  applicationName: "SpecEngine",
  title: {
    default: DEFAULT_TITLE,
    template: "%s | SpecEngine",
  },
  description: DEFAULT_DESCRIPTION,
  authors: [{ name: "Kenneth Bulaga", url: "https://github.com/kennethbulaga" }],
  creator: "Kenneth Bulaga",
  openGraph: {
    type: "website",
    locale: "en_PH",
    siteName: "SpecEngine",
    url: SITE_URL,
    title: DEFAULT_TITLE,
    description: DEFAULT_DESCRIPTION,
  },
  twitter: {
    card: "summary_large_image",
    title: DEFAULT_TITLE,
    description: DEFAULT_DESCRIPTION,
  },
  robots: IS_PREVIEW_DEPLOYMENT
    ? { index: false, follow: false }
    : {
        index: true,
        follow: true,
        googleBot: {
          index: true,
          follow: true,
          "max-image-preview": "large",
          "max-snippet": -1,
        },
      },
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

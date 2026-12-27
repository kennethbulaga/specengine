import type { Metadata } from "next";
import { PricelistClient } from "@/features/pricelist/pricelist-client";
import { BranchTrustStrip } from "@/features/storefront/branch-trust-strip";
import { StoreHeader } from "@/features/storefront/store-header";

export const metadata: Metadata = {
  title: "Pricelist",
  description:
    "Search in-stock PC parts with Cash and SRP prices or upload your own shop spreadsheet in Excel, CSV, or JSON format.",
  alternates: {
    canonical: "/pricelist",
  },
  openGraph: {
    title: "Pricelist | SpecEngine",
    description:
      "Search in-stock PC parts with Cash and SRP prices or upload your own shop spreadsheet in Excel, CSV, or JSON format.",
    url: "/pricelist",
  },
};

export default function PricelistPage() {
  return (
    <div className="flex min-h-dvh flex-col">
      <StoreHeader />
      <PricelistClient />
      <BranchTrustStrip />
    </div>
  );
}

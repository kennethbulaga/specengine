import type { Metadata } from "next";
import { ACTIVE_STORE } from "@/config/active-store";
import { PricelistClient } from "@/features/pricelist/pricelist-client";
import { BranchTrustStrip } from "@/features/storefront/branch-trust-strip";
import { StoreHeader } from "@/features/storefront/store-header";

export const metadata: Metadata = {
  title: "Pricelist — SpecEngine",
  description:
    "Search in-stock PC parts with Cash and SRP prices from the active storefront catalog.",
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

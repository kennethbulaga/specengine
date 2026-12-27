import type { Metadata } from "next";
import { Suspense } from "react";
import { BudgetBuilderClient } from "@/features/budget-builder/budget-builder-client";
import { BranchTrustStrip } from "@/features/storefront/branch-trust-strip";
import { StoreHeader } from "@/features/storefront/store-header";

export const metadata: Metadata = {
  title: "Quote Engine",
  description:
    "Enter a peso budget to compare three verified, in-stock PC builds and send a ready-to-assemble quote card to Messenger.",
  alternates: {
    canonical: "/builder",
  },
  openGraph: {
    title: "Quote Engine | SpecEngine",
    description:
      "Enter a peso budget to compare three verified, in-stock PC builds and send a ready-to-assemble quote card to Messenger.",
    url: "/builder",
  },
};

export default function BuilderPage() {
  return (
    <div className="flex min-h-dvh flex-col">
      <StoreHeader />
      <div className="flex flex-1 flex-col">
        <Suspense
          fallback={
            <main className="mx-auto w-full max-w-5xl flex-1 px-5 py-12 sm:px-6">
              <div className="h-64 rounded-[22px] bg-[#f5f5f7]" />
            </main>
          }
        >
          <BudgetBuilderClient />
        </Suspense>
      </div>
      <BranchTrustStrip />
    </div>
  );
}

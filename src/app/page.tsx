import { BranchTrustStrip } from "@/features/storefront/branch-trust-strip";
import { EngineHero } from "@/features/storefront/engine-hero";
import { EngineManual } from "@/features/storefront/engine-manual";
import { StoreHeader } from "@/features/storefront/store-header";

export default function HomePage() {
  return (
    <div className="flex min-h-dvh flex-col">
      <StoreHeader />
      <EngineHero />
      <EngineManual />
      <BranchTrustStrip />
    </div>
  );
}

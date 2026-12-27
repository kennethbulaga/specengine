import type { Metadata } from "next";
import { BranchTrustStrip } from "@/features/storefront/branch-trust-strip";
import { EngineHero } from "@/features/storefront/engine-hero";
import { EngineHow } from "@/features/storefront/engine-how";
import { EngineManual } from "@/features/storefront/engine-manual";
import { StoreHeader } from "@/features/storefront/store-header";
import { SITE_URL } from "@/lib/site-url";

export const metadata: Metadata = {
  alternates: {
    canonical: "/",
  },
};

const STRUCTURED_DATA = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "WebSite",
      "@id": `${SITE_URL}/#website`,
      name: "SpecEngine",
      url: SITE_URL,
      description:
        "Deterministic 3-tier PC budget solver and white-label quote engine for local PC shops.",
    },
    {
      "@type": "SoftwareApplication",
      "@id": `${SITE_URL}/#app`,
      name: "SpecEngine",
      applicationCategory: "BusinessApplication",
      operatingSystem: "Web",
      url: SITE_URL,
      isAccessibleForFree: true,
      license: "https://opensource.org/licenses/MIT",
      description:
        "Deterministic PC quote engine that turns a peso budget into three compatible, in-stock builds with Cash and SRP pricing and Messenger-ready quote cards.",
      author: {
        "@type": "Person",
        name: "Kenneth Bulaga",
        url: "https://github.com/kennethbulaga",
      },
      codeRepository: "https://github.com/kennethbulaga/specengine",
    },
  ],
};

const SERIALIZED_JSON_LD = JSON.stringify(STRUCTURED_DATA).replace(
  /</g,
  "\\u003c",
);

export default function HomePage() {
  return (
    <div className="flex min-h-dvh flex-col">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: SERIALIZED_JSON_LD }}
      />
      <StoreHeader />
      <EngineHero />
      <EngineHow />
      <EngineManual />
      <BranchTrustStrip />
    </div>
  );
}

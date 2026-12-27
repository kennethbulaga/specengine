import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, CaretRight } from "@phosphor-icons/react/dist/ssr";
import { BranchTrustStrip } from "@/features/storefront/branch-trust-strip";
import { StoreHeader } from "@/features/storefront/store-header";

export const metadata: Metadata = {
  title: "Documentation",
  description:
    "How SpecEngine structures its 3-tier quote funnel, deterministic Pareto solver math, 2-layer hardware compatibility checks, and white-label setup.",
  alternates: {
    canonical: "/docs",
  },
  openGraph: {
    title: "Documentation | SpecEngine",
    description:
      "How SpecEngine structures its 3-tier quote funnel, deterministic Pareto solver math, 2-layer hardware compatibility checks, and white-label setup.",
    url: "/docs",
  },
};

const TOC_ITEMS = [
  { id: "funnel", num: "01", label: "Funnel & 3-Choice Logic" },
  { id: "solver", num: "02", label: "Deterministic Solver Math" },
  { id: "compatibility", num: "03", label: "2-Layer Compatibility" },
  { id: "setup", num: "04", label: "White-Label Setup Manual" },
  { id: "production", num: "05", label: "Production Integration Paths" },
] as const;

const LAYER_1_RULES = [
  {
    rule: "Socket & Chipset",
    check: "cpu.socket === motherboard.socket",
    effect: "Blocks AM4, AM5, and LGA1700 mismatches",
  },
  {
    rule: "Memory Type & Slots",
    check: "ram.memoryType === mobo.memoryType && ram.stickCount <= mobo.ramSlots",
    effect: "Prevents DDR4/DDR5 and slot-count errors",
  },
  {
    rule: "Case & Clearances",
    check: "case supports mobo formFactor; gpu.lengthMm <= case.maxGpuLengthMm; cooler.heightMm <= case.maxCoolerHeightMm",
    effect: "Guarantees physical fit inside the chassis",
  },
  {
    rule: "Boot Drive & M.2",
    check: "No HDD-only boot drive; NVMe requires mobo.m2Slots >= 1",
    effect: "Ensures every build boots on an SSD",
  },
  {
    rule: "Power Headroom & 8-Pin",
    check: "psu.wattage >= ceil((cpuTdp + gpuTgp + 120) * 1.35) && psu.pcie8PinCount >= gpu.requiredPcie8Pin",
    effect: "Enforces 35% transient headroom and GPU power cables",
  },
  {
    rule: "Mandatory Cooler & dGPU",
    check: "Aftermarket cooler required if !cpu.includesCooler || cpu.tdpWatts > 65; dGPU required if !cpu.hasIgpu",
    effect: "Catches Tray/MPK CPUs and F-series chips",
  },
  {
    rule: "PSU Quality Floor",
    check: 'Blocks "entry" tier PSUs when gpuTier >= 2',
    effect: "Prevents low-tier power supplies on mid or high GPUs",
  },
] as const;

const LAYER_2_RULES = [
  {
    rule: "VRM vs. CPU Power Tier",
    detail: "Penalizes pairing a high-TDP CPU with an entry VRM motherboard.",
  },
  {
    rule: "Dual-Channel RAM",
    detail: "Prefers 2-stick kits and penalizes single-channel RAM more heavily on discrete-GPU builds.",
  },
  {
    rule: "PCIe 4.0 x4/x8 on PCIe 3.0 Board",
    detail: "Flags narrow-lane PCIe 4.0 GPUs bottlenecked on PCIe 3.0 motherboards.",
  },
  {
    rule: "20mm Tight GPU Clearance",
    detail: "Adds a GPU_TIGHT_FIT advisory when remaining case length is under 20mm.",
  },
] as const;

export default function DocsPage() {
  return (
    <div className="flex min-h-dvh flex-col bg-background text-foreground">
      <StoreHeader />

      <main className="flex-1">
        <div className="mx-auto max-w-5xl px-5 pt-12 pb-20 sm:px-6 sm:pt-16 sm:pb-28">
          <header className="max-w-2xl space-y-4 border-b border-border pb-10">
            <h1 className="font-heading text-4xl font-semibold tracking-[-0.035em] leading-[1.06] text-foreground sm:text-5xl">
              Architecture, Math &amp; Manual
            </h1>
            <p className="text-base leading-[1.6] text-muted-foreground sm:text-lg">
              How SpecEngine turns Messenger budget inquiries into verified
              quotes, the math behind its 3-tier solver, and how to white-label
              it for a local PC shop.
            </p>
            <div className="flex flex-wrap items-center gap-4 pt-1 text-xs">
              <Link
                href="/builder"
                className="pressable inline-flex min-h-9 items-center gap-1.5 rounded-full bg-primary px-4 font-semibold text-primary-foreground hover:bg-primary/90"
              >
                Open Quote Engine
                <ArrowRight className="size-3.5" weight="bold" aria-hidden="true" />
              </Link>
              <Link
                href="/pricelist"
                className="pressable inline-flex items-center gap-0.5 font-medium text-primary hover:underline"
              >
                Inspect 36-part catalog
                <CaretRight className="size-3.5" weight="bold" aria-hidden="true" />
              </Link>
            </div>
          </header>

          <div className="mt-12 grid gap-12 lg:grid-cols-[minmax(0,720px)_1fr] lg:items-start">
            <article className="min-w-0 space-y-16">
              {/* 01: Funnel & 3-Choice Psychology */}
              <section id="funnel" className="scroll-mt-20 space-y-5">
                <div className="space-y-1">
                  <span className="font-mono text-xs text-muted-foreground">
                    01
                  </span>
                  <h2 className="font-heading text-2xl font-semibold tracking-[-0.025em] text-foreground sm:text-3xl">
                    The Funnel &amp; 3-Choice Logic
                  </h2>
                </div>

                <p className="text-sm leading-[1.7] text-muted-foreground sm:text-base">
                  Local Philippine PC shops lose leads in Facebook Messenger
                  every day. A buyer messages{" "}
                  <span className="font-medium text-foreground">
                    &ldquo;boss pa-quote 60k gaming&rdquo;
                  </span>
                  , waits while staff check a spreadsheet, asks for an
                  out-of-stock Wi-Fi board, and messages another shop before a
                  final quote arrives.
                </p>

                <p className="text-sm leading-[1.7] text-muted-foreground sm:text-base">
                  Standard 500-part PC pickers create the opposite problem.
                  First-time buyers do not know what a B550M chipset, DDR4 CL16
                  kit, or 8-pin PCIe connector means, so they leave. SpecEngine
                  addresses both through three product choices:
                </p>

                <ol className="divide-y divide-border border-t-2 border-foreground border-b">
                  <li className="space-y-1 py-4">
                    <h3 className="font-heading text-sm font-semibold text-foreground">
                      Progressive disclosure before raw parts
                    </h3>
                    <p className="text-sm leading-[1.65] text-muted-foreground">
                      First-time visitors answer three plain questions (use
                      case, monitor or full set, and peso budget). Experienced
                      buyers can select{" "}
                      <span className="font-medium text-foreground">
                        Skip to full builder
                      </span>{" "}
                      or open the 10-slot swapper at any time.
                    </p>
                  </li>
                  <li className="space-y-1 py-4">
                    <h3 className="font-heading text-sm font-semibold text-foreground">
                      3-tier price anchoring and value-cliff framing
                    </h3>
                    <p className="text-sm leading-[1.65] text-muted-foreground">
                      Showing one build forces a binary yes-or-no choice.
                      Showing three ordered tiers (
                      <strong className="font-semibold text-foreground">
                        Strict Budget
                      </strong>{" "}
                      at or below target,{" "}
                      <strong className="font-semibold text-foreground">
                        Balanced / Comfort
                      </strong>{" "}
                      in the middle, and{" "}
                      <strong className="font-semibold text-foreground">
                        Best Value
                      </strong>{" "}
                      at the performance knee just above budget) shifts the
                      decision to picking the best fit. Each higher tier states
                      what the extra spend buys, such as stepping up from an RTX
                      5050 to an RTX 5060.
                    </p>
                  </li>
                  <li className="space-y-1 py-4">
                    <h3 className="font-heading text-sm font-semibold text-foreground">
                      Copy-first Messenger handoff and server PNG
                    </h3>
                    <p className="text-sm leading-[1.65] text-muted-foreground">
                      Local buyers usually confirm stock and pay through
                      Messenger. Tapping Send Quote copies the itemized Cash/SRP
                      list to the clipboard before opening{" "}
                      <code className="font-mono text-xs text-foreground">
                        m.me
                      </code>{" "}
                      or Viber. It also serves a PNG card from{" "}
                      <code className="font-mono text-xs text-foreground">
                        /api/quote-card
                      </code>{" "}
                      with a 3-tier delivery path (Web Share API, file download,
                      and long-press image) for Facebook Messenger&apos;s in-app
                      browser.
                    </p>
                  </li>
                </ol>
              </section>

              {/* 02: Deterministic Solver Math */}
              <section id="solver" className="scroll-mt-20 space-y-5">
                <div className="space-y-1">
                  <span className="font-mono text-xs text-muted-foreground">
                    02
                  </span>
                  <h2 className="font-heading text-2xl font-semibold tracking-[-0.025em] text-foreground sm:text-3xl">
                    Deterministic Solver Math
                  </h2>
                </div>

                <p className="text-sm leading-[1.7] text-muted-foreground sm:text-base">
                  All domain logic lives in{" "}
                  <code className="font-mono text-xs text-foreground">
                    src/engine/
                  </code>{" "}
                  with zero React, Next.js, or DOM imports. Given the same
                  catalog and inputs, it returns the exact same three builds
                  every time.
                </p>

                <dl className="divide-y divide-border border-t-2 border-foreground border-b">
                  <div className="space-y-1 py-4">
                    <dt className="font-heading text-sm font-semibold text-foreground">
                      Stage 1: Valid core platform enumeration
                    </dt>
                    <dd className="text-sm leading-[1.65] text-muted-foreground">
                      Enumerates all compatible core combinations{" "}
                      <code className="font-mono text-xs text-foreground">
                        (CPU, Motherboard, RAM, GPU?, mandatory Cooler?)
                      </code>{" "}
                      from in-stock parts, discarding any combination that fails
                      a Layer 1 hardware rule.
                    </dd>
                  </div>
                  <div className="space-y-1 py-4">
                    <dt className="font-heading text-sm font-semibold text-foreground">
                      Stage 2: MCKP pruning and exact Pareto convolution
                    </dt>
                    <dd className="text-sm leading-[1.65] text-muted-foreground">
                      Before pairing supporting parts (PSU, Case, Storage, and
                      scope-matched Monitor or Peripherals), the solver drops
                      any option that is both pricier and slower than another
                      in-stock part (Multiple-Choice Knapsack dominance
                      pruning), then combines the remaining best options into an
                      exact price-vs-performance frontier. Results stay cached
                      in a{" "}
                      <code className="font-mono text-xs text-foreground">
                        WeakMap
                      </code>{" "}
                      keyed by{" "}
                      <code className="font-mono text-xs text-foreground">
                        (catalog, scope, useCase)
                      </code>{" "}
                      so budget updates resolve in under 1ms.
                    </dd>
                  </div>
                  <div className="space-y-1 py-4">
                    <dt className="font-heading text-sm font-semibold text-foreground">
                      Nested CES / Cobb-Douglas core scoring
                    </dt>
                    <dd className="text-sm leading-[1.65] text-muted-foreground">
                      Core performance over{" "}
                      <code className="font-mono text-xs text-foreground">
                        (CPU, GPU, RAM)
                      </code>{" "}
                      uses a Constant Elasticity of Substitution utility
                      function so lopsided pairings (such as a flagship GPU on
                      an entry CPU) score lower than balanced rigs. Gaming
                      weights GPU 64% / CPU 27% / RAM 9% (
                      <code className="font-mono text-xs text-foreground">
                        ρ = -0.5
                      </code>
                      ), creator weights CPU 48% / GPU 30% / RAM 22% (
                      <code className="font-mono text-xs text-foreground">
                        ρ → 0
                      </code>
                      , Cobb-Douglas), and office weights CPU 58% / RAM 36% /
                      GPU 6% (
                      <code className="font-mono text-xs text-foreground">
                        ρ = 0.5
                      </code>
                      ). Active-slot weights always normalize to{" "}
                      <code className="font-mono text-xs text-foreground">
                        1.0
                      </code>
                      .
                    </dd>
                  </div>
                  <div className="space-y-1 py-4">
                    <dt className="font-heading text-sm font-semibold text-foreground">
                      Tier selection: Frontier, Kneedle, and Anchor-Bounded
                      TOPSIS
                    </dt>
                    <dd className="text-sm leading-[1.65] text-muted-foreground">
                      <strong>Option 1 (Strict Budget)</strong> picks the
                      fastest build at or below your peso cap.{" "}
                      <strong>Option 3 (Best Value)</strong> looks slightly
                      above budget using Kneedle knee-point detection to find
                      the exact point where spending a bit more unlocks the
                      biggest real-world jump (skipping weak +₱7,000 for +1%
                      plateaus). <strong>Option 2 (Balanced)</strong> picks the
                      best middle ground between Options 1 and 3 using
                      Anchor-Bounded TOPSIS.
                    </dd>
                  </div>
                  <div className="space-y-1 py-4">
                    <dt className="font-heading text-sm font-semibold text-foreground">
                      Strict monotonicity and 225-case invariant suite
                    </dt>
                    <dd className="text-sm leading-[1.65] text-muted-foreground">
                      Every normal budget guarantees distinct part sets with{" "}
                      <code className="font-mono text-xs text-foreground">
                        price(1) &lt; price(2) &lt; price(3)
                      </code>{" "}
                      and{" "}
                      <code className="font-mono text-xs text-foreground">
                        score(1) &lt;= score(2) &lt; score(3)
                      </code>
                      , verified across ₱20,000–₱140,000 in ₱5,000 steps × 3
                      scopes × 3 use cases in{" "}
                      <code className="font-mono text-xs text-foreground">
                        src/engine/solver.test.ts
                      </code>
                      .
                    </dd>
                  </div>
                </dl>
              </section>

              {/* 03: 2-Layer Compatibility Rules */}
              <section id="compatibility" className="scroll-mt-20 space-y-5">
                <div className="space-y-1">
                  <span className="font-mono text-xs text-muted-foreground">
                    03
                  </span>
                  <h2 className="font-heading text-2xl font-semibold tracking-[-0.025em] text-foreground sm:text-3xl">
                    2-Layer Hardware Compatibility
                  </h2>
                </div>

                <p className="text-sm leading-[1.7] text-muted-foreground sm:text-base">
                  Automatic tier generation and manual part swaps both run
                  through{" "}
                  <code className="font-mono text-xs text-foreground">
                    src/engine/compatibility.ts
                  </code>
                  . Incompatible options remain visible dimmed in the Customize
                  drawer with the exact reason they are blocked.
                </p>

                {/* Mobile Stacked Open Rows (< sm: zero horizontal scroll on 390px phones) */}
                <dl className="divide-y divide-border border-t-2 border-foreground border-b sm:hidden">
                  {LAYER_1_RULES.map((row) => (
                    <div key={row.rule} className="space-y-1 py-3.5 text-xs">
                      <dt className="font-semibold text-foreground">
                        {row.rule}
                      </dt>
                      <dd className="break-words font-mono text-[11px] text-muted-foreground">
                        {row.check}
                      </dd>
                      <dd className="text-muted-foreground">{row.effect}</dd>
                    </div>
                  ))}
                </dl>

                {/* Desktop Open Hairline Table (sm+) */}
                <div className="hidden border-t-2 border-foreground border-b sm:block">
                  <table className="w-full border-collapse text-left text-xs">
                    <thead>
                      <tr className="border-b border-border text-[11px] font-semibold uppercase tracking-[0.05em] text-muted-foreground">
                        <th scope="col" className="py-3 pr-4">
                          Layer 1 Hard Block
                        </th>
                        <th scope="col" className="py-3 pr-4">
                          Rule
                        </th>
                        <th scope="col" className="py-3">
                          Why it exists
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {LAYER_1_RULES.map((row) => (
                        <tr key={row.rule}>
                          <td className="py-3 pr-4 font-semibold whitespace-nowrap text-foreground">
                            {row.rule}
                          </td>
                          <td className="py-3 pr-4 font-mono text-[11px] text-muted-foreground">
                            {row.check}
                          </td>
                          <td className="py-3 text-muted-foreground">
                            {row.effect}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <div className="space-y-2 pt-2">
                  <h3 className="font-heading text-sm font-semibold text-foreground">
                    Layer 2 Advisories &amp; Penalties
                  </h3>
                  <ul className="divide-y divide-border border-t border-b border-border text-xs">
                    {LAYER_2_RULES.map((item) => (
                      <li
                        key={item.rule}
                        className="flex flex-col gap-1 py-2.5 sm:flex-row sm:items-baseline sm:justify-between sm:gap-6"
                      >
                        <span className="shrink-0 font-semibold text-foreground">
                          {item.rule}
                        </span>
                        <span className="text-muted-foreground sm:text-right">
                          {item.detail}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              </section>

              {/* 04: White-Label Setup Manual */}
              <section id="setup" className="scroll-mt-20 space-y-5">
                <div className="space-y-1">
                  <span className="font-mono text-xs text-muted-foreground">
                    04
                  </span>
                  <h2 className="font-heading text-2xl font-semibold tracking-[-0.025em] text-foreground sm:text-3xl">
                    White-Label Setup Manual
                  </h2>
                </div>

                <p className="text-sm leading-[1.7] text-muted-foreground sm:text-base">
                  SpecEngine runs as a single-tenant storefront without a
                  database, CMS, or auth server. Every store config and catalog
                  is validated at startup with Zod v4.
                </p>

                <ol className="divide-y divide-border border-t-2 border-foreground border-b">
                  <li className="space-y-2 py-5">
                    <h3 className="font-heading text-sm font-semibold text-foreground">
                      1. Install and run the test suite
                    </h3>
                    <pre className="overflow-x-auto rounded-xl bg-[#f5f5f7] p-3.5 font-mono text-xs text-foreground">
                      {`pnpm install\npnpm exec tsc --noEmit && pnpm test\npnpm dev`}
                    </pre>
                  </li>
                  <li className="space-y-2 py-5">
                    <h3 className="font-heading text-sm font-semibold text-foreground">
                      2. Add your shop config and parts catalog
                    </h3>
                    <p className="text-sm leading-[1.65] text-muted-foreground">
                      Duplicate{" "}
                      <code className="font-mono text-xs text-foreground">
                        src/data/stores/ph-demo.config.ts
                      </code>{" "}
                      (store name, single{" "}
                      <code className="font-mono text-xs text-foreground">
                        --primary
                      </code>{" "}
                      accent hex, branches, and Messenger/Viber) and{" "}
                      <code className="font-mono text-xs text-foreground">
                        src/data/catalogs/ph-demo.catalog.ts
                      </code>{" "}
                      (30 to 40 core in-stock Cash/SRP parts). Point{" "}
                      <code className="font-mono text-xs text-foreground">
                        src/config/active-store.ts
                      </code>{" "}
                      to your new files.
                    </p>
                  </li>
                  <li className="space-y-2 py-5">
                    <h3 className="font-heading text-sm font-semibold text-foreground">
                      3. Verify production build and deploy
                    </h3>
                    <pre className="overflow-x-auto rounded-xl bg-[#f5f5f7] p-3.5 font-mono text-xs text-foreground">
                      {`pnpm build`}
                    </pre>
                    <p className="text-sm leading-[1.65] text-muted-foreground">
                      Set{" "}
                      <code className="font-mono text-xs text-foreground">
                        NEXT_PUBLIC_SITE_URL
                      </code>{" "}
                      in Vercel for Open Graph metadata, deploy, and pin the URL
                      to your Facebook page or Messenger auto-reply.
                    </p>
                  </li>
                  <li className="space-y-2 py-5">
                    <h3 className="font-heading text-sm font-semibold text-foreground">
                      4. Optional: Connect Google Sheets, Supabase, or a POS
                    </h3>
                    <p className="text-sm leading-[1.65] text-muted-foreground">
                      The solver accepts any{" "}
                      <code className="font-mono text-xs text-foreground">
                        CatalogPart[]
                      </code>{" "}
                      array validated by{" "}
                      <code className="font-mono text-xs text-foreground">
                        CatalogSchema.parse(...)
                      </code>
                      . When a shop outgrows editing a local TypeScript file,
                      replace the static catalog import with a fetch from Google
                      Sheets, Supabase/Postgres, or an existing POS API without
                      changing any solver code.
                    </p>
                  </li>
                  <li className="space-y-2 py-5">
                    <h3 className="font-heading text-sm font-semibold text-foreground">
                      5. Attribution
                    </h3>
                    <p className="text-sm leading-[1.65] text-muted-foreground">
                      SpecEngine is open source under the MIT License. Every
                      storefront footer and exported Quote Card PNG ships with a
                      small{" "}
                      <strong className="font-semibold text-foreground">
                        Powered by SpecEngine
                      </strong>{" "}
                      credit by default. Keeping that attribution in free
                      white-label deployments helps other shops discover the
                      engine.
                    </p>
                  </li>
                </ol>
              </section>

              {/* 05: Production Integration Paths */}
              <section id="production" className="scroll-mt-20 space-y-5">
                <div className="space-y-1">
                  <span className="font-mono text-xs text-muted-foreground">
                    05
                  </span>
                  <h2 className="font-heading text-2xl font-semibold tracking-[-0.025em] text-foreground sm:text-3xl">
                    Production Integration Paths
                  </h2>
                </div>

                <p className="text-sm leading-[1.7] text-muted-foreground sm:text-base">
                  The solver in{" "}
                  <code className="font-mono text-xs text-foreground">
                    src/engine/
                  </code>{" "}
                  takes a single input: a Zod-validated{" "}
                  <code className="font-mono text-xs text-foreground">
                    CatalogPart[]
                  </code>{" "}
                  array. Moving from the static demo catalog to a live PC shop
                  only changes where that array comes from and where the final
                  quote goes.
                </p>

                <dl className="divide-y divide-border border-t-2 border-foreground border-b">
                  <div className="space-y-1 py-4">
                    <dt className="font-heading text-sm font-semibold text-foreground">
                      1. Google Sheets + Facebook Messenger (Small &amp; Mid
                      Shops)
                    </dt>
                    <dd className="text-sm leading-[1.65] text-muted-foreground">
                      Staff keep updating prices and stock in their existing
                      Google Sheet. A server loader fetches the published CSV
                      feed every 5 minutes (or via a manual sync webhook),
                      normalizes rows with{" "}
                      <code className="font-mono text-xs text-foreground">
                        src/lib/catalog-import.ts
                      </code>
                      , and serves the quote builder on a shop subdomain such as{" "}
                      <code className="font-mono text-xs text-foreground">
                        quote.yourshop.com
                      </code>
                      . Link it in your Facebook bio and Messenger Instant
                      Reply; orders still close in Messenger with the itemized
                      quote card.
                    </dd>
                  </div>
                  <div className="space-y-1 py-4">
                    <dt className="font-heading text-sm font-semibold text-foreground">
                      2. Existing Storefront (WooCommerce, Shopify, or Custom
                      Web)
                    </dt>
                    <dd className="text-sm leading-[1.65] text-muted-foreground">
                      Add a thin adapter that maps in-stock products from the
                      WooCommerce REST API or Shopify Storefront API into{" "}
                      <code className="font-mono text-xs text-foreground">
                        CatalogPart[]
                      </code>
                      . Host{" "}
                      <code className="font-mono text-xs text-foreground">
                        /builder
                      </code>{" "}
                      on a subdomain or embed it inside an existing PC Builder
                      page, then swap or pair the Messenger button with a
                      multi-item cart URL so buyers add all 8 compatible parts
                      to checkout in one click.
                    </dd>
                  </div>
                  <div className="space-y-1 py-4">
                    <dt className="font-heading text-sm font-semibold text-foreground">
                      3. Multi-Branch POS (Loyverse, ERPNext, or Custom SQL)
                    </dt>
                    <dd className="text-sm leading-[1.65] text-muted-foreground">
                      A POS tracks SKU, Cash/SRP price, and quantity per branch,
                      not hardware specs like TDP, GPU length, or PCIe 8-pin
                      connectors. Split storage into two tables: a shared{" "}
                      <code className="font-mono text-xs text-foreground">
                        hardware_specs
                      </code>{" "}
                      dictionary (~300 to 500 common PH parts) and a{" "}
                      <code className="font-mono text-xs text-foreground">
                        shop_inventory
                      </code>{" "}
                      table synced from the POS every 5 to 15 minutes. Join both
                      tables per branch and pass the result directly to{" "}
                      <code className="font-mono text-xs text-foreground">
                        solveBudgetBuilds()
                      </code>
                      .
                    </dd>
                  </div>
                </dl>

                <p className="text-sm leading-[1.65] text-muted-foreground">
                  Running a PC shop without a developer? Send your Excel or
                  Google Sheets pricelist and branding via{" "}
                  <a
                    href="https://kennethbulaga.co"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-medium text-primary hover:underline"
                  >
                    kennethbulaga.co
                  </a>{" "}
                  for done-for-you setup.
                </p>
              </section>
            </article>

            {/* Sticky Editorial Rail (Desktop >= 1024px) */}
            <aside className="hidden lg:sticky lg:top-20 lg:block">
              <div className="space-y-6 border-l border-border pl-6">
                <div className="space-y-3">
                  <div className="text-[11px] font-semibold uppercase tracking-[0.06em] text-muted-foreground">
                    On this page
                  </div>
                  <nav aria-label="Documentation sections" className="space-y-2">
                    {TOC_ITEMS.map((item) => (
                      <a
                        key={item.id}
                        href={`#${item.id}`}
                        className="flex items-baseline gap-2.5 text-xs text-muted-foreground transition-colors hover:text-foreground"
                      >
                        <span className="font-mono text-[11px] tabular-nums">
                          {item.num}
                        </span>
                        <span className="font-medium">{item.label}</span>
                      </a>
                    ))}
                  </nav>
                </div>

                <div className="space-y-2 border-t border-border pt-5 text-xs">
                  <div className="font-semibold text-foreground">
                    Key source modules
                  </div>
                  <ul className="space-y-1 font-mono text-[11px] text-muted-foreground">
                    <li>src/engine/compatibility.ts</li>
                    <li>src/engine/scoring.ts</li>
                    <li>src/engine/solver.ts</li>
                    <li>src/engine/capabilities.ts</li>
                    <li>src/config/active-store.ts</li>
                  </ul>
                </div>
              </div>
            </aside>
          </div>
        </div>
      </main>

      <BranchTrustStrip />
    </div>
  );
}

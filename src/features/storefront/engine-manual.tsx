import Link from "next/link";
import { CaretRight } from "@phosphor-icons/react/dist/ssr";

const SAMPLE_USE_CASES = [
  {
    budget: "₱30,000",
    scope: "System Unit · Office",
    title: "School, Zoom & Everyday Office",
    summary:
      "Ryzen APU starter with fast NVMe SSD for online classes, Canva, and 20+ browser tabs.",
    href: "/builder?budget=30000&scope=system_unit&useCase=office&ready=1",
  },
  {
    budget: "₱60,000",
    scope: "System Unit · Gaming",
    title: "1080p Esports & AAA Gaming",
    summary:
      "Dedicated RTX 50-series graphics built for 144+ FPS Valorant, Dota 2, and 1080p High modern titles.",
    href: "/builder?budget=60000&scope=system_unit&useCase=gaming&ready=1",
  },
  {
    budget: "₱75,000",
    scope: "Full Set · Gaming",
    title: "Complete Plug-and-Play Desk Set",
    summary:
      "Matched system unit plus IPS monitor, keyboard, mouse, and headset in a single quote.",
    href: "/builder?budget=75000&scope=full_set&useCase=gaming&ready=1",
  },
  {
    budget: "₱115,000",
    scope: "System Unit · Creator",
    title: "AM5 Flagship Editing & 1440p",
    summary:
      "DDR5 platform and high-tier GPU for 4K video exports, 3D rendering, and 1440p high-refresh gaming.",
    href: "/builder?budget=115000&scope=system_unit&useCase=productivity&ready=1",
  },
] as const;

export function EngineManual() {
  return (
    <section
      id="samples"
      aria-labelledby="samples-heading"
      className="bg-background text-foreground"
    >
      <div className="mx-auto max-w-5xl space-y-10 px-5 py-16 sm:px-6 sm:py-22">
        <div className="grid gap-4 md:grid-cols-[4fr_7fr] md:items-end">
          <h2
            id="samples-heading"
            className="font-heading text-3xl font-semibold tracking-[-0.03em] leading-[1.08] text-foreground sm:text-4xl"
          >
            Sample use cases.
          </h2>
          <p className="text-sm leading-[1.65] text-muted-foreground sm:text-base">
            Pick a common budget below to load three compatible builds into the
            Quote Engine.
          </p>
        </div>

        <div className="divide-y divide-border border-t-2 border-foreground border-b">
          {SAMPLE_USE_CASES.map((item) => (
            <Link
              key={item.title}
              href={item.href}
              className="pressable group grid items-baseline gap-3 py-5 transition-colors hover:bg-[#f5f5f7]/70 md:grid-cols-[3fr_6fr_2fr] md:gap-6 md:px-3"
            >
              <div>
                <div className="font-heading text-xl font-semibold tracking-[-0.025em] text-foreground tabular-nums">
                  {item.budget}
                </div>
                <div className="text-xs text-muted-foreground">
                  {item.scope}
                </div>
              </div>

              <div className="space-y-0.5">
                <div className="font-heading text-base font-semibold text-foreground group-hover:text-primary">
                  {item.title}
                </div>
                <p className="text-xs leading-relaxed text-muted-foreground">
                  {item.summary}
                </p>
              </div>

              <div className="inline-flex items-center gap-0.5 text-xs font-semibold text-primary md:justify-end">
                Load sample
                <CaretRight className="size-3.5" weight="bold" aria-hidden="true" />
              </div>
            </Link>
          ))}
        </div>

        {/* Clean Pointer to Dedicated /docs Page */}
        <div className="flex flex-col justify-between gap-3 pt-2 text-sm sm:flex-row sm:items-center">
          <p className="text-muted-foreground">
            Want to see the 3-tier funnel logic, Pareto solver math, or how to
            white-label this for your shop?
          </p>
          <Link
            href="/docs"
            className="pressable inline-flex shrink-0 items-center gap-0.5 font-semibold text-primary hover:underline"
          >
            Read the Docs
            <CaretRight className="size-4" weight="bold" aria-hidden="true" />
          </Link>
        </div>

        {/* Shop-owner CTA */}
        <div className="flex flex-col justify-between gap-4 border-t-2 border-foreground pt-6 sm:flex-row sm:items-center">
          <div className="space-y-1">
            <h3 className="font-heading text-xl font-semibold tracking-[-0.025em] text-foreground">
              Run a PC shop?
            </h3>
            <p className="text-sm text-muted-foreground">
              Send me your pricelist and I will set this up with your branding.
            </p>
          </div>
          <a
            href="https://kennethbulaga.co"
            target="_blank"
            rel="noopener noreferrer"
            className="pressable inline-flex min-h-11 shrink-0 items-center justify-center rounded-full bg-primary px-6 text-sm font-semibold text-primary-foreground hover:bg-primary/90"
          >
            Ask for shop setup
          </a>
        </div>
      </div>
    </section>
  );
}

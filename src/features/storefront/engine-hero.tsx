import Link from "next/link";
import {
  CaretRight,
  CheckCircle,
  Clock,
} from "@phosphor-icons/react/dist/ssr";
import { ACTIVE_CATALOG, ACTIVE_STORE } from "@/config/active-store";

const ENGINE_STATS = [
  { value: `${ACTIVE_CATALOG.length}`, label: "Sample in-stock parts" },
  { value: "Every build", label: "Checked for compatibility" },
  { value: "Same budget", label: "Same three builds" },
  { value: "3 Tiers", label: "Strict · Balanced · Best" },
] as const;

export function EngineHero() {
  return (
    <>
      {/* Band 1 (.band · #FFFFFF): Sole L1 Focal Hero — Type + Whitespace Carry the Hierarchy */}
      <section className="bg-background text-foreground">
        <div className="mx-auto max-w-5xl px-5 pt-16 pb-16 sm:px-6 sm:pt-24 sm:pb-24">
          <div className="mx-auto max-w-3xl space-y-6 text-center">
            <h1 className="font-heading text-[clamp(2.35rem,5.8vw,4.25rem)] font-semibold tracking-[-0.035em] leading-[1.04] text-foreground text-balance">
              Turn &ldquo;pa-quote 68k&rdquo; chats into ready-to-build orders.
            </h1>

            <p className="mx-auto max-w-2xl text-base leading-[1.6] text-muted-foreground sm:text-[21px] sm:leading-[1.48]">
              A PC quote engine for local shops. Buyers enter a budget,
              compare three compatible in-stock builds, and send an itemized
              quote card to Messenger.
            </p>

            <div className="flex flex-wrap items-center justify-center gap-6 pt-2">
              <Link
                href="/builder"
                className="pressable inline-flex min-h-11 items-center justify-center rounded-full bg-primary px-6 text-sm font-semibold text-primary-foreground hover:bg-primary/90"
              >
                Open Quote Engine
              </Link>
              <Link
                href="/docs"
                className="pressable inline-flex min-h-11 items-center justify-center gap-0.5 text-sm font-medium text-primary hover:underline"
              >
                Read Docs
                <CaretRight className="size-4" weight="bold" aria-hidden="true" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Band 2 (.band--alt · #F5F5F7): Naked .stat-strip + Asymmetric .lead-grid (1.35fr 1fr) */}
      <section className="bg-[#f5f5f7] text-foreground">
        <div className="mx-auto max-w-5xl space-y-12 px-5 py-14 sm:px-6 sm:py-20">
          {/* Naked Apple Stat Strip — zero KPI boxes, crisp vertical hairlines */}
          <dl className="grid grid-cols-2 divide-y divide-border border-y border-border sm:grid-cols-4 sm:divide-x sm:divide-y-0">
            {ENGINE_STATS.map((stat, idx) => (
              <div
                key={stat.label}
                className={`py-4 sm:px-6 sm:first:pl-0 sm:last:pr-0 ${
                  idx % 2 === 1 ? "border-l border-border pl-5 sm:border-l-0" : "pr-4"
                }`}
              >
                <dt className="text-xs text-muted-foreground">{stat.label}</dt>
                <dd className="mt-1 font-heading text-2xl font-semibold tracking-[-0.025em] text-foreground tabular-nums sm:text-[28px]">
                  {stat.value}
                </dd>
              </div>
            ))}
          </dl>

          {/* Asymmetric Lead Grid (1fr 1.35fr): Before (Left) -> After Focal SpecEngine Card (Right) */}
          <div className="grid items-stretch gap-8 lg:grid-cols-[1fr_1.35fr]">
            {/* Before: Subordinate Context Column — Open Hairline Anchor */}
            <div className="flex flex-col justify-between border-t-2 border-foreground pt-5 lg:py-2">
              <div className="space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-foreground">
                    Manual Messenger quoting
                  </span>
                  <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
                    <Clock className="size-3.5" weight="duotone" aria-hidden="true" />
                    Slow back-and-forth
                  </span>
                </div>

                <div className="space-y-2.5 text-sm">
                  <div className="ml-auto max-w-[88%] rounded-2xl rounded-br-sm bg-foreground px-3.5 py-2 text-background">
                    Boss pa-quote 68k gaming pc, yung kaya Valorant &amp; Cyberpunk
                  </div>
                  <div className="max-w-[88%] rounded-2xl rounded-bl-sm bg-background px-3.5 py-2 text-foreground">
                    Wait sir check ko muna pricelist natin, system unit lang po
                    ba?
                  </div>
                  <div className="ml-auto max-w-[88%] rounded-2xl rounded-br-sm bg-foreground px-3.5 py-2 text-background">
                    Yes po, pwede ba RTX 5060 tapos may Wi-Fi?
                  </div>
                  <div className="max-w-[88%] rounded-2xl rounded-bl-sm bg-background px-3.5 py-2 text-foreground">
                    Out of stock yung B550 Wi-Fi sir, check ko ibang board...
                  </div>
                </div>
              </div>

              <p className="mt-6 border-t border-border pt-4 text-xs text-muted-foreground">
                Seen 2h ago · Buyer messaged other shops while waiting
              </p>
            </div>

            {/* After: Focal Product Card — two-layer Apple shadow, zero redundant 1px border, concentric inner radius */}
            <div className="flex flex-col justify-between rounded-[24px] bg-background p-6 shadow-[0_2px_6px_rgba(0,0,0,0.04),0_16px_40px_rgba(0,0,0,0.07)] sm:p-8">
              <div className="space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-primary">
                    With SpecEngine
                  </span>
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-status-ok">
                    <CheckCircle className="size-4" weight="fill" aria-hidden="true" />
                    Verified in 1 message
                  </span>
                </div>

                {/* Concentric Inner Panel: R_inner = 24 - 8 -> 14px */}
                <div className="space-y-4 rounded-[14px] bg-[#f5f5f7] p-5">
                  <div className="flex items-baseline justify-between gap-3 border-b border-border pb-3">
                    <div>
                      <div className="text-xs font-semibold text-primary">
                        {ACTIVE_STORE.name} · Best Value
                      </div>
                      <div className="mt-0.5 font-heading text-3xl font-semibold tracking-[-0.03em] text-foreground tabular-nums">
                        ₱67,585
                        <span className="ml-2 text-xs font-normal text-muted-foreground">
                          CASH
                        </span>
                      </div>
                    </div>
                    <span className="rounded-full bg-background px-3 py-1 text-xs font-semibold text-status-ok">
                      8/8 In-Stock
                    </span>
                  </div>

                  <dl className="divide-y divide-border text-xs">
                    <div className="flex items-center justify-between gap-3 py-2">
                      <dt className="text-muted-foreground">Processor</dt>
                      <dd className="font-semibold text-foreground">
                        AMD Ryzen 5 5600 + AK400
                      </dd>
                    </div>
                    <div className="flex items-center justify-between gap-3 py-2">
                      <dt className="text-muted-foreground">Board &amp; Wi-Fi</dt>
                      <dd className="font-semibold text-foreground">
                        Asus B550M-A WiFi II (Built-in)
                      </dd>
                    </div>
                    <div className="flex items-center justify-between gap-3 py-2">
                      <dt className="text-muted-foreground">Graphics</dt>
                      <dd className="font-semibold text-foreground">
                        RTX 5060 8GB GDDR7
                      </dd>
                    </div>
                    <div className="flex items-center justify-between gap-3 py-2">
                      <dt className="text-muted-foreground">Memory &amp; SSD</dt>
                      <dd className="font-semibold text-foreground">
                        16GB DDR4 · 500GB NVMe
                      </dd>
                    </div>
                    <div className="flex items-center justify-between gap-3 pt-2">
                      <dt className="text-muted-foreground">Readiness</dt>
                      <dd className="font-semibold text-primary">
                        144+ FPS Esports · 1080p High
                      </dd>
                    </div>
                  </dl>
                </div>
              </div>

              <div className="mt-6 flex items-center justify-between gap-3 border-t border-border pt-4 text-xs">
                <span className="text-muted-foreground">
                  Itemized text + PNG card sent by buyer
                </span>
                <Link
                  href="/builder"
                  className="pressable inline-flex shrink-0 items-center gap-0.5 font-semibold text-primary hover:underline"
                >
                  Try it live
                  <CaretRight className="size-3.5" weight="bold" aria-hidden="true" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}

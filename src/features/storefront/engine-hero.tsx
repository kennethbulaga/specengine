import Link from "next/link";
import {
  CaretRight,
  CheckCircle,
  Clock,
} from "@phosphor-icons/react/dist/ssr";
import { ACTIVE_CATALOG } from "@/config/active-store";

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

          {/* Before / After Comparison matching social post visual hierarchy */}
          <div className="grid items-stretch gap-8 lg:grid-cols-[1fr_1.15fr]">
            {/* BEFORE: Quoting by hand in Messenger */}
            <div className="flex flex-col gap-3">
              <div className="flex items-center gap-2.5">
                <span className="inline-flex items-center rounded-full bg-foreground px-2.5 py-0.5 text-[11px] font-semibold tracking-[0.04em] text-background uppercase">
                  Before
                </span>
                <span className="text-sm font-semibold tracking-[-0.01em] text-foreground">
                  Quoting by hand in Messenger
                </span>
              </div>

              <div className="flex flex-1 flex-col justify-between gap-4 rounded-[22px] bg-background p-5 shadow-[0_2px_10px_rgba(0,0,0,0.04)] sm:p-6">
                <div className="space-y-3 text-sm">
                  <div className="ml-auto max-w-[88%] rounded-[18px] rounded-br-sm bg-[#0084ff] px-4 py-3 leading-snug text-white">
                    &ldquo;Boss pa-quote 68k gaming PC, RTX 5060 + Wi-Fi, kaya
                    Valorant &amp; Cyberpunk?&rdquo;
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="max-w-[85%] rounded-[18px] rounded-bl-sm bg-[#f0f0f2] px-4 py-2.5 text-foreground">
                      &ldquo;Wait sir check ko muna pricelist...&rdquo;
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2 border-t border-border pt-3.5 text-xs text-muted-foreground">
                  <span className="inline-flex items-center gap-1">
                    <Clock className="size-3.5" weight="duotone" aria-hidden="true" />
                    Slow back-and-forth
                  </span>
                  <span>Seen 2h ago · Lost lead</span>
                </div>
              </div>
            </div>

            {/* AFTER: Buyer enters ₱68k -> 3 compatible builds instantly */}
            <div className="flex flex-col gap-3">
              <div className="flex flex-wrap items-center gap-2.5">
                <span className="inline-flex items-center rounded-full bg-primary px-2.5 py-0.5 text-[11px] font-semibold tracking-[0.04em] text-primary-foreground uppercase">
                  After
                </span>
                <span className="text-sm font-semibold tracking-[-0.01em] text-foreground tabular-nums">
                  Buyer enters ₱68k → 3 compatible builds instantly
                </span>
              </div>

              <div className="flex flex-1 flex-col justify-between rounded-[22px] bg-background p-5 shadow-[0_2px_6px_rgba(0,0,0,0.04),0_16px_40px_rgba(0,0,0,0.07)] ring-2 ring-primary sm:p-7">
                <div className="space-y-5">
                  <div className="flex items-start justify-between gap-3 border-b border-border pb-4">
                    <div>
                      <div className="text-xs font-semibold text-primary tabular-nums">
                        Best Value · Under ₱68k
                      </div>
                      <div className="mt-1 font-heading text-3xl font-semibold tracking-[-0.03em] text-foreground tabular-nums sm:text-4xl">
                        ₱67,585
                        <span className="ml-2 text-xs font-medium text-muted-foreground">
                          CASH
                        </span>
                      </div>
                    </div>
                    <span className="shrink-0 rounded-full bg-status-ok/10 px-3 py-1 text-xs font-semibold text-status-ok tabular-nums">
                      8/8 In-Stock
                    </span>
                  </div>

                  <dl className="divide-y divide-border text-xs sm:text-sm">
                    <div className="flex items-baseline justify-between gap-3 py-2.5 first:pt-0">
                      <dt className="shrink-0 text-muted-foreground">Processor</dt>
                      <dd className="text-right font-semibold text-foreground">
                        AMD Ryzen 5 5600 + AK400
                      </dd>
                    </div>
                    <div className="flex items-baseline justify-between gap-3 py-2.5">
                      <dt className="shrink-0 text-muted-foreground">Board &amp; Wi-Fi</dt>
                      <dd className="text-right font-semibold text-foreground">
                        Asus B550M-A WiFi II
                      </dd>
                    </div>
                    <div className="flex items-baseline justify-between gap-3 py-2.5">
                      <dt className="shrink-0 text-muted-foreground">Graphics</dt>
                      <dd className="text-right font-semibold text-foreground">
                        RTX 5060 8GB GDDR7
                      </dd>
                    </div>
                    <div className="flex items-baseline justify-between gap-3 py-2.5 last:pb-0">
                      <dt className="shrink-0 text-muted-foreground">RAM &amp; SSD</dt>
                      <dd className="text-right font-semibold text-foreground">
                        16GB DDR4 · 500GB NVMe
                      </dd>
                    </div>
                  </dl>
                </div>

                <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4 text-xs">
                  <span className="inline-flex items-center gap-1.5 font-semibold text-status-ok">
                    <CheckCircle className="size-4 shrink-0" weight="fill" aria-hidden="true" />
                    Verified compatible · Sent to Messenger in 1 tap
                  </span>
                  <Link
                    href="/builder?budget=68000&scope=system_unit&useCase=gaming&ready=1"
                    className="pressable inline-flex min-h-9 shrink-0 items-center gap-0.5 font-semibold text-primary hover:underline"
                  >
                    Try it live
                    <CaretRight className="size-3.5" weight="bold" aria-hidden="true" />
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}

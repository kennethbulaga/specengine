"use client";

import { useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Briefcase,
  CheckCircle,
  Desktop,
  DesktopTower,
  GameController,
  Monitor,
  VideoCamera,
} from "@phosphor-icons/react";
import type { BuildScope, PriceMode, UseCase } from "@/data/schemas";
import { formatPhp } from "@/lib/format-quote";
import { cn } from "@/lib/utils";

const BUDGET_PRESETS = [
  { value: 30000, label: "₱30k", hint: "Starter" },
  { value: 45000, label: "₱45k", hint: "Everyday" },
  { value: 60000, label: "₱60k", hint: "Popular" },
  { value: 85000, label: "₱85k", hint: "High-FPS" },
  { value: 120000, label: "₱120k", hint: "Flagship" },
] as const;

const USE_CASE_OPTIONS: {
  value: UseCase;
  title: string;
  subtitle: string;
  icon: typeof GameController;
}[] = [
  {
    value: "gaming",
    title: "Gaming & Esports",
    subtitle: "Valorant, Dota 2, Cyberpunk 2077, and smooth 1080p–1440p gaming.",
    icon: GameController,
  },
  {
    value: "productivity",
    title: "Creator & Editing",
    subtitle: "CapCut, Premiere, Canva, Adobe apps, and multitasking.",
    icon: VideoCamera,
  },
  {
    value: "office",
    title: "Work, School & Office",
    subtitle: "Zoom, 20+ Chrome tabs, spreadsheets, and everyday speed.",
    icon: Briefcase,
  },
];

const SCOPE_OPTIONS: {
  value: BuildScope;
  title: string;
  subtitle: string;
  icon: typeof DesktopTower;
}[] = [
  {
    value: "system_unit",
    title: "System Unit Only",
    subtitle: "Just the PC tower. Best if you already have a monitor.",
    icon: DesktopTower,
  },
  {
    value: "with_monitor",
    title: "PC + IPS Monitor",
    subtitle: "Tower paired with a matching high-refresh or IPS screen.",
    icon: Monitor,
  },
  {
    value: "full_set",
    title: "Complete Full Set",
    subtitle: "Tower, IPS monitor, keyboard, mouse, and headset ready to go.",
    icon: Desktop,
  },
];

interface GuidedOnboardingProps {
  storeName: string;
  budget: number;
  scope: BuildScope;
  useCase: UseCase;
  priceMode: PriceMode;
  minBudget: number;
  maxBudget: number;
  onBudgetChange: (next: number) => void;
  onScopeChange: (next: BuildScope) => void;
  onUseCaseChange: (next: UseCase) => void;
  onPriceModeChange: (next: PriceMode) => void;
  onComplete: () => void;
  onSkip?: () => void;
}

export function GuidedOnboarding({
  storeName,
  budget,
  scope,
  useCase,
  priceMode,
  minBudget,
  maxBudget,
  onBudgetChange,
  onScopeChange,
  onUseCaseChange,
  onPriceModeChange,
  onComplete,
  onSkip,
}: GuidedOnboardingProps) {
  const [step, setStep] = useState<1 | 2 | 3>(1);

  const handleInputChange = (raw: string) => {
    const digits = raw.replace(/[^\d]/g, "");
    if (!digits) {
      onBudgetChange(0);
      return;
    }
    const parsed = Math.min(500000, parseInt(digits, 10));
    onBudgetChange(Number.isNaN(parsed) ? 0 : parsed);
  };

  return (
    <section className="flex flex-1 flex-col justify-center bg-background">
      <div className="mx-auto w-full max-w-3xl px-4 py-10 sm:px-6 sm:py-16">
        {/* Top Progress & Escape Hatch for Power Users */}
        <div className="flex items-center justify-between gap-4 pb-8">
          <div className="flex items-center gap-3">
            {step > 1 ? (
              <button
                type="button"
                onClick={() => setStep((s) => (s > 1 ? ((s - 1) as 1 | 2) : 1))}
                className="pressable inline-flex items-center gap-1 rounded-full bg-[#f5f5f7] px-3 py-1.5 text-xs font-semibold text-foreground hover:bg-black/[0.08]"
              >
                <ArrowLeft className="size-3.5" weight="bold" aria-hidden="true" />
                Back
              </button>
            ) : (
              <span className="text-xs font-semibold text-primary">
                {storeName}
              </span>
            )}
            <span className="text-xs font-medium text-muted-foreground tabular-nums">
              Step {step} of 3
            </span>
          </div>

          <button
            type="button"
            onClick={onSkip ?? onComplete}
            className="pressable text-xs font-medium text-muted-foreground hover:text-foreground"
          >
            Skip to full builder ›
          </button>
        </div>

        {/* 3-Segment Hairline Progress Track */}
        <div
          className="mb-10 grid grid-cols-3 gap-2"
          aria-hidden="true"
        >
          {[1, 2, 3].map((n) => (
            <div
              key={n}
              className="h-1 overflow-hidden rounded-full bg-black/[0.07]"
            >
              <div
                className={cn(
                  "h-full rounded-full bg-primary transition-[width] duration-300 ease-[var(--ease-out)]",
                  n <= step ? "w-full" : "w-0",
                )}
              />
            </div>
          ))}
        </div>

        {/* Step 1: Primary Use Case */}
        {step === 1 && (
          <div key="step-1" className="step-reveal space-y-8">
            <div className="space-y-2">
              <h1 className="font-heading text-3xl font-semibold tracking-[-0.03em] leading-[1.08] text-foreground sm:text-5xl text-balance">
                What will you use this PC for?
              </h1>
              <p className="text-sm leading-relaxed text-muted-foreground sm:text-base">
                Pick your main goal. We will balance the processor, graphics,
                and memory automatically.
              </p>
            </div>

            <div className="grid gap-3.5 sm:grid-cols-3">
              {USE_CASE_OPTIONS.map((opt) => {
                const Icon = opt.icon;
                const active = useCase === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => {
                      onUseCaseChange(opt.value);
                      setStep(2);
                    }}
                    className={cn(
                      "pressable group flex min-h-36 flex-col justify-between rounded-[22px] border p-5 text-left transition-[border-color,background-color,box-shadow] duration-150",
                      active
                        ? "border-2 border-primary bg-[#f5f5f7] shadow-[0_8px_24px_rgba(0,113,227,0.08)]"
                        : "border-border bg-background hover:bg-[#f5f5f7]",
                    )}
                  >
                    <div className="flex items-center justify-between">
                      <span
                        className={cn(
                          "inline-flex size-10 items-center justify-center rounded-2xl",
                          active
                            ? "bg-primary/12 text-primary"
                            : "bg-[#f5f5f7] text-foreground group-hover:bg-background",
                        )}
                      >
                        <Icon
                          className="size-5"
                          weight="duotone"
                          aria-hidden="true"
                        />
                      </span>
                      {active && (
                        <CheckCircle
                          className="size-5 text-primary"
                          weight="fill"
                          aria-hidden="true"
                        />
                      )}
                    </div>

                    <div className="mt-5 space-y-1">
                      <div className="font-heading text-base font-semibold tracking-[-0.015em] text-foreground">
                        {opt.title}
                      </div>
                      <p className="text-xs leading-relaxed text-muted-foreground">
                        {opt.subtitle}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Step 2: Setup Scope */}
        {step === 2 && (
          <div key="step-2" className="step-reveal space-y-8">
            <div className="space-y-2">
              <h1 className="font-heading text-3xl font-semibold tracking-[-0.03em] leading-[1.08] text-foreground sm:text-5xl text-balance">
                What should be in the quote?
              </h1>
              <p className="text-sm leading-relaxed text-muted-foreground sm:text-base">
                Tell us if you need a monitor or desk accessories included in
                your budget.
              </p>
            </div>

            <div className="grid gap-3.5 sm:grid-cols-3">
              {SCOPE_OPTIONS.map((opt) => {
                const Icon = opt.icon;
                const active = scope === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => {
                      onScopeChange(opt.value);
                      setStep(3);
                    }}
                    className={cn(
                      "pressable group flex min-h-36 flex-col justify-between rounded-[22px] border p-5 text-left transition-[border-color,background-color,box-shadow] duration-150",
                      active
                        ? "border-2 border-primary bg-[#f5f5f7] shadow-[0_8px_24px_rgba(0,113,227,0.08)]"
                        : "border-border bg-background hover:bg-[#f5f5f7]",
                    )}
                  >
                    <div className="flex items-center justify-between">
                      <span
                        className={cn(
                          "inline-flex size-10 items-center justify-center rounded-2xl",
                          active
                            ? "bg-primary/12 text-primary"
                            : "bg-[#f5f5f7] text-foreground group-hover:bg-background",
                        )}
                      >
                        <Icon
                          className="size-5"
                          weight="duotone"
                          aria-hidden="true"
                        />
                      </span>
                      {active && (
                        <CheckCircle
                          className="size-5 text-primary"
                          weight="fill"
                          aria-hidden="true"
                        />
                      )}
                    </div>

                    <div className="mt-5 space-y-1">
                      <div className="font-heading text-base font-semibold tracking-[-0.015em] text-foreground">
                        {opt.title}
                      </div>
                      <p className="text-xs leading-relaxed text-muted-foreground">
                        {opt.subtitle}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Step 3: Target Budget */}
        {step === 3 && (
          <div key="step-3" className="step-reveal space-y-8">
            <div className="space-y-2">
              <h1 className="font-heading text-3xl font-semibold tracking-[-0.03em] leading-[1.08] text-foreground sm:text-5xl text-balance">
                What is your target budget?
              </h1>
              <p className="text-sm leading-relaxed text-muted-foreground sm:text-base tabular-nums">
                We will generate three compatible in-stock builds around your
                budget (in-stock range {formatPhp(minBudget)}–
                {formatPhp(maxBudget)}).
              </p>
            </div>

            <div className="space-y-5 rounded-[22px] bg-[#f5f5f7] p-6 sm:p-7">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label
                  htmlFor="onboarding-budget"
                  className="text-xs font-semibold text-muted-foreground"
                >
                  Target Budget (PHP)
                </label>

                <div
                  role="group"
                  aria-label="Pricing mode"
                  className="inline-flex rounded-full bg-black/[0.06] p-0.5"
                >
                  {(["cash", "srp"] as const).map((mode) => (
                    <button
                      key={mode}
                      type="button"
                      onClick={() => onPriceModeChange(mode)}
                      aria-pressed={priceMode === mode}
                      className={cn(
                        "pressable rounded-full px-3 py-1 text-xs font-medium",
                        priceMode === mode
                          ? "bg-background font-semibold text-foreground shadow-xs"
                          : "text-muted-foreground hover:text-foreground",
                      )}
                    >
                      {mode === "cash" ? "Cash Discount" : "SRP / Card"}
                    </button>
                  ))}
                </div>
              </div>

              <div className="relative">
                <span
                  className="pointer-events-none absolute top-1/2 left-5 -translate-y-1/2 font-heading text-2xl font-semibold text-muted-foreground"
                  aria-hidden="true"
                >
                  ₱
                </span>
                <input
                  id="onboarding-budget"
                  type="text"
                  inputMode="numeric"
                  enterKeyHint="done"
                  value={budget > 0 ? budget.toLocaleString("en-PH") : ""}
                  onChange={(e) => handleInputChange(e.target.value)}
                  placeholder="35,000"
                  className="h-14 w-full rounded-2xl border border-input bg-background pr-5 pl-11 font-heading text-2xl font-semibold text-foreground tabular-nums outline-none transition-[border-color,box-shadow] duration-150 focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/25"
                />
              </div>

              <div className="grid grid-cols-3 gap-2 sm:grid-cols-5">
                {BUDGET_PRESETS.map((preset) => {
                  const active = budget === preset.value;
                  return (
                    <button
                      key={preset.value}
                      type="button"
                      onClick={() => onBudgetChange(preset.value)}
                      className={cn(
                        "pressable flex flex-col items-center justify-center rounded-xl py-2.5 text-center transition-colors",
                        active
                          ? "bg-foreground text-background"
                          : "bg-background text-foreground shadow-[0_1px_3px_rgba(0,0,0,0.04)] hover:bg-black/[0.04]",
                      )}
                    >
                      <span className="text-sm font-semibold tabular-nums">
                        {preset.label}
                      </span>
                      <span
                        className={cn(
                          "text-[10px]",
                          active ? "text-background/75" : "text-muted-foreground",
                        )}
                      >
                        {preset.hint}
                      </span>
                    </button>
                  );
                })}
              </div>

              <div className="pt-2">
                <button
                  type="button"
                  onClick={onComplete}
                  className="pressable inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-full bg-primary px-6 text-sm font-semibold text-primary-foreground hover:bg-primary/90 sm:w-auto"
                >
                  Show my 3 compatible builds
                  <ArrowRight className="size-4" weight="bold" aria-hidden="true" />
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}

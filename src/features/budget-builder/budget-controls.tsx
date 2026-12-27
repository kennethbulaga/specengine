"use client";

import type { BuildScope, PriceMode, UseCase } from "@/data/schemas";
import { cn } from "@/lib/utils";

const BUDGET_PRESETS = [30000, 45000, 60000, 85000, 120000];

const SCOPES: { value: BuildScope; label: string }[] = [
  { value: "system_unit", label: "System Unit" },
  { value: "with_monitor", label: "With Monitor" },
  { value: "full_set", label: "Full Set" },
];

const USE_CASES: { value: UseCase; label: string }[] = [
  { value: "gaming", label: "Gaming" },
  { value: "productivity", label: "Creator" },
  { value: "office", label: "Office" },
];

/**
 * Apple macOS-style gliding segmented control via Emil Kowalski clip-path inset().
 */
function AppleSegmented<T extends string>({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: { value: T; label: string }[];
  value: T;
  onChange: (next: T) => void;
}) {
  const activeIndex = Math.max(
    0,
    options.findIndex((o) => o.value === value),
  );
  const step = 100 / options.length;
  const leftInset = activeIndex * step;
  const rightInset = 100 - (activeIndex + 1) * step;

  return (
    <div
      role="radiogroup"
      aria-label={label}
      className="relative grid rounded-full bg-black/[0.06] p-1"
      style={{ gridTemplateColumns: `repeat(${options.length}, minmax(0, 1fr))` }}
    >
      {options.map((item) => (
        <button
          key={item.value}
          type="button"
          role="radio"
          aria-checked={item.value === value}
          onClick={() => onChange(item.value)}
          className="pressable relative z-10 min-h-9 rounded-full px-2.5 text-xs font-medium whitespace-nowrap text-muted-foreground transition-colors hover:text-foreground sm:text-[13px]"
        >
          {item.label}
        </button>
      ))}

      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-1 z-20 grid rounded-full bg-background text-foreground shadow-[0_1px_4px_rgba(0,0,0,0.08)]"
        style={{
          gridTemplateColumns: `repeat(${options.length}, minmax(0, 1fr))`,
          clipPath: `inset(0 ${rightInset}% 0 ${leftInset}% round 9999px)`,
          transition: "clip-path 220ms var(--ease-out)",
        }}
      >
        {options.map((item) => (
          <span
            key={item.value}
            className="flex min-h-9 items-center justify-center px-2.5 text-xs font-semibold whitespace-nowrap sm:text-[13px]"
          >
            {item.label}
          </span>
        ))}
      </div>
    </div>
  );
}

interface BudgetControlsProps {
  budget: number;
  scope: BuildScope;
  useCase: UseCase;
  priceMode: PriceMode;
  onBudgetChange: (next: number) => void;
  onScopeChange: (next: BuildScope) => void;
  onUseCaseChange: (next: UseCase) => void;
  onPriceModeChange: (next: PriceMode) => void;
}

export function BudgetControls({
  budget,
  scope,
  useCase,
  priceMode,
  onBudgetChange,
  onScopeChange,
  onUseCaseChange,
  onPriceModeChange,
}: BudgetControlsProps) {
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
    <div className="min-w-0 space-y-6">
      <div className="grid gap-6 lg:grid-cols-12 lg:items-end">
        {/* Budget Input */}
        <div className="min-w-0 space-y-2 lg:col-span-4">
          <div className="flex items-center justify-between gap-2">
            <label
              htmlFor="budget-input"
              className="text-xs font-medium text-muted-foreground"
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
                    "pressable rounded-full px-2.5 py-0.5 text-xs font-medium",
                    priceMode === mode
                      ? "bg-background font-semibold text-foreground shadow-xs"
                      : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  {mode === "cash" ? "Cash" : "SRP"}
                </button>
              ))}
            </div>
          </div>

          <div className="relative">
            <span
              className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-base font-semibold text-muted-foreground"
              aria-hidden="true"
            >
              ₱
            </span>
            <input
              id="budget-input"
              type="text"
              inputMode="numeric"
              enterKeyHint="done"
              value={budget > 0 ? budget.toLocaleString("en-PH") : ""}
              onChange={(e) => handleInputChange(e.target.value)}
              placeholder="35,000"
              className="h-11 w-full rounded-full border border-input bg-background pr-4 pl-8 text-base font-semibold text-foreground tabular-nums outline-none transition-[border-color,box-shadow] duration-150 focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/25"
            />
          </div>
        </div>

        {/* Scope */}
        <div className="min-w-0 space-y-2 lg:col-span-5">
          <span className="block text-xs font-medium text-muted-foreground">
            Setup Scope
          </span>
          <AppleSegmented
            label="Build scope"
            options={SCOPES}
            value={scope}
            onChange={onScopeChange}
          />
        </div>

        {/* Workload */}
        <div className="min-w-0 space-y-2 lg:col-span-3">
          <span className="block text-xs font-medium text-muted-foreground">
            Workload
          </span>
          <AppleSegmented
            label="Primary use case"
            options={USE_CASES}
            value={useCase}
            onChange={onUseCaseChange}
          />
        </div>
      </div>

      {/* Clean Quick Budget Presets */}
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-xs text-muted-foreground">Popular budgets</span>
        {BUDGET_PRESETS.map((preset) => {
          const active = budget === preset;
          return (
            <button
              key={preset}
              type="button"
              onClick={() => onBudgetChange(preset)}
              className={cn(
                "pressable min-h-8 rounded-full px-3.5 text-xs font-medium tabular-nums",
                active
                  ? "bg-foreground font-semibold text-background"
                  : "bg-background text-foreground shadow-[0_1px_2px_rgba(0,0,0,0.06)] hover:bg-black/[0.04]",
              )}
            >
              ₱{(preset / 1000).toFixed(0)}k
            </button>
          );
        })}
      </div>
    </div>
  );
}

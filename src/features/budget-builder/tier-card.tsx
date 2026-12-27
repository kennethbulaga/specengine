"use client";

import { CaretRight, Check } from "@phosphor-icons/react";
import type { PriceMode } from "@/data/schemas";
import type { BuildTier } from "@/engine/solver";
import {
  DISPLAY_SLOT_ORDER,
  formatPhp,
  formatShortGpuName,
} from "@/lib/format-quote";
import { cn } from "@/lib/utils";

interface TierCardProps {
  tier: BuildTier;
  index: number;
  priceMode: PriceMode;
  isSelected: boolean;
  upgradeReason?: string;
  onSelect: () => void;
  onInspectSpecs: () => void;
  onCustomize: () => void;
}

export function TierCard({
  tier,
  priceMode,
  isSelected,
  upgradeReason,
  onSelect,
  onInspectSpecs,
  onCustomize,
}: TierCardProps) {
  const displayTotal = priceMode === "cash" ? tier.cashTotal : tier.srpTotal;
  const altTotal = priceMode === "cash" ? tier.srpTotal : tier.cashTotal;
  const hasWifi = Boolean(tier.parts.motherboard.compat.hasWifi);
  const psuTier = tier.parts.psu.compat.splPsuTier;

  const cpuShort = tier.parts.cpu.name.split(" (")[0];
  const gpuShort = tier.parts.gpu
    ? `${formatShortGpuName(tier.parts.gpu.name)} · ${tier.parts.gpu.specs[0] ?? "Discrete GPU"}`
    : "Integrated Graphics";
  const memoryLine = `${tier.parts.ram.compat.capacityGb}GB ${tier.parts.ram.compat.memoryType} · ${
    tier.parts.storage.compat.capacityGb === 1000
      ? "1TB"
      : `${tier.parts.storage.compat.capacityGb}GB`
  } NVMe`;

  const presentCount = DISPLAY_SLOT_ORDER.filter((slot) =>
    Boolean(tier.parts[slot]),
  ).length;

  return (
    <article
      className={cn(
        "flex min-w-0 flex-col rounded-[22px] bg-background p-6 transition-[box-shadow,transform] duration-200 ease-[var(--ease-out)] sm:p-7",
        tier.highlighted
          ? "shadow-[0_12px_36px_rgba(0,0,0,0.08)] ring-2 ring-primary"
          : isSelected
            ? "shadow-[0_8px_28px_rgba(0,0,0,0.06)] ring-2 ring-foreground"
            : "shadow-[0_2px_12px_rgba(0,0,0,0.04)]",
      )}
    >
      {/* Clean Apple Compare Header */}
      <div className="space-y-1">
        <h3
          className={cn(
            "text-sm font-semibold tracking-[-0.01em]",
            tier.highlighted ? "text-primary" : "text-muted-foreground",
          )}
        >
          {tier.label}
        </h3>
        <div className="font-heading text-4xl font-semibold tracking-[-0.035em] text-foreground tabular-nums">
          {formatPhp(displayTotal)}
        </div>
        <p className="text-xs text-muted-foreground tabular-nums">
          {priceMode === "cash" ? "Cash" : "SRP"} ·{" "}
          {priceMode === "cash" ? "SRP" : "Cash"} {formatPhp(altTotal)}
        </p>
      </div>

      {/* Primary Hardware Specs */}
      <div className="mt-6 space-y-2 border-t border-border pt-5 text-sm">
        <div className="font-semibold text-foreground">{cpuShort}</div>
        <div className="font-semibold text-foreground">{gpuShort}</div>
        <div className="text-muted-foreground">{memoryLine}</div>
        {tier.parts.monitor && (
          <div className="truncate text-muted-foreground">
            {tier.parts.monitor.name}
          </div>
        )}
      </div>

      {/* Plain-English Upgrade Callout & Quiet Spec Meta */}
      <div className="mt-5 space-y-3">
        {upgradeReason ? (
          <p className="text-xs font-semibold leading-relaxed text-primary">
            {upgradeReason}
          </p>
        ) : tier.deltaCallout ? (
          <p className="text-xs font-semibold leading-relaxed text-primary tabular-nums">
            {tier.deltaCallout}
          </p>
        ) : (
          <p className="text-xs leading-relaxed text-muted-foreground">
            {tier.subtitle}
          </p>
        )}

        <div className="space-y-1.5">
          <div
            className="flex h-1 w-full overflow-hidden rounded-full bg-black/[0.06]"
            aria-label={`Budget split: GPU ${tier.split.gpuPercent}%, CPU ${tier.split.cpuPercent}%, Platform ${tier.split.platformPercent}%`}
          >
            {tier.split.gpuPercent > 0 && (
              <div
                className="h-full bg-primary transition-[width] duration-300 ease-[var(--ease-out)]"
                style={{ width: `${tier.split.gpuPercent}%` }}
              />
            )}
            <div
              className="h-full bg-foreground transition-[width] duration-300 ease-[var(--ease-out)]"
              style={{ width: `${tier.split.cpuPercent}%` }}
            />
            <div
              className="h-full bg-black/20 transition-[width] duration-300 ease-[var(--ease-out)]"
              style={{ width: `${tier.split.platformPercent}%` }}
            />
          </div>
          <p className="text-[11px] text-muted-foreground tabular-nums">
            {hasWifi ? "Wi-Fi Built-in" : "Ethernet"}
            {psuTier
              ? ` · Tier ${psuTier} ${tier.compatibility.power.psuWattage}W PSU`
              : ""}
          </p>
        </div>
      </div>

      {/* Full Spec Sheet Dialog Trigger (keeps all 3 cards equal height) */}
      <div className="mt-4 border-t border-border pt-3">
        <button
          type="button"
          onClick={onInspectSpecs}
          className="pressable inline-flex min-h-9 w-full items-center justify-between text-xs font-medium text-muted-foreground hover:text-foreground"
        >
          <span>Full specs ({presentCount} parts)</span>
          <CaretRight className="size-3.5" weight="bold" aria-hidden="true" />
        </button>
      </div>

      {/* Apple-Style Action Pair: Pill CTA + Quiet Blue Chevron Link */}
      <div className="mt-auto space-y-2.5 pt-5">
        <button
          type="button"
          onClick={onSelect}
          className={cn(
            "pressable inline-flex min-h-11 w-full items-center justify-center gap-1.5 rounded-full px-4 text-sm font-semibold",
            tier.highlighted
              ? "bg-primary text-primary-foreground hover:bg-primary/90"
              : isSelected
                ? "bg-foreground text-background"
                : "bg-[#f5f5f7] text-foreground hover:bg-black/[0.08]",
          )}
        >
          {isSelected && <Check className="size-4" weight="bold" aria-hidden="true" />}
          {isSelected ? "Selected" : `Select ${tier.label}`}
        </button>

        <button
          type="button"
          onClick={onCustomize}
          className="pressable inline-flex min-h-9 w-full items-center justify-center gap-0.5 text-xs font-medium text-primary hover:underline"
        >
          Customize parts
          <CaretRight className="size-3.5" weight="bold" aria-hidden="true" />
        </button>
      </div>
    </article>
  );
}

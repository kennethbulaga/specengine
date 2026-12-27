"use client";

import { CaretRight, CheckCircle, Sparkle } from "@phosphor-icons/react";
import type {
  BuildParts,
  PartCategory,
  PriceMode,
  UseCase,
} from "@/data/schemas";
import { describeBuildCapabilities } from "@/engine/capabilities";
import { getBuildPrice } from "@/engine/scoring";
import { formatPhp, formatShortGpuName } from "@/lib/format-quote";
import { cn } from "@/lib/utils";

interface RigShowcaseProps {
  parts: BuildParts;
  label: string;
  priceMode: PriceMode;
  useCase: UseCase;
  onCustomizeSlot: (slot?: PartCategory) => void;
  onExport: () => void;
}

export function RigShowcase({
  parts,
  label,
  priceMode,
  useCase,
  onCustomizeSlot,
  onExport,
}: RigShowcaseProps) {
  const total = getBuildPrice(parts, priceMode);
  const capability = describeBuildCapabilities(parts, useCase);

  const cpuShort = parts.cpu.name
    .replace(/^(AMD|Intel)\s+/i, "")
    .split(" (")[0];
  const gpuShort = parts.gpu ? formatShortGpuName(parts.gpu.name) : "Integrated iGPU";
  const memoryShort = `${parts.ram.compat.capacityGb}GB · ${
    parts.storage.compat.capacityGb === 1000
      ? "1TB"
      : `${parts.storage.compat.capacityGb}GB`
  } NVMe`;

  const specItems: { slot: PartCategory; label: string; value: string }[] = [
    { slot: "cpu", label: "Processor", value: cpuShort },
    { slot: "gpu", label: "Graphics", value: gpuShort },
    { slot: "ram", label: "Memory & SSD", value: memoryShort },
    parts.monitor
      ? {
          slot: "monitor",
          label: "Display",
          value: parts.monitor.specs[0] ?? '24" IPS',
        }
      : {
          slot: "motherboard",
          label: "Connectivity",
          value: parts.motherboard.compat.hasWifi ? "Built-in Wi-Fi" : "Wired LAN",
        },
  ];

  return (
    <div className="w-full min-w-0 rounded-[22px] bg-[#f5f5f7] p-5 text-left sm:p-7">
      {/* Top Summary Bar: Selected Tier + Plain-English Verdict + Actions */}
      <div className="flex flex-col justify-between gap-4 border-b border-border pb-5 md:flex-row md:items-end">
        <div className="min-w-0 space-y-1.5">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="font-semibold text-primary">{label}</span>
            <span className="text-muted-foreground">·</span>
            <span className="inline-flex items-center gap-1 font-medium text-status-ok">
              <CheckCircle className="size-4" weight="fill" aria-hidden="true" />
              Verified compatible
            </span>
          </div>
          <p className="max-w-2xl text-base font-semibold tracking-[-0.015em] text-foreground sm:text-lg">
            {capability.headline}
          </p>
        </div>

        <div className="flex shrink-0 flex-wrap items-center gap-3">
          <div className="text-left md:text-right">
            <div className="text-[11px] font-medium text-muted-foreground uppercase">
              {priceMode} total
            </div>
            <div className="font-heading text-2xl font-semibold tracking-[-0.03em] text-foreground tabular-nums">
              {formatPhp(total)}
            </div>
          </div>

          <button
            type="button"
            onClick={onExport}
            className="pressable inline-flex min-h-10 items-center justify-center rounded-full bg-primary px-5 text-xs font-semibold text-primary-foreground hover:bg-primary/90"
          >
            Send Quote
          </button>
          <button
            type="button"
            onClick={() => onCustomizeSlot()}
            className="pressable inline-flex min-h-10 items-center justify-center gap-1 rounded-full bg-background px-4 text-xs font-semibold text-foreground shadow-[0_1px_4px_rgba(0,0,0,0.05)] hover:bg-black/[0.04]"
          >
            <Sparkle className="size-4 text-primary" weight="duotone" aria-hidden="true" />
            Quick Upgrades &amp; Parts
          </button>
        </div>
      </div>

      {/* Plain-English Real-World Capability Readout (for non-tech buyers) */}
      <div className="grid gap-3 py-5 sm:grid-cols-3">
        {capability.rows.map((row) => (
          <div
            key={row.label}
            className="rounded-2xl bg-background p-4 shadow-[0_1px_4px_rgba(0,0,0,0.04)]"
          >
            <div className="text-[11px] font-medium text-muted-foreground">
              {row.label}
            </div>
            <div
              className={cn(
                "mt-1 text-sm font-semibold",
                row.tone === "great"
                  ? "text-foreground"
                  : row.tone === "good"
                    ? "text-foreground"
                    : "text-muted-foreground",
              )}
            >
              {row.verdict}
            </div>
            <div className="mt-0.5 text-xs text-muted-foreground">
              {row.detail}
            </div>
          </div>
        ))}
      </div>

      {/* Clickable Hairline Spec Strip (jump straight into any component slot) */}
      <div className="grid divide-y divide-border border-t border-border sm:grid-cols-4 sm:divide-x sm:divide-y-0">
        {specItems.map((item) => (
          <button
            key={item.slot}
            type="button"
            onClick={() => onCustomizeSlot(item.slot)}
            className="pressable group flex min-h-11 w-full min-w-0 items-center justify-between gap-3 overflow-hidden py-2.5 text-left sm:flex-col sm:items-start sm:justify-start sm:gap-1 sm:px-4 sm:pt-3 sm:pb-1 sm:first:pl-0 sm:last:pr-0"
          >
            <span className="shrink-0 text-[11px] font-medium text-muted-foreground">
              {item.label}
            </span>
            <span className="flex min-w-0 items-center justify-end gap-0.5 text-sm font-semibold text-foreground group-hover:text-primary sm:w-full sm:justify-start">
              <span className="truncate" title={item.value}>
                {item.value}
              </span>
              <CaretRight
                className="size-3.5 shrink-0 text-primary opacity-60 transition-opacity duration-150 sm:opacity-0 sm:group-hover:opacity-100"
                weight="bold"
                aria-hidden="true"
              />
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}

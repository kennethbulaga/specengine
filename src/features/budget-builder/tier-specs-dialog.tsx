"use client";

import {
  CheckCircle,
  Lightning,
  SlidersHorizontal,
  X,
} from "@phosphor-icons/react";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import type { PriceMode, UseCase } from "@/data/schemas";
import { describeBuildCapabilities } from "@/engine/capabilities";
import { getPartPrice } from "@/engine/scoring";
import type { BuildTier } from "@/engine/solver";
import {
  DISPLAY_SLOT_ORDER,
  SLOT_LABELS,
  formatPhp,
} from "@/lib/format-quote";

interface TierSpecsDialogProps {
  tier: BuildTier | null;
  priceMode: PriceMode;
  useCase: UseCase;
  onClose: () => void;
  onSelectAndCustomize: (tier: BuildTier) => void;
  onSelectAndExport: (tier: BuildTier) => void;
}

export function TierSpecsDialog({
  tier,
  priceMode,
  useCase,
  onClose,
  onSelectAndCustomize,
  onSelectAndExport,
}: TierSpecsDialogProps) {
  if (!tier) return null;

  const displayTotal = priceMode === "cash" ? tier.cashTotal : tier.srpTotal;
  const altTotal = priceMode === "cash" ? tier.srpTotal : tier.cashTotal;
  const capability = describeBuildCapabilities(tier.parts, useCase);
  const { power } = tier.compatibility;

  return (
    <Dialog open={Boolean(tier)} onOpenChange={(open) => !open && onClose()}>
      <DialogContent
        showCloseButton={false}
        className="flex max-h-[88dvh] w-full max-w-[calc(100%-2rem)] flex-col gap-0 overflow-hidden rounded-[24px] bg-background p-0 shadow-[0_24px_80px_rgba(0,0,0,0.2)] sm:max-w-2xl"
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-border px-6 py-5">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="font-semibold text-primary">{tier.label}</span>
              <span className="text-muted-foreground">·</span>
              <span className="inline-flex items-center gap-1 font-medium text-status-ok">
                <CheckCircle className="size-3.5" weight="fill" aria-hidden="true" />
                Verified compatible
              </span>
            </div>
            <DialogTitle className="font-heading text-2xl font-semibold tracking-[-0.03em] text-foreground tabular-nums">
              {formatPhp(displayTotal)}
              <span className="ml-2 text-xs font-normal text-muted-foreground">
                {priceMode === "cash" ? "Cash" : "SRP"} ·{" "}
                {priceMode === "cash" ? "SRP" : "Cash"} {formatPhp(altTotal)}
              </span>
            </DialogTitle>
            <DialogDescription className="text-xs text-muted-foreground">
              {capability.headline}
            </DialogDescription>
          </div>

          <DialogClose
            render={
              <button
                type="button"
                aria-label="Close spec sheet"
                className="pressable inline-flex size-9 shrink-0 items-center justify-center rounded-full bg-[#f5f5f7] text-foreground hover:bg-black/[0.08]"
              />
            }
          >
            <X className="size-4" aria-hidden="true" />
          </DialogClose>
        </div>

        {/* Scrollable Body */}
        <div className="sheet-scroll flex-1 space-y-5 px-6 py-5">
          {/* Capability + Power Strip */}
          <div className="grid gap-2.5 sm:grid-cols-3">
            {capability.rows.map((row) => (
              <div
                key={row.label}
                className="rounded-xl bg-[#f5f5f7] px-3.5 py-2.5"
              >
                <div className="text-[11px] text-muted-foreground">
                  {row.label.split(" (")[0]}
                </div>
                <div className="mt-0.5 text-xs font-semibold text-foreground">
                  {row.verdict}
                </div>
              </div>
            ))}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-[#f5f5f7] px-4 py-2.5 text-xs text-muted-foreground tabular-nums">
            <span className="inline-flex items-center gap-1.5 font-medium text-foreground">
              <Lightning className="size-3.5 text-primary" weight="fill" aria-hidden="true" />
              Estimated load: {power.estimatedWatts}W / {power.psuWattage}W PSU
            </span>
            <span>{power.headroomPercent}% safety headroom</span>
          </div>

          {/* Complete Open Hairline Parts Table */}
          <dl className="divide-y divide-border border-t-2 border-foreground border-b">
            {DISPLAY_SLOT_ORDER.map((slot) => {
              const part = tier.parts[slot];
              if (!part) return null;
              return (
                <div
                  key={slot}
                  className="flex items-baseline justify-between gap-4 py-3 text-xs"
                >
                  <div className="min-w-0 space-y-0.5">
                    <dt className="text-[11px] font-medium text-muted-foreground">
                      {SLOT_LABELS[slot]}
                    </dt>
                    <dd className="font-semibold text-foreground">
                      {part.name}
                    </dd>
                    <dd className="text-[11px] text-muted-foreground">
                      {part.specs.join(" · ")}
                    </dd>
                  </div>
                  <div className="shrink-0 text-right tabular-nums">
                    <div className="font-semibold text-foreground">
                      {formatPhp(getPartPrice(part, priceMode))}
                    </div>
                  </div>
                </div>
              );
            })}
          </dl>
        </div>

        {/* Sticky Footer Actions */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border bg-background px-6 py-4">
          <button
            type="button"
            onClick={() => onSelectAndCustomize(tier)}
            className="pressable inline-flex min-h-11 items-center gap-1.5 rounded-full bg-[#f5f5f7] px-4 text-xs font-semibold text-foreground hover:bg-black/[0.08]"
          >
            <SlidersHorizontal className="size-4" weight="bold" aria-hidden="true" />
            Customize Parts
          </button>

          <button
            type="button"
            onClick={() => onSelectAndExport(tier)}
            className="pressable inline-flex min-h-11 items-center rounded-full bg-primary px-6 text-sm font-semibold text-primary-foreground hover:bg-primary/90"
          >
            Send Quote
          </button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

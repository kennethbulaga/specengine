"use client";

import {
  CheckCircle,
  PaperPlaneTilt,
  SlidersHorizontal,
  Warning,
} from "@phosphor-icons/react";
import type { PriceMode } from "@/data/schemas";
import type { CompatibilityResult } from "@/engine/compatibility";
import { formatPhp } from "@/lib/format-quote";

interface StickyQuoteBarProps {
  label: string;
  total: number;
  priceMode: PriceMode;
  compatibility: CompatibilityResult;
  onCustomize: () => void;
  onExport: () => void;
}

export function StickyQuoteBar({
  label,
  total,
  priceMode,
  compatibility,
  onCustomize,
  onExport,
}: StickyQuoteBarProps) {
  return (
    <div className="surface-floating safe-bottom sticky bottom-0 z-30 border-t border-border">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-2.5 sm:px-6 sm:py-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <span className="truncate text-xs font-semibold text-muted-foreground">
              {label}
            </span>
            {compatibility.compatible ? (
              <span className="hidden shrink-0 items-center gap-1 text-xs font-semibold text-status-ok sm:inline-flex">
                <CheckCircle className="size-4" weight="fill" aria-hidden="true" />
                Compatible
              </span>
            ) : (
              <span className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-destructive">
                <Warning className="size-4" weight="fill" aria-hidden="true" />
                {compatibility.hardErrors.length} issue
              </span>
            )}
          </div>
          <div className="flex items-baseline gap-1.5">
            <span className="text-lg font-semibold tracking-[-0.02em] text-foreground tabular-nums sm:text-2xl">
              {formatPhp(total)}
            </span>
            <span className="text-[11px] text-muted-foreground uppercase">
              {priceMode}
            </span>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            onClick={onCustomize}
            aria-label="Customize parts"
            className="pressable inline-flex min-h-10 items-center gap-1.5 rounded-full border border-border bg-background px-3.5 text-xs font-semibold text-foreground hover:bg-muted sm:min-h-11 sm:text-sm"
          >
            <SlidersHorizontal className="size-3.5 sm:size-4" weight="bold" aria-hidden="true" />
            <span>Swap</span>
          </button>

          <button
            type="button"
            onClick={onExport}
            className="pressable inline-flex min-h-10 items-center gap-1.5 rounded-full bg-primary px-4 text-xs font-semibold text-primary-foreground hover:bg-primary/90 sm:min-h-11 sm:px-5 sm:text-sm"
          >
            <PaperPlaneTilt className="size-3.5 sm:size-4" weight="fill" aria-hidden="true" />
            Get Quote
          </button>
        </div>
      </div>
    </div>
  );
}

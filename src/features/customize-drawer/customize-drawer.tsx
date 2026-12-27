"use client";

import { useEffect, useMemo, useState } from "react";
import {
  ArrowCounterClockwise,
  Check,
  CheckCircle,
  Lightning,
  Sparkle,
  Warning,
  X,
} from "@phosphor-icons/react";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Drawer,
  DrawerClose,
  DrawerContent,
  DrawerDescription,
  DrawerFooter,
  DrawerHeader,
  DrawerTitle,
} from "@/components/ui/drawer";
import type {
  BuildParts,
  CatalogPart,
  PartCategory,
  PriceMode,
  UseCase,
} from "@/data/schemas";
import {
  SLOT_PLAIN_HINTS,
  describeBuildCapabilities,
  getQuickUpgrades,
} from "@/engine/capabilities";
import {
  checkCompatibility,
  checkSwapCompatibility,
} from "@/engine/compatibility";
import { getBuildPrice, getPartPrice } from "@/engine/scoring";
import {
  DISPLAY_SLOT_ORDER,
  SLOT_LABELS,
  formatPhp,
  formatPhpDelta,
} from "@/lib/format-quote";
import { cn } from "@/lib/utils";

const OPTIONAL_SLOTS = new Set<PartCategory>([
  "gpu",
  "cooler",
  "monitor",
  "peripherals",
]);

type CustomizeTab = "quick" | "parts";

interface CustomizeDrawerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  initialSlot?: PartCategory;
  parts: BuildParts;
  catalog: CatalogPart[];
  priceMode: PriceMode;
  useCase: UseCase;
  onSwapPart: (category: PartCategory, part: CatalogPart | undefined) => void;
  onReset: () => void;
  onExport: () => void;
}

export function CustomizeDrawer({
  open,
  onOpenChange,
  initialSlot,
  parts,
  catalog,
  priceMode,
  useCase,
  onSwapPart,
  onReset,
  onExport,
}: CustomizeDrawerProps) {
  const [selectedSlot, setSelectedSlot] = useState<PartCategory>(
    initialSlot ?? "gpu",
  );
  const [lastInitialSlot, setLastInitialSlot] = useState<
    PartCategory | undefined
  >(initialSlot);
  const [tab, setTab] = useState<CustomizeTab>("quick");
  const [isWideDesktop, setIsWideDesktop] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia("(min-width: 1024px)");
    const update = () => setIsWideDesktop(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);

  if (initialSlot && initialSlot !== lastInitialSlot) {
    setSelectedSlot(initialSlot);
    setLastInitialSlot(initialSlot);
    setTab("parts");
  }
  const activeSlot = selectedSlot;

  const selectSlot = (slot: PartCategory) => {
    setSelectedSlot(slot);
    setTab("parts");
  };

  const compat = useMemo(
    () => checkCompatibility(parts, useCase),
    [parts, useCase],
  );

  const capability = useMemo(
    () => describeBuildCapabilities(parts, useCase),
    [parts, useCase],
  );

  const quickUpgrades = useMemo(
    () => getQuickUpgrades(parts, catalog, priceMode),
    [parts, catalog, priceMode],
  );

  const affectedSlotSet = useMemo(() => {
    const set = new Set<PartCategory>();
    for (const err of compat.hardErrors) {
      for (const s of err.affectedSlots) set.add(s);
    }
    return set;
  }, [compat.hardErrors]);

  const total = getBuildPrice(parts, priceMode);
  const currentSlotPart = parts[activeSlot];
  const currentSlotPrice = currentSlotPart
    ? getPartPrice(currentSlotPart, priceMode)
    : 0;

  const slotCandidates = useMemo(() => {
    const list = catalog
      .filter((p) => p.category === activeSlot && p.inStock)
      .sort((a, b) => getPartPrice(a, priceMode) - getPartPrice(b, priceMode));

    return list.map((candidate) => {
      const swapCheck = checkSwapCompatibility(parts, activeSlot, candidate);
      return {
        part: candidate,
        compatible: swapCheck.compatible,
        reason: swapCheck.reason,
        delta: getPartPrice(candidate, priceMode) - currentSlotPrice,
      };
    });
  }, [catalog, activeSlot, parts, priceMode, currentSlotPrice]);

  const noneCheck = useMemo(() => {
    if (!OPTIONAL_SLOTS.has(activeSlot)) return null;
    return checkSwapCompatibility(parts, activeSlot, undefined);
  }, [activeSlot, parts]);

  const loadPercent =
    compat.power.psuWattage > 0
      ? Math.min(
          100,
          Math.round(
            (compat.power.estimatedWatts / compat.power.psuWattage) * 100,
          ),
        )
      : 100;

  // Shared Mode Switcher: Quick Upgrades (Beginner) vs All Parts (Enthusiast)
  const modeToggle = (
    <div
      role="tablist"
      aria-label="Customization mode"
      className="inline-flex rounded-full bg-[#f5f5f7] p-1 text-xs"
    >
      <button
        type="button"
        role="tab"
        aria-selected={tab === "quick"}
        onClick={() => setTab("quick")}
        className={cn(
          "pressable inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 font-semibold transition-colors",
          tab === "quick"
            ? "bg-foreground text-background"
            : "text-muted-foreground hover:text-foreground",
        )}
      >
        <Sparkle className="size-3.5" weight="duotone" aria-hidden="true" />
        Quick Upgrades
      </button>
      <button
        type="button"
        role="tab"
        aria-selected={tab === "parts"}
        onClick={() => setTab("parts")}
        className={cn(
          "pressable rounded-full px-3.5 py-1.5 font-semibold transition-colors",
          tab === "parts"
            ? "bg-foreground text-background"
            : "text-muted-foreground hover:text-foreground",
        )}
      >
        All Parts (10)
      </button>
    </div>
  );

  // Shared Compatibility + Power Meter Block
  const powerMeter = (
    <div className="space-y-2 rounded-2xl bg-background p-3.5 shadow-[0_1px_4px_rgba(0,0,0,0.05)]">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-1.5 font-semibold">
          {compat.compatible ? (
            <>
              <CheckCircle
                className="size-4 text-status-ok"
                weight="fill"
                aria-hidden="true"
              />
              <span className="text-status-ok">All parts compatible</span>
            </>
          ) : (
            <>
              <Warning
                className="size-4 text-destructive"
                weight="fill"
                aria-hidden="true"
              />
              <span className="text-destructive">
                {compat.hardErrors[0]?.message}
              </span>
            </>
          )}
        </div>

        <div className="flex items-center gap-1.5 text-muted-foreground tabular-nums">
          <Lightning className="size-3.5 text-foreground" weight="fill" aria-hidden="true" />
          <span>
            {compat.power.estimatedWatts}W / {compat.power.psuWattage}W PSU (
            {compat.power.headroomPercent}% headroom)
          </span>
        </div>
      </div>

      <div className="h-1.5 w-full overflow-hidden rounded-full bg-black/[0.06]">
        <div
          className={cn(
            "h-full rounded-full transition-[width] duration-300 ease-[var(--ease-out)]",
            !compat.compatible || loadPercent > 85
              ? "bg-destructive"
              : loadPercent > 72
                ? "bg-status-warn"
                : "bg-status-ok",
          )}
          style={{ width: `${loadPercent}%` }}
        />
      </div>

      {compat.warnings.length > 0 && compat.compatible && (
        <p className="text-xs text-muted-foreground">
          Note: {compat.warnings[0]?.message}
        </p>
      )}
    </div>
  );

  // Shared Beginner Quick Upgrades List
  const quickUpgradesList = (
    <div className="space-y-2.5">
      <p className="text-xs leading-relaxed text-muted-foreground">
        Not sure which part to swap? Tap any 1-click upgrade below—we
        automatically pick the best compatible in-stock part for your build.
      </p>

      {quickUpgrades.map((up) => (
        <button
          key={up.id}
          type="button"
          disabled={up.alreadyIncluded || !up.available || !up.targetPart}
          onClick={() => {
            if (up.targetPart) onSwapPart(up.slot, up.targetPart);
          }}
          className={cn(
            "pressable flex min-h-16 w-full items-center justify-between gap-3 rounded-xl border p-4 text-left",
            up.alreadyIncluded
              ? "border-primary/40 bg-[#f5f5f7]"
              : up.available
                ? "border-border bg-background hover:bg-[#f5f5f7]"
                : "cursor-not-allowed border-border bg-[#f5f5f7] opacity-55",
          )}
        >
          <div className="min-w-0 space-y-0.5">
            <div className="flex items-center gap-2">
              <span className="text-sm font-semibold text-foreground">
                {up.title}
              </span>
              {up.alreadyIncluded && (
                <Check
                  className="size-4 shrink-0 text-status-ok"
                  aria-hidden="true"
                />
              )}
            </div>
            <p className="text-xs text-muted-foreground">{up.benefit}</p>
            {up.targetPart && !up.alreadyIncluded && (
              <p className="truncate text-[11px] font-medium text-primary">
                Swaps to: {up.targetPart.name}
              </p>
            )}
            {!up.available && up.reason && (
              <p className="text-xs text-destructive">{up.reason}</p>
            )}
          </div>

          <div className="shrink-0 text-right tabular-nums">
            {up.alreadyIncluded ? (
              <span className="rounded-full bg-background px-2.5 py-1 text-xs font-semibold text-status-ok">
                Included
              </span>
            ) : up.available ? (
              <span className="text-sm font-semibold text-foreground">
                {formatPhpDelta(up.delta)}
              </span>
            ) : (
              <span className="text-xs text-muted-foreground">N/A</span>
            )}
          </div>
        </button>
      ))}
    </div>
  );

  // Shared Apple Radio-Card Delta Selector List (Enthusiast All Parts)
  const radioList = (
    <div className="space-y-2.5">
      {OPTIONAL_SLOTS.has(activeSlot) && noneCheck && (
        <button
          type="button"
          disabled={!noneCheck.compatible && currentSlotPart !== undefined}
          onClick={() => onSwapPart(activeSlot, undefined)}
          className={cn(
            "pressable flex min-h-14 w-full items-center justify-between gap-3 rounded-xl border p-3.5 text-left",
            currentSlotPart === undefined
              ? "border-2 border-primary bg-[#f5f5f7]"
              : noneCheck.compatible
                ? "border-border bg-background hover:bg-[#f5f5f7]"
                : "cursor-not-allowed border-border bg-[#f5f5f7] opacity-55",
          )}
        >
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="text-sm font-semibold text-foreground">
                {activeSlot === "cooler"
                  ? "Included Stock Cooler"
                  : activeSlot === "gpu"
                    ? "Integrated Graphics (No Discrete GPU)"
                    : `No ${SLOT_LABELS[activeSlot]}`}
              </span>
              {currentSlotPart === undefined && (
                <Check
                  className="size-4 shrink-0 text-primary"
                  aria-hidden="true"
                />
              )}
            </div>
            {!noneCheck.compatible && noneCheck.reason && (
              <p className="mt-0.5 text-xs text-destructive">
                {noneCheck.reason}
              </p>
            )}
          </div>
          <span className="shrink-0 text-sm font-semibold text-muted-foreground tabular-nums">
            {currentSlotPart === undefined
              ? "Included"
              : formatPhpDelta(-currentSlotPrice)}
          </span>
        </button>
      )}

      {slotCandidates.map(({ part, compatible, reason, delta }) => {
        const selected = currentSlotPart?.id === part.id;
        return (
          <button
            key={part.id}
            type="button"
            disabled={!compatible && !selected}
            onClick={() => onSwapPart(activeSlot, part)}
            className={cn(
              "pressable flex min-h-14 w-full items-center justify-between gap-3 rounded-xl border p-3.5 text-left",
              selected
                ? "border-2 border-primary bg-[#f5f5f7]"
                : compatible
                  ? "border-border bg-background hover:bg-[#f5f5f7]"
                  : "cursor-not-allowed border-border bg-[#f5f5f7] opacity-55",
            )}
          >
            <div className="min-w-0 space-y-0.5">
              <div className="flex items-center gap-2">
                <span className="truncate text-sm font-semibold text-foreground">
                  {part.name}
                </span>
                {selected && (
                  <Check
                    className="size-4 shrink-0 text-primary"
                    aria-hidden="true"
                  />
                )}
              </div>
              <p className="truncate text-xs text-muted-foreground">
                {part.specs.join(" · ")}
              </p>
              {!compatible && reason && (
                <p className="text-xs font-semibold text-destructive">
                  {reason}
                </p>
              )}
            </div>

            <div className="shrink-0 text-right tabular-nums">
              <div
                className={cn(
                  "text-sm font-semibold",
                  selected
                    ? "text-muted-foreground"
                    : delta > 0
                      ? "text-foreground"
                      : "text-status-ok",
                )}
              >
                {selected ? "Included" : formatPhpDelta(delta)}
              </div>
              <div className="text-[11px] text-muted-foreground">
                {formatPhp(getPartPrice(part, priceMode))}
              </div>
            </div>
          </button>
        );
      })}
    </div>
  );

  // ── Desktop (>= 1024px): Split-Screen Configurator (No Generic PC Photos) ──
  if (isWideDesktop) {
    return (
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent
          showCloseButton={false}
          className="flex h-[86dvh] w-full max-w-5xl flex-col gap-0 overflow-hidden rounded-[24px] bg-background p-0 shadow-[0_24px_80px_rgba(0,0,0,0.2)] sm:max-w-5xl"
        >
          <div className="grid min-h-0 flex-1 grid-cols-12">
            {/* Left Column: Live Capability Readout + Power Meter + Clickable 10-Slot Map */}
            <div className="sheet-scroll col-span-5 flex flex-col gap-4 border-r border-border bg-[#f5f5f7] p-6">
              <div>
                <DialogTitle className="font-heading text-xl font-semibold tracking-[-0.025em] text-foreground">
                  Configure Build
                </DialogTitle>
                <DialogDescription className="mt-0.5 text-xs text-muted-foreground">
                  Use Quick Upgrades for 1-click tweaks, or click any part below
                  to swap it manually.
                </DialogDescription>
              </div>

              {/* Live Plain-English Capability Box */}
              <div className="space-y-2 rounded-2xl bg-background p-4 shadow-[0_1px_4px_rgba(0,0,0,0.05)]">
                <p className="text-xs font-semibold leading-snug text-foreground">
                  {capability.headline}
                </p>
                <div className="divide-y divide-border border-t border-border pt-1.5 text-xs">
                  {capability.rows.map((row) => (
                    <div
                      key={row.label}
                      className="flex items-baseline justify-between gap-2 py-1"
                    >
                      <span className="text-[11px] text-muted-foreground">
                        {row.label.split(" (")[0]}
                      </span>
                      <span className="font-semibold text-foreground">
                        {row.verdict}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {powerMeter}

              {/* Interactive Active Build Spec Map */}
              <div className="divide-y divide-border border-y border-border">
                {DISPLAY_SLOT_ORDER.map((slot) => {
                  const part = parts[slot];
                  const isFocused = tab === "parts" && activeSlot === slot;
                  const hasConflict = affectedSlotSet.has(slot);
                  return (
                    <button
                      key={slot}
                      type="button"
                      onClick={() => selectSlot(slot)}
                      className={cn(
                        "pressable flex w-full items-center justify-between gap-3 px-2.5 py-2 text-left text-xs transition-colors",
                        isFocused
                          ? "bg-background font-semibold text-primary"
                          : "hover:bg-background/60",
                      )}
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 text-[10px] font-medium text-muted-foreground">
                          <span>{SLOT_LABELS[slot]}</span>
                          {hasConflict && (
                            <span className="size-1.5 rounded-full bg-destructive" />
                          )}
                        </div>
                        <div className="truncate font-semibold text-foreground">
                          {part
                            ? part.name
                            : slot === "cooler"
                              ? "Included Stock Cooler"
                              : slot === "gpu"
                                ? "Integrated Graphics"
                                : "None"}
                        </div>
                      </div>
                      <span className="shrink-0 text-muted-foreground tabular-nums">
                        {part
                          ? formatPhp(getPartPrice(part, priceMode))
                          : "₱0"}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Right Column: Quick Upgrades OR All-Parts Radio Selector */}
            <div className="col-span-7 flex min-h-0 flex-col bg-background">
              <div className="flex items-start justify-between gap-3 border-b border-border px-6 py-4">
                <div className="space-y-2">
                  {modeToggle}
                  <div>
                    <h3 className="font-heading text-lg font-semibold tracking-[-0.02em] text-foreground">
                      {tab === "quick"
                        ? "Quick Upgrades"
                        : SLOT_LABELS[activeSlot]}
                    </h3>
                    <p className="text-xs text-muted-foreground">
                      {tab === "quick"
                        ? "Plain-English 1-click upgrades checked against live stock."
                        : SLOT_PLAIN_HINTS[activeSlot]}
                    </p>
                  </div>
                </div>
                <DialogClose
                  render={
                    <button
                      type="button"
                      aria-label="Close configurator"
                      className="pressable inline-flex size-9 shrink-0 items-center justify-center rounded-full bg-[#f5f5f7] text-foreground hover:bg-black/[0.08]"
                    />
                  }
                >
                  <X className="size-4" aria-hidden="true" />
                </DialogClose>
              </div>

              <div className="sheet-scroll flex-1 px-6 py-5">
                {tab === "quick" ? quickUpgradesList : radioList}
              </div>

              {/* Sticky Footer */}
              <div className="flex items-center justify-between gap-4 border-t border-border bg-background px-6 py-4">
                <div>
                  <div className="text-xs text-muted-foreground">
                    Updated Total ({priceMode.toUpperCase()})
                  </div>
                  <div className="font-heading text-2xl font-semibold tracking-[-0.025em] text-foreground tabular-nums">
                    {formatPhp(total)}
                  </div>
                </div>

                <div className="flex items-center gap-2.5">
                  <button
                    type="button"
                    onClick={onReset}
                    className="pressable inline-flex min-h-11 items-center gap-1.5 rounded-full bg-[#f5f5f7] px-4 text-sm font-semibold text-foreground hover:bg-black/[0.08]"
                  >
                    <ArrowCounterClockwise className="size-4" weight="bold" aria-hidden="true" />
                    Reset
                  </button>
                  <button
                    type="button"
                    disabled={!compat.compatible}
                    onClick={() => {
                      onOpenChange(false);
                      onExport();
                    }}
                    className="pressable inline-flex min-h-11 shrink-0 items-center whitespace-nowrap rounded-full bg-primary px-6 text-sm font-semibold text-primary-foreground hover:bg-primary/90 disabled:opacity-50"
                  >
                    Export Quote
                  </button>
                </div>
              </div>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    );
  }

  // ── Mobile / Tablet (< 1024px): Native Thumb-Friendly Bottom Drawer ──
  return (
    <Drawer
      open={open}
      onOpenChange={onOpenChange}
      swipeDirection="down"
      showSwipeHandle
    >
      <DrawerContent className="mx-auto w-full rounded-t-3xl bg-background [--drawer-content-max-height:88dvh]">
        <DrawerHeader className="border-b border-border px-5 pb-4 text-left group-data-[swipe-axis=y]/drawer-popup:text-left">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0 text-left">
              <DrawerTitle className="text-lg font-semibold tracking-[-0.02em]">
                Customize Build
              </DrawerTitle>
              <DrawerDescription className="text-xs text-pretty text-muted-foreground">
                1-tap Quick Upgrades or full 10-slot part swapping.
              </DrawerDescription>
            </div>
            <DrawerClose
              render={
                <button
                  type="button"
                  aria-label="Close customize drawer"
                  className="pressable inline-flex size-10 shrink-0 items-center justify-center rounded-full bg-[#f5f5f7] text-foreground"
                />
              }
            >
              <X className="size-4" aria-hidden="true" />
            </DrawerClose>
          </div>

          <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
            {modeToggle}
          </div>

          <div className="mt-3">{powerMeter}</div>

          {tab === "parts" && (
            <>
              <div
                role="tablist"
                aria-label="Component slots"
                className="no-scrollbar mt-3 flex touch-pan-x gap-1.5 overflow-x-auto overscroll-x-contain pb-1"
              >
                {DISPLAY_SLOT_ORDER.map((slot) => {
                  const active = activeSlot === slot;
                  const hasConflict = affectedSlotSet.has(slot);
                  return (
                    <button
                      key={slot}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => selectSlot(slot)}
                      className={cn(
                        "pressable relative inline-flex min-h-10 shrink-0 items-center gap-1.5 rounded-full px-3 text-xs font-semibold",
                        active
                          ? "bg-primary text-primary-foreground"
                          : hasConflict
                            ? "bg-destructive/10 text-destructive"
                            : "bg-[#f5f5f7] text-foreground",
                      )}
                    >
                      {SLOT_LABELS[slot]}
                      {hasConflict && (
                        <span
                          className="size-1.5 rounded-full bg-destructive"
                          aria-label="Has conflict"
                        />
                      )}
                    </button>
                  );
                })}
              </div>
              <p className="mt-2 text-xs text-muted-foreground">
                {SLOT_PLAIN_HINTS[activeSlot]}
              </p>
            </>
          )}
        </DrawerHeader>

        <div className="sheet-scroll flex-1 px-5 py-4">
          {tab === "quick" ? quickUpgradesList : radioList}
        </div>

        <DrawerFooter className="border-t border-border bg-background px-5 pt-3.5 pb-[calc(0.875rem+env(safe-area-inset-bottom,0px))]">
          <div className="flex items-center justify-between gap-3">
            <div>
              <div className="text-xs text-muted-foreground">
                Updated Total ({priceMode.toUpperCase()})
              </div>
              <div className="text-xl font-semibold text-foreground tabular-nums">
                {formatPhp(total)}
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onReset}
                className="pressable inline-flex min-h-11 items-center gap-1.5 rounded-full bg-[#f5f5f7] px-3.5 text-sm font-semibold text-foreground"
              >
                <ArrowCounterClockwise className="size-4" weight="bold" aria-hidden="true" />
                Reset
              </button>
              <button
                type="button"
                disabled={!compat.compatible}
                onClick={() => {
                  onOpenChange(false);
                  onExport();
                }}
                className="pressable inline-flex min-h-11 shrink-0 items-center whitespace-nowrap rounded-full bg-primary px-5 text-sm font-semibold text-primary-foreground disabled:opacity-50"
              >
                Export Quote
              </button>
            </div>
          </div>
        </DrawerFooter>
      </DrawerContent>
    </Drawer>
  );
}

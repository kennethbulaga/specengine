"use client";

import { useEffect, useMemo, useState } from "react";
import { parseAsInteger, parseAsString, parseAsStringLiteral, useQueryState } from "nuqs";
import {
  CheckCircle,
  Faders,
  Sparkle,
  WarningCircle,
} from "@phosphor-icons/react";
import { ACTIVE_STORE } from "@/config/active-store";
import type {
  BuildParts,
  BuildScope,
  CatalogPart,
  PartCategory,
  PriceMode,
  UseCase,
} from "@/data/schemas";
import { describeTierUpgradeReason } from "@/engine/capabilities";
import { checkCompatibility } from "@/engine/compatibility";
import { getBuildPrice } from "@/engine/scoring";
import { generateThreeTiers, type BuildTier, type TierId } from "@/engine/solver";
import { BudgetControls } from "@/features/budget-builder/budget-controls";
import { GuidedOnboarding } from "@/features/budget-builder/guided-onboarding";
import { TierCard } from "@/features/budget-builder/tier-card";
import { TierSpecsDialog } from "@/features/budget-builder/tier-specs-dialog";
import { CustomizeDrawer } from "@/features/customize-drawer/customize-drawer";
import { CatalogUploadBar } from "@/features/pricelist/catalog-upload-bar";
import { QuoteExportDialog } from "@/features/quote-export/quote-export-dialog";
import { StickyQuoteBar } from "@/features/quote-export/sticky-quote-bar";
import { RigShowcase } from "@/features/rig-stage/rig-showcase";
import {
  deserializeBuildParts,
  hasRequiredCoreParts,
  serializeBuildParts,
} from "@/lib/build-url";
import { formatPhp } from "@/lib/format-quote";
import { useActiveCatalog } from "@/lib/use-active-catalog";

const SCOPE_VALUES = ["system_unit", "with_monitor", "full_set"] as const;
const USE_CASE_VALUES = ["gaming", "productivity", "office"] as const;
const PRICE_MODE_VALUES = ["cash", "srp"] as const;

export function BudgetBuilderClient() {
  const { catalog, isCustom, meta, importFile, resetToDemo } =
    useActiveCatalog();
  const [budget, setBudget] = useQueryState(
    "budget",
    parseAsInteger.withDefault(60000),
  );
  const [scope, setScope] = useQueryState(
    "scope",
    parseAsStringLiteral(SCOPE_VALUES).withDefault("system_unit"),
  );
  const [useCase, setUseCase] = useQueryState(
    "useCase",
    parseAsStringLiteral(USE_CASE_VALUES).withDefault("gaming"),
  );
  const [priceMode, setPriceMode] = useQueryState(
    "m",
    parseAsStringLiteral(PRICE_MODE_VALUES).withDefault("cash"),
  );
  const [sharedB, setSharedB] = useQueryState("b", parseAsString);
  const [readyParam, setReadyParam] = useQueryState("ready", parseAsString);

  const [selectedTierId, setSelectedTierId] = useState<TierId>("best_value");
  const [customParts, setCustomParts] = useState<BuildParts | null>(null);
  const [customizeOpen, setCustomizeOpen] = useState(false);
  const [customizeSlot, setCustomizeSlot] = useState<PartCategory>("gpu");
  const [exportOpen, setExportOpen] = useState(false);
  const [inspectedTier, setInspectedTier] = useState<BuildTier | null>(null);
  const [onboardingDone, setOnboardingDone] = useState<boolean>(() =>
    Boolean(sharedB || readyParam),
  );
  const [isSolving, setIsSolving] = useState(false);
  const [solveBeat, setSolveBeat] = useState(0);
  const [controlsExpanded, setControlsExpanded] = useState(false);

  useEffect(() => {
    if (!isSolving) return;
    const t1 = window.setTimeout(() => setSolveBeat(1), 240);
    const t2 = window.setTimeout(() => setSolveBeat(2), 500);
    const t3 = window.setTimeout(() => {
      setIsSolving(false);
      setOnboardingDone(true);
    }, 780);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      window.clearTimeout(t3);
    };
  }, [isSolving]);

  const handleCompleteOnboarding = (instant = false) => {
    const reduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (instant || reduced) {
      setOnboardingDone(true);
      return;
    }
    setSolveBeat(0);
    setIsSolving(true);
  };

  const sharedDecode = useMemo(
    () => deserializeBuildParts(sharedB, catalog),
    [sharedB, catalog],
  );

  const solverResult = useMemo(
    () =>
      generateThreeTiers(catalog, {
        budget: Math.max(0, budget),
        scope: scope as BuildScope,
        useCase: useCase as UseCase,
      }),
    [catalog, budget, scope, useCase],
  );

  const activeTier = useMemo(() => {
    const exact = solverResult.tiers.find((t) => t.id === selectedTierId);
    return exact ?? solverResult.tiers[solverResult.tiers.length - 1];
  }, [solverResult.tiers, selectedTierId]);

  // Priority: live user customization > valid shared ?b= URL > active generated tier
  const activeParts: BuildParts = useMemo(() => {
    if (customParts) return customParts;
    if (
      sharedB &&
      hasRequiredCoreParts(sharedDecode.parts) &&
      sharedDecode.missingIds.length === 0
    ) {
      return sharedDecode.parts;
    }
    return activeTier.parts;
  }, [customParts, sharedB, sharedDecode, activeTier.parts]);

  const isCustomized = Boolean(
    customParts ||
      (sharedB && hasRequiredCoreParts(sharedDecode.parts)),
  );

  const activeCompatibility = useMemo(
    () => checkCompatibility(activeParts, useCase as UseCase),
    [activeParts, useCase],
  );

  const activeTotal = getBuildPrice(activeParts, priceMode as PriceMode);
  const activeLabel = isCustomized ? "Custom Build" : activeTier.label;

  const clearCustomAndShared = () => {
    setCustomParts(null);
    if (sharedB) void setSharedB(null);
  };

  const handleBudgetChange = (next: number) => {
    clearCustomAndShared();
    void setBudget(next);
  };

  const handleScopeChange = (next: BuildScope) => {
    clearCustomAndShared();
    void setScope(next);
  };

  const handleUseCaseChange = (next: UseCase) => {
    clearCustomAndShared();
    void setUseCase(next);
  };

  const handleSelectTier = (tierId: TierId) => {
    clearCustomAndShared();
    setSelectedTierId(tierId);
  };

  const handleOpenCustomize = (tierId?: TierId, slot?: PartCategory) => {
    if (slot) setCustomizeSlot(slot);
    if (tierId && tierId !== selectedTierId) {
      clearCustomAndShared();
      setSelectedTierId(tierId);
    }
    setCustomizeOpen(true);
  };

  const handleDrawerToExport = () => {
    setCustomizeOpen(false);
    setTimeout(() => setExportOpen(true), 120);
  };

  const handleSwapPart = (
    category: PartCategory,
    part: CatalogPart | undefined,
  ) => {
    const next: BuildParts = {
      ...activeParts,
      [category]: part,
    };
    setCustomParts(next);
    void setSharedB(serializeBuildParts(next));
  };

  const handleResetCustom = () => {
    setCustomParts(null);
    void setSharedB(null);
  };

  const hasSharedDegradation =
    Boolean(sharedB) &&
    (sharedDecode.missingIds.length > 0 ||
      sharedDecode.outOfStockParts.length > 0);

  const SCOPE_TEXT: Record<BuildScope, string> = {
    system_unit: "System Unit",
    with_monitor: "PC + Monitor",
    full_set: "Full Set",
  };
  const USE_CASE_TEXT: Record<UseCase, string> = {
    gaming: "Gaming",
    productivity: "Creator",
    office: "Office",
  };

  const SOLVE_STEPS = [
    `Scanning ${catalog.filter((p) => p.inStock).length} in-stock parts`,
    "Checking socket, DDR, PSU headroom & clearances",
    "Selecting Strict, Balanced & Best Value tiers",
  ];

  if (isSolving) {
    return (
      <section
        aria-live="polite"
        className="flex min-h-[420px] flex-1 flex-col justify-center bg-background"
      >
        <div className="mx-auto w-full max-w-md space-y-6 px-5 py-16 text-center">
          <div className="space-y-1.5">
            <p className="text-xs font-semibold text-primary tabular-nums">
              Solving for {formatPhp(budget)} {priceMode.toUpperCase()}
            </p>
            <h2 className="font-heading text-2xl font-semibold tracking-[-0.025em] text-foreground">
              Building your compatible rigs
            </h2>
          </div>

          <div className="h-1.5 w-full overflow-hidden rounded-full bg-black/[0.07]">
            <div
              className="h-full rounded-full bg-primary transition-[width] duration-250 ease-[var(--ease-out)]"
              style={{
                width: solveBeat === 0 ? "35%" : solveBeat === 1 ? "72%" : "100%",
              }}
            />
          </div>

          <ul className="space-y-2 text-left text-xs">
            {SOLVE_STEPS.map((stepText, idx) => (
              <li
                key={stepText}
                className={
                  idx <= solveBeat
                    ? "flex items-center gap-2 font-medium text-foreground"
                    : "flex items-center gap-2 text-muted-foreground/50"
                }
              >
                <CheckCircle
                  className={
                    idx <= solveBeat
                      ? "size-4 shrink-0 text-status-ok"
                      : "size-4 shrink-0 text-black/15"
                  }
                  weight="fill"
                  aria-hidden="true"
                />
                <span>{stepText}</span>
              </li>
            ))}
          </ul>
        </div>
      </section>
    );
  }

  if (!onboardingDone && !sharedB && !readyParam) {
    return (
      <div className="flex min-w-0 flex-1 flex-col overflow-x-clip">
        <GuidedOnboarding
          storeName={ACTIVE_STORE.name}
          budget={budget}
          scope={scope as BuildScope}
          useCase={useCase as UseCase}
          priceMode={priceMode as PriceMode}
          minBudget={solverResult.minViableBudget}
          maxBudget={solverResult.maxFlagshipBudget}
          onBudgetChange={handleBudgetChange}
          onScopeChange={handleScopeChange}
          onUseCaseChange={handleUseCaseChange}
          onPriceModeChange={(m) => void setPriceMode(m)}
          onComplete={() => handleCompleteOnboarding(false)}
          onSkip={() => handleCompleteOnboarding(true)}
        />
      </div>
    );
  }

  return (
    <div className="step-reveal flex min-w-0 flex-1 flex-col overflow-x-clip">
      {/* L1 Band: Pure White — Compact Choices Summary + Live Capability Stage */}
      <section className="bg-background">
        <div className="mx-auto max-w-5xl space-y-6 px-4 pt-7 pb-10 sm:px-6 sm:pt-10 sm:pb-12">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div className="space-y-1">
              <p className="text-xs font-semibold text-primary">
                {ACTIVE_STORE.name} · Verified Quotes
              </p>
              <h1 className="font-heading text-3xl font-semibold tracking-[-0.03em] leading-[1.08] text-foreground sm:text-4xl">
                Your 3 compatible builds
              </h1>
            </div>

            {/* Compact Choices Summary Pill Bar (Progressive Disclosure) */}
            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex items-center gap-2 rounded-full bg-[#f5f5f7] px-3.5 py-1.5 text-xs font-semibold text-foreground tabular-nums">
                <span>{USE_CASE_TEXT[useCase as UseCase]}</span>
                <span className="text-muted-foreground">·</span>
                <span>{SCOPE_TEXT[scope as BuildScope]}</span>
                <span className="text-muted-foreground">·</span>
                <span>
                  {formatPhp(budget)} {priceMode.toUpperCase()}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setControlsExpanded((prev) => !prev)}
                className="pressable inline-flex min-h-10 items-center gap-1.5 rounded-full border border-border bg-background px-3.5 py-1.5 text-xs font-semibold text-foreground hover:bg-[#f5f5f7]"
              >
                <Faders className="size-3.5 text-primary" weight="bold" aria-hidden="true" />
                {controlsExpanded ? "Hide filters" : "Edit budget & goal"}
              </button>
              <button
                type="button"
                onClick={() => {
                  setOnboardingDone(false);
                  if (readyParam) void setReadyParam(null);
                }}
                className="pressable inline-flex min-h-10 items-center px-2 text-xs font-medium text-muted-foreground hover:text-foreground"
              >
                Restart guide
              </button>
            </div>
          </div>

          {controlsExpanded && (
            <div className="step-reveal rounded-[22px] border border-border bg-background p-5 shadow-[0_4px_16px_rgba(0,0,0,0.04)]">
              <BudgetControls
                budget={budget}
                scope={scope as BuildScope}
                useCase={useCase as UseCase}
                priceMode={priceMode as PriceMode}
                onBudgetChange={handleBudgetChange}
                onScopeChange={handleScopeChange}
                onUseCaseChange={handleUseCaseChange}
                onPriceModeChange={(m) => void setPriceMode(m)}
              />
            </div>
          )}

          <RigShowcase
            parts={activeParts}
            label={activeLabel}
            priceMode={priceMode as PriceMode}
            useCase={useCase as UseCase}
            onCustomizeSlot={(slot) => handleOpenCustomize(undefined, slot)}
            onExport={() => setExportOpen(true)}
          />

          <CatalogUploadBar
            isCustom={isCustom}
            meta={meta}
            onImportFile={async (file) => {
              const res = await importFile(file);
              clearCustomAndShared();
              return res;
            }}
            onReset={() => {
              resetToDemo();
              clearCustomAndShared();
            }}
          />
        </div>
      </section>

      {/* L2 Band: Full-Bleed #F5F5F7 3-Tier Compare Band */}
      <main className="flex-1 bg-[#f5f5f7]">
        <div className="mx-auto w-full max-w-5xl min-w-0 space-y-8 px-4 py-10 pb-28 sm:px-6 sm:py-12 sm:pb-32">
          <div className="space-y-1">
            <h2 className="font-heading text-xl font-semibold tracking-[-0.02em] text-foreground sm:text-2xl">
              Compare your 3 compatible options
            </h2>
            <p className="text-sm text-muted-foreground">
              Select a build to inspect what it handles, tap Quick Upgrades for
              1-click tweaks, or swap any individual part.
            </p>
          </div>

          {/* Shared URL Out-of-Stock / Unknown Degradation Banner */}
          {hasSharedDegradation && (
            <div
              role="status"
              className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-background px-4 py-3 text-sm shadow-xs ring-1 ring-status-warn/40"
            >
              <div className="flex items-center gap-2 text-foreground">
                <WarningCircle
                  className="size-4 shrink-0 text-status-warn"
                  weight="fill"
                  aria-hidden="true"
                />
                <span>
                  Some parts in this shared build link are unavailable—tap
                  Customize to swap them.
                </span>
              </div>
              <button
                type="button"
                onClick={() => handleOpenCustomize()}
                className="pressable rounded-full bg-foreground px-3.5 py-1.5 text-xs font-semibold text-background"
              >
                Swap Parts
              </button>
            </div>
          )}

          {/* Solver Sub-Minimum / Above-Maximum Notice */}
          {solverResult.notice && (
            <div
              role="status"
              className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-background px-4 py-3 text-sm shadow-xs"
            >
              <div className="flex items-center gap-2 text-foreground">
                <Sparkle
                  className="size-4 shrink-0 text-primary"
                  weight="duotone"
                  aria-hidden="true"
                />
                <span>{solverResult.notice}</span>
              </div>
              {solverResult.status === "above_maximum" && (
                <button
                  type="button"
                  onClick={() => setExportOpen(true)}
                  className="pressable rounded-full bg-primary px-3.5 py-1.5 text-xs font-semibold text-primary-foreground"
                >
                  Message for Custom Order
                </button>
              )}
            </div>
          )}

          {/* Full-Width 3-Tier Compare Grid */}
          <section
            aria-label="Recommended PC build tiers"
            className={
              solverResult.tiers.length === 1
                ? "grid max-w-md gap-6"
                : "grid gap-6 md:grid-cols-3"
            }
          >
            {solverResult.tiers.map((tier, idx) => (
              <TierCard
                key={tier.id}
                tier={tier}
                index={idx}
                priceMode={priceMode as PriceMode}
                isSelected={!isCustomized && activeTier.id === tier.id}
                upgradeReason={describeTierUpgradeReason(
                  tier,
                  solverResult.tiers[0],
                )}
                onSelect={() => handleSelectTier(tier.id)}
                onInspectSpecs={() => setInspectedTier(tier)}
                onCustomize={() => handleOpenCustomize(tier.id)}
              />
            ))}
          </section>
        </div>
      </main>

      <StickyQuoteBar
        label={activeLabel}
        total={activeTotal}
        priceMode={priceMode as PriceMode}
        compatibility={activeCompatibility}
        onCustomize={() => handleOpenCustomize()}
        onExport={() => setExportOpen(true)}
      />

      <CustomizeDrawer
        open={customizeOpen}
        onOpenChange={setCustomizeOpen}
        initialSlot={customizeSlot}
        parts={activeParts}
        catalog={catalog}
        priceMode={priceMode as PriceMode}
        useCase={useCase as UseCase}
        onSwapPart={handleSwapPart}
        onReset={handleResetCustom}
        onExport={handleDrawerToExport}
      />

      <TierSpecsDialog
        tier={inspectedTier}
        priceMode={priceMode as PriceMode}
        useCase={useCase as UseCase}
        onClose={() => setInspectedTier(null)}
        onSelectAndCustomize={(tier) => {
          setInspectedTier(null);
          handleOpenCustomize(tier.id);
        }}
        onSelectAndExport={(tier) => {
          setInspectedTier(null);
          handleSelectTier(tier.id);
          setTimeout(() => setExportOpen(true), 120);
        }}
      />

      <QuoteExportDialog
        open={exportOpen}
        onOpenChange={setExportOpen}
        parts={activeParts}
        scope={scope as BuildScope}
        useCase={useCase as UseCase}
        priceMode={priceMode as PriceMode}
        tierLabel={activeLabel}
      />
    </div>
  );
}

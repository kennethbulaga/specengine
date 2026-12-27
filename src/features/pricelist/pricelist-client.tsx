"use client";

import { useMemo, useState } from "react";
import { ArrowsDownUp, MagnifyingGlass, X } from "@phosphor-icons/react";
import type { PartCategory, PriceMode } from "@/data/schemas";
import { getPartPrice } from "@/engine/scoring";
import { CatalogUploadBar } from "@/features/pricelist/catalog-upload-bar";
import {
  DISPLAY_SLOT_ORDER,
  SLOT_LABELS,
  formatPhp,
} from "@/lib/format-quote";
import { useActiveCatalog } from "@/lib/use-active-catalog";
import { cn } from "@/lib/utils";

type SortMode = "price_asc" | "price_desc" | "name_asc";

export function PricelistClient() {
  const { catalog, isCustom, meta, importFile, resetToDemo } =
    useActiveCatalog();
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<PartCategory | "all">("all");
  const [priceMode, setPriceMode] = useState<PriceMode>("cash");
  const [sortMode, setSortMode] = useState<SortMode>("price_asc");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = catalog.filter((part) => {
      if (category !== "all" && part.category !== category) return false;
      if (!q) return true;
      return (
        part.name.toLowerCase().includes(q) ||
        part.brand.toLowerCase().includes(q) ||
        SLOT_LABELS[part.category].toLowerCase().includes(q) ||
        part.specs.some((s) => s.toLowerCase().includes(q))
      );
    });

    return [...list].sort((a, b) => {
      if (sortMode === "price_asc") {
        return getPartPrice(a, priceMode) - getPartPrice(b, priceMode);
      }
      if (sortMode === "price_desc") {
        return getPartPrice(b, priceMode) - getPartPrice(a, priceMode);
      }
      return a.name.localeCompare(b.name);
    });
  }, [catalog, query, category, priceMode, sortMode]);

  const hasFilters = query.trim().length > 0 || category !== "all";
  const altMode: PriceMode = priceMode === "cash" ? "srp" : "cash";

  return (
    <main className="flex-1 bg-background">
      {/* Aligned exactly to StoreHeader (max-w-5xl px-5 sm:px-6) */}
      <div className="mx-auto w-full max-w-5xl min-w-0 space-y-8 px-5 pt-10 pb-16 sm:px-6 sm:pt-14 sm:pb-24">
        {/* Header Row */}
        <section className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div className="space-y-1">
            <h1 className="font-heading text-3xl font-semibold tracking-[-0.03em] text-foreground sm:text-5xl">
              Pricelist
            </h1>
            <p className="text-sm text-muted-foreground tabular-nums">
              {hasFilters
                ? `${filtered.length} of ${catalog.length} matching parts`
                : `${catalog.length} in-stock parts · Cash and SRP prices`}
            </p>
          </div>

          <div
            role="group"
            aria-label="Pricing mode"
            className="inline-flex self-start rounded-full bg-[#f5f5f7] p-1"
          >
            {(["cash", "srp"] as const).map((mode) => (
              <button
                key={mode}
                type="button"
                onClick={() => setPriceMode(mode)}
                aria-pressed={priceMode === mode}
                className={cn(
                  "pressable min-h-9 rounded-full px-4 text-xs font-semibold transition-colors",
                  priceMode === mode
                    ? "bg-background text-foreground shadow-xs"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                {mode === "cash" ? "Cash Price" : "SRP"}
              </button>
            ))}
          </div>
        </section>

        {/* Client-side Smart CSV/JSON Pricelist Upload */}
        <CatalogUploadBar
          isCustom={isCustom}
          meta={meta}
          onImportFile={importFile}
          onReset={resetToDemo}
        />

        {/* Open-Canvas Search, Sort & Category Filter Strip (zero nested outer box) */}
        <div className="space-y-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <div className="relative flex-1">
              <MagnifyingGlass
                className="pointer-events-none absolute top-1/2 left-4 size-4 -translate-y-1/2 text-muted-foreground"
                weight="bold"
                aria-hidden="true"
              />
              <input
                type="search"
                enterKeyHint="search"
                autoCapitalize="none"
                autoCorrect="off"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search Ryzen, RTX 5060, DDR5, 1TB NVMe..."
                aria-label="Search parts"
                className="h-11 w-full rounded-full border border-input bg-[#f5f5f7] pr-10 pl-10 text-base text-foreground outline-none transition-colors focus-visible:border-ring focus-visible:bg-background focus-visible:ring-2 focus-visible:ring-ring/25 sm:text-sm"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery("")}
                  aria-label="Clear search"
                  className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded-full p-1.5 text-muted-foreground hover:bg-black/[0.06] hover:text-foreground"
                >
                  <X className="size-4" aria-hidden="true" />
                </button>
              )}
            </div>

            <div className="flex items-center gap-2">
              <ArrowsDownUp
                className="size-4 shrink-0 text-muted-foreground"
                weight="bold"
                aria-hidden="true"
              />
              <select
                aria-label="Sort parts"
                value={sortMode}
                onChange={(e) => setSortMode(e.target.value as SortMode)}
                className="h-11 max-h-11 rounded-full border border-input bg-background px-4 py-2 text-base font-semibold text-foreground outline-none focus-visible:border-ring sm:text-sm"
              >
                <option value="price_asc">Price: Low to High</option>
                <option value="price_desc">Price: High to Low</option>
                <option value="name_asc">Name: A to Z</option>
              </select>
            </div>
          </div>

          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => setCategory("all")}
              className={cn(
                "pressable min-h-10 shrink-0 rounded-full px-3.5 text-xs font-semibold transition-colors sm:min-h-9",
                category === "all"
                  ? "bg-foreground text-background"
                  : "bg-[#f5f5f7] text-foreground hover:bg-black/[0.08]",
              )}
            >
              All ({catalog.length})
            </button>
            {DISPLAY_SLOT_ORDER.map((slot) => (
              <button
                key={slot}
                type="button"
                onClick={() => setCategory(slot)}
                className={cn(
                  "pressable min-h-10 shrink-0 rounded-full px-3.5 text-xs font-semibold transition-colors sm:min-h-9",
                  category === slot
                    ? "bg-foreground text-background"
                    : "bg-[#f5f5f7] text-foreground hover:bg-black/[0.08]",
                )}
              >
                {SLOT_LABELS[slot]}
              </button>
            ))}
          </div>
        </div>

        {/* Open Hairline Results (.cmp-table: 2px top anchor rule, zero outer card box) */}
        {filtered.length === 0 ? (
          <div className="space-y-3 border-t-2 border-foreground py-12 text-center">
            <p className="text-base font-semibold text-foreground">
              No matching parts found
            </p>
            <p className="text-sm text-muted-foreground">
              Try another keyword or clear your active filters.
            </p>
            {hasFilters && (
              <button
                type="button"
                onClick={() => {
                  setQuery("");
                  setCategory("all");
                }}
                className="pressable inline-flex min-h-10 items-center rounded-full bg-primary px-5 text-sm font-semibold text-primary-foreground"
              >
                Clear filters
              </button>
            )}
          </div>
        ) : (
          <>
            {/* Mobile Open Hairline Rows (< sm) */}
            <div className="divide-y divide-border border-t-2 border-foreground border-b sm:hidden">
              {filtered.map((part) => (
                <div
                  key={part.id}
                  className="flex items-start justify-between gap-3 py-3.5"
                >
                  <div className="min-w-0 space-y-0.5">
                    <div className="text-[11px] font-semibold uppercase tracking-[0.04em] text-muted-foreground">
                      {SLOT_LABELS[part.category]}
                    </div>
                    <div className="text-sm font-semibold leading-snug text-foreground">
                      {part.name}
                    </div>
                    <div className="truncate text-xs text-muted-foreground">
                      {part.specs.slice(0, 3).join(" · ")}
                    </div>
                  </div>
                  <div className="shrink-0 text-right tabular-nums">
                    <div className="text-sm font-semibold text-foreground">
                      {formatPhp(getPartPrice(part, priceMode))}
                    </div>
                    <div className="text-[11px] text-muted-foreground">
                      {altMode.toUpperCase()}{" "}
                      {formatPhp(getPartPrice(part, altMode))}
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* Desktop Open Hairline Table (sm+) */}
            <div className="hidden border-t-2 border-foreground border-b sm:block">
              <table className="w-full border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-border text-[11px] font-semibold uppercase tracking-[0.05em] text-muted-foreground">
                    <th scope="col" className="py-3.5 pr-4">
                      Component
                    </th>
                    <th scope="col" className="px-4 py-3.5">
                      Category
                    </th>
                    <th
                      scope="col"
                      className="py-3.5 pl-4 text-right whitespace-nowrap tabular-nums"
                    >
                      {priceMode === "cash" ? "Cash Price" : "SRP"}
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {filtered.map((part) => (
                    <tr
                      key={part.id}
                      className="transition-colors hover:bg-[#f5f5f7]/70"
                    >
                      <td className="py-3.5 pr-4">
                        <div className="font-semibold text-foreground">
                          {part.name}
                        </div>
                        <div className="mt-0.5 text-xs text-muted-foreground">
                          {part.specs.join(" · ")}
                        </div>
                      </td>
                      <td className="px-4 py-3.5 whitespace-nowrap text-xs text-muted-foreground">
                        {SLOT_LABELS[part.category]}
                      </td>
                      <td className="py-3.5 pl-4 text-right whitespace-nowrap tabular-nums">
                        <div className="font-semibold text-foreground">
                          {formatPhp(getPartPrice(part, priceMode))}
                        </div>
                        <div className="text-xs text-muted-foreground">
                          {altMode.toUpperCase()}{" "}
                          {formatPhp(getPartPrice(part, altMode))}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>
    </main>
  );
}

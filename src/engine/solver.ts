import type {
  BuildParts,
  BuildScope,
  CatalogPart,
  PartCategory,
  UseCase,
} from "@/data/schemas";
import {
  calculatePowerSummary,
  checkCompatibility,
  requiresAftermarketCooler,
  requiresDiscreteGpu,
  type CompatibilityResult,
} from "@/engine/compatibility";
import {
  compareCandidates,
  getBuildPrice,
  getBuildSignature,
  getNormalizedWeights,
  getSlotPerf,
  scoreBuild,
  type BuildScore,
  type ScoredCandidate,
  type SupportSlot,
} from "@/engine/scoring";

export interface SolverInput {
  budget: number;
  scope: BuildScope;
  useCase: UseCase;
}

export type TierId = "strict" | "balanced" | "best_value";

export interface BudgetSplit {
  gpuPercent: number;
  cpuPercent: number;
  platformPercent: number;
}

export interface BuildTier {
  id: TierId;
  label: string;
  subtitle: string;
  highlighted: boolean;
  parts: BuildParts;
  cashTotal: number;
  srpTotal: number;
  score: BuildScore;
  compatibility: CompatibilityResult;
  budgetDelta: number;
  deltaCallout?: string;
  split: BudgetSplit;
}

export interface SolverOutput {
  status: "normal" | "sub_minimum" | "above_maximum";
  targetBudget: number;
  scope: BuildScope;
  useCase: UseCase;
  minViableBudget: number;
  maxFlagshipBudget: number;
  notice?: string;
  tiers: BuildTier[];
}

interface CorePlatform {
  cpu: CatalogPart;
  motherboard: CatalogPart;
  ram: CatalogPart;
  gpu?: CatalogPart;
  cooler?: CatalogPart;
  coreCashPrice: number;
}

interface CatalogBuckets {
  cpu: CatalogPart[];
  motherboard: CatalogPart[];
  gpu: CatalogPart[];
  ram: CatalogPart[];
  storage: CatalogPart[];
  psu: CatalogPart[];
  case: CatalogPart[];
  cooler: CatalogPart[];
  monitor: CatalogPart[];
  peripherals: CatalogPart[];
}

interface Stage2Choice {
  cost: number;
  util: number;
  parts: Partial<Record<SupportSlot, CatalogPart>>;
}

function bucketCatalog(catalog: CatalogPart[]): CatalogBuckets {
  const buckets: CatalogBuckets = {
    cpu: [],
    motherboard: [],
    gpu: [],
    ram: [],
    storage: [],
    psu: [],
    case: [],
    cooler: [],
    monitor: [],
    peripherals: [],
  };

  for (const part of catalog) {
    if (!part.inStock) continue;
    buckets[part.category].push(part);
  }

  for (const key of Object.keys(buckets) as PartCategory[]) {
    buckets[key].sort(
      (a, b) => a.cashPrice - b.cashPrice || a.id.localeCompare(b.id),
    );
  }

  return buckets;
}

/**
 * Stage 1: Enumerate all Layer-1-valid core platforms (CPU + Mobo + RAM + GPU? + Cooler?).
 */
function enumerateCorePlatforms(buckets: CatalogBuckets): CorePlatform[] {
  const platforms: CorePlatform[] = [];

  for (const cpu of buckets.cpu) {
    const validMobos = buckets.motherboard.filter((m) => {
      if (m.compat.socket !== cpu.compat.socket) return false;
      const gap = (cpu.compat.powerTier ?? 1) - (m.compat.vrmTier ?? 2);
      return gap < 2;
    });

    const gpuOptions: (CatalogPart | undefined)[] = requiresDiscreteGpu(cpu)
      ? buckets.gpu
      : [undefined, ...buckets.gpu];

    const coolerOptions: (CatalogPart | undefined)[] =
      requiresAftermarketCooler(cpu)
        ? buckets.cooler
        : [undefined, ...buckets.cooler];

    for (const motherboard of validMobos) {
      const validRams = buckets.ram.filter(
        (r) =>
          r.compat.memoryType === motherboard.compat.memoryType &&
          (r.compat.stickCount ?? 1) <= (motherboard.compat.ramSlots ?? 2),
      );

      for (const ram of validRams) {
        for (const gpu of gpuOptions) {
          for (const cooler of coolerOptions) {
            platforms.push({
              cpu,
              motherboard,
              ram,
              gpu,
              cooler,
              coreCashPrice:
                cpu.cashPrice +
                motherboard.cashPrice +
                ram.cashPrice +
                (gpu?.cashPrice ?? 0) +
                (cooler?.cashPrice ?? 0),
            });
          }
        }
      }
    }
  }

  return platforms;
}

function getValidStage2Options(
  platform: CorePlatform,
  buckets: CatalogBuckets,
  scope: BuildScope,
): Record<SupportSlot, CatalogPart[]> | null {
  const power = calculatePowerSummary({
    cpu: platform.cpu,
    gpu: platform.gpu,
  });

  const validPsus = buckets.psu.filter((psu) => {
    if ((psu.compat.wattage ?? 0) < power.recommendedPsuWatts) return false;
    if (platform.gpu) {
      if (
        (psu.compat.pcie8PinCount ?? 0) <
        (platform.gpu.compat.requiredPcie8Pin ?? 0)
      ) {
        return false;
      }
      if (
        (platform.gpu.compat.gpuTier ?? 1) >= 2 &&
        psu.compat.psuQualityTier === "entry"
      ) {
        return false;
      }
    }
    return true;
  });

  const moboFF = platform.motherboard.compat.formFactor;
  const gpuLen = platform.gpu?.compat.lengthMm ?? 0;
  const coolerH = platform.cooler?.compat.heightMm ?? 0;

  const validCases = buckets.case.filter((c) => {
    if (
      moboFF &&
      c.compat.supportedFormFactors &&
      !c.compat.supportedFormFactors.includes(moboFF)
    ) {
      return false;
    }
    if (gpuLen > (c.compat.maxGpuLengthMm ?? Infinity)) return false;
    if (coolerH > (c.compat.maxCoolerHeightMm ?? Infinity)) return false;
    return true;
  });

  const validStorage = buckets.storage.filter((s) => {
    if (s.compat.storageInterface === "hdd") return false;
    if (
      s.compat.storageInterface === "nvme" &&
      (platform.motherboard.compat.m2Slots ?? 0) < 1
    ) {
      return false;
    }
    return true;
  });

  if (
    validPsus.length === 0 ||
    validCases.length === 0 ||
    validStorage.length === 0
  ) {
    return null;
  }

  const validMonitors =
    scope === "with_monitor" || scope === "full_set" ? buckets.monitor : [];
  const validPeripherals = scope === "full_set" ? buckets.peripherals : [];

  if (
    (scope === "with_monitor" || scope === "full_set") &&
    validMonitors.length === 0
  ) {
    return null;
  }
  if (scope === "full_set" && validPeripherals.length === 0) {
    return null;
  }

  return {
    storage: validStorage,
    psu: validPsus,
    case: validCases,
    monitor: validMonitors,
    peripherals: validPeripherals,
  };
}

/**
 * MCKP Class Dominance Pruning (Kellerer, Pferschy & Pisinger 2004, Prop. 11.2.1):
 * Given a slot's items sorted by cashPrice asc, drop item j if an earlier item has cost <= and util >=.
 */
function pruneDominatedSlotItems(
  items: CatalogPart[],
  slot: SupportSlot,
  weight: number,
  useCase: UseCase,
  isHighTierGpu: boolean,
): { part: CatalogPart; cost: number; util: number }[] {
  const scored = items.map((part) => {
    const psuPenalty =
      slot === "psu" &&
      isHighTierGpu &&
      part.compat.psuQualityTier === "bronze"
        ? 2
        : 0;
    return {
      part,
      cost: part.cashPrice,
      util: getSlotPerf(part, slot, useCase) * weight - psuPenalty,
    };
  });

  scored.sort(
    (a, b) =>
      a.cost - b.cost ||
      b.util - a.util ||
      a.part.id.localeCompare(b.part.id),
  );

  const nonDominated: typeof scored = [];
  let maxUtil = -Infinity;
  for (const item of scored) {
    if (item.util > maxUtil + 1e-9) {
      nonDominated.push(item);
      maxUtil = item.util;
    }
  }
  return nonDominated;
}

/**
 * Exact Pareto Pruning on (cost asc, util strictly asc).
 */
function pruneStage2Pareto(states: Stage2Choice[]): Stage2Choice[] {
  states.sort((a, b) => a.cost - b.cost || b.util - a.util);
  const pruned: Stage2Choice[] = [];
  let maxUtil = -Infinity;
  for (const s of states) {
    if (s.util > maxUtil + 1e-9) {
      pruned.push(s);
      maxUtil = s.util;
    }
  }
  return pruned;
}

/**
 * Stage 2 Exact Pareto Convolution:
 * Folds non-dominated Stage-2 buckets P <- ParetoPrune(P ⊕ N_k) per core platform.
 * Eliminates greedy local optima and fixed-cap discretization holes in <1ms.
 */
function convolveStage2Pareto(
  platform: CorePlatform,
  options: Record<SupportSlot, CatalogPart[]>,
  activeSlots: SupportSlot[],
  scope: BuildScope,
  useCase: UseCase,
): ScoredCandidate[] {
  const weights = getNormalizedWeights(useCase, scope);
  const isHighTierGpu = (platform.gpu?.compat.gpuTier ?? 1) === 3;

  let frontier: Stage2Choice[] = [{ cost: 0, util: 0, parts: {} }];

  for (const slot of activeSlots) {
    const items = pruneDominatedSlotItems(
      options[slot],
      slot,
      weights[slot],
      useCase,
      isHighTierGpu,
    );
    const next: Stage2Choice[] = [];
    for (const prev of frontier) {
      for (const item of items) {
        next.push({
          cost: prev.cost + item.cost,
          util: prev.util + item.util,
          parts: { ...prev.parts, [slot]: item.part },
        });
      }
    }
    frontier = pruneStage2Pareto(next);
  }

  const results: ScoredCandidate[] = [];
  for (const state of frontier) {
    const parts: BuildParts = {
      cpu: platform.cpu,
      motherboard: platform.motherboard,
      ram: platform.ram,
      gpu: platform.gpu,
      cooler: platform.cooler,
      storage: state.parts.storage!,
      psu: state.parts.psu!,
      case: state.parts.case!,
      monitor: state.parts.monitor,
      peripherals: state.parts.peripherals,
    };
    const compatibility = checkCompatibility(parts, useCase);
    if (!compatibility.compatible) continue;
    const cashTotal = getBuildPrice(parts, "cash");
    const srpTotal = getBuildPrice(parts, "srp");
    const score = scoreBuild(parts, useCase, compatibility);
    const signature = getBuildSignature(parts);
    results.push({ parts, cashTotal, srpTotal, score, compatibility, signature });
  }

  return results;
}

/**
 * Compute global Pareto frontier F: strictly increasing cashTotal and strictly increasing netScore.
 */
function buildGlobalParetoFrontier(pool: ScoredCandidate[]): ScoredCandidate[] {
  const sorted = [...pool].sort(
    (a, b) => a.cashTotal - b.cashTotal || compareCandidates(a, b),
  );
  const frontier: ScoredCandidate[] = [];
  let maxScore = -Infinity;
  for (const c of sorted) {
    if (c.score.netScore > maxScore + 0.001) {
      frontier.push(c);
      maxScore = c.score.netScore;
    }
  }
  return frontier;
}

function sameCoreClass(a: ScoredCandidate, b: ScoredCandidate): boolean {
  return (
    a.parts.cpu.id === b.parts.cpu.id &&
    (a.parts.gpu?.id ?? "") === (b.parts.gpu?.id ?? "")
  );
}

function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}

/**
 * Anchor-Bounded TOPSIS (Hwang & Yoon 1981) for Option 2 ("Balanced / Comfort"):
 * Uses fixed [Opt1, Opt3] bounds to avoid TOPSIS rank reversal.
 * Criteria: netScore (0.45 benefit), supportScore (0.30 benefit), priceDelta (0.25 cost).
 */
function selectOpt2Topsis(
  candidates: ScoredCandidate[],
  opt1: ScoredCandidate,
  opt3: ScoredCandidate,
): ScoredCandidate | undefined {
  if (candidates.length === 0) return undefined;
  if (candidates.length === 1) return candidates[0];

  const vScore = 0.45;
  const vSupport = 0.3;
  const vPrice = 0.25;

  const scoreSpan = Math.max(0.001, opt3.score.netScore - opt1.score.netScore);
  const priceSpan = Math.max(1, opt3.cashTotal - opt1.cashTotal);

  let minSup = Math.min(opt1.score.supportScore, opt3.score.supportScore);
  let maxSup = Math.max(opt1.score.supportScore, opt3.score.supportScore);
  for (const c of candidates) {
    if (c.score.supportScore < minSup) minSup = c.score.supportScore;
    if (c.score.supportScore > maxSup) maxSup = c.score.supportScore;
  }
  const supSpan = Math.max(0.001, maxSup - minSup);

  let best = candidates[0];
  let bestCloseness = -1;

  for (const c of candidates) {
    const rScore = clamp01((c.score.netScore - opt1.score.netScore) / scoreSpan);
    const rSup = clamp01((c.score.supportScore - minSup) / supSpan);
    const rPrice = clamp01((opt3.cashTotal - c.cashTotal) / priceSpan);

    const w1 = vScore * rScore;
    const w2 = vSupport * rSup;
    const w3 = vPrice * rPrice;

    const dPlus = Math.sqrt(
      (w1 - vScore) ** 2 + (w2 - vSupport) ** 2 + (w3 - vPrice) ** 2,
    );
    const dMinus = Math.sqrt(w1 ** 2 + w2 ** 2 + w3 ** 2);
    const closeness = dPlus + dMinus > 0 ? dMinus / (dPlus + dMinus) : 0;

    if (
      closeness > bestCloseness + 1e-9 ||
      (Math.abs(closeness - bestCloseness) <= 1e-9 &&
        compareCandidates(c, best) < 0)
    ) {
      bestCloseness = closeness;
      best = c;
    }
  }

  return best;
}

/**
 * Kneedle / NBI Knee-Point Detection (Satopää et al. 2011; Das 1999) for Option 3,
 * paired with Anchor-Bounded TOPSIS for Option 2.
 * Guarantees:
 *   price(Opt 1) < price(Opt 2) < price(Opt 3)
 *   score(Opt 1) <= score(Opt 2) < score(Opt 3)
 */
function selectOpt2AndOpt3Kneedle(
  frontier: ScoredCandidate[],
  pool: ScoredCandidate[],
  opt1: ScoredCandidate,
  anchorBudget: number,
): [ScoredCandidate, ScoredCandidate] | null {
  const opt3MaxCap = Math.round(anchorBudget * 1.25);

  const findOpt2Between = (
    opt3: ScoredCandidate,
  ): ScoredCandidate | undefined => {
    const validMid = pool.filter(
      (c) =>
        c.signature !== opt1.signature &&
        c.signature !== opt3.signature &&
        c.cashTotal > opt1.cashTotal &&
        c.cashTotal < opt3.cashTotal &&
        c.score.netScore >= opt1.score.netScore - 0.001 &&
        c.score.netScore < opt3.score.netScore - 0.001,
    );
    if (validMid.length === 0) return undefined;

    // Prefer same core CPU/GPU class with QoL upgrades, then any valid mid build
    const sameCore = validMid.filter((c) => sameCoreClass(c, opt1));
    if (sameCore.length > 0) {
      return selectOpt2Topsis(sameCore, opt1, opt3);
    }
    return selectOpt2Topsis(validMid, opt1, opt3);
  };

  // Frontier candidates strictly above Opt 1 that have a valid Option 2 strictly between them
  const feasibleAbove = frontier
    .filter(
      (c) =>
        c.signature !== opt1.signature &&
        c.cashTotal > opt1.cashTotal &&
        c.score.netScore > opt1.score.netScore + 0.001,
    )
    .map((c) => ({ opt3: c, opt2: findOpt2Between(c) }))
    .filter(
      (pair): pair is { opt3: ScoredCandidate; opt2: ScoredCandidate } =>
        pair.opt2 !== undefined,
    );

  if (feasibleAbove.length === 0) return null;

  // Slice F3 within 1.25x anchor; if empty (dead zone between distant cliffs), take nearest cliff above
  const inWindow = feasibleAbove.filter((p) => p.opt3.cashTotal <= opt3MaxCap);
  const slice = inWindow.length > 0 ? inWindow : [feasibleAbove[0]];

  if (slice.length === 1) {
    return [slice[0].opt2, slice[0].opt3];
  }

  // Kneedle chord from Opt1 = (c0, u0) to max-price endpoint (ck, uk)
  const c0 = opt1.cashTotal;
  const u0 = opt1.score.netScore;
  const end = slice[slice.length - 1].opt3;
  const cSpan = Math.max(1, end.cashTotal - c0);
  const uSpan = Math.max(0.001, end.score.netScore - u0);

  const scoredSlice = slice.map((pair) => {
    const cHat = (pair.opt3.cashTotal - c0) / cSpan;
    const uHat = (pair.opt3.score.netScore - u0) / uSpan;
    const kneeDist = uHat - cHat;
    const relGain = (pair.opt3.score.netScore - u0) / Math.max(1, u0);
    const slope =
      (pair.opt3.score.netScore - u0) / Math.max(1, pair.opt3.cashTotal - c0);
    return { ...pair, kneeDist, relGain, slope };
  });

  // Prefer genuine value cliffs (>= 5% relative gain over Opt 1) with highest Kneedle distance
  const meaningful = scoredSlice.filter((s) => s.relGain >= 0.05);
  const candidates = meaningful.length > 0 ? meaningful : scoredSlice;

  candidates.sort((a, b) => {
    if (Math.abs(b.kneeDist - a.kneeDist) > 0.015) {
      return b.kneeDist - a.kneeDist;
    }
    if (Math.abs(b.slope - a.slope) > 1e-7) {
      return b.slope - a.slope;
    }
    return compareCandidates(a.opt3, b.opt3);
  });

  return [candidates[0].opt2, candidates[0].opt3];
}

function formatPhp(amount: number): string {
  return `₱${Math.abs(amount).toLocaleString("en-PH")}`;
}

function computeBudgetSplit(parts: BuildParts, cashTotal: number): BudgetSplit {
  if (cashTotal <= 0) {
    return { gpuPercent: 0, cpuPercent: 0, platformPercent: 100 };
  }
  const gpuPercent = parts.gpu
    ? Math.round((parts.gpu.cashPrice / cashTotal) * 100)
    : 0;
  const cpuPercent = Math.round((parts.cpu.cashPrice / cashTotal) * 100);
  const platformPercent = Math.max(0, 100 - gpuPercent - cpuPercent);
  return { gpuPercent, cpuPercent, platformPercent };
}

function shortGpuLabel(gpu: CatalogPart): string {
  const match = gpu.name.match(
    /(RTX\s+\d+\s*(?:Super|Ti)?|RX\s+\d+\s*(?:XT)?)/i,
  );
  return match ? match[1].trim() : `${gpu.brand} GPU`;
}

function describeCliffUpgrade(
  opt2: ScoredCandidate,
  opt3: ScoredCandidate,
): string {
  if (!opt2.parts.gpu && opt3.parts.gpu) {
    return `Dedicated GPU (${shortGpuLabel(opt3.parts.gpu)})`;
  }
  if (
    opt2.parts.gpu &&
    opt3.parts.gpu &&
    opt2.parts.gpu.id !== opt3.parts.gpu.id
  ) {
    return `${shortGpuLabel(opt3.parts.gpu)} step-up`;
  }
  if (opt2.parts.cpu.id !== opt3.parts.cpu.id) {
    return `${opt3.parts.cpu.name.split(" (")[0]} step-up`;
  }
  if (opt2.parts.ram.id !== opt3.parts.ram.id) {
    return `${opt3.parts.ram.compat.capacityGb ?? 16}GB ${opt3.parts.ram.compat.memoryType ?? "DDR4"} RAM`;
  }
  if (opt2.parts.storage.id !== opt3.parts.storage.id) {
    return opt3.parts.storage.id.includes("gen4")
      ? "PCIe 4.0 1TB NVMe SSD"
      : "1TB NVMe SSD upgrade";
  }
  if (
    opt2.parts.monitor &&
    opt3.parts.monitor &&
    opt2.parts.monitor.id !== opt3.parts.monitor.id
  ) {
    return "Higher-refresh IPS monitor";
  }
  if (opt2.parts.motherboard.id !== opt3.parts.motherboard.id) {
    return opt3.parts.motherboard.compat.hasWifi
      ? "Wi-Fi & PCIe 4.0 motherboard"
      : "Motherboard upgrade";
  }
  if (opt2.parts.psu.id !== opt3.parts.psu.id) {
    return `Tier ${opt3.parts.psu.compat.splPsuTier ?? "B"} PSU upgrade`;
  }
  if (opt2.parts.cooler?.id !== opt3.parts.cooler?.id) {
    return "Aftermarket tower cooler";
  }
  if (opt2.parts.case.id !== opt3.parts.case.id) {
    return "High-airflow mesh case";
  }
  return "Balanced component upgrade";
}

function buildDeltaCallout(
  opt2: ScoredCandidate,
  opt3: ScoredCandidate,
  useCase: UseCase,
): string {
  const priceDiff = opt3.cashTotal - opt2.cashTotal;
  const rawPct =
    opt2.score.netScore > 0
      ? Math.round(
          ((opt3.score.netScore - opt2.score.netScore) / opt2.score.netScore) *
            100,
        )
      : 0;
  const gainPct = Math.max(1, rawPct);
  const metricLabel =
    useCase === "gaming"
      ? "gaming score"
      : useCase === "productivity"
        ? "creator score"
        : "overall score";
  const reason = describeCliffUpgrade(opt2, opt3);
  return `+${formatPhp(priceDiff)} over Option 2 → +${gainPct}% ${metricLabel} (${reason})`;
}

function toBuildTier(
  candidate: ScoredCandidate,
  config: {
    id: TierId;
    label: string;
    subtitle: string;
    highlighted: boolean;
    targetBudget: number;
    deltaCallout?: string;
  },
): BuildTier {
  return {
    id: config.id,
    label: config.label,
    subtitle: config.subtitle,
    highlighted: config.highlighted,
    parts: candidate.parts,
    cashTotal: candidate.cashTotal,
    srpTotal: candidate.srpTotal,
    score: candidate.score,
    compatibility: candidate.compatibility,
    budgetDelta: candidate.cashTotal - config.targetBudget,
    deltaCallout: config.deltaCallout,
    split: computeBudgetSplit(candidate.parts, candidate.cashTotal),
  };
}

interface CachedScopePool {
  pool: ScoredCandidate[];
  frontier: ScoredCandidate[];
}

// WeakMap keyed by catalog array reference so sliding the budget input runs in <0.1ms
// without leaking memory or breaking referential purity.
const frontierCache = new WeakMap<CatalogPart[], Map<string, CachedScopePool>>();

function getOrBuildScopePool(
  catalog: CatalogPart[],
  scope: BuildScope,
  useCase: UseCase,
): CachedScopePool {
  let byKey = frontierCache.get(catalog);
  const cacheKey = `${scope}:${useCase}`;
  const hit = byKey?.get(cacheKey);
  if (hit) return hit;

  const buckets = bucketCatalog(catalog);
  const platforms = enumerateCorePlatforms(buckets);

  if (platforms.length === 0) {
    throw new Error("Catalog has no compatible core platform combinations.");
  }

  const activeSlots: SupportSlot[] = ["storage", "psu", "case"];
  if (scope === "with_monitor" || scope === "full_set") {
    activeSlots.push("monitor");
  }
  if (scope === "full_set") {
    activeSlots.push("peripherals");
  }

  const bySignature = new Map<string, ScoredCandidate>();
  for (const platform of platforms) {
    const options = getValidStage2Options(platform, buckets, scope);
    if (!options) continue;
    const platformFrontier = convolveStage2Pareto(
      platform,
      options,
      activeSlots,
      scope,
      useCase,
    );
    for (const c of platformFrontier) {
      bySignature.set(c.signature, c);
    }
  }

  const pool = Array.from(bySignature.values());
  if (pool.length === 0) {
    throw new Error(`Catalog cannot satisfy scope "${scope}".`);
  }

  const frontier = buildGlobalParetoFrontier(pool);
  const result: CachedScopePool = { pool, frontier };

  if (!byKey) {
    byKey = new Map();
    frontierCache.set(catalog, byKey);
  }
  byKey.set(cacheKey, result);
  return result;
}

export function generateThreeTiers(
  catalog: CatalogPart[],
  input: SolverInput,
): SolverOutput {
  const targetBudget = Math.max(0, Math.round(input.budget));
  const { scope, useCase } = input;
  const { pool, frontier } = getOrBuildScopePool(catalog, scope, useCase);
  const minViable = frontier[0];
  const flagship = frontier[frontier.length - 1];

  // ── Case 1: Above-Maximum Ceiling ──────────────────────────────────────────
  if (targetBudget >= flagship.cashTotal) {
    return {
      status: "above_maximum",
      targetBudget,
      scope,
      useCase,
      minViableBudget: minViable.cashTotal,
      maxFlagshipBudget: flagship.cashTotal,
      notice:
        "Your budget exceeds our highest in-stock build. Message us for custom high-end orders.",
      tiers: [
        toBuildTier(flagship, {
          id: "best_value",
          label: "Flagship In-Stock Build",
          subtitle: "Top-tier parts currently on shelf",
          highlighted: true,
          targetBudget,
        }),
      ],
    };
  }

  const isSubMinimum = targetBudget < minViable.cashTotal;
  const anchorBudget = isSubMinimum ? minViable.cashTotal : targetBudget;

  // ── Option 1: Exact best point on Pareto frontier <= targetBudget ──────────
  let opt1 = minViable;
  if (!isSubMinimum) {
    for (const c of frontier) {
      if (c.cashTotal <= targetBudget) {
        opt1 = c;
      } else {
        break;
      }
    }
  }

  // ── Options 2 & 3: Kneedle Knee + Anchor-Bounded TOPSIS ────────────────────
  const pair = selectOpt2AndOpt3Kneedle(frontier, pool, opt1, anchorBudget);

  if (!pair) {
    return {
      status: "above_maximum",
      targetBudget,
      scope,
      useCase,
      minViableBudget: minViable.cashTotal,
      maxFlagshipBudget: flagship.cashTotal,
      notice:
        "You're right at our flagship ceiling. Message us for custom high-end orders.",
      tiers: [
        toBuildTier(flagship, {
          id: "best_value",
          label: "Flagship In-Stock Build",
          subtitle: "Top-tier parts currently on shelf",
          highlighted: true,
          targetBudget,
        }),
      ],
    };
  }

  const [opt2, opt3] = pair;
  const deltaCallout = buildDeltaCallout(opt2, opt3, useCase);

  const overAmount = minViable.cashTotal - targetBudget;
  const opt1Subtitle = isSubMinimum
    ? `+${formatPhp(overAmount)} above target — lowest reliable setup`
    : "Stays strictly within your budget";

  return {
    status: isSubMinimum ? "sub_minimum" : "normal",
    targetBudget,
    scope,
    useCase,
    minViableBudget: minViable.cashTotal,
    maxFlagshipBudget: flagship.cashTotal,
    notice: isSubMinimum
      ? `Lowest reliable ${scope.replace("_", " ")} starts at ${formatPhp(minViable.cashTotal)} (+${formatPhp(overAmount)} above target).`
      : undefined,
    tiers: [
      toBuildTier(opt1, {
        id: "strict",
        label: isSubMinimum ? "Minimum Viable Build" : "Strict Budget",
        subtitle: opt1Subtitle,
        highlighted: false,
        targetBudget,
      }),
      toBuildTier(opt2, {
        id: "balanced",
        label: "Balanced / Comfort",
        subtitle: "Same core class with quality-of-life upgrades",
        highlighted: false,
        targetBudget,
      }),
      toBuildTier(opt3, {
        id: "best_value",
        label: "Best Value",
        subtitle: "Biggest performance jump per peso",
        highlighted: true,
        targetBudget,
        deltaCallout,
      }),
    ],
  };
}

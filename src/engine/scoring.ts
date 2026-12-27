import type {
  BuildParts,
  BuildScope,
  CatalogPart,
  PriceMode,
  UseCase,
} from "@/data/schemas";
import {
  checkCompatibility,
  type CompatibilityResult,
} from "@/engine/compatibility";

export interface BuildScore {
  rawPerf: number;
  supportScore: number;
  penalty: number;
  netScore: number;
  valueRatio: number;
}

export interface ScoredCandidate {
  parts: BuildParts;
  cashTotal: number;
  srpTotal: number;
  score: BuildScore;
  compatibility: CompatibilityResult;
  signature: string;
}

export interface UseCaseProfile {
  /** Elasticity parameter ρ for Nested CES core utility (0 = Cobb-Douglas) */
  cesRho: number;
  /** Core shares summing to 1.0 over (cpu, gpu, ram) */
  coreShares: {
    cpu: number;
    gpu: number;
    ram: number;
  };
  /** Base unnormalized block weights (normalized across active slots to sum to 1.0) */
  weights: {
    core: number;
    storage: number;
    motherboard: number;
    psu: number;
    case: number;
    cooler: number;
    monitor: number;
    peripherals: number;
  };
}

// Single source of truth shared by scoring.ts and solver.ts Stage-2 Pareto convolution
export const USE_CASE_PROFILES: Record<UseCase, UseCaseProfile> = {
  gaming: {
    cesRho: -0.5, // Harmonic-leaning bottleneck sensitivity (σ = 0.67)
    coreShares: { gpu: 0.64, cpu: 0.27, ram: 0.09 },
    weights: {
      core: 0.88,
      storage: 0.035,
      motherboard: 0.025,
      psu: 0.025,
      case: 0.02,
      cooler: 0.015,
      monitor: 0.08,
      peripherals: 0.02,
    },
  },
  productivity: {
    cesRho: 0, // Cobb-Douglas geometric mean (σ = 1.0)
    coreShares: { cpu: 0.48, gpu: 0.30, ram: 0.22 },
    weights: {
      core: 0.72,
      storage: 0.13,
      motherboard: 0.055,
      psu: 0.04,
      case: 0.03,
      cooler: 0.025,
      monitor: 0.07,
      peripherals: 0.02,
    },
  },
  office: {
    cesRho: 0.5, // Mild complementarity (σ = 2.0)
    coreShares: { cpu: 0.58, ram: 0.36, gpu: 0.06 },
    weights: {
      core: 0.56,
      storage: 0.2,
      motherboard: 0.1,
      psu: 0.07,
      case: 0.05,
      cooler: 0.02,
      monitor: 0.1,
      peripherals: 0.03,
    },
  },
};

export type SupportSlot =
  | "storage"
  | "psu"
  | "case"
  | "monitor"
  | "peripherals";

const ORDERED_SLOTS = [
  "cpu",
  "motherboard",
  "ram",
  "gpu",
  "cooler",
  "storage",
  "psu",
  "case",
  "monitor",
  "peripherals",
] as const;

export function getPartPrice(
  part: CatalogPart,
  mode: PriceMode = "cash",
): number {
  return mode === "cash" ? part.cashPrice : part.srpPrice;
}

export function getBuildPrice(
  parts: Partial<BuildParts>,
  mode: PriceMode = "cash",
): number {
  let total = 0;
  for (const slot of ORDERED_SLOTS) {
    const part = parts[slot];
    if (part) {
      total += getPartPrice(part, mode);
    }
  }
  return total;
}

export function getBuildSignature(parts: BuildParts): string {
  return ORDERED_SLOTS.map((slot) => parts[slot]?.id ?? "-").join("|");
}

/**
 * Tier-matched monitor scoring:
 * - Office: 75Hz is solid (75), 100Hz 24" IPS is ideal (92), 180Hz esports adds minimal office value (94).
 * - Gaming: 180Hz IPS (96) strongly beats 100Hz (74) and 75Hz (42).
 * - Productivity: 24" IPS (82) and height-adjustable SS IPS (90) beat 22" 75Hz (56).
 */
export function getMonitorScore(monitor: CatalogPart, useCase: UseCase): number {
  const tier = monitor.compat.monitorTier ?? 2;
  if (useCase === "office") {
    if (tier === 1) return 75;
    if (tier === 2) return 92;
    return 94;
  }
  if (useCase === "gaming") {
    if (tier === 1) return 42;
    if (tier === 2) return 74;
    return 96;
  }
  if (tier === 1) return 56;
  if (tier === 2) return 82;
  return 90;
}

export function getSlotPerf(
  part: CatalogPart,
  slot:
    | "cpu"
    | "motherboard"
    | "ram"
    | "storage"
    | "psu"
    | "case"
    | "cooler"
    | "monitor"
    | "peripherals",
  useCase: UseCase,
): number {
  if (slot === "monitor") return getMonitorScore(part, useCase);
  if (useCase === "gaming") return part.perf.gaming;
  if (useCase === "productivity") return part.perf.productivity;
  return part.perf.productivity * 0.8 + part.perf.gaming * 0.2;
}

/**
 * Normalized weights summing strictly to 1.0 over the active scope's slots.
 */
export function getNormalizedWeights(useCase: UseCase, scope: BuildScope) {
  const w = USE_CASE_PROFILES[useCase].weights;
  const hasMonitor = scope === "with_monitor" || scope === "full_set";
  const hasPeripherals = scope === "full_set";
  const total =
    w.core +
    w.storage +
    w.motherboard +
    w.psu +
    w.case +
    w.cooler +
    (hasMonitor ? w.monitor : 0) +
    (hasPeripherals ? w.peripherals : 0);

  return {
    core: w.core / total,
    storage: w.storage / total,
    motherboard: w.motherboard / total,
    psu: w.psu / total,
    case: w.case / total,
    cooler: w.cooler / total,
    monitor: hasMonitor ? w.monitor / total : 0,
    peripherals: hasPeripherals ? w.peripherals / total : 0,
  };
}

/**
 * Nested CES / Cobb-Douglas core utility over (CPU, GPU, RAM).
 * Arrow, Chenery, Minhas & Solow (1961); Cobb & Douglas (1928).
 */
function computeCesCoreUtility(
  cpuScore: number,
  gpuScore: number,
  ramScore: number,
  profile: UseCaseProfile,
): number {
  const c = Math.max(1, cpuScore);
  const g = Math.max(1, gpuScore);
  const r = Math.max(1, ramScore);
  const { cpu: wc, gpu: wg, ram: wr } = profile.coreShares;
  const rho = profile.cesRho;

  if (Math.abs(rho) < 1e-6) {
    // Cobb-Douglas limit (ρ -> 0)
    return Math.exp(wc * Math.log(c) + wg * Math.log(g) + wr * Math.log(r));
  }

  return Math.pow(
    wc * Math.pow(c, rho) + wg * Math.pow(g, rho) + wr * Math.pow(r, rho),
    1 / rho,
  );
}

export function inferScope(parts: BuildParts): BuildScope {
  if (parts.monitor && parts.peripherals) return "full_set";
  if (parts.monitor) return "with_monitor";
  return "system_unit";
}

export function scoreBuild(
  parts: BuildParts,
  useCase: UseCase,
  compat?: CompatibilityResult,
): BuildScore {
  const resolvedCompat = compat ?? checkCompatibility(parts, useCase);
  const cashTotal = getBuildPrice(parts, "cash");
  const scope = inferScope(parts);
  const profile = USE_CASE_PROFILES[useCase];
  const w = getNormalizedWeights(useCase, scope);

  const cpuScore = getSlotPerf(parts.cpu, "cpu", useCase);
  const ramScore = getSlotPerf(parts.ram, "ram", useCase);
  const moboScore = getSlotPerf(parts.motherboard, "motherboard", useCase);
  const storageScore = getSlotPerf(parts.storage, "storage", useCase);
  const psuScore = getSlotPerf(parts.psu, "psu", useCase);
  const caseScore = getSlotPerf(parts.case, "case", useCase);
  // Boxed stock cooler baseline is 30 so upgrading to an aftermarket tower adds clean QoL score
  const coolerScore = parts.cooler
    ? getSlotPerf(parts.cooler, "cooler", useCase)
    : 30;

  let gpuScore = 0;
  if (useCase === "gaming") {
    gpuScore = parts.gpu
      ? parts.gpu.perf.gaming
      : Math.max(10, parts.cpu.perf.gaming * 0.42);
  } else if (useCase === "productivity") {
    gpuScore = parts.gpu
      ? parts.gpu.perf.productivity
      : Math.max(15, parts.cpu.perf.productivity * 0.35);
  } else {
    gpuScore = parts.gpu
      ? parts.gpu.perf.productivity * 0.8 + parts.gpu.perf.gaming * 0.2
      : Math.max(25, parts.cpu.perf.productivity * 0.85);
  }

  const coreUtility = computeCesCoreUtility(cpuScore, gpuScore, ramScore, profile);

  let rawPerf =
    w.core * coreUtility +
    w.storage * storageScore +
    w.motherboard * moboScore +
    w.psu * psuScore +
    w.case * caseScore +
    w.cooler * coolerScore;

  let supportWeighted =
    w.storage * storageScore +
    w.psu * psuScore +
    w.case * caseScore +
    w.cooler * coolerScore;
  let supportWeightSum = w.storage + w.psu + w.case + w.cooler;

  if (parts.monitor) {
    const monScore = getMonitorScore(parts.monitor, useCase);
    rawPerf += w.monitor * monScore;
    supportWeighted += w.monitor * monScore;
    supportWeightSum += w.monitor;
  }
  if (parts.peripherals) {
    const periphScore = getSlotPerf(parts.peripherals, "peripherals", useCase);
    rawPerf += w.peripherals * periphScore;
    supportWeighted += w.peripherals * periphScore;
    supportWeightSum += w.peripherals;
  }

  const roundedRaw = Math.round(rawPerf * 100) / 100;
  const supportScore =
    supportWeightSum > 0
      ? Math.round((supportWeighted / supportWeightSum) * 100) / 100
      : 0;
  const penalty = resolvedCompat.totalPenalty;
  const netScore = Math.max(0, Math.round((roundedRaw - penalty) * 100) / 100);
  const valueRatio =
    cashTotal > 0
      ? Math.round((netScore / (cashTotal / 1000)) * 1000) / 1000
      : 0;

  return {
    rawPerf: roundedRaw,
    supportScore,
    penalty,
    netScore,
    valueRatio,
  };
}

/**
 * Deterministic comparator:
 * 1) Higher netScore
 * 2) Higher perfScore / cashPrice (valueRatio)
 * 3) Lower cashPrice
 * 4) Lexicographical build signature (part.id order)
 */
export function compareCandidates(
  a: ScoredCandidate,
  b: ScoredCandidate,
): number {
  if (Math.abs(b.score.netScore - a.score.netScore) > 0.001) {
    return b.score.netScore - a.score.netScore;
  }
  const ratioA = a.score.netScore / Math.max(1, a.cashTotal);
  const ratioB = b.score.netScore / Math.max(1, b.cashTotal);
  if (Math.abs(ratioB - ratioA) > 1e-7) {
    return ratioB - ratioA;
  }
  if (a.cashTotal !== b.cashTotal) {
    return a.cashTotal - b.cashTotal;
  }
  return a.signature.localeCompare(b.signature);
}

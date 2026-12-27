import type {
  BuildParts,
  CatalogPart,
  PartCategory,
  UseCase,
} from "@/data/schemas";

export interface CompatibilityIssue {
  code: string;
  layer: 1 | 2;
  message: string;
  affectedSlots: PartCategory[];
  penalty?: number;
}

export interface PowerSummary {
  estimatedWatts: number;
  recommendedPsuWatts: number;
  psuWattage: number;
  headroomWatts: number;
  headroomPercent: number;
}

export interface BalanceVerdict {
  limiter: "cpu" | "gpu" | "balanced";
  gapPercent: number;
}

export interface CompatibilityResult {
  compatible: boolean;
  hardErrors: CompatibilityIssue[];
  warnings: CompatibilityIssue[];
  totalPenalty: number;
  power: PowerSummary;
  balance: BalanceVerdict;
}

export interface SwapCompatibilityResult {
  compatible: boolean;
  reason?: string;
}

const SYSTEM_OVERHEAD_WATTS = 120;
const PSU_HEADROOM_MULTIPLIER = 1.35;
const GPU_TIGHT_FIT_MARGIN_MM = 20;

export function requiresAftermarketCooler(cpu: CatalogPart): boolean {
  return cpu.compat.includesCooler === false || (cpu.compat.tdpWatts ?? 0) > 65;
}

export function requiresDiscreteGpu(cpu: CatalogPart): boolean {
  return cpu.compat.hasIgpu === false;
}

export function calculatePowerSummary(
  parts: Partial<BuildParts>,
): PowerSummary {
  const cpuTdp = parts.cpu?.compat.tdpWatts ?? 65;
  const gpuTgp = parts.gpu?.compat.tdpWatts ?? 0;
  const estimatedWatts = cpuTdp + gpuTgp + SYSTEM_OVERHEAD_WATTS;
  const recommendedPsuWatts = Math.ceil(
    estimatedWatts * PSU_HEADROOM_MULTIPLIER,
  );
  const psuWattage = parts.psu?.compat.wattage ?? 0;
  const headroomWatts = psuWattage - estimatedWatts;
  const headroomPercent =
    psuWattage > 0
      ? Math.round(((psuWattage - estimatedWatts) / psuWattage) * 100)
      : 0;

  return {
    estimatedWatts,
    recommendedPsuWatts,
    psuWattage,
    headroomWatts,
    headroomPercent,
  };
}

function evaluateBalance(
  cpu: CatalogPart | undefined,
  gpu: CatalogPart | undefined,
  useCase: UseCase,
): BalanceVerdict {
  if (!cpu || !gpu || useCase === "office") {
    return { limiter: "balanced", gapPercent: 0 };
  }
  const cpuScore =
    useCase === "gaming" ? cpu.perf.gaming : cpu.perf.productivity;
  const gpuScore =
    useCase === "gaming" ? gpu.perf.gaming : gpu.perf.productivity;
  const diff = gpuScore - cpuScore;
  const gapPercent = Math.round(Math.abs(diff));

  if (gapPercent <= 20) {
    return { limiter: "balanced", gapPercent };
  }
  return {
    limiter: diff > 0 ? "cpu" : "gpu",
    gapPercent,
  };
}

export function checkCompatibility(
  parts: Partial<BuildParts>,
  useCase: UseCase = "gaming",
): CompatibilityResult {
  const hardErrors: CompatibilityIssue[] = [];
  const warnings: CompatibilityIssue[] = [];
  const power = calculatePowerSummary(parts);

  const { cpu, motherboard, ram, gpu, storage, psu, cooler } = parts;
  const pcCase = parts.case;
  const balance = evaluateBalance(cpu, gpu, useCase);

  // ── Layer 1: Hard Incompatibilities ────────────────────────────────────────
  if (cpu && motherboard) {
    if (cpu.compat.socket !== motherboard.compat.socket) {
      hardErrors.push({
        code: "SOCKET_MISMATCH",
        layer: 1,
        message: `Needs ${cpu.compat.socket ?? "matching"} board`,
        affectedSlots: ["cpu", "motherboard"],
      });
    }
  }

  if (motherboard && ram) {
    if (motherboard.compat.memoryType !== ram.compat.memoryType) {
      hardErrors.push({
        code: "MEMORY_TYPE_MISMATCH",
        layer: 1,
        message: `Needs ${motherboard.compat.memoryType ?? "matching"} RAM`,
        affectedSlots: ["motherboard", "ram"],
      });
    }
    const sticks = ram.compat.stickCount ?? 1;
    const slots = motherboard.compat.ramSlots ?? 2;
    if (sticks > slots) {
      hardErrors.push({
        code: "RAM_SLOTS_EXCEEDED",
        layer: 1,
        message: `Board only has ${slots} RAM slots`,
        affectedSlots: ["motherboard", "ram"],
      });
    }
  }

  if (motherboard && pcCase) {
    const formFactor = motherboard.compat.formFactor;
    const supported = pcCase.compat.supportedFormFactors;
    if (formFactor && supported && !supported.includes(formFactor)) {
      hardErrors.push({
        code: "FORM_FACTOR_MISMATCH",
        layer: 1,
        message: `Case does not fit ${formFactor} board`,
        affectedSlots: ["motherboard", "case"],
      });
    }
  }

  if (gpu && pcCase) {
    const gpuLen = gpu.compat.lengthMm ?? 0;
    const maxLen = pcCase.compat.maxGpuLengthMm ?? Infinity;
    if (gpuLen > maxLen) {
      hardErrors.push({
        code: "GPU_LENGTH_EXCEEDED",
        layer: 1,
        message: `GPU (${gpuLen}mm) exceeds case limit (${maxLen}mm)`,
        affectedSlots: ["gpu", "case"],
      });
    } else if (maxLen - gpuLen <= GPU_TIGHT_FIT_MARGIN_MM) {
      warnings.push({
        code: "GPU_TIGHT_FIT",
        layer: 2,
        message: `Tight GPU clearance (${maxLen - gpuLen}mm margin for front fans)`,
        affectedSlots: ["gpu", "case"],
        penalty: 0,
      });
    }
  }

  if (cooler && pcCase) {
    const coolerHeight = cooler.compat.heightMm ?? 0;
    const maxHeight = pcCase.compat.maxCoolerHeightMm ?? Infinity;
    if (coolerHeight > maxHeight) {
      hardErrors.push({
        code: "COOLER_HEIGHT_EXCEEDED",
        layer: 1,
        message: `Cooler (${coolerHeight}mm) exceeds case limit (${maxHeight}mm)`,
        affectedSlots: ["cooler", "case"],
      });
    }
  }

  if (storage) {
    if (storage.compat.storageInterface === "hdd") {
      hardErrors.push({
        code: "HDD_ONLY_BOOT",
        layer: 1,
        message: "Primary drive must be an SSD (no HDD-only boot)",
        affectedSlots: ["storage"],
      });
    }
    if (
      storage.compat.storageInterface === "nvme" &&
      motherboard &&
      (motherboard.compat.m2Slots ?? 0) < 1
    ) {
      hardErrors.push({
        code: "NO_M2_SLOT",
        layer: 1,
        message: "Board has no M.2 NVMe slot",
        affectedSlots: ["motherboard", "storage"],
      });
    }
  }

  if (psu) {
    const wattage = psu.compat.wattage ?? 0;
    if (wattage < power.recommendedPsuWatts) {
      hardErrors.push({
        code: "PSU_WATTAGE_LOW",
        layer: 1,
        message: `Needs at least ${power.recommendedPsuWatts}W PSU`,
        affectedSlots: ["psu", ...(gpu ? (["gpu"] as PartCategory[]) : [])],
      });
    }
    if (gpu) {
      const neededPins = gpu.compat.requiredPcie8Pin ?? 0;
      const providedPins = psu.compat.pcie8PinCount ?? 0;
      if (providedPins < neededPins) {
        hardErrors.push({
          code: "PSU_PCIE_PINS_LOW",
          layer: 1,
          message: `PSU lacks ${neededPins}x 8-pin PCIe connectors`,
          affectedSlots: ["psu", "gpu"],
        });
      }
      // Layer 2 floor-block: never pair entry PSU with mid/high discrete GPU
      if (
        (gpu.compat.gpuTier ?? 1) >= 2 &&
        psu.compat.psuQualityTier === "entry"
      ) {
        hardErrors.push({
          code: "PSU_TIER_TOO_LOW",
          layer: 1,
          message: "Mid/high GPU requires Bronze (Tier B) or Gold PSU",
          affectedSlots: ["psu", "gpu"],
        });
      }
    }
  }

  if (cpu && requiresAftermarketCooler(cpu) && !cooler) {
    hardErrors.push({
      code: "COOLER_REQUIRED",
      layer: 1,
      message: "CPU has no stock cooler — aftermarket cooler required",
      affectedSlots: ["cpu", "cooler"],
    });
  }

  if (cpu && requiresDiscreteGpu(cpu) && !gpu) {
    hardErrors.push({
      code: "GPU_REQUIRED",
      layer: 1,
      message: "CPU has no integrated graphics — discrete GPU required",
      affectedSlots: ["cpu", "gpu"],
    });
  }

  // ── Layer 2: Opinionated "Good Builder" Rules (Penalties & Floors) ─────────
  if (cpu && motherboard) {
    const powerTier = cpu.compat.powerTier ?? 1;
    const vrmTier = motherboard.compat.vrmTier ?? 2;
    if (powerTier > vrmTier) {
      const gap = powerTier - vrmTier;
      if (gap >= 2) {
        hardErrors.push({
          code: "VRM_FLOOR_BLOCK",
          layer: 1,
          message: "Board VRM too weak for high-power CPU",
          affectedSlots: ["cpu", "motherboard"],
        });
      } else {
        warnings.push({
          code: "VRM_UNDERSIZED",
          layer: 2,
          message: "Entry VRM board paired with mid-tier CPU",
          affectedSlots: ["cpu", "motherboard"],
          penalty: 5,
        });
      }
    }
  }

  if (ram && (ram.compat.stickCount ?? 1) === 1) {
    // Dedicated-GPU rigs suffer sharper 1% low drops on single-channel RAM
    const penalty = gpu ? 10 : 5;
    warnings.push({
      code: "SINGLE_CHANNEL_RAM",
      layer: 2,
      message: "Single-channel RAM — 2-stick dual-channel recommended",
      affectedSlots: ["ram"],
      penalty,
    });
  }

  // Informational UI warning only (penalty: 0) — CES/Cobb-Douglas utility handles bottleneck math smoothly
  if (balance.limiter !== "balanced" && balance.gapPercent > 30) {
    warnings.push({
      code: "CPU_GPU_IMBALANCE",
      layer: 2,
      message:
        balance.limiter === "cpu"
          ? "GPU is significantly stronger than CPU (CPU-limited)"
          : "CPU is significantly stronger than GPU (GPU-limited)",
      affectedSlots: ["cpu", "gpu"],
      penalty: 0,
    });
  }

  if (gpu && motherboard) {
    const gpuPcie = gpu.compat.pcieVersion ?? 3;
    const gpuLanes = gpu.compat.pcieLanes ?? 16;
    const moboPcie = motherboard.compat.pcieVersion ?? 4;
    if (gpuPcie >= 4 && gpuLanes <= 8 && moboPcie <= 3) {
      warnings.push({
        code: "PCIE_BANDWIDTH_PENALTY",
        layer: 2,
        message: `PCIe ${gpuPcie}.0 x${gpuLanes} GPU running on PCIe ${moboPcie}.0 board`,
        affectedSlots: ["gpu", "motherboard"],
        penalty: 4,
      });
    }
  }

  if (gpu && psu) {
    if (
      (gpu.compat.gpuTier ?? 1) === 3 &&
      psu.compat.psuQualityTier === "bronze"
    ) {
      warnings.push({
        code: "PSU_GOLD_RECOMMENDED",
        layer: 2,
        message: "Tier A 80+ Gold PSU recommended for high-end GPU",
        affectedSlots: ["gpu", "psu"],
        penalty: 2,
      });
    }
  }

  const totalPenalty = warnings.reduce((sum, w) => sum + (w.penalty ?? 0), 0);

  return {
    compatible: hardErrors.length === 0,
    hardErrors,
    warnings,
    totalPenalty,
    power,
    balance,
  };
}

export function checkSwapCompatibility(
  currentParts: BuildParts,
  category: PartCategory,
  candidate: CatalogPart | undefined,
): SwapCompatibilityResult {
  const nextParts: Partial<BuildParts> = {
    ...currentParts,
    [category]: candidate,
  };
  const result = checkCompatibility(nextParts);
  return {
    compatible: result.compatible,
    reason: result.hardErrors[0]?.message,
  };
}

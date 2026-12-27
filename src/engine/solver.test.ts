import { describe, expect, it } from "vitest";
import { ACTIVE_CATALOG, ACTIVE_STORE } from "@/config/active-store";
import {
  CatalogSchema,
  StoreConfigSchema,
  type BuildParts,
  type BuildScope,
  type CatalogPart,
  type UseCase,
} from "@/data/schemas";
import {
  calculatePowerSummary,
  checkCompatibility,
  checkSwapCompatibility,
} from "@/engine/compatibility";
import { getBuildSignature, getNormalizedWeights } from "@/engine/scoring";
import { generateThreeTiers } from "@/engine/solver";

function findPart(id: string): CatalogPart {
  const part = ACTIVE_CATALOG.find((p) => p.id === id);
  if (!part) throw new Error(`Missing test fixture part: ${id}`);
  return part;
}

function makeBaseBuild(overrides: Partial<BuildParts> = {}): BuildParts {
  return {
    cpu: findPart("cpu-r5-5600"),
    motherboard: findPart("mobo-b550m-ds3h"),
    ram: findPart("ram-16gb-ddr4"),
    gpu: findPart("gpu-rx6600"),
    cooler: findPart("cooler-ak400"),
    storage: findPart("ssd-1tb-nvme"),
    psu: findPart("psu-650w-bronze"),
    case: findPart("case-tecware-forge-m"),
    ...overrides,
  };
}

describe("Catalog & Store Config", () => {
  it("validates Davao catalog within 32–36 SKU cap with unique IDs", () => {
    expect(() => CatalogSchema.parse(ACTIVE_CATALOG)).not.toThrow();
    expect(() => StoreConfigSchema.parse(ACTIVE_STORE)).not.toThrow();
    expect(ACTIVE_CATALOG.length).toBeGreaterThanOrEqual(32);
    expect(ACTIVE_CATALOG.length).toBeLessThanOrEqual(36);

    const ids = new Set(ACTIVE_CATALOG.map((p) => p.id));
    expect(ids.size).toBe(ACTIVE_CATALOG.length);
  });
});

describe("Layer 1 & Layer 2 Compatibility Rules", () => {
  it("accepts a balanced compatible build with zero hard errors", () => {
    const result = checkCompatibility(makeBaseBuild());
    expect(result.compatible).toBe(true);
    expect(result.hardErrors).toHaveLength(0);
    expect(result.totalPenalty).toBe(0);
  });

  it("blocks CPU/Motherboard socket mismatch", () => {
    const result = checkCompatibility(
      makeBaseBuild({ cpu: findPart("cpu-r5-7500f") }),
    );
    expect(result.compatible).toBe(false);
    expect(result.hardErrors.some((e) => e.code === "SOCKET_MISMATCH")).toBe(
      true,
    );
  });

  it("blocks DDR5 RAM on DDR4 board", () => {
    const result = checkCompatibility(
      makeBaseBuild({ ram: findPart("ram-32gb-ddr5") }),
    );
    expect(result.compatible).toBe(false);
    expect(
      result.hardErrors.some((e) => e.code === "MEMORY_TYPE_MISMATCH"),
    ).toBe(true);
  });

  it("blocks Tray/MPK CPU without an aftermarket cooler", () => {
    const result = checkCompatibility(makeBaseBuild({ cooler: undefined }));
    expect(result.compatible).toBe(false);
    expect(result.hardErrors.some((e) => e.code === "COOLER_REQUIRED")).toBe(
      true,
    );
  });

  it("allows boxed APU without aftermarket cooler and without discrete GPU", () => {
    const result = checkCompatibility(
      makeBaseBuild({
        cpu: findPart("cpu-r5-5600g"),
        gpu: undefined,
        cooler: undefined,
      }),
    );
    expect(result.compatible).toBe(true);
  });

  it("blocks CPU without iGPU when discrete GPU is missing", () => {
    const result = checkCompatibility(makeBaseBuild({ gpu: undefined }));
    expect(result.compatible).toBe(false);
    expect(result.hardErrors.some((e) => e.code === "GPU_REQUIRED")).toBe(true);
  });

  it("blocks HDD-only boot drive", () => {
    const fakeHdd: CatalogPart = {
      ...findPart("ssd-500gb-nvme"),
      id: "hdd-1tb-test",
      compat: { storageInterface: "hdd", capacityGb: 1000 },
    };
    const result = checkCompatibility(makeBaseBuild({ storage: fakeHdd }));
    expect(result.compatible).toBe(false);
    expect(result.hardErrors.some((e) => e.code === "HDD_ONLY_BOOT")).toBe(
      true,
    );
  });

  it("blocks entry PSU on mid/high discrete GPU (gpuTier >= 2)", () => {
    const result = checkCompatibility(
      makeBaseBuild({
        gpu: findPart("gpu-rtx4060"),
        psu: findPart("psu-550w-entry"),
      }),
    );
    expect(result.compatible).toBe(false);
    expect(result.hardErrors.some((e) => e.code === "PSU_TIER_TOO_LOW")).toBe(
      true,
    );
  });

  it("blocks GPU length exceeding case clearance", () => {
    const longGpu: CatalogPart = {
      ...findPart("gpu-rx7700xt"),
      compat: { ...findPart("gpu-rx7700xt").compat, lengthMm: 350 },
    };
    const result = checkCompatibility(
      makeBaseBuild({
        gpu: longGpu,
        case: findPart("case-darkflash-dk150"),
      }),
    );
    expect(result.compatible).toBe(false);
    expect(
      result.hardErrors.some((e) => e.code === "GPU_LENGTH_EXCEEDED"),
    ).toBe(true);
  });

  it("enforces PSU wattage >= ceil((cpuTdp + gpuTgp + 120) * 1.35)", () => {
    const power = calculatePowerSummary({
      cpu: findPart("cpu-r5-5600"),
      gpu: findPart("gpu-rtx4070-super"),
      psu: findPart("psu-550w-entry"),
    });
    expect(power.estimatedWatts).toBe(65 + 250 + 120);
    expect(power.recommendedPsuWatts).toBe(Math.ceil(435 * 1.35));

    const result = checkCompatibility(
      makeBaseBuild({
        gpu: findPart("gpu-rtx4070-super"),
        psu: findPart("psu-550w-entry"),
      }),
    );
    expect(result.hardErrors.some((e) => e.code === "PSU_WATTAGE_LOW")).toBe(
      true,
    );
  });

  it("applies Layer 2 penalties for single-channel RAM and PCIe 4.0 x8 GPU on PCIe 3.0 board", () => {
    const result = checkCompatibility(
      makeBaseBuild({
        motherboard: findPart("mobo-a520m"),
        ram: findPart("ram-8gb-ddr4"),
        gpu: findPart("gpu-rx6600"),
      }),
    );
    expect(result.compatible).toBe(true);
    expect(result.warnings.some((w) => w.code === "SINGLE_CHANNEL_RAM")).toBe(
      true,
    );
    expect(
      result.warnings.some((w) => w.code === "PCIE_BANDWIDTH_PENALTY"),
    ).toBe(true);
    expect(result.totalPenalty).toBeGreaterThan(0);
  });

  it("returns 1-line ghost-filter reason from checkSwapCompatibility", () => {
    const swap = checkSwapCompatibility(
      makeBaseBuild(),
      "motherboard",
      findPart("mobo-b650m-pro"),
    );
    expect(swap.compatible).toBe(false);
    expect(swap.reason).toContain("AM4");
  });
});

describe("2-Stage Deterministic Solver", () => {
  it("is 100% deterministic across repeated calls", () => {
    const a = generateThreeTiers(ACTIVE_CATALOG, {
      budget: 35000,
      scope: "system_unit",
      useCase: "gaming",
    });
    const b = generateThreeTiers(ACTIVE_CATALOG, {
      budget: 35000,
      scope: "system_unit",
      useCase: "gaming",
    });

    expect(a.status).toBe(b.status);
    expect(a.tiers.map((t) => getBuildSignature(t.parts))).toEqual(
      b.tiers.map((t) => getBuildSignature(t.parts)),
    );
    expect(a.tiers.map((t) => t.cashTotal)).toEqual(
      b.tiers.map((t) => t.cashTotal),
    );
  });

  it("handles sub-minimum budget without empty state", () => {
    const res = generateThreeTiers(ACTIVE_CATALOG, {
      budget: 12000,
      scope: "full_set",
      useCase: "gaming",
    });
    expect(res.status).toBe("sub_minimum");
    expect(res.tiers).toHaveLength(3);
    expect(res.notice).toBeTruthy();
    expect(res.tiers[0].subtitle).toContain("above target");
    expect(res.tiers[0].cashTotal).toBeLessThan(res.tiers[1].cashTotal);
    expect(res.tiers[1].cashTotal).toBeLessThan(res.tiers[2].cashTotal);
  });

  it("collapses to flagship build on above-maximum budget", () => {
    const res = generateThreeTiers(ACTIVE_CATALOG, {
      budget: 200000,
      scope: "system_unit",
      useCase: "gaming",
    });
    expect(res.status).toBe("above_maximum");
    expect(res.tiers).toHaveLength(1);
    expect(res.notice).toContain("custom high-end");
  });

  it("applies heavier single-channel penalty on dGPU rigs and respects monitorTier by useCase", () => {
    const igpuSingle = checkCompatibility(
      makeBaseBuild({
        cpu: findPart("cpu-r5-5600g"),
        gpu: undefined,
        cooler: undefined,
        ram: findPart("ram-8gb-ddr4"),
      }),
    );
    const dgpuSingle = checkCompatibility(
      makeBaseBuild({ ram: findPart("ram-8gb-ddr4") }),
    );
    expect(dgpuSingle.totalPenalty).toBeGreaterThan(igpuSingle.totalPenalty);

    const office35k = generateThreeTiers(ACTIVE_CATALOG, {
      budget: 35000,
      scope: "system_unit",
      useCase: "office",
    });
    expect(office35k.tiers[0].parts.gpu).toBeUndefined();

    const gaming75k = generateThreeTiers(ACTIVE_CATALOG, {
      budget: 75000,
      scope: "system_unit",
      useCase: "gaming",
    });
    expect(gaming75k.tiers[2].parts.gpu?.id).toBe("gpu-rx7700xt");
  });

  it("reports affectedSlots, 20mm GPU tight-fit warning, directional balance, and normalized weights", () => {
    const mismatch = checkCompatibility(
      makeBaseBuild({ cpu: findPart("cpu-r5-7500f") }),
    );
    expect(mismatch.hardErrors[0]?.affectedSlots).toEqual([
      "cpu",
      "motherboard",
    ]);

    const tightFit = checkCompatibility(
      makeBaseBuild({
        gpu: findPart("gpu-rtx4070-super"), // 324mm
        case: findPart("case-tecware-forge-m"), // 330mm -> 6mm margin
        psu: findPart("psu-750w-gold"),
      }),
    );
    expect(tightFit.compatible).toBe(true);
    expect(tightFit.warnings.some((w) => w.code === "GPU_TIGHT_FIT")).toBe(
      true,
    );

    const cpuLimited = checkCompatibility(
      makeBaseBuild({
        cpu: findPart("cpu-r3-3200g"),
        gpu: findPart("gpu-rx6600"),
      }),
      "gaming",
    );
    expect(cpuLimited.balance.limiter).toBe("cpu");

    for (const useCase of ["gaming", "productivity", "office"] as const) {
      for (const scope of ["system_unit", "with_monitor", "full_set"] as const) {
        const w = getNormalizedWeights(useCase, scope);
        const sum =
          w.core +
          w.storage +
          w.motherboard +
          w.psu +
          w.case +
          w.cooler +
          w.monitor +
          w.peripherals;
        expect(sum).toBeCloseTo(1, 6);
      }
    }
  });

  it("passes full ₱20k–₱140k (₱5k steps) × 3 scopes × 3 useCases budget-sweep invariants", () => {
    const scopes: BuildScope[] = ["system_unit", "with_monitor", "full_set"];
    const useCases: UseCase[] = ["gaming", "productivity", "office"];

    for (let budget = 20000; budget <= 140000; budget += 5000) {
      for (const scope of scopes) {
        for (const useCase of useCases) {
          const result = generateThreeTiers(ACTIVE_CATALOG, {
            budget,
            scope,
            useCase,
          });

          expect(result.tiers.length).toBeGreaterThan(0);

          for (const tier of result.tiers) {
            expect(tier.compatibility.compatible).toBe(true);
            expect(tier.compatibility.hardErrors).toHaveLength(0);

            if (scope === "system_unit") {
              expect(tier.parts.monitor).toBeUndefined();
              expect(tier.parts.peripherals).toBeUndefined();
            } else if (scope === "with_monitor") {
              expect(tier.parts.monitor).toBeDefined();
              expect(tier.parts.peripherals).toBeUndefined();
            } else {
              expect(tier.parts.monitor).toBeDefined();
              expect(tier.parts.peripherals).toBeDefined();
            }
          }

          if (result.status !== "above_maximum") {
            expect(result.tiers).toHaveLength(3);
            const [opt1, opt2, opt3] = result.tiers;

            // Distinct part sets
            const sigs = new Set([
              getBuildSignature(opt1.parts),
              getBuildSignature(opt2.parts),
              getBuildSignature(opt3.parts),
            ]);
            expect(sigs.size).toBe(3);

            // Strict price monotonicity
            expect(opt1.cashTotal).toBeLessThan(opt2.cashTotal);
            expect(opt2.cashTotal).toBeLessThan(opt3.cashTotal);

            // Score monotonicity: score(Opt 1) <= score(Opt 2) < score(Opt 3)
            expect(opt1.score.netScore).toBeLessThanOrEqual(
              opt2.score.netScore,
            );
            expect(opt2.score.netScore).toBeLessThan(opt3.score.netScore);

            // Normal mode Option 1 respects strict budget cap
            if (result.status === "normal") {
              expect(opt1.cashTotal).toBeLessThanOrEqual(budget);
            }

            // Option 3 always has a delta callout
            expect(opt3.deltaCallout).toBeTruthy();
          }
        }
      }
    }
  });
});

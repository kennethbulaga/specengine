import { describe, expect, it } from "vitest";
import { phDemoCatalog } from "@/data/catalogs/ph-demo.catalog";
import { checkCompatibility } from "@/engine/compatibility";
import {
  describeBuildCapabilities,
  describeTierUpgradeReason,
  getQuickUpgrades,
} from "@/engine/capabilities";
import { generateThreeTiers } from "@/engine/solver";

describe("plain-English capabilities & quick upgrades", () => {
  it("describes an entry APU build honestly without overclaiming AAA gaming", () => {
    const res = generateThreeTiers(phDemoCatalog, {
      budget: 18000,
      scope: "system_unit",
      useCase: "office",
    });
    const cap = describeBuildCapabilities(res.tiers[0].parts, "office");

    expect(cap.rows).toHaveLength(3);
    expect(cap.rows[1].tone).toBe("basic");
    expect(cap.rows[1].verdict.toLowerCase()).toContain("not for heavy");
  });

  it("describes a mid-range RTX 5060 build as high-refresh esports and 1080p High AAA", () => {
    const res = generateThreeTiers(phDemoCatalog, {
      budget: 65000,
      scope: "system_unit",
      useCase: "gaming",
    });
    const best = res.tiers[res.tiers.length - 1];
    const cap = describeBuildCapabilities(best.parts, "gaming");

    expect(cap.rows[0].tone).toBe("great");
    expect(cap.rows[1].tone).toBe("great");
  });

  it("returns guaranteed-compatible 1-tap quick upgrades for beginners", () => {
    const res = generateThreeTiers(phDemoCatalog, {
      budget: 35000,
      scope: "system_unit",
      useCase: "gaming",
    });
    const baseParts = res.tiers[0].parts;
    const upgrades = getQuickUpgrades(baseParts, phDemoCatalog, "cash");

    expect(upgrades.length).toBeGreaterThanOrEqual(4);

    for (const up of upgrades) {
      if (!up.alreadyIncluded && up.available && up.targetPart) {
        const nextParts = { ...baseParts, [up.slot]: up.targetPart };
        const check = checkCompatibility(nextParts, "gaming");
        expect(check.compatible).toBe(true);
      }
    }
  });

  it("produces a plain-English upgrade reason for higher tiers", () => {
    const res = generateThreeTiers(phDemoCatalog, {
      budget: 35000,
      scope: "system_unit",
      useCase: "gaming",
    });
    const reason = describeTierUpgradeReason(res.tiers[2], res.tiers[0]);
    expect(reason.length).toBeGreaterThan(8);
  });
});

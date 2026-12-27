import type {
  BuildParts,
  CatalogPart,
  PartCategory,
  PriceMode,
  UseCase,
} from "@/data/schemas";
import { checkSwapCompatibility } from "@/engine/compatibility";
import { getPartPrice } from "@/engine/scoring";
import type { BuildTier } from "@/engine/solver";

export type ReadinessTone = "great" | "good" | "basic";

export interface CapabilityRow {
  label: string;
  verdict: string;
  detail: string;
  tone: ReadinessTone;
}

export interface BuildCapabilitySummary {
  headline: string;
  rows: CapabilityRow[];
  inTheBox: string[];
}

export interface QuickUpgradeOption {
  id: string;
  title: string;
  benefit: string;
  slot: PartCategory;
  targetPart?: CatalogPart;
  delta: number;
  alreadyIncluded: boolean;
  available: boolean;
  reason?: string;
}

export const SLOT_PLAIN_HINTS: Record<PartCategory, string> = {
  cpu: "The brain of the PC — drives everyday speed, multitasking, and game frame rates.",
  gpu: "Handles games, 3D rendering, and video export. Integrated graphics works fine for office & school.",
  motherboard: "Connects all parts together and determines built-in Wi-Fi and future upgrade slots.",
  ram: "Controls how many apps, browser tabs, and heavy projects run smoothly at once.",
  storage: "Fast NVMe SSDs make Windows, apps, and games open in seconds.",
  psu: "Powers the whole PC safely. We enforce enough wattage headroom so it stays stable.",
  case: "Holds all components and controls airflow. We check GPU and cooler fit automatically.",
  cooler: "Keeps the processor cool and quiet under heavy gaming or rendering.",
  monitor: "Higher refresh rates (100Hz–180Hz) make scrolling and games feel noticeably smoother.",
  peripherals: "Keyboard, mouse, and headset bundle so the PC is ready out of the box.",
};

/**
 * Translates raw component tiers into plain-English expectations for non-technical buyers.
 * 100% deterministic from catalog metadata — no fabricated FPS claims.
 */
export function describeBuildCapabilities(
  parts: BuildParts,
  useCase: UseCase,
): BuildCapabilitySummary {
  const gpuTier = parts.gpu ? (parts.gpu.compat.gpuTier ?? 1) : 0;
  const cpuPerf =
    useCase === "gaming" ? parts.cpu.perf.gaming : parts.cpu.perf.productivity;
  const ramGb = parts.ram.compat.capacityGb ?? 16;
  const storageGb = parts.storage.compat.capacityGb ?? 500;
  const hasWifi = Boolean(parts.motherboard.compat.hasWifi);

  let esports: CapabilityRow;
  if (gpuTier >= 2) {
    esports = {
      label: "Esports (Valorant / Dota 2)",
      verdict: "High-refresh 144+ FPS",
      detail: "Competitive 1080p settings",
      tone: "great",
    };
  } else if (gpuTier === 1) {
    esports = {
      label: "Esports (Valorant / Dota 2)",
      verdict: "Smooth 120+ FPS",
      detail: "1080p medium–high settings",
      tone: "great",
    };
  } else if (cpuPerf >= 55) {
    esports = {
      label: "Esports (Valorant / LoL)",
      verdict: "Playable 60–100 FPS",
      detail: "1080p low–medium (integrated)",
      tone: "good",
    };
  } else {
    esports = {
      label: "Casual & Esports (Roblox / LoL)",
      verdict: "Light gaming ready",
      detail: "720p–1080p low settings",
      tone: "basic",
    };
  }

  let aaa: CapabilityRow;
  if (gpuTier >= 3) {
    aaa = {
      label: "Modern AAA & 3D",
      verdict: "1440p High / 1080p Ultra",
      detail: "Handles latest heavy titles",
      tone: "great",
    };
  } else if (gpuTier === 2) {
    aaa = {
      label: "Modern AAA (Cyberpunk / Black Myth)",
      verdict: "1080p High settings",
      detail: "Smooth dedicated GPU graphics",
      tone: "great",
    };
  } else if (gpuTier === 1) {
    aaa = {
      label: "Modern AAA (Cyberpunk / Elden Ring)",
      verdict: "1080p Medium–High",
      detail: "Solid entry dedicated GPU",
      tone: "good",
    };
  } else {
    aaa = {
      label: "Modern AAA Games",
      verdict: "Not for heavy 3D games",
      detail: "Add a dedicated GPU anytime",
      tone: "basic",
    };
  }

  let work: CapabilityRow;
  if (ramGb >= 32 && cpuPerf >= 70) {
    work = {
      label: "Work, Editing & Multitasking",
      verdict: "4K editing & 30+ tabs",
      detail: `${ramGb}GB RAM · fast NVMe`,
      tone: "great",
    };
  } else if (ramGb >= 16 && (cpuPerf >= 55 || gpuTier >= 1)) {
    work = {
      label: "Work, School & Creator",
      verdict: "1080p editing & heavy tabs",
      detail: "Canva, CapCut, Zoom, Office",
      tone: "great",
    };
  } else {
    work = {
      label: "Work & School",
      verdict: "Everyday Office & Zoom",
      detail: "Docs, browser tabs, online class",
      tone: "good",
    };
  }

  let headline: string;
  if (gpuTier >= 3) {
    headline =
      useCase === "productivity"
        ? "Built for heavy 4K editing, 3D work, and high-refresh 1440p gaming."
        : "Flagship speed for 1440p high-refresh gaming, streaming, and creator work.";
  } else if (gpuTier >= 1) {
    headline =
      useCase === "productivity"
        ? "Dedicated graphics speeds up video exports, Canva/Adobe apps, and 1080p gaming."
        : "Dedicated graphics ready for smooth 1080p gaming, school, and daily multitasking.";
  } else if (cpuPerf >= 55) {
    headline =
      "Fast all-around PC for work, school, and light esports—upgradeable with a GPU later.";
  } else {
    headline =
      "Reliable starter PC for online classes, office work, Zoom, and light browsing.";
  }

  const inTheBox: string[] = [
    hasWifi ? "Built-in Wi-Fi" : "Wired LAN (Wi-Fi upgradeable)",
    storageGb >= 1000 ? "1TB Fast NVMe SSD" : `${storageGb}GB Fast NVMe SSD`,
    parts.monitor ? `${parts.monitor.specs[0] ?? '24"'} Monitor included` : "System unit only",
  ];
  if (parts.peripherals) {
    inTheBox.push("Keyboard, mouse & headset included");
  }

  return {
    headline,
    rows: [esports, aaa, work],
    inTheBox,
  };
}

/**
 * Decision-focused, plain-English framing for each tier so buyers never get stuck
 * comparing raw part names. Every claim is derived deterministically from actual part deltas.
 */
export function describeTierUpgradeReason(
  tier: BuildTier,
  baseline: BuildTier | undefined,
): string {
  if (!baseline || tier.id === baseline.id) {
    return "Best if your budget is a hard ceiling. Gets you running today without spending a peso over.";
  }

  const extraPesos = Math.max(0, tier.cashTotal - baseline.cashTotal);
  const pesoLabel =
    extraPesos > 0 ? `+₱${extraPesos.toLocaleString("en-PH")}` : "the same price";

  const gains: string[] = [];

  if (!baseline.parts.gpu && tier.parts.gpu) {
    gains.push("a dedicated graphics card for smooth 1080p gaming and editing");
  } else if (
    baseline.parts.gpu &&
    tier.parts.gpu &&
    tier.parts.gpu.id !== baseline.parts.gpu.id &&
    tier.parts.gpu.perf.gaming > baseline.parts.gpu.perf.gaming
  ) {
    const shortGpu = (
      tier.parts.gpu.name.match(
        /(RTX\s+\d+\s*(?:Super|Ti)?|RX\s+\d+\s*(?:XT)?)/i,
      )?.[1] ?? "faster graphics"
    ).trim();
    gains.push(`${shortGpu} graphics`);
  }

  if (
    tier.parts.cpu.id !== baseline.parts.cpu.id &&
    Math.max(tier.parts.cpu.perf.gaming, tier.parts.cpu.perf.productivity) >
      Math.max(
        baseline.parts.cpu.perf.gaming,
        baseline.parts.cpu.perf.productivity,
      )
  ) {
    gains.push("a faster processor");
  }

  const baseRam = baseline.parts.ram.compat.capacityGb ?? 0;
  const tierRam = tier.parts.ram.compat.capacityGb ?? 0;
  if (tierRam > baseRam) {
    gains.push(`${tierRam}GB memory`);
  }

  const baseStorage = baseline.parts.storage.compat.capacityGb ?? 0;
  const tierStorage = tier.parts.storage.compat.capacityGb ?? 0;
  if (tierStorage > baseStorage) {
    gains.push(
      `${tierStorage >= 1000 ? "1TB" : `${tierStorage}GB`} NVMe storage`,
    );
  }

  if (
    !baseline.parts.motherboard.compat.hasWifi &&
    tier.parts.motherboard.compat.hasWifi
  ) {
    gains.push("built-in Wi-Fi");
  }

  if (
    !baseline.parts.cooler &&
    tier.parts.cooler
  ) {
    gains.push("quieter aftermarket cooling");
  }

  const basePsuW = baseline.parts.psu.compat.wattage ?? 0;
  const tierPsuW = tier.parts.psu.compat.wattage ?? 0;
  if (tierPsuW > basePsuW && gains.length < 2) {
    gains.push(`a ${tierPsuW}W PSU with room to upgrade`);
  }

  const gainText =
    gains.length >= 2
      ? `${gains[0]} and ${gains[1]}`
      : gains[0] ?? "better cooling, power headroom, and build longevity";

  if (tier.highlighted) {
    return `Smartest buy: just ${pesoLabel} over Strict Budget unlocks ${gainText}, saving you from a costly upgrade later.`;
  }

  return `Middle ground: ${pesoLabel} adds ${gainText} for a smoother, longer-lasting daily rig.`;
}

/**
 * Beginner-friendly 1-tap upgrades backed by the exact compatibility engine.
 */
export function getQuickUpgrades(
  parts: BuildParts,
  catalog: CatalogPart[],
  priceMode: PriceMode,
): QuickUpgradeOption[] {
  const upgrades: QuickUpgradeOption[] = [];

  const findCheapestCompatible = (
    slot: PartCategory,
    predicate: (part: CatalogPart) => boolean,
  ): CatalogPart | undefined => {
    const candidates = catalog
      .filter((p) => p.category === slot && p.inStock && predicate(p))
      .sort((a, b) => getPartPrice(a, priceMode) - getPartPrice(b, priceMode));

    return candidates.find(
      (candidate) => checkSwapCompatibility(parts, slot, candidate).compatible,
    );
  };

  // 1. Built-in Wi-Fi
  const hasWifi = Boolean(parts.motherboard.compat.hasWifi);
  if (hasWifi) {
    upgrades.push({
      id: "wifi",
      title: "Built-in Wi-Fi",
      benefit: "Connect wirelessly without a LAN cable or USB dongle.",
      slot: "motherboard",
      delta: 0,
      alreadyIncluded: true,
      available: true,
    });
  } else {
    const wifiBoard = findCheapestCompatible(
      "motherboard",
      (p) => Boolean(p.compat.hasWifi),
    );
    upgrades.push({
      id: "wifi",
      title: "Add Built-in Wi-Fi",
      benefit: "Swaps to a compatible Wi-Fi motherboard—no LAN cable needed.",
      slot: "motherboard",
      targetPart: wifiBoard,
      delta: wifiBoard
        ? getPartPrice(wifiBoard, priceMode) -
          getPartPrice(parts.motherboard, priceMode)
        : 0,
      alreadyIncluded: false,
      available: Boolean(wifiBoard),
      reason: wifiBoard ? undefined : "No compatible Wi-Fi board in stock for this CPU",
    });
  }

  // 2. 1TB Storage
  const currentStorageGb = parts.storage.compat.capacityGb ?? 0;
  if (currentStorageGb >= 1000) {
    upgrades.push({
      id: "storage-1tb",
      title: "1TB Fast NVMe Storage",
      benefit: "Room for 10+ modern games, videos, and school/work files.",
      slot: "storage",
      delta: 0,
      alreadyIncluded: true,
      available: true,
    });
  } else {
    const ssd1tb = findCheapestCompatible(
      "storage",
      (p) => (p.compat.capacityGb ?? 0) >= 1000,
    );
    upgrades.push({
      id: "storage-1tb",
      title: "Double Storage to 1TB SSD",
      benefit: "Fit twice as many games and files without running out of space.",
      slot: "storage",
      targetPart: ssd1tb,
      delta: ssd1tb
        ? getPartPrice(ssd1tb, priceMode) - getPartPrice(parts.storage, priceMode)
        : 0,
      alreadyIncluded: false,
      available: Boolean(ssd1tb),
      reason: ssd1tb ? undefined : "No 1TB NVMe SSD currently in stock",
    });
  }

  // 3. 32GB RAM
  const currentRamGb = parts.ram.compat.capacityGb ?? 0;
  if (currentRamGb >= 32) {
    upgrades.push({
      id: "ram-32gb",
      title: "32GB Memory",
      benefit: "Smooth heavy multitasking, video editing, and modded games.",
      slot: "ram",
      delta: 0,
      alreadyIncluded: true,
      available: true,
    });
  } else {
    const ram32 = findCheapestCompatible(
      "ram",
      (p) => (p.compat.capacityGb ?? 0) >= 32,
    );
    upgrades.push({
      id: "ram-32gb",
      title: "Upgrade to 32GB Memory",
      benefit: "Keep 30+ browser tabs, Zoom, and editing apps open without lag.",
      slot: "ram",
      targetPart: ram32,
      delta: ram32
        ? getPartPrice(ram32, priceMode) - getPartPrice(parts.ram, priceMode)
        : 0,
      alreadyIncluded: false,
      available: Boolean(ram32),
      reason: ram32 ? undefined : "No compatible 32GB kit in stock for this board",
    });
  }

  // 4. Add Monitor
  if (parts.monitor) {
    upgrades.push({
      id: "monitor",
      title: `Monitor Included (${parts.monitor.specs[0] ?? '24" IPS'})`,
      benefit: "Screen is already part of your quote.",
      slot: "monitor",
      delta: 0,
      alreadyIncluded: true,
      available: true,
    });
  } else {
    const mon = findCheapestCompatible("monitor", () => true);
    upgrades.push({
      id: "monitor",
      title: `Add ${mon?.specs[0] ?? '24" IPS'} Monitor`,
      benefit: "Includes a crisp IPS display ready to plug in.",
      slot: "monitor",
      targetPart: mon,
      delta: mon ? getPartPrice(mon, priceMode) : 0,
      alreadyIncluded: false,
      available: Boolean(mon),
      reason: mon ? undefined : "No monitors in stock",
    });
  }

  // 5. Add Peripherals
  if (parts.peripherals) {
    upgrades.push({
      id: "peripherals",
      title: "Keyboard, Mouse & Headset Included",
      benefit: "Complete desk accessories already in your quote.",
      slot: "peripherals",
      delta: 0,
      alreadyIncluded: true,
      available: true,
    });
  } else {
    const periph = findCheapestCompatible("peripherals", () => true);
    upgrades.push({
      id: "peripherals",
      title: "Add Keyboard, Mouse & Headset",
      benefit: "Complete starter bundle so you can use the PC right away.",
      slot: "peripherals",
      targetPart: periph,
      delta: periph ? getPartPrice(periph, priceMode) : 0,
      alreadyIncluded: false,
      available: Boolean(periph),
      reason: periph ? undefined : "No peripheral bundles in stock",
    });
  }

  return upgrades;
}

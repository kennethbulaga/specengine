import type {
  BuildParts,
  BuildScope,
  PartCategory,
  PriceMode,
  StoreConfig,
  UseCase,
} from "@/data/schemas";
import { getBuildPrice, getPartPrice } from "@/engine/scoring";

export const SLOT_LABELS: Record<PartCategory, string> = {
  cpu: "CPU",
  motherboard: "Motherboard",
  gpu: "Graphics Card",
  ram: "Memory (RAM)",
  storage: "Storage (SSD)",
  psu: "Power Supply",
  case: "PC Case",
  cooler: "CPU Cooler",
  monitor: "Monitor",
  peripherals: "Peripherals",
};

export const DISPLAY_SLOT_ORDER: PartCategory[] = [
  "cpu",
  "gpu",
  "motherboard",
  "ram",
  "storage",
  "psu",
  "case",
  "cooler",
  "monitor",
  "peripherals",
];

export const SCOPE_LABELS: Record<BuildScope, string> = {
  system_unit: "System Unit Only",
  with_monitor: "With Monitor",
  full_set: "Full Set w/ Peripherals",
};

export const USE_CASE_LABELS: Record<UseCase, string> = {
  gaming: "Gaming",
  productivity: "Productivity",
  office: "Office & Study",
};

export function formatPhp(amount: number): string {
  return `₱${Math.round(amount).toLocaleString("en-PH")}`;
}

export function formatPhpDelta(delta: number): string {
  if (delta === 0) return "Included";
  const sign = delta > 0 ? "+" : "-";
  return `${sign}₱${Math.abs(Math.round(delta)).toLocaleString("en-PH")}`;
}

export function formatShortGpuName(name: string): string {
  const match = name.match(
    /(RTX\s+\d+\s*(?:Super|Ti)?|GTX\s+\d+\s*(?:Super|Ti)?|RX\s+\d+\s*(?:XTX|XT)?|Arc\s+[AB]\d+)/i,
  );
  if (match) return match[1].trim();
  return name.replace(
    /^(ASRock|Galax|Gigabyte|Sapphire|Zotac|Palit|MSI|ASUS|Colorful|PowerColor|Inno3D)\s+(?:GeForce\s+|Radeon\s+)?/i,
    "",
  );
}

export function formatTextQuote(params: {
  store: StoreConfig;
  parts: BuildParts;
  scope: BuildScope;
  useCase: UseCase;
  priceMode: PriceMode;
  tierLabel: string;
  shareUrl?: string;
}): string {
  const { store, parts, scope, useCase, priceMode, tierLabel, shareUrl } =
    params;
  const total = getBuildPrice(parts, priceMode);
  const altMode: PriceMode = priceMode === "cash" ? "srp" : "cash";
  const altTotal = getBuildPrice(parts, altMode);

  const lines: string[] = [
    `${store.name} — PC Build Quote`,
    `${tierLabel} • ${SCOPE_LABELS[scope]} • ${USE_CASE_LABELS[useCase]}`,
    "",
  ];

  for (const slot of DISPLAY_SLOT_ORDER) {
    const part = parts[slot];
    if (part) {
      lines.push(
        `${SLOT_LABELS[slot]}: ${part.name} — ${formatPhp(getPartPrice(part, priceMode))}`,
      );
    } else if (slot === "cooler") {
      lines.push("CPU Cooler: Included Stock Cooler — ₱0");
    } else if (slot === "gpu") {
      lines.push("Graphics Card: Integrated Graphics (iGPU) — ₱0");
    }
  }

  lines.push("");
  lines.push(
    `Total (${priceMode === "cash" ? "Cash" : "SRP"}): ${formatPhp(total)}`,
  );
  lines.push(
    `${altMode === "srp" ? "SRP" : "Cash"} Reference: ${formatPhp(altTotal)}`,
  );
  if (shareUrl) {
    lines.push(`Build Link: ${shareUrl}`);
  }
  lines.push("");
  lines.push(store.policyFooter);

  return lines.join("\n");
}

/**
 * Copy-first helper with execCommand fallback for Facebook Messenger iOS/Android WebViews.
 */
export async function copyTextWithFallback(text: string): Promise<boolean> {
  if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Fall through to legacy textarea copy
    }
  }

  if (typeof document === "undefined") return false;
  try {
    const textarea = document.createElement("textarea");
    textarea.value = text;
    textarea.setAttribute("readonly", "");
    textarea.style.position = "fixed";
    textarea.style.opacity = "0";
    textarea.style.pointerEvents = "none";
    document.body.appendChild(textarea);
    textarea.select();
    textarea.setSelectionRange(0, text.length);
    const ok = document.execCommand("copy");
    document.body.removeChild(textarea);
    return ok;
  } catch {
    return false;
  }
}

export function buildMessengerUrl(page: string, text: string): string {
  return `https://m.me/${encodeURIComponent(page)}?text=${encodeURIComponent(text)}`;
}

export function buildViberUrl(phone: string, text: string): string {
  const digits = phone.replace(/[^\d+]/g, "");
  return `viber://chat?number=${encodeURIComponent(digits)}&draft=${encodeURIComponent(text)}`;
}

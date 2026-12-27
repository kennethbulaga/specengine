import type { BuildParts, CatalogPart } from "@/data/schemas";
import { DISPLAY_SLOT_ORDER } from "@/lib/format-quote";

export interface DeserializedBuildResult {
  parts: Partial<BuildParts>;
  missingIds: string[];
  outOfStockParts: CatalogPart[];
}

export function serializeBuildParts(parts: BuildParts): string {
  const ids: string[] = [];
  for (const slot of DISPLAY_SLOT_ORDER) {
    const part = parts[slot];
    if (part) ids.push(part.id);
  }
  return ids.join(",");
}

export function deserializeBuildParts(
  param: string | null | undefined,
  catalog: CatalogPart[],
): DeserializedBuildResult {
  if (!param) {
    return { parts: {}, missingIds: [], outOfStockParts: [] };
  }

  const byId = new Map(catalog.map((p) => [p.id, p]));
  const parts: Partial<BuildParts> = {};
  const missingIds: string[] = [];
  const outOfStockParts: CatalogPart[] = [];

  for (const rawId of param.split(",")) {
    const id = rawId.trim();
    if (!id) continue;
    const found = byId.get(id);
    if (!found) {
      missingIds.push(id);
      continue;
    }
    if (!found.inStock) {
      outOfStockParts.push(found);
    }
    parts[found.category] = found;
  }

  return { parts, missingIds, outOfStockParts };
}

export function hasRequiredCoreParts(
  parts: Partial<BuildParts>,
): parts is BuildParts {
  return Boolean(
    parts.cpu &&
      parts.motherboard &&
      parts.ram &&
      parts.storage &&
      parts.psu &&
      parts.case,
  );
}

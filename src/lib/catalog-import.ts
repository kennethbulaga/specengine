import {
  CatalogPartSchema,
  CatalogSchema,
  type CatalogPart,
  type FormFactor,
  type MemoryType,
  type PartCategory,
  type PsuQualityTier,
  type Socket,
  type StorageInterface,
  type TierLevel,
} from "@/data/schemas";

export interface SkippedRow {
  row: number;
  rawName: string;
  reason: string;
}

export interface CatalogImportResult {
  parts: CatalogPart[];
  importedCount: number;
  inferredCount: number;
  mergedFallbackSlots: PartCategory[];
  skippedRows: SkippedRow[];
  sourceName: string;
}

const REQUIRED_CORE_SLOTS: PartCategory[] = [
  "cpu",
  "motherboard",
  "ram",
  "storage",
  "psu",
  "case",
];

/**
 * Lightweight RFC-4180 CSV parser (handles quoted commas like "₱17,850" and CRLF/LF).
 */
export function parseCsvRows(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let inQuotes = false;

  const clean = text.replace(/^\uFEFF/, "");
  for (let i = 0; i < clean.length; i++) {
    const ch = clean[i];
    const next = clean[i + 1];

    if (inQuotes) {
      if (ch === '"' && next === '"') {
        cell += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        cell += ch;
      }
      continue;
    }

    if (ch === '"') {
      inQuotes = true;
    } else if (ch === ",") {
      row.push(cell.trim());
      cell = "";
    } else if (ch === "\r" && next === "\n") {
      row.push(cell.trim());
      if (row.some((c) => c.length > 0)) rows.push(row);
      row = [];
      cell = "";
      i++;
    } else if (ch === "\n" || ch === "\r") {
      row.push(cell.trim());
      if (row.some((c) => c.length > 0)) rows.push(row);
      row = [];
      cell = "";
    } else {
      cell += ch;
    }
  }

  if (cell.length > 0 || row.length > 0) {
    row.push(cell.trim());
    if (row.some((c) => c.length > 0)) rows.push(row);
  }
  return rows;
}

function escapeCsvCell(value: string): string {
  if (/[",\n\r]/.test(value)) {
    return `"${value.replace(/"/g, '""')}"`;
  }
  return value;
}

/**
 * Exports any catalog to a clean, spreadsheet-friendly CSV template.
 */
export function catalogToCsv(parts: CatalogPart[]): string {
  const header = ["Name", "Category", "Cash Price", "SRP", "In Stock", "Specs"];
  const lines = [header.join(",")];
  for (const p of parts) {
    lines.push(
      [
        escapeCsvCell(p.name),
        p.category,
        String(p.cashPrice),
        String(p.srpPrice),
        p.inStock ? "Yes" : "No",
        escapeCsvCell(p.specs.join(" | ")),
      ].join(","),
    );
  }
  return lines.join("\n");
}

function normalizeHeader(h: string): string {
  return h.toLowerCase().replace(/[^a-z0-9]/g, "");
}

function parsePhpNumber(raw: string | undefined): number | null {
  if (!raw) return null;
  const cleaned = raw.replace(/[₱$,\s]|php/gi, "");
  if (!cleaned) return null;
  const n = Math.round(Number(cleaned));
  return Number.isFinite(n) && n > 0 ? n : null;
}

function parseInStock(raw: string | undefined): boolean {
  if (!raw) return true;
  const v = raw.trim().toLowerCase();
  if (!v) return true;
  if (["no", "false", "0", "out", "oos", "out of stock", "unavailable"].includes(v)) {
    return false;
  }
  const qty = Number(v);
  if (Number.isFinite(qty)) return qty > 0;
  return true;
}

function normalizeCategory(raw: string | undefined): PartCategory | null {
  if (!raw) return null;
  const v = raw.trim().toLowerCase();
  if (/^(cpu|processor|proc)/.test(v)) return "cpu";
  if (/^(gpu|vga|graphics|video)/.test(v)) return "gpu";
  if (/^(mobo|motherboard|board|mainboard)/.test(v)) return "motherboard";
  if (/^(ram|memory|dimm)/.test(v)) return "ram";
  if (/^(ssd|nvme|hdd|storage|drive)/.test(v)) return "storage";
  if (/^(psu|power)/.test(v)) return "psu";
  if (/^(case|chassis|casing|tower)/.test(v)) return "case";
  if (/^(cooler|cooling|heatsink|aio|fan)/.test(v)) return "cooler";
  if (/^(monitor|display|screen)/.test(v)) return "monitor";
  if (/^(periph|keyboard|mouse|headset|combo|bundle)/.test(v)) return "peripherals";
  return null;
}

function inferCategoryFromName(name: string): PartCategory | null {
  const n = name.toLowerCase();
  if (/(ryzen\s+[3579]|core\s+i[3579]|intel\s+i[3579]|athlon|pentium)/.test(n)) {
    return "cpu";
  }
  if (/(rtx\s*\d{4}|gtx\s*\d{4}|rx\s*\d{3,4}|radeon\s+rx|geforce\s+rtx|arc\s+a\d{3})/.test(n)) {
    return "gpu";
  }
  if (/(a520|b450|b550|x570|a620|b650|x670|h610|b660|b760|z690|z790|motherboard|mobo)/.test(n)) {
    return "motherboard";
  }
  if (/(ddr4|ddr5|sodimm|\b(8|16|32|64)\s*gb\b.*\b(ram|mhz|cl\d+|2x\d+))/.test(n)) {
    return "ram";
  }
  if (/(nvme|m\.2|ssd|hdd|hard\s*drive|sata\s*(iii|3)?\s*\d)/.test(n)) {
    return "storage";
  }
  if (/(\b[3-9]\d0\s*w\b|\b1\d00\s*w\b|psu|power\s*supply|80\+|bronze|gold\s+psu)/.test(n)) {
    return "psu";
  }
  if (/(cooler|ak400|ag400|hyper\s*212|aio|liquid\s*cool|heatsink|air\s*cool)/.test(n)) {
    return "cooler";
  }
  if (/(monitor|\b(22|24|27|32)\s*("|inch|in\b)|\b(75|100|144|165|180|240)\s*hz\b)/.test(n)) {
    return "monitor";
  }
  if (/(\bkeyboard\b|\bmouse\b|\bheadset\b|\bkb\s*\+|\bcombo\b|\bperipheral)/.test(n)) {
    return "peripherals";
  }
  if (/(case|chassis|casing|mesh|tempered\s*glass|matx\s*tower|atx\s*tower)/.test(n)) {
    return "case";
  }
  return null;
}

function inferBrand(name: string): string {
  const first = name.trim().split(/\s+/)[0] ?? "Generic";
  return first.replace(/[^a-zA-Z0-9+-]/g, "") || "Generic";
}

function slugifyId(category: PartCategory, name: string, idx: number): string {
  const slug = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 28);
  return `imp-${category}-${slug || "part"}-${idx}`;
}

function inferPart(
  name: string,
  category: PartCategory,
  cashPrice: number,
  srpPrice: number,
  inStock: boolean,
  rawSpecs: string[],
  idx: number,
): CatalogPart {
  const n = name.toLowerCase();
  const baseSpecs =
    rawSpecs.length > 0 ? rawSpecs : [name.split(" ").slice(1, 5).join(" ") || category.toUpperCase()];

  let gaming = 50;
  let productivity = 50;
  const compat: CatalogPart["compat"] = {};

  if (category === "cpu") {
    let socket: Socket = "AM4";
    if (/(7\d{3}|8\d{3}|9\d{3})/.test(n) && /ryzen/.test(n)) socket = "AM5";
    else if (/(12\d{3}|13\d{3}|14\d{3}|core\s+i[3579]|lga1700)/.test(n)) socket = "LGA1700";

    const isTray = /(tray|mpk|oem)/.test(n);
    const hasIgpu = /ryzen/.test(n)
      ? /(\d{4}g\b|\d{4}ge\b|8\d{3}g)/.test(n)
      : !/\d{4,5}f\b/.test(n);
    const tdpWatts = /(i7|i9|7700x|7800|5800|5900|13600|14600)/.test(n) ? 105 : 65;

    compat.socket = socket;
    compat.tdpWatts = tdpWatts;
    compat.includesCooler = !isTray && tdpWatts <= 65;
    compat.hasIgpu = hasIgpu;
    compat.powerTier = (tdpWatts > 65 ? 3 : cashPrice >= 7500 ? 2 : 1) as TierLevel;

    gaming = Math.min(96, Math.max(35, Math.round(32 + cashPrice / 220)));
    productivity = Math.min(96, Math.max(35, Math.round(30 + cashPrice / 210)));
  } else if (category === "motherboard") {
    let socket: Socket = "AM4";
    let memoryType: MemoryType = "DDR4";
    if (/(a620|b650|x670|am5)/.test(n)) {
      socket = "AM5";
      memoryType = "DDR5";
    } else if (/(h610|b660|b760|z690|z790|lga1700)/.test(n)) {
      socket = "LGA1700";
      memoryType = /ddr5/.test(n) ? "DDR5" : "DDR4";
    }
    const formFactor: FormFactor = /\bitx\b/.test(n)
      ? "ITX"
      : /\bmatx\b|m\b|m-/.test(n)
        ? "mATX"
        : "ATX";
    const hasWifi = /(wi-?fi|ax\b|wireless)/.test(n);
    const isBOrHigher = /(b550|b650|b760|x570|x670|z690|z790)/.test(n);

    compat.socket = socket;
    compat.memoryType = memoryType;
    compat.ramSlots = isBOrHigher && cashPrice >= 5500 ? 4 : 2;
    compat.formFactor = formFactor;
    compat.m2Slots = isBOrHigher ? 2 : 1;
    compat.vrmTier = (cashPrice >= 7500 ? 3 : isBOrHigher ? 2 : 1) as TierLevel;
    compat.pcieVersion = isBOrHigher ? 4 : 3;
    compat.hasWifi = hasWifi;

    gaming = isBOrHigher ? 65 : 50;
    productivity = isBOrHigher ? 70 : 52;
  } else if (category === "gpu") {
    const isHigh = /(4070|4080|4090|7800|7900|3080|3090|5070|5080)/.test(n);
    const isMid = /(4060|3060|3070|7600|7700|6700|6750|5060)/.test(n);
    const gpuTier: TierLevel = isHigh ? 3 : isMid ? 2 : 1;

    compat.gpuTier = gpuTier;
    compat.tdpWatts = isHigh ? 220 : isMid ? 135 : 132;
    compat.lengthMm = isHigh ? 285 : isMid ? 245 : 220;
    compat.requiredPcie8Pin = isHigh ? 2 : 1;
    compat.pcieVersion = 4;
    compat.pcieLanes = isHigh ? 16 : 8;

    gaming = isHigh ? 92 : isMid ? 76 : 60;
    productivity = isHigh ? 88 : isMid ? 70 : 54;
  } else if (category === "ram") {
    const memoryType: MemoryType = /ddr5/.test(n) ? "DDR5" : "DDR4";
    const capMatch = n.match(/\b(8|16|32|64)\s*gb\b/);
    const capacityGb = capMatch ? Number(capMatch[1]) : 16;
    const isDual = /(2\s*x\s*\d+|dual|kit)/.test(n) || capacityGb >= 16;

    compat.memoryType = memoryType;
    compat.capacityGb = capacityGb;
    compat.stickCount = isDual ? 2 : 1;

    gaming = capacityGb >= 32 ? 82 : capacityGb >= 16 ? 70 : 45;
    productivity = capacityGb >= 32 ? 88 : capacityGb >= 16 ? 68 : 42;
  } else if (category === "storage") {
    const iface: StorageInterface = /hdd|hard\s*drive/.test(n)
      ? "hdd"
      : /sata/.test(n) && !/nvme|m\.2/.test(n)
        ? "sata"
        : "nvme";
    const tbMatch = n.match(/(\d+)\s*tb/);
    const gbMatch = n.match(/(\d{3,4})\s*gb/);
    const capacityGb = tbMatch
      ? Number(tbMatch[1]) * 1000
      : gbMatch
        ? Number(gbMatch[1])
        : 500;

    compat.storageInterface = iface;
    compat.capacityGb = capacityGb;

    gaming = iface === "nvme" ? (capacityGb >= 1000 ? 80 : 68) : 45;
    productivity = iface === "nvme" ? (capacityGb >= 1000 ? 84 : 70) : 45;
  } else if (category === "psu") {
    const wMatch = n.match(/(\d{3,4})\s*w/);
    const wattage = wMatch ? Number(wMatch[1]) : 550;
    const quality: PsuQualityTier = /gold/.test(n)
      ? "gold"
      : /bronze|mwe|cv|cx|mag/.test(n)
        ? "bronze"
        : "entry";

    compat.wattage = wattage;
    compat.psuQualityTier = quality;
    compat.splPsuTier = quality === "gold" ? "B" : quality === "bronze" ? "C" : "D";
    compat.pcie8PinCount = wattage >= 650 ? 2 : 1;

    gaming = quality === "gold" ? 80 : quality === "bronze" ? 68 : 45;
    productivity = gaming;
  } else if (category === "case") {
    const isAtx = /\batx\b/.test(n) && !/\bmatx\b/.test(n);
    compat.supportedFormFactors = isAtx ? ["ITX", "mATX", "ATX"] : ["ITX", "mATX"];
    compat.maxGpuLengthMm = isAtx ? 350 : 320;
    compat.maxCoolerHeightMm = 160;
    gaming = 65;
    productivity = 65;
  } else if (category === "cooler") {
    compat.heightMm = /aio|liquid/.test(n) ? 60 : 155;
    gaming = 72;
    productivity = 75;
  } else if (category === "monitor") {
    const hzMatch = n.match(/(\d{2,3})\s*hz/);
    const hz = hzMatch ? Number(hzMatch[1]) : 75;
    compat.monitorTier = (hz >= 144 ? 3 : hz >= 100 ? 2 : 1) as TierLevel;
    gaming = hz >= 144 ? 88 : hz >= 100 ? 72 : 55;
    productivity = hz >= 100 ? 74 : 60;
  } else {
    gaming = 60;
    productivity = 60;
  }

  return CatalogPartSchema.parse({
    id: slugifyId(category, name, idx),
    name,
    brand: inferBrand(name),
    category,
    cashPrice,
    srpPrice: Math.max(cashPrice, srpPrice),
    inStock,
    specs: baseSpecs,
    perf: { gaming, productivity },
    compat,
  });
}

function mergeMissingCoreSlots(
  imported: CatalogPart[],
  fallbackCatalog: CatalogPart[],
): { parts: CatalogPart[]; mergedFallbackSlots: PartCategory[] } {
  const presentInStock = new Set(
    imported.filter((p) => p.inStock).map((p) => p.category),
  );
  const mergedFallbackSlots: PartCategory[] = [];
  const merged = [...imported];

  for (const slot of REQUIRED_CORE_SLOTS) {
    if (!presentInStock.has(slot)) {
      mergedFallbackSlots.push(slot);
      merged.push(...fallbackCatalog.filter((p) => p.category === slot));
    }
  }

  return { parts: merged, mergedFallbackSlots };
}

export interface NamedSheetRows {
  name: string;
  rows: string[][];
}

/**
 * Parses one or more tabular sheets (from CSV or multi-tab .xlsx Excel workbooks).
 * Automatically locates the header row (skipping leading shop title banners) and
 * uses the sheet tab name as a category fallback when a Category column is absent.
 */
export function importCatalogFromSheets(
  sheets: NamedSheetRows[],
  sourceName: string,
  fallbackCatalog: CatalogPart[],
): CatalogImportResult {
  const imported: CatalogPart[] = [];
  const skippedRows: SkippedRow[] = [];
  let foundAnyHeader = false;
  let globalIdx = 1;

  for (const sheet of sheets) {
    const rows = sheet.rows;
    if (rows.length < 2) continue;

    // Scan first 8 rows to find the real header row (skips shop title banners in Excel)
    let headerIdx = -1;
    let nameCol = -1;
    let categoryCol = -1;
    let cashCol = -1;
    let srpCol = -1;
    let stockCol = -1;
    let specsCol = -1;

    const maxScan = Math.min(rows.length, 8);
    for (let hIdx = 0; hIdx < maxScan; hIdx++) {
      const headers = rows[hIdx].map(normalizeHeader);
      const findCol = (aliases: string[]) =>
        headers.findIndex((h) => aliases.some((a) => h === a || h.includes(a)));

      const nCol = findCol([
        "name",
        "item",
        "product",
        "model",
        "part",
        "description",
        "component",
      ]);
      const cCol = findCol([
        "cashprice",
        "cash",
        "promo",
        "discounted",
        "net",
        "price",
      ]);

      if (nCol !== -1 && cCol !== -1) {
        headerIdx = hIdx;
        nameCol = nCol;
        cashCol = cCol;
        categoryCol = findCol(["category", "type", "slot", "group"]);
        srpCol = findCol(["srpprice", "srp", "card", "regular", "msrp"]);
        stockCol = findCol([
          "instock",
          "stock",
          "status",
          "qty",
          "quantity",
          "available",
        ]);
        specsCol = findCol(["specs", "spec", "details", "notes"]);
        break;
      }
    }

    if (headerIdx === -1) continue;
    foundAnyHeader = true;
    const sheetCategoryHint = normalizeCategory(sheet.name);

    for (let i = headerIdx + 1; i < rows.length; i++) {
      const r = rows[i];
      const rowNum = i + 1;
      const rawName = (r[nameCol] ?? "").trim();
      if (!rawName) continue;

      const cashPrice = parsePhpNumber(r[cashCol]);
      if (!cashPrice) {
        // Skip section divider banners like "=== PROCESSORS ===" quietly if no price cell
        const rawPriceCell = (r[cashCol] ?? "").trim();
        if (rawPriceCell) {
          skippedRows.push({
            row: rowNum,
            rawName,
            reason: "Missing or invalid numeric price",
          });
        }
        continue;
      }

      const srpParsed = srpCol >= 0 ? parsePhpNumber(r[srpCol]) : null;
      const srpPrice =
        srpParsed && srpParsed >= cashPrice
          ? srpParsed
          : Math.round(cashPrice * 1.07);

      const category =
        (categoryCol >= 0 ? normalizeCategory(r[categoryCol]) : null) ??
        inferCategoryFromName(rawName) ??
        sheetCategoryHint;

      if (!category) {
        skippedRows.push({
          row: rowNum,
          rawName,
          reason: "Could not infer PC component category",
        });
        continue;
      }

      const inStock = stockCol >= 0 ? parseInStock(r[stockCol]) : true;
      const rawSpecs =
        specsCol >= 0 && r[specsCol]
          ? r[specsCol]
              .split(/[|•·;]/)
              .map((s) => s.trim())
              .filter(Boolean)
          : [];

      imported.push(
        inferPart(
          rawName,
          category,
          cashPrice,
          srpPrice,
          inStock,
          rawSpecs,
          globalIdx++,
        ),
      );
    }
  }

  if (!foundAnyHeader) {
    throw new Error(
      "Could not detect Name and Price columns. Include headers like 'Name' and 'Cash Price' (or download the sample CSV).",
    );
  }

  if (imported.length === 0) {
    throw new Error(
      "No valid PC parts could be imported from this file. Download the sample CSV to check the format.",
    );
  }

  const { parts, mergedFallbackSlots } = mergeMissingCoreSlots(
    imported,
    fallbackCatalog,
  );

  return {
    parts,
    importedCount: imported.length,
    inferredCount: imported.length,
    mergedFallbackSlots,
    skippedRows,
    sourceName,
  };
}

/**
 * Smartly imports either a SpecEngine JSON catalog or a messy shop CSV pricelist.
 * 100% pure client-side TypeScript — zero network calls or AI API keys.
 */
export function importCatalogFromText(
  text: string,
  sourceName: string,
  fallbackCatalog: CatalogPart[],
): CatalogImportResult {
  const trimmed = text.trim();
  if (!trimmed) {
    throw new Error("The uploaded file is empty.");
  }

  // 1. JSON path (exact CatalogPart[] schema)
  if (
    trimmed.startsWith("[") ||
    trimmed.startsWith("{") ||
    sourceName.toLowerCase().endsWith(".json")
  ) {
    const parsedJson: unknown = JSON.parse(trimmed);
    const rawArray = Array.isArray(parsedJson)
      ? parsedJson
      : typeof parsedJson === "object" &&
          parsedJson !== null &&
          "parts" in parsedJson &&
          Array.isArray((parsedJson as { parts: unknown }).parts)
        ? (parsedJson as { parts: unknown[] }).parts
        : null;

    if (!rawArray) {
      throw new Error("JSON must be an array of parts or { parts: [...] }.");
    }

    const validated = CatalogSchema.parse(rawArray);
    const { parts, mergedFallbackSlots } = mergeMissingCoreSlots(
      validated,
      fallbackCatalog,
    );

    return {
      parts,
      importedCount: validated.length,
      inferredCount: 0,
      mergedFallbackSlots,
      skippedRows: [],
      sourceName,
    };
  }

  // 2. Smart CSV path
  const rows = parseCsvRows(trimmed);
  if (rows.length < 2) {
    throw new Error("CSV must contain a header row and at least one part row.");
  }

  return importCatalogFromSheets(
    [{ name: sourceName, rows }],
    sourceName,
    fallbackCatalog,
  );
}

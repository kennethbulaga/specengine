import { describe, expect, it } from "vitest";
import { phDemoCatalog } from "@/data/catalogs/ph-demo.catalog";
import { generateThreeTiers } from "@/engine/solver";
import {
  catalogToCsv,
  importCatalogFromSheets,
  importCatalogFromText,
} from "@/lib/catalog-import";
import { formatShortGpuName } from "@/lib/format-quote";

describe("smart CSV/JSON catalog import", () => {
  it("round-trips the sample CSV and solves valid builds", () => {
    const csv = catalogToCsv(phDemoCatalog);
    const result = importCatalogFromText(csv, "sample.csv", phDemoCatalog);

    expect(result.importedCount).toBe(phDemoCatalog.length);
    expect(result.skippedRows).toHaveLength(0);
    expect(result.mergedFallbackSlots).toHaveLength(0);

    const solved = generateThreeTiers(result.parts, {
      budget: 35000,
      scope: "system_unit",
      useCase: "gaming",
    });
    expect(solved.tiers.length).toBeGreaterThanOrEqual(1);
    expect(solved.tiers.every((t) => t.compatibility.compatible)).toBe(true);
  });

  it("infers messy 3-column PH shop CSV headers, currency symbols, and hardware specs", () => {
    const messyCsv = [
      "Item Description,Cash,SRP,Stock",
      '"AMD Ryzen 5 5600 Tray","₱5,850","₱6,250",Yes',
      '"MSI B550M Pro-VDH WiFi","₱6,100","₱6,550",Yes',
      '"Galax GeForce RTX 4060 8GB","₱17,900","₱19,200",Yes',
      '"TeamGroup 16GB (2x8GB) DDR4 3200MHz","₱2,150","₱2,350",Yes',
      '"Lexar NM620 1TB NVMe M.2","₱3,350","₱3,600",Yes',
      '"Cooler Master MWE 650W Bronze","₱3,200","₱3,500",Yes',
      '"Tecware Flatline mATX Mesh Case","₱2,250","₱2,450",Yes',
      '"DeepCool AK400 Tower Air Cooler","₱1,350","₱1,500",Yes',
      '"Random Mousepad XL","₱250","₱300",Yes',
      '"Broken Row No Price","N/A","",Yes',
    ].join("\n");

    const result = importCatalogFromText(messyCsv, "shop-list.csv", phDemoCatalog);

    expect(result.importedCount).toBe(8);
    expect(result.skippedRows).toHaveLength(2);
    expect(result.mergedFallbackSlots).toHaveLength(0);

    const cpu = result.parts.find((p) => p.category === "cpu");
    const mobo = result.parts.find((p) => p.category === "motherboard");
    expect(cpu?.compat.socket).toBe("AM4");
    expect(cpu?.compat.includesCooler).toBe(false);
    expect(mobo?.compat.hasWifi).toBe(true);

    const solved = generateThreeTiers(result.parts, {
      budget: 42000,
      scope: "system_unit",
      useCase: "gaming",
    });
    expect(solved.tiers.length).toBeGreaterThanOrEqual(1);
    expect(solved.tiers[0].compatibility.compatible).toBe(true);
  });

  it("safely merges missing core slots from fallback catalog for partial uploads", () => {
    const partialCsv = [
      "Product,Price",
      "AMD Ryzen 5 5600G,6800",
      "ASRock RX 6600 8GB,12500",
    ].join("\n");

    const result = importCatalogFromText(partialCsv, "partial.csv", phDemoCatalog);

    expect(result.importedCount).toBe(2);
    expect(result.mergedFallbackSlots).toEqual([
      "motherboard",
      "ram",
      "storage",
      "psu",
      "case",
    ]);
    expect(result.parts.length).toBeGreaterThan(2);
  });

  it("handles real-world PH Excel exports with section banners, decimals, OOS rows, and AM5/LGA1700 SKUs", () => {
    const phExcelExport = [
      "ITEM,CASH PRICE,SRP PRICE,QTY,,,",
      "=== PROCESSORS ===,,,,,,",
      '"AMD Ryzen 7 5700X3D (Tray)","PHP 11,450.00","PHP 12,300.00",4,,,',
      '"Intel Core i5-14400F Boxed","₱10,950.00","₱11,800.00",0,,,',
      '"AMD Ryzen 5 7500F Tray","₱9,850.00","₱10,600.00",5,,,',
      "=== MOTHERBOARDS ===,,,,,,",
      '"Gigabyte A520M K V2","₱3,450.00","₱3,750.00",6,,,',
      '"ASRock B650M-HDV/M.2","₱7,200.00","₱7,800.00",3,,,',
      "=== GRAPHICS ===,,,,,,",
      '"Sapphire Pulse RX 7800 XT 16GB","₱31,500.00","₱33,900.00",2,,,',
      '"Zotac RTX 4060 Twin Edge 8GB","₱17,650.00","₱18,900.00",5,,,',
      "=== MEMORY & STORAGE ===,,,,,,",
      '"G.Skill Ripjaws S5 32GB (2x16GB) DDR5 6000MHz","₱6,200.00","₱6,700.00",4,,,',
      '"Kingston Fury 16GB (2x8GB) DDR4 3200","₱2,150.00","₱2,350.00",8,,,',
      '"Kingston NV2 1TB M.2 NVMe","₱3,250.00","₱3,550.00",10,,,',
      "=== POWER, CASE & COOLER ===,,,,,,",
      '"FSP Hydro K Pro 750W 80+ Bronze","₱3,650.00","₱3,950.00",5,,,',
      '"MSI MAG A650BN 650W","₱2,950.00","₱3,200.00",7,,,',
      '"DarkFlash DLM21 mATX Mesh Case","₱2,100.00","₱2,300.00",6,,,',
      '"DeepCool AK400 Air Cooler","₱1,350.00","₱1,500.00",9,,,',
    ].join("\r\n");

    const result = importCatalogFromText(
      phExcelExport,
      "dfe-export.csv",
      phDemoCatalog,
    );

    expect(result.importedCount).toBe(14);
    expect(result.mergedFallbackSlots).toHaveLength(0);

    // OOS row (QTY = 0) must be marked out of stock
    const i5 = result.parts.find((p) => p.name.includes("14400F"));
    expect(i5?.inStock).toBe(false);
    expect(i5?.compat.socket).toBe("LGA1700");
    expect(i5?.compat.hasIgpu).toBe(false);

    // AM5 CPU + B650M + DDR5 inferred accurately
    const r5 = result.parts.find((p) => p.name.includes("7500F"));
    const b650 = result.parts.find((p) => p.name.includes("B650M"));
    expect(r5?.compat.socket).toBe("AM5");
    expect(b650?.compat.socket).toBe("AM5");
    expect(b650?.compat.memoryType).toBe("DDR5");

    // Solver produces a valid compatible build and never picks the OOS i5-14400F
    const solved = generateThreeTiers(result.parts, {
      budget: 55000,
      scope: "system_unit",
      useCase: "gaming",
    });
    expect(solved.tiers.length).toBeGreaterThanOrEqual(1);
    for (const tier of solved.tiers) {
      expect(tier.compatibility.compatible).toBe(true);
      expect(tier.parts.cpu.inStock).toBe(true);
    }
  });

  it("throws a clear error on non-PC garbage files instead of crashing", () => {
    expect(() =>
      importCatalogFromText("Hello,World\nFoo,Bar", "junk.csv", phDemoCatalog),
    ).toThrow(/Could not detect Name and Price columns/i);
  });

  it("imports multi-sheet Excel workbooks with leading title rows and tab-name category fallbacks", () => {
    const sheets = [
      {
        name: "Processors",
        rows: [
          ["KENNETH PC SHOP — PRICELIST DEC 2026", "", ""],
          ["Updated daily — Cash & SRP", "", ""],
          ["Model", "Cash", "SRP"],
          ["AMD Ryzen 5 5600 Boxed", "6500", "6950"],
        ],
      },
      {
        name: "Video Cards",
        rows: [
          ["Product", "Cash Price", "SRP"],
          ["Sapphire Pulse RX 6600 8GB", "12450", "13300"],
        ],
      },
      {
        name: "Notes",
        rows: [["Warranty policy: 1 year store warranty"]],
      },
    ];

    const result = importCatalogFromSheets(
      sheets,
      "kenneth-pricelist.xlsx",
      phDemoCatalog,
    );

    expect(result.importedCount).toBe(2);
    expect(result.skippedRows).toHaveLength(0);
    expect(result.parts.some((p) => p.name === "AMD Ryzen 5 5600 Boxed")).toBe(
      true,
    );
    expect(
      result.parts.some((p) => p.name === "Sapphire Pulse RX 6600 8GB"),
    ).toBe(true);
    expect(result.mergedFallbackSlots).toEqual([
      "motherboard",
      "ram",
      "storage",
      "psu",
      "case",
    ]);
  });

  it("formats long uploaded GPU model names cleanly for grid display", () => {
    expect(
      formatShortGpuName("Palit GeForce GTX 1650 GamingPro OC 4GB GDDR6"),
    ).toBe("GTX 1650");
    expect(formatShortGpuName("Sapphire Pulse RX 7800 XT 16GB")).toBe(
      "RX 7800 XT",
    );
    expect(formatShortGpuName("Galax GeForce RTX 4060 8GB")).toBe("RTX 4060");
  });
});

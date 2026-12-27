"use client";

import { useCallback, useEffect, useState } from "react";
import { ACTIVE_CATALOG } from "@/config/active-store";
import {
  CatalogSchema,
  type CatalogPart,
  type PartCategory,
} from "@/data/schemas";
import {
  importCatalogFromSheets,
  importCatalogFromText,
  type CatalogImportResult,
  type SkippedRow,
} from "@/lib/catalog-import";

const STORAGE_KEY = "specengine:custom-catalog:v1";
const SYNC_EVENT = "specengine:catalog-updated";

export interface StoredCatalogMeta {
  sourceName: string;
  importedCount: number;
  mergedFallbackSlots: PartCategory[];
  skippedRows: SkippedRow[];
}

interface StoredPayload {
  parts: CatalogPart[];
  meta: StoredCatalogMeta;
}

function readStoredCatalog(): StoredPayload | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    if (
      typeof parsed !== "object" ||
      parsed === null ||
      !("parts" in parsed) ||
      !("meta" in parsed)
    ) {
      return null;
    }
    const candidate = parsed as { parts: unknown; meta: StoredCatalogMeta };
    const validated = CatalogSchema.safeParse(candidate.parts);
    if (!validated.success) return null;
    return { parts: validated.data, meta: candidate.meta };
  } catch {
    return null;
  }
}

export function useActiveCatalog() {
  const [custom, setCustom] = useState<StoredPayload | null>(null);

  const syncFromStorage = useCallback(() => {
    setCustom(readStoredCatalog());
  }, []);

  useEffect(() => {
    syncFromStorage();
    window.addEventListener(SYNC_EVENT, syncFromStorage);
    window.addEventListener("storage", syncFromStorage);
    return () => {
      window.removeEventListener(SYNC_EVENT, syncFromStorage);
      window.removeEventListener("storage", syncFromStorage);
    };
  }, [syncFromStorage]);

  const importFile = useCallback(async (file: File): Promise<CatalogImportResult> => {
    let result: CatalogImportResult;

    if (file.name.toLowerCase().endsWith(".xlsx")) {
      const { default: readXlsxFile } = await import("read-excel-file/browser");
      const workbook = await readXlsxFile(file);
      const sheets = workbook.map((sheet) => ({
        name: sheet.sheet,
        rows: sheet.data.map((row) =>
          row.map((cell) => (cell === null || cell === undefined ? "" : String(cell))),
        ),
      }));
      result = importCatalogFromSheets(sheets, file.name, ACTIVE_CATALOG);
    } else {
      const text = await file.text();
      result = importCatalogFromText(text, file.name, ACTIVE_CATALOG);
    }

    const payload: StoredPayload = {
      parts: result.parts,
      meta: {
        sourceName: result.sourceName,
        importedCount: result.importedCount,
        mergedFallbackSlots: result.mergedFallbackSlots,
        skippedRows: result.skippedRows,
      },
    };
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    setCustom(payload);
    window.dispatchEvent(new Event(SYNC_EVENT));
    return result;
  }, []);

  const resetToDemo = useCallback(() => {
    if (typeof window !== "undefined") {
      window.localStorage.removeItem(STORAGE_KEY);
      window.dispatchEvent(new Event(SYNC_EVENT));
    }
    setCustom(null);
  }, []);

  return {
    catalog: custom ? custom.parts : ACTIVE_CATALOG,
    isCustom: Boolean(custom),
    meta: custom?.meta ?? null,
    importFile,
    resetToDemo,
  };
}

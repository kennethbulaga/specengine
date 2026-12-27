"use client";

import { useRef, useState } from "react";
import {
  ArrowCounterClockwise,
  CheckCircle,
  DownloadSimple,
  UploadSimple,
  WarningCircle,
} from "@phosphor-icons/react";
import { toast } from "sonner";
import { ACTIVE_CATALOG } from "@/config/active-store";
import { catalogToCsv, type CatalogImportResult } from "@/lib/catalog-import";
import { SLOT_LABELS } from "@/lib/format-quote";
import type { StoredCatalogMeta } from "@/lib/use-active-catalog";

interface CatalogUploadBarProps {
  isCustom: boolean;
  meta: StoredCatalogMeta | null;
  onImportFile: (file: File) => Promise<CatalogImportResult>;
  onReset: () => void;
}

export function CatalogUploadBar({
  isCustom,
  meta,
  onImportFile,
  onReset,
}: CatalogUploadBarProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [error, setError] = useState<string | null>(null);
  const [showDetails, setShowDetails] = useState(false);

  const handleDownloadSample = () => {
    const csv = catalogToCsv(ACTIVE_CATALOG);
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "specengine-sample-pricelist.csv";
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    setError(null);
    try {
      const res = await onImportFile(file);
      toast.success(
        `Loaded ${res.importedCount} parts from ${res.sourceName} (local to your browser)`,
      );
      if (res.skippedRows.length > 0 || res.mergedFallbackSlots.length > 0) {
        setShowDetails(true);
      }
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : "Could not parse uploaded file.";
      setError(msg);
      toast.error(msg);
    }
  };

  return (
    <div className="space-y-3 border-y border-border py-4">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div className="min-w-0 space-y-0.5">
          {isCustom && meta ? (
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="inline-flex items-center gap-1 font-semibold text-status-ok">
                <CheckCircle className="size-4" weight="fill" aria-hidden="true" />
                Custom pricelist active
              </span>
              <span className="text-muted-foreground">
                {meta.sourceName} · {meta.importedCount} imported
                {meta.skippedRows.length > 0
                  ? ` · ${meta.skippedRows.length} skipped`
                  : ""}
              </span>
            </div>
          ) : (
            <p className="text-xs text-muted-foreground">
              Test with your own shop&apos;s Excel (.xlsx), CSV, or JSON
              pricelist (runs locally in your browser, supports multi-tab
              workbooks and messy Name/Cash/SRP columns).
            </p>
          )}
        </div>

        <div className="flex shrink-0 flex-wrap items-center gap-2">
          <input
            ref={inputRef}
            type="file"
            accept=".xlsx,.csv,.json,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,text/csv,application/json"
            onChange={handleFileChange}
            className="sr-only"
            aria-label="Upload shop pricelist Excel, CSV, or JSON"
          />

          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            className="pressable inline-flex min-h-9 items-center gap-1.5 rounded-full bg-primary px-4 text-xs font-semibold text-primary-foreground hover:bg-primary/90"
          >
            <UploadSimple className="size-3.5" weight="bold" aria-hidden="true" />
            Upload Excel / CSV
          </button>

          <button
            type="button"
            onClick={handleDownloadSample}
            className="pressable inline-flex min-h-9 items-center gap-1.5 rounded-full bg-[#f5f5f7] px-3.5 text-xs font-semibold text-foreground hover:bg-black/[0.08]"
          >
            <DownloadSimple className="size-3.5" weight="bold" aria-hidden="true" />
            Sample CSV
          </button>

          {isCustom && (
            <button
              type="button"
              onClick={() => {
                onReset();
                setError(null);
                setShowDetails(false);
                toast.success("Restored demo catalog");
              }}
              className="pressable inline-flex min-h-9 items-center gap-1 rounded-full border border-border bg-background px-3 text-xs font-semibold text-foreground hover:bg-[#f5f5f7]"
            >
              <ArrowCounterClockwise
                className="size-3.5"
                weight="bold"
                aria-hidden="true"
              />
              Reset
            </button>
          )}
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-xl bg-destructive/8 px-3.5 py-2.5 text-xs text-destructive"
        >
          <WarningCircle
            className="mt-0.5 size-4 shrink-0"
            weight="fill"
            aria-hidden="true"
          />
          <span>{error}</span>
        </div>
      )}

      {isCustom &&
        meta &&
        (meta.mergedFallbackSlots.length > 0 || meta.skippedRows.length > 0) && (
          <div className="space-y-2 text-xs text-muted-foreground">
            <button
              type="button"
              onClick={() => setShowDetails((prev) => !prev)}
              className="font-medium text-primary hover:underline"
            >
              {showDetails ? "Hide import notes" : "Show import notes"}
            </button>

            {showDetails && (
              <div className="space-y-1.5 rounded-xl bg-[#f5f5f7] p-3.5">
                {meta.mergedFallbackSlots.length > 0 && (
                  <p>
                    <strong className="font-semibold text-foreground">
                      Auto-filled missing required slots from demo catalog:
                    </strong>{" "}
                    {meta.mergedFallbackSlots
                      .map((s) => SLOT_LABELS[s])
                      .join(", ")}
                    .
                  </p>
                )}
                {meta.skippedRows.length > 0 && (
                  <div className="space-y-1">
                    <p className="font-semibold text-foreground">
                      Skipped rows ({meta.skippedRows.length}):
                    </p>
                    <ul className="space-y-0.5 font-mono text-[11px]">
                      {meta.skippedRows.slice(0, 6).map((row) => (
                        <li key={`${row.row}-${row.rawName}`}>
                          Row {row.row} ({row.rawName}): {row.reason}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            )}
          </div>
        )}
    </div>
  );
}

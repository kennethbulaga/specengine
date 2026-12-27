import { ImageResponse } from "next/og";
import { ACTIVE_CATALOG, ACTIVE_STORE } from "@/config/active-store";
import type { PriceMode, UseCase } from "@/data/schemas";
import { checkCompatibility } from "@/engine/compatibility";
import { getBuildPrice, getPartPrice } from "@/engine/scoring";
import { deserializeBuildParts, hasRequiredCoreParts } from "@/lib/build-url";
import {
  DISPLAY_SLOT_ORDER,
  SLOT_LABELS,
  USE_CASE_LABELS,
  formatPhp,
} from "@/lib/format-quote";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const b = searchParams.get("b");
  const modeParam = searchParams.get("m");
  const useCaseParam = searchParams.get("u");
  const tierLabel = searchParams.get("t") || "Custom Build Quote";

  const priceMode: PriceMode = modeParam === "srp" ? "srp" : "cash";
  const useCase: UseCase =
    useCaseParam === "productivity" || useCaseParam === "office"
      ? useCaseParam
      : "gaming";

  const { parts } = deserializeBuildParts(b, ACTIVE_CATALOG);
  if (!hasRequiredCoreParts(parts)) {
    return new Response("Invalid or incomplete build parameter (?b=...)", {
      status: 400,
    });
  }

  const total = getBuildPrice(parts, priceMode);
  const altMode: PriceMode = priceMode === "cash" ? "srp" : "cash";
  const altTotal = getBuildPrice(parts, altMode);
  const compat = checkCompatibility(parts, useCase);

  const rows: { label: string; name: string; price: string }[] = [];
  for (const slot of DISPLAY_SLOT_ORDER) {
    const part = parts[slot];
    if (part) {
      rows.push({
        label: SLOT_LABELS[slot],
        name: part.name,
        price: formatPhp(getPartPrice(part, priceMode)),
      });
    } else if (slot === "cooler") {
      rows.push({
        label: "CPU Cooler",
        name: "Included Stock Cooler",
        price: "₱0",
      });
    } else if (slot === "gpu") {
      rows.push({
        label: "Graphics Card",
        name: "Integrated Graphics (iGPU)",
        price: "₱0",
      });
    }
  }

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          backgroundColor: "#F5F5F7",
          padding: "48px",
          fontFamily: "system-ui, -apple-system, sans-serif",
          color: "#1D1D1F",
        }}
      >
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            flex: 1,
            backgroundColor: "#FFFFFF",
            borderRadius: "28px",
            border: "2px solid #D2D2D7",
            padding: "44px",
            justifyContent: "space-between",
          }}
        >
          {/* Header */}
          <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
              }}
            >
              <div
                style={{
                  fontSize: "24px",
                  fontWeight: 600,
                  color: ACTIVE_STORE.theme.primaryHex,
                }}
              >
                {ACTIVE_STORE.name}
              </div>
              <div
                style={{
                  fontSize: "18px",
                  fontWeight: 600,
                  backgroundColor: "#E8E8ED",
                  color: "#1D1D1F",
                  padding: "8px 18px",
                  borderRadius: "9999px",
                }}
              >
                {USE_CASE_LABELS[useCase]}
              </div>
            </div>

            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "baseline",
                marginTop: "6px",
              }}
            >
              <div style={{ fontSize: "38px", fontWeight: 600 }}>
                {tierLabel}
              </div>
              <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end" }}>
                <div style={{ fontSize: "44px", fontWeight: 600 }}>
                  {formatPhp(total)}
                </div>
                <div style={{ fontSize: "18px", color: "#6E6E73" }}>
                  {priceMode === "cash" ? "Cash Price" : "SRP"} •{" "}
                  {altMode === "srp" ? "SRP" : "Cash"} {formatPhp(altTotal)}
                </div>
              </div>
            </div>
          </div>

          {/* Part Rows */}
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              marginTop: "24px",
              marginBottom: "24px",
              borderTop: "1px solid #D2D2D7",
            }}
          >
            {rows.map((row) => (
              <div
                key={row.label}
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  paddingTop: "14px",
                  paddingBottom: "14px",
                  borderBottom: "1px solid #E8E8ED",
                }}
              >
                <div style={{ display: "flex", flexDirection: "column", gap: "2px", maxWidth: "72%" }}>
                  <div
                    style={{
                      fontSize: "15px",
                      color: "#6E6E73",
                      textTransform: "uppercase",
                      letterSpacing: "0.05em",
                    }}
                  >
                    {row.label}
                  </div>
                  <div style={{ fontSize: "21px", fontWeight: 600 }}>
                    {row.name}
                  </div>
                </div>
                <div style={{ fontSize: "22px", fontWeight: 600 }}>
                  {row.price}
                </div>
              </div>
            ))}
          </div>

          {/* Footer */}
          <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                fontSize: "18px",
                color: "#1D1D1F",
                backgroundColor: "#F5F5F7",
                padding: "14px 20px",
                borderRadius: "14px",
              }}
            >
              <div>
                Compatibility: {compat.compatible ? "Verified Compatible" : "Needs Review"}
              </div>
              <div>
                Est. Load: {compat.power.estimatedWatts}W / {compat.power.psuWattage}W PSU
              </div>
            </div>
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                gap: "16px",
                fontSize: "15px",
                color: "#6E6E73",
              }}
            >
              <div>{ACTIVE_STORE.policyFooter}</div>
              <div style={{ fontWeight: 600, color: "#1D1D1F", flexShrink: 0 }}>
                Powered by SpecEngine
              </div>
            </div>
          </div>
        </div>
      </div>
    ),
    {
      width: 1080,
      height: 1350,
    },
  );
}

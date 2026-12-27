import { ImageResponse } from "next/og";
import { ACTIVE_STORE } from "@/config/active-store";

export const alt = "SpecEngine — Deterministic PC Quote Engine";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          backgroundColor: "#FFFFFF",
          padding: "64px",
          fontFamily: "system-ui, -apple-system, sans-serif",
          color: "#1D1D1F",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "14px",
          }}
        >
          <div
            style={{
              width: "22px",
              height: "22px",
              borderRadius: "6px",
              backgroundColor: ACTIVE_STORE.theme.primaryHex,
            }}
          />
          <div style={{ fontSize: "28px", fontWeight: 600 }}>SpecEngine</div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: "18px" }}>
          <div
            style={{
              fontSize: "62px",
              fontWeight: 600,
              letterSpacing: "-0.03em",
              lineHeight: 1.08,
            }}
          >
            Deterministic 3-tier PC budget solver.
          </div>
          <div style={{ fontSize: "28px", color: "#6E6E73" }}>
            Compare compatible builds from in-stock Cash and SRP parts, then
            send a quote card to Messenger.
          </div>
        </div>

        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            borderTop: "1px solid #D2D2D7",
            paddingTop: "24px",
            fontSize: "22px",
            color: "#6E6E73",
          }}
        >
          <div>Strict Budget · Balanced · Best Value</div>
          <div style={{ color: ACTIVE_STORE.theme.primaryHex, fontWeight: 600 }}>
            Pure TypeScript · MIT
          </div>
        </div>
      </div>
    ),
    size,
  );
}

import { ImageResponse } from "next/og";
import { ACTIVE_STORE } from "@/config/active-store";

export const alt =
  "SpecEngine: Three verified PC builds from one budget, ready for Messenger";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const SPEC_ROWS = [
  { label: "Processor", value: "AMD Ryzen 5 5600 + AK400" },
  { label: "Board & Wi-Fi", value: "Asus B550M-A WiFi II" },
  { label: "Graphics", value: "RTX 5060 8GB GDDR7" },
  { label: "Readiness", value: "144+ FPS · 1080p High", highlight: true },
] as const;

export default function OpenGraphImage() {
  const accent = ACTIVE_STORE.theme.primaryHex;

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "row",
          alignItems: "stretch",
          justifyContent: "space-between",
          backgroundColor: "#F5F5F7",
          padding: "52px 56px",
          gap: "44px",
          fontFamily: "system-ui, -apple-system, BlinkMacSystemFont, sans-serif",
          color: "#1D1D1F",
        }}
      >
        {/* Left column: Brand + Product Headline */}
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            justifyContent: "space-between",
            width: "52%",
            paddingTop: "8px",
            paddingBottom: "8px",
          }}
        >
          {/* Logo lockup */}
          <div style={{ display: "flex", alignItems: "center", gap: "14px" }}>
            <svg
              width="38"
              height="38"
              viewBox="0 0 256 256"
              xmlns="http://www.w3.org/2000/svg"
            >
              <rect width="256" height="256" rx="57.6" fill={accent} />
              <g transform="translate(23.17 23.17) scale(0.819)" fill="#FFFFFF">
                <path d="M 56 28 H 224 V 68 H 72 V 108 H 132 L 92 148 H 56 L 32 124 V 52 Z" />
                <path d="M 200 228 H 32 V 188 H 184 V 148 H 124 L 164 108 H 200 L 224 132 V 204 Z" />
              </g>
            </svg>
            <div
              style={{
                fontSize: "26px",
                fontWeight: 600,
                letterSpacing: "-0.02em",
                color: "#1D1D1F",
              }}
            >
              SpecEngine
            </div>
          </div>

          {/* Core message */}
          <div style={{ display: "flex", flexDirection: "column", gap: "18px" }}>
            <div
              style={{
                fontSize: "52px",
                fontWeight: 600,
                letterSpacing: "-0.035em",
                lineHeight: 1.06,
                color: "#1D1D1F",
              }}
            >
              Three verified PC builds from one budget.
            </div>
            <div
              style={{
                fontSize: "21px",
                lineHeight: 1.42,
                color: "#6E6E73",
              }}
            >
              Deterministic Pareto solver for local PC shops. In-stock Cash and
              SRP parts, ready for Messenger.
            </div>
          </div>

          {/* Domain & license footer */}
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              borderTop: "1px solid #D2D2D7",
              paddingTop: "18px",
              fontSize: "17px",
            }}
          >
            <div style={{ color: accent, fontWeight: 600 }}>
              specengine.kennethbulaga.co
            </div>
            <div style={{ color: "#6E6E73" }}>MIT Open Source</div>
          </div>
        </div>

        {/* Right column: Floating Apple-style Product UI Preview */}
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            justifyContent: "space-between",
            width: "48%",
            backgroundColor: "#FFFFFF",
            borderRadius: "28px",
            border: "1px solid #E5E5EA",
            boxShadow: "0 24px 60px rgba(0, 0, 0, 0.08)",
            padding: "32px",
          }}
        >
          {/* Card top bar */}
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
            }}
          >
            <div
              style={{
                fontSize: "17px",
                fontWeight: 600,
                color: accent,
              }}
            >
              Best Value Tier
            </div>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                backgroundColor: "#EBF7EE",
                color: "#16794B",
                fontSize: "15px",
                fontWeight: 600,
                padding: "6px 14px",
                borderRadius: "999px",
              }}
            >
              8/8 In-Stock
            </div>
          </div>

          {/* Price readout */}
          <div
            style={{
              display: "flex",
              alignItems: "baseline",
              gap: "10px",
              marginTop: "14px",
              paddingBottom: "18px",
              borderBottom: "1px solid #E8E8ED",
            }}
          >
            <div
              style={{
                fontSize: "48px",
                fontWeight: 600,
                letterSpacing: "-0.03em",
                color: "#1D1D1F",
              }}
            >
              ₱67,585
            </div>
            <div
              style={{
                fontSize: "16px",
                fontWeight: 600,
                color: "#6E6E73",
              }}
            >
              CASH
            </div>
          </div>

          {/* Hairline specs */}
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              marginTop: "6px",
            }}
          >
            {SPEC_ROWS.map((row, index) => (
              <div
                key={row.label}
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  paddingTop: "13px",
                  paddingBottom: "13px",
                  borderBottom:
                    index < SPEC_ROWS.length - 1 ? "1px solid #F0F0F4" : "none",
                  fontSize: "16px",
                }}
              >
                <div style={{ color: "#6E6E73" }}>{row.label}</div>
                <div
                  style={{
                    fontWeight: 600,
                    color: "highlight" in row && row.highlight ? accent : "#1D1D1F",
                  }}
                >
                  {row.value}
                </div>
              </div>
            ))}
          </div>

          {/* 3-tier anchor bar */}
          <div
            style={{
              display: "flex",
              gap: "8px",
              marginTop: "16px",
              backgroundColor: "#F5F5F7",
              borderRadius: "14px",
              padding: "6px",
            }}
          >
            <div
              style={{
                display: "flex",
                flexDirection: "column",
                flex: 1,
                alignItems: "center",
                padding: "8px 6px",
                borderRadius: "10px",
                fontSize: "13px",
                color: "#6E6E73",
              }}
            >
              <div>Strict</div>
              <div style={{ fontWeight: 600, color: "#1D1D1F" }}>₱54,855</div>
            </div>
            <div
              style={{
                display: "flex",
                flexDirection: "column",
                flex: 1,
                alignItems: "center",
                padding: "8px 6px",
                borderRadius: "10px",
                fontSize: "13px",
                color: "#6E6E73",
              }}
            >
              <div>Balanced</div>
              <div style={{ fontWeight: 600, color: "#1D1D1F" }}>₱59,610</div>
            </div>
            <div
              style={{
                display: "flex",
                flexDirection: "column",
                flex: 1,
                alignItems: "center",
                padding: "8px 6px",
                borderRadius: "10px",
                backgroundColor: accent,
                fontSize: "13px",
                color: "#FFFFFF",
              }}
            >
              <div>Best Value</div>
              <div style={{ fontWeight: 600 }}>₱67,585</div>
            </div>
          </div>
        </div>
      </div>
    ),
    size,
  );
}

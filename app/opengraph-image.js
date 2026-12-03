import { ImageResponse } from "next/og";
import { portfolio } from "@/app/data/portfolio";

export const alt = `${portfolio.name} — ${portfolio.role}`;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpenGraphImage() {
  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        background: "#111110",
        color: "#e9e8e4",
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        padding: "64px 72px",
        fontFamily: "system-ui, -apple-system, sans-serif",
        border: "1px solid #262624",
      }}
    >
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          color: "#a19e99",
          fontSize: 22,
        }}
      >
        <span>kamalhara.me</span>
        <span>Ludhiana, India</span>
      </div>

      <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
        <div
          style={{
            fontSize: 72,
            fontWeight: 600,
            letterSpacing: "-0.04em",
            lineHeight: 1.08,
          }}
        >
          {portfolio.name}
        </div>
        <div
          style={{
            fontSize: 32,
            color: "#a19e99",
            maxWidth: 920,
            lineHeight: 1.35,
          }}
        >
          {portfolio.role}
        </div>
      </div>

      <div style={{ display: "flex", gap: 12 }}>
        {["Next.js", "TypeScript", "React Native", "Node.js", "AI"].map(
          (item) => (
            <div
              key={item}
              style={{
                border: "1px solid #2e2e2b",
                background: "#1c1c1a",
                borderRadius: 10,
                padding: "10px 18px",
                fontSize: 20,
                color: "#dfdeda",
              }}
            >
              {item}
            </div>
          ),
        )}
      </div>
    </div>,
    { ...size },
  );
}

import { ImageResponse } from "next/og";

export const alt =
  "BoardgameTaste — find board games, save your collection, and log plays";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpenGraphImage() {
  return new ImageResponse(
    <div
      style={{
        alignItems: "stretch",
        background: "#f7f5ef",
        color: "#11241e",
        display: "flex",
        fontFamily: "Arial, sans-serif",
        height: "100%",
        padding: "64px",
        width: "100%",
      }}
    >
      <div
        style={{
          background: "linear-gradient(145deg, #10231d 0%, #154f40 100%)",
          borderRadius: "42px",
          color: "#f7f5ef",
          display: "flex",
          flex: 1,
          flexDirection: "column",
          justifyContent: "space-between",
          overflow: "hidden",
          padding: "54px 60px",
        }}
      >
        <div style={{ display: "flex", fontSize: 30, fontWeight: 700 }}>
          BoardgameTaste
        </div>
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div
            style={{
              color: "#8ed7c5",
              display: "flex",
              fontSize: 24,
              fontWeight: 700,
              letterSpacing: 2,
              textTransform: "uppercase",
            }}
          >
            Board game finder and play tracker
          </div>
          <div
            style={{
              display: "flex",
              fontSize: 68,
              fontWeight: 800,
              letterSpacing: -3,
              lineHeight: 1.05,
              marginTop: 20,
              maxWidth: 900,
            }}
          >
            Find the right board game for your group
          </div>
        </div>
        <div style={{ color: "#d8e4df", display: "flex", fontSize: 26 }}>
          Find board games · Save your collection · Log plays
        </div>
      </div>
    </div>,
    size,
  );
}

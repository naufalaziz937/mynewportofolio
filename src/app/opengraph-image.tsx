import { ImageResponse } from "next/og";
export const alt = "NZWN • The Creative Playground";
export const size = { width: 1200, height: 630 };
export default function Card() {
  return new ImageResponse(
    <div
      style={{
        display: "flex",
        width: "100%",
        height: "100%",
        background: "#3455ff",
        color: "#ffdb36",
        fontSize: 208,
        fontWeight: 900,
        alignItems: "center",
        justifyContent: "center",
        flexDirection: "column",
      }}
    >
      NZWN!
      <div style={{ fontSize: 60, color: "#fff8ed" }}>
        The Creative Playground
      </div>
    </div>,
    size,
  );
}

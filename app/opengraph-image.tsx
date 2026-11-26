import { ImageResponse } from "next/og";

export const alt =
  "JobTrack — Personal Job Application Tracker";
export const size = {
  width: 1200,
  height: 630,
};
export const contentType = "image/png";

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          height: "100%",
          width: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          background:
            "linear-gradient(135deg, #09090b 0%, #1e1b4b 55%, #312e81 100%)",
          padding: "64px",
          color: "#fafafa",
          fontFamily: "sans-serif",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "16px",
          }}
        >
          <div
            style={{
              width: "48px",
              height: "48px",
              borderRadius: "12px",
              background: "#6366f1",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: "26px",
              fontWeight: 700,
            }}
          >
            JT
          </div>
          <span style={{ fontSize: "30px", fontWeight: 700 }}>JobTrack</span>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: "18px" }}>
          <div
            style={{
              fontSize: "58px",
              fontWeight: 800,
              lineHeight: 1.12,
              letterSpacing: "-0.03em",
              maxWidth: "960px",
            }}
          >
            Organize and Track Your Job Search in One Place
          </div>
          <div
            style={{
              fontSize: "26px",
              color: "#c7d2fe",
              maxWidth: "860px",
              lineHeight: 1.4,
            }}
          >
            Custom fields, color-coded interview stages, folder organization,
            and live application analytics.
          </div>
        </div>

        <div
          style={{
            display: "flex",
            gap: "16px",
            fontSize: "18px",
            color: "#e0e7ff",
          }}
        >
          <span>• 12-Stage Pipeline</span>
          <span>• Custom Field Builder</span>
          <span>• Folder Management</span>
          <span>• Google OAuth</span>
        </div>
      </div>
    ),
    {
      ...size,
    }
  );
}

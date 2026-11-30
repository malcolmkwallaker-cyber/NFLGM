import { ImageResponse } from "next/og";
import { dailyShareMetadata, publicDailyShareDates } from "@/lib/daily-share-metadata";

export const alt = "Run The Roster Daily football front-office challenge";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const dynamicParams = false;

export function generateStaticParams() {
  return publicDailyShareDates().map((date) => ({ date }));
}

export default async function DailyShareImage({ params }: { params: Promise<{ date: string }> }) {
  const { date } = await params;
  const item = dailyShareMetadata(date);
  if (!item) throw new Error(`Daily share art is not public for ${date}`);
  const eyebrow = item.challenge.fictional
    ? "Original fictional front office"
    : `${item.challenge.year} ${item.challenge.teamName}`;

  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        alignItems: "stretch",
        color: "#f7f3e8",
        background: "linear-gradient(135deg, #0b1018 0%, #111b28 55%, #172d27 100%)",
        fontFamily: "Arial, sans-serif",
      }}
    >
      <div style={{ width: 760, display: "flex", flexDirection: "column", padding: "62px 42px 54px 68px" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 16, color: "#cfef69", fontSize: 27, fontWeight: 700, letterSpacing: 3 }}>
          RUN THE ROSTER
        </div>
        <div style={{ display: "flex", marginTop: 54, color: "#9db3c8", fontSize: 24, fontWeight: 700, letterSpacing: 2, textTransform: "uppercase" }}>
          {eyebrow}
        </div>
        <div style={{ display: "flex", marginTop: 18, fontSize: 58, fontWeight: 800, lineHeight: 1.04, letterSpacing: -1.5 }}>
          {item.challenge.title}
        </div>
        <div style={{ display: "flex", marginTop: "auto", alignItems: "center", gap: 18 }}>
          <div style={{ display: "flex", border: "2px solid #cfef69", borderRadius: 999, padding: "11px 20px", color: "#cfef69", fontSize: 22, fontWeight: 700 }}>
            DAILY · {item.day}
          </div>
          <div style={{ display: "flex", color: "#dbe5ee", fontSize: 23 }}>Make the call. See what happened.</div>
        </div>
      </div>

      <div style={{ width: 440, display: "flex", alignItems: "center", justifyContent: "center", padding: 52 }}>
        <div
          style={{
            width: 330,
            height: 500,
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "space-between",
            border: "4px solid rgba(247,243,232,0.75)",
            borderRadius: 30,
            padding: "34px 24px",
            background: "linear-gradient(180deg, #276344 0%, #194a34 100%)",
            boxShadow: "0 24px 70px rgba(0,0,0,0.35)",
          }}
        >
          <div style={{ width: 124, height: 54, display: "flex", border: "5px solid #f7f3e8", borderTop: "0px" }} />
          <div style={{ width: "100%", display: "flex", flexDirection: "column", gap: 38 }}>
            {[1, 2, 3, 4].map((line) => (
              <div key={line} style={{ width: "100%", height: 3, display: "flex", background: "rgba(247,243,232,0.5)" }} />
            ))}
          </div>
          <div
            style={{
              width: 118,
              height: 70,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              borderRadius: "55% 45% 55% 45%",
              transform: "rotate(-18deg)",
              background: "#a76032",
              border: "4px solid #7c3f22",
              color: "#f7f3e8",
              fontSize: 31,
              fontWeight: 900,
            }}
          >
            RTR
          </div>
        </div>
      </div>
    </div>,
    size,
  );
}

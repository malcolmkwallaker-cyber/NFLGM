import type { MetadataRoute } from "next";

export const dynamic = "force-static";

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "Run The Roster",
    short_name: "Roster",
    description: "Make the daily call, run a season, and build a football front office.",
    start_url: "/daily/",
    scope: "/",
    display: "standalone",
    background_color: "#0b1018",
    theme_color: "#0b1018",
    prefer_related_applications: false,
    icons: [
      { src: "/brand/app-icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/brand/app-icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/brand/app-icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
    shortcuts: [
      { name: "Today's Daily", short_name: "Daily", url: "/daily/", icons: [{ src: "/brand/app-icon-192.png", sizes: "192x192", type: "image/png" }] },
      { name: "Resume game", short_name: "Resume", url: "/play/", icons: [{ src: "/brand/app-icon-192.png", sizes: "192x192", type: "image/png" }] },
      { name: "Turnaround", short_name: "Turnaround", url: "/turnaround/", icons: [{ src: "/brand/app-icon-192.png", sizes: "192x192", type: "image/png" }] },
    ],
  };
}

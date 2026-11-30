import type { Metadata, Viewport } from "next";
import "@fontsource/outfit/latin.css";
import "@fontsource/barlow-condensed/latin-500.css";
import "@fontsource/barlow-condensed/latin-600.css";
import "@fontsource/barlow-condensed/latin-700.css";
import { ProfileProvider } from "@/components/profile";
import { Shell } from "@/components/game/shell";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL("https://runtheroster.com"),
  title: {
    default: "Run The Roster — Football GM Game",
    template: "%s | Run The Roster",
  },
  description: "Make daily front-office decisions, run a complete football season, or build a multi-year general manager career in a free browser simulation.",
  applicationName: "Run The Roster",
  manifest: "/manifest.webmanifest",
  icons: {
    apple: [{ url: "/brand/app-icon-180.png", sizes: "180x180", type: "image/png" }],
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "Run The Roster",
  },
  openGraph: {
    type: "website",
    url: "https://runtheroster.com/",
    siteName: "Run The Roster",
    title: "Run The Roster — Football GM Game",
    description: "Manage contracts, trades, the draft, the cap, and owner expectations in a free browser football GM game.",
    images: [{ url: "/brand/run-the-roster-football-logo.png", width: 960, height: 640, alt: "Run The Roster football logo" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "Run The Roster — Football GM Game",
    description: "A free daily, single-season, and career football front-office simulation.",
    images: ["/brand/run-the-roster-football-logo.png"],
  },
  other: {
    "google-adsense-account": "ca-pub-3524460167829862",
  },
};

export const viewport: Viewport = {
  themeColor: "#0b1018",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className="dark h-full antialiased">
      <body className="min-h-full">
        <ProfileProvider>
          <Shell>{children}</Shell>
        </ProfileProvider>
      </body>
    </html>
  );
}

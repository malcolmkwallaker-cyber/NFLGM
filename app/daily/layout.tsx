import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Daily Football GM Challenge",
  description: "Make one sourced historical or clearly labeled fictional front-office decision, then review the grade and reasoning.",
  alternates: { canonical: "/daily/" },
  openGraph: {
    type: "website",
    url: "/daily/",
    title: "Daily Football GM Challenge",
    description: "Make today's front-office call. The public preview never reveals the grade or result.",
    images: [{ url: "/brand/run-the-roster-football-logo.png", width: 960, height: 640, alt: "Run The Roster football logo" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "Daily Football GM Challenge",
    description: "Make today's front-office call. The public preview never reveals the grade or result.",
    images: ["/brand/run-the-roster-football-logo.png"],
  },
};

export default function DailyLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return children;
}

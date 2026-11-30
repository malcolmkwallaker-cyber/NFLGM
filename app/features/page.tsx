import type { Metadata } from "next";
import { FeaturesContent } from "@/components/site/features-content";

export const metadata: Metadata = {
  title: "Game Features",
  description: "Explore free Career, Historical Seasons, advanced stats, and on-device score rooms in Run The Roster.",
  alternates: { canonical: "/features/" },
};

export default function FeaturesPage() {
  return <FeaturesContent />;
}

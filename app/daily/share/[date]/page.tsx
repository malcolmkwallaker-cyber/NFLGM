import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Button } from "@/components/ui/button";
import { dailyShareMetadata, publicDailyShareDates } from "@/lib/daily-share-metadata";

export const dynamicParams = false;

export function generateStaticParams() {
  return publicDailyShareDates().map((date) => ({ date }));
}

export async function generateMetadata({ params }: PageProps<"/daily/share/[date]">): Promise<Metadata> {
  const { date } = await params;
  const item = dailyShareMetadata(date);
  if (!item) notFound();
  return {
    title: item.title,
    description: item.description,
    alternates: { canonical: item.path },
    openGraph: {
      type: "website",
      url: item.path,
      title: item.title,
      description: item.description,
      images: [{ url: "/brand/run-the-roster-football-logo.png", width: 960, height: 640, alt: "Run The Roster football logo" }],
    },
    twitter: {
      card: "summary_large_image",
      title: item.title,
      description: item.description,
      images: ["/brand/run-the-roster-football-logo.png"],
    },
  };
}

export default async function DailySharePage({ params }: PageProps<"/daily/share/[date]">) {
  const { date } = await params;
  const item = dailyShareMetadata(date);
  if (!item) notFound();
  return (
    <main className="mx-auto max-w-2xl space-y-5 rounded-2xl border border-white/10 bg-card p-5 sm:p-7">
      <p className="text-xs uppercase tracking-[0.16em] text-primary">Daily challenge · {item.day}</p>
      <h1 className="font-display text-4xl tracking-wide">{item.challenge.title}</h1>
      <p className="text-sm leading-relaxed text-muted-foreground">{item.challenge.situation}</p>
      <p className="font-medium">{item.challenge.question}</p>
      <p className="text-sm text-muted-foreground">This public preview contains the setup only. It does not reveal the historical result, the graded option, or another player&apos;s choice.</p>
      <Button nativeButton={false} render={<Link href="/daily/" />}>Play today&apos;s Daily</Button>
    </main>
  );
}

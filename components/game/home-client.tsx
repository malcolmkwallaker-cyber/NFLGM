"use client";

import Image from "next/image";
import Link from "next/link";
import { DAILY_CHALLENGES } from "@/lib/data/daily-challenges";
import { useGame } from "@/components/profile";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "cn";
import { FREE_TESTING_MODE } from "@/lib/access";
import { HomeGuide } from "@/components/game/home-content";

export function HomeClient({
  day,
  puzzle,
  challengeId,
}: {
  day: string;
  puzzle: number;
  challengeId: string;
}) {
  const { profile, ready, season } = useGame();
  const challenge = DAILY_CHALLENGES.find((item) => item.id === challengeId) ?? DAILY_CHALLENGES[0];
  const dailyComplete = profile.daily.results.some((result) => result.date === day);

  return (
    <div className="space-y-8">
      <section className="stadium-panel yard-lines overflow-hidden rounded-2xl border bg-card">
        <div className="border-b border-primary/30 bg-primary/10 px-5 py-3 text-[11px] uppercase tracking-[0.22em] text-primary">
          Live from the war room
        </div>
        <div className="space-y-5 px-5 py-6">
          <div className="grid items-center gap-5 lg:grid-cols-[minmax(0,1fr)_20rem]">
            <div>
              <h1 className="max-w-xl font-display text-5xl leading-[0.9] tracking-wide sm:text-6xl">
                Call the shot. Live with it in January.
              </h1>
              <p className="mt-4 max-w-xl text-sm leading-relaxed text-muted-foreground">
                One sourced historical or clearly labeled original front-office scenario every morning, then a full season if you want the chair: hire the staff,
                spend the cap, draft, and find out whether the owner still likes you in February.
              </p>
            </div>
            <div className="mx-auto w-full max-w-[19rem] rounded-2xl border border-white/10 bg-black/20 p-2 shadow-[0_0_42px_rgba(160,255,0,0.08)] sm:max-w-[22rem] lg:max-w-none">
              <Image
                src="/brand/run-the-roster-football-logo.png"
                alt="Run The Roster football logo"
                width={960}
                height={640}
                className="h-auto w-full object-contain"
                priority
                unoptimized
              />
            </div>
          </div>
          <div className="grid gap-3 md:grid-cols-3">
            <HomeMode
              href="/daily/"
              testId="home-daily-cta"
              kicker="Mode 1 · Daily Challenge · Free"
              title={dailyComplete ? "Today’s call is in" : "Make today’s call"}
              body="One historical or original fictional decision, an instant grade, and a transparent review."
              action={dailyComplete ? "View today’s result →" : `Play Daily #${puzzle} →`}
            />
            <HomeMode
              href="/season"
              testId="home-season-cta"
              kicker="Mode 2 · Single Season · Free"
              title="Run one full season"
              body="Hire, trade, draft, manage the locker room, and chase the Super Bowl."
              action="Play Season Mode →"
            />
            <HomeMode
              href="/career"
              testId="home-career-cta"
              kicker="Mode 3 · Career GM · Free"
              title="Build a dynasty"
              body="Play year after year, survive firings, change teams, and leave a legacy."
              action="Play Career Mode →"
            />
          </div>
          {season ? (
            <Link href="/play" className={cn(buttonVariants({ variant: "outline" }), "!h-12 !px-4")}>
              Back to the active desk
            </Link>
          ) : null}
          {ready ? (
            <p className="text-xs uppercase tracking-[0.16em] text-muted-foreground">
              Play streak {profile.daily.streak} · correct {profile.daily.correctStreak ?? 0}
              {FREE_TESTING_MODE || !profile.pro ? " · Free" : " · Full access"}
            </p>
          ) : null}
        </div>
      </section>

      <section className="reveal-panel rounded-2xl border bg-card p-5">
        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="text-[11px] uppercase tracking-[0.18em] text-primary">Today · {day}</p>
            <h2 className="mt-1 font-display text-3xl tracking-wide">{challenge.title}</h2>
          </div>
          <Badge variant="outline">{challenge.category}</Badge>
        </div>
        <p className="mt-3 text-sm text-muted-foreground">
          {challenge.fictional ? "Original fictional scenario" : `${challenge.year} · ${challenge.teamName}`}. Puzzle {puzzle} in the rotation. The grade is hindsight, and the result says so.
        </p>
        <p className="mt-2 text-xs text-muted-foreground">
          {DAILY_CHALLENGES.filter((challenge) => !challenge.fictional).length} sourced historical decisions and{" "}
          {DAILY_CHALLENGES.filter((challenge) => challenge.fictional).length} clearly labeled original fictional scenarios rotate daily. The Daily Challenge stays free and available.
        </p>
        <Button className="mt-4 !h-11" nativeButton={false} render={<Link href="/daily/" />}>
          {dailyComplete ? "View today’s result" : "Make the call"}
        </Button>
      </section>

      <section className="stadium-panel rounded-2xl border p-5 sm:flex sm:items-center sm:justify-between sm:gap-5">
        <div>
          <p className="text-[11px] uppercase tracking-[0.18em] text-primary">New daily mode</p>
          <h2 className="mt-1 font-display text-3xl tracking-wide">Rewrite a historic season</h2>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted-foreground">
            Take one shared, sourced season setup and try to beat the real result in a deterministic simulation.
          </p>
        </div>
        <Button className="mt-4 !h-11 sm:mt-0" nativeButton={false} render={<Link href="/turnaround" />}>
          Today’s turnaround
        </Button>
      </section>

      <HomeGuide />
    </div>
  );
}

function HomeMode({
  href,
  kicker,
  title,
  body,
  action,
  testId,
}: {
  href: string;
  kicker: string;
  title: string;
  body: string;
  action: string;
  testId: string;
}) {
  const ModeLink = href === "/daily/" ? "a" : Link;
  return (
    <ModeLink
      href={href}
      data-testid={testId}
      className="mode-reel flex min-h-52 flex-col rounded-xl border p-4 transition-transform hover:-translate-y-0.5 hover:border-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
    >
      <span className="text-[11px] uppercase tracking-[0.18em] text-primary">{kicker}</span>
      <span className="mt-2 block font-display text-3xl tracking-wide">{title}</span>
      <span className="mt-2 block text-sm leading-relaxed text-muted-foreground">{body}</span>
      <span className="mt-auto block pt-5 text-sm font-medium text-primary">{action}</span>
    </ModeLink>
  );
}

"use client";

import Link from "next/link";
import { useGame } from "@/components/profile";
import { Button } from "@/components/ui/button";
import { localTurnaroundLadder, personalBests } from "@/lib/leaderboard";
import { HISTORIC_TURNAROUNDS } from "@/lib/data/historic-turnarounds";
import { ACHIEVEMENT_CATALOG } from "@/lib/progression";

export function LeaderboardClient() {
  const { profile, ready } = useGame();
  const rows = personalBests(profile);
  const turnaroundRows = localTurnaroundLadder(profile);

  return (
    <div className="space-y-6">
      <section className="rounded-2xl border border-primary/30 bg-card p-5 sm:p-6">
        <p className="text-[11px] uppercase tracking-[0.18em] text-primary">On this device only</p>
        <h1 className="mt-2 font-display text-5xl tracking-wide">Personal scores</h1>
        <p className="mt-3 max-w-2xl text-sm leading-relaxed text-muted-foreground">
          These best scores are derived from games still present in this browser’s save. They are not a global
          leaderboard, are never uploaded, and do not compare you with other players.
        </p>
      </section>

      {!ready ? (
        <p className="text-sm text-muted-foreground">Loading this device’s scores…</p>
      ) : rows.length ? (
        <ol className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4" aria-label="Saved high scores">
          {rows.map((row) => (
            <li key={row.id} className="flex min-h-44 flex-col rounded-xl border border-white/10 bg-card p-4">
              <p className="text-[11px] uppercase tracking-[0.18em] text-primary">{row.label}</p>
              <p className="mt-3 font-display text-6xl leading-none tracking-wide">{row.score}</p>
              <p className="mt-1 text-xs text-muted-foreground">{row.scoreLabel}</p>
              <p className="mt-auto pt-4 text-sm">{row.detail}</p>
            </li>
          ))}
        </ol>
      ) : (
        <section className="rounded-xl border border-white/10 bg-card p-5">
          <h2 className="font-display text-3xl tracking-wide">No finished scores yet</h2>
          <p className="mt-2 text-sm text-muted-foreground">Finish a Daily Challenge or a season to set your first personal best.</p>
        </section>
      )}

      {turnaroundRows.length ? (
        <section className="rounded-xl border border-white/10 bg-card p-5" data-testid="local-turnaround-ladder">
          <p className="text-[11px] uppercase tracking-[0.18em] text-primary">This device · last seven saved boards</p>
          <h2 className="mt-1 font-display text-3xl tracking-wide">Turnaround personal ladder</h2>
          <p className="mt-2 text-sm text-muted-foreground">One personal best per exact challenge date, scenario, rules version, and seed. This is not a global leaderboard.</p>
          <ol className="mt-4 space-y-2">
            {turnaroundRows.map((row, index) => {
              const scenario = HISTORIC_TURNAROUNDS.find((item) => item.id === row.scenarioId);
              return <li key={`${row.challengeDate}-${row.scenarioId}-${row.rulesVersion}-${row.seed}`} className="grid grid-cols-[auto_1fr_auto] gap-3 rounded-lg border border-white/10 bg-black/20 px-3 py-2 text-sm">
                <span className="font-display text-xl text-primary">{index + 1}</span>
                <span><span className="block">{row.challengeDate} · {scenario?.title ?? row.scenarioId}</span><span className="text-xs text-muted-foreground">{row.finalWins}-{row.finalLosses} · {row.rulesVersion} · seed {row.seed}</span></span>
                <span className="font-display text-2xl">{row.score}</span>
              </li>;
            })}
          </ol>
        </section>
      ) : null}

      <section className="rounded-xl border border-white/10 bg-card p-5" data-testid="local-achievements">
        <p className="text-[11px] uppercase tracking-[0.18em] text-primary">This device only</p>
        <h2 className="mt-1 font-display text-3xl tracking-wide">GM achievements</h2>
        <p className="mt-2 text-sm text-muted-foreground">Achievements are earned from newly recorded, verifiable game completions. Older incomplete records are not guessed or backfilled.</p>
        <ul className="mt-4 grid gap-2 sm:grid-cols-2">
          {ACHIEVEMENT_CATALOG.map((achievement) => {
            const earned = profile.progression?.achievements.find((row) => row.id === achievement.id);
            return <li key={achievement.id} className="rounded-lg border border-white/10 bg-black/20 p-3 text-sm">
              <p className="font-medium"><span aria-hidden="true">{earned ? "✓" : "○"}</span> {achievement.name}</p>
              <p className="mt-1 text-xs text-muted-foreground">{achievement.criterion}</p>
              {earned ? <p className="mt-2 text-xs text-primary">Earned · {earned.detail}</p> : <p className="mt-2 text-xs text-muted-foreground">Not earned on this device.</p>}
            </li>;
          })}
        </ul>
      </section>

      <div className="flex flex-wrap gap-2">
        <Button nativeButton={false} render={<Link href="/daily" />}>Play Daily Challenge</Button>
        <Button variant="outline" nativeButton={false} render={<Link href="/season" />}>Play Single Season</Button>
      </div>
    </div>
  );
}

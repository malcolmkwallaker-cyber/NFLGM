"use client";

import Link from "next/link";
import { useGame } from "@/components/profile";
import { Button } from "@/components/ui/button";
import { HISTORIC_TURNAROUND_RULES_VERSION, scoreHistoricTurnaround } from "@/lib/engine/historic-turnaround";
import { useTodayTurnaround } from "@/components/game/use-today-turnaround";
import { formatPlayoffRound } from "@/lib/format";
import { historicalTurnaroundRoster } from "@/lib/data/historical-rosters";
import { turnaroundBoardKey } from "@/lib/leaderboard";

export function TurnaroundClient() {
  const today = useTodayTurnaround();
  const { profile, startTurnaround, resumeSave } = useGame();
  if (!today) return <p className="text-sm text-muted-foreground">Setting today’s turnaround…</p>;

  const { scenario, seed, challengeNumber, day } = today;
  const rosterDefinition = historicalTurnaroundRoster(scenario.id);
  const savedSeason = profile.season;
  const isCurrent = savedSeason?.flags.turnaroundScenarioId === scenario.id && savedSeason.flags.turnaroundDate === day;
  const complete = isCurrent && savedSeason?.grade ? savedSeason : null;
  const score = complete?.grade
    ? scoreHistoricTurnaround(scenario, {
        finalWins: complete.grade.wins,
        finalLosses: complete.grade.losses,
        playoffRound: complete.grade.round,
        gradeScore: complete.grade.score,
        ownerConfidence: complete.meters.owner,
      })
    : null;
  const todayBest = (profile.turnaroundBests ?? []).find((row) => turnaroundBoardKey(row) === turnaroundBoardKey({ challengeDate: day, scenarioId: scenario.id, rulesVersion: HISTORIC_TURNAROUND_RULES_VERSION, seed }));

  function begin() {
    startTurnaround(scenario, seed, day);
  }

  return (
    <div className="space-y-5">
      <section className="rounded-2xl border border-primary/30 bg-card p-5 sm:p-6">
        <p className="text-[11px] uppercase tracking-[0.18em] text-primary">Daily historic turnaround · #{challengeNumber + 1}</p>
        <h2 className="mt-2 font-display text-5xl leading-none tracking-wide">{scenario.title}</h2>
        <p className="mt-3 max-w-2xl text-sm leading-relaxed text-muted-foreground">{scenario.setup}</p>
        <p className="mt-4 text-lg font-semibold">Beat {scenario.actualWins}-{scenario.actualLosses}. Target: {scenario.objectiveWins} wins.</p>
      </section>

      {score !== null && complete?.grade ? (
        <section className="rounded-xl border border-primary/30 bg-card p-5" data-testid="turnaround-result">
          <p className="text-[11px] uppercase tracking-[0.18em] text-primary">Your simulated result</p>
          <p className="mt-2 font-display text-6xl leading-none tracking-wide">{score.total}</p>
          <p className="mt-2 text-sm">{complete.grade.wins}-{complete.grade.losses} · {formatPlayoffRound(complete.grade.round)} · grade {complete.grade.letter}</p>
          <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
            400 base {signed(score.winImprovement)} normalized win improvement {signed(score.playoffBonus)} playoffs {signed(score.gradeAdjustment)} GM grade {signed(score.ownerAdjustment)} owner confidence.
          </p>
          <p className="mt-2 text-sm text-muted-foreground">{scenario.actualOutcome} This is context, not your simulated result.</p>
        </section>
      ) : isCurrent ? (
        <Button onClick={() => resumeSave("season")}>Continue today’s run</Button>
      ) : (
        <Button onClick={begin} data-testid="start-turnaround">Start the shared setup</Button>
      )}

      {todayBest ? <p className="rounded-lg border border-white/10 bg-black/20 px-3 py-2 text-sm" data-testid="turnaround-personal-best">This device&apos;s best for this exact board: <strong>{todayBest.score}</strong> · {todayBest.finalWins}-{todayBest.finalLosses}. Not a global rank.</p> : null}

      <details className="rounded-xl border border-white/10 bg-card p-4 text-sm leading-relaxed text-muted-foreground">
        <summary className="cursor-pointer font-semibold text-foreground">How scoring works</summary>
        <p className="mt-3">
          400 base + 35 points per normalized win above the real record + playoff bonus + twice the GM grade above 60
          + owner confidence above 50. Scores stay on this device; no global board is connected.
        </p>
        <p className="mt-2">Shared seed {seed}: every player gets the same scenario snapshot and seed today.</p>
        <Link className="mt-3 inline-block text-primary underline underline-offset-4" href="/leaderboard">View your saved scores</Link>
      </details>

      <details className="rounded-xl border border-amber-300/30 bg-amber-300/5 p-4 text-sm leading-relaxed">
        <summary className="cursor-pointer font-semibold">Roster and source details</summary>
        <p className="mt-3 text-muted-foreground">
          The record and outcome above describe the real {scenario.season} season. Your featured team uses a compact
          roster of real players from that team-year; positions are consolidated to fit the game. Ages, ratings,
          potential, payroll and contract years are simulation estimates. Opponents remain team-level strength models, and the run
          keeps the game’s modern 17-game schedule rather than recreating the historical schedule.
        </p>
        {rosterDefinition ? <p className="mt-2 text-xs text-muted-foreground">Game roster: {rosterDefinition.roster.length} selected players from a sourced {rosterDefinition.sourceRosterCount}-name roster record{rosterDefinition.asOfDate ? ` dated ${rosterDefinition.asOfDate}` : ""}. {rosterDefinition.convention}</p> : null}
        <a className="mt-3 inline-block text-primary underline underline-offset-4" href={scenario.sources[0]} target="_blank" rel="noreferrer">
          View the season source
        </a>
        {rosterDefinition?.sources[0] ? <a className="ml-4 mt-3 inline-block text-primary underline underline-offset-4" href={rosterDefinition.sources[0]} target="_blank" rel="noreferrer">View the roster source</a> : null}
      </details>
    </div>
  );
}

function signed(value: number) {
  return value >= 0 ? `+ ${value}` : `− ${Math.abs(value)}`;
}

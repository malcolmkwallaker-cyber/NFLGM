"use client";

import Link from "next/link";
import { useSyncExternalStore } from "react";
import { useGame } from "@/components/profile";
import { Button } from "@/components/ui/button";
import { ShareCard } from "@/components/game/share-card";
import { HISTORIC_TURNAROUND_RULES_VERSION, scoreHistoricTurnaround } from "@/lib/engine/historic-turnaround";
import { useTodayTurnaround } from "@/components/game/use-today-turnaround";
import { formatPlayoffRound } from "@/lib/format";
import { historicalTurnaroundRoster } from "@/lib/data/historical-rosters";
import { HISTORIC_TURNAROUNDS } from "@/lib/data/historic-turnarounds";
import { turnaroundBoardKey } from "@/lib/leaderboard";
import { turnaroundShareText } from "@/lib/share";
import { decodeTurnaroundChallenge, turnaroundChallengePath, type TurnaroundChallenge } from "@/lib/turnaround-share";

export function TurnaroundClient() {
  const today = useTodayTurnaround();
  const { profile, startTurnaround, resumeSave } = useGame();
  const encodedChallenge = useSyncExternalStore(subscribeToLocation, readChallengeFromLocation, () => "");
  const sharedBoard = encodedChallenge ? decodeTurnaroundChallenge(encodedChallenge) : null;

  if (!today) return <p className="text-sm text-muted-foreground">Setting today’s turnaround…</p>;

  const acceptedShared = sharedBoard?.status === "accepted" ? sharedBoard : null;
  const scenario = acceptedShared?.scenario ?? today.scenario;
  const seed = acceptedShared?.challenge.seed ?? today.seed;
  const day = acceptedShared?.challenge.date ?? today.day;
  const rulesVersion = acceptedShared?.challenge.rulesVersion ?? HISTORIC_TURNAROUND_RULES_VERSION;
  const challengeNumber = today.challengeNumber;
  const challenge: TurnaroundChallenge = { date: day, scenarioId: scenario.id, rulesVersion, seed };
  const challengePath = turnaroundChallengePath(challenge);
  const challengeUrl = `https://runtheroster.com${challengePath}`;
  const rosterDefinition = historicalTurnaroundRoster(scenario.id);
  const savedSeason = profile.season;
  const isCurrent = savedSeason?.flags.turnaroundScenarioId === scenario.id
    && savedSeason.flags.turnaroundDate === day
    && savedSeason.flags.turnaroundRulesVersion === rulesVersion
    && savedSeason.flags.turnaroundSeed === seed;
  const complete = isCurrent && savedSeason?.grade ? savedSeason : null;
  const preservedSave = savedSeason?.flags.turnaroundScenarioId && !isCurrent ? savedSeason : null;
  const preservedScenario = preservedSave
    ? HISTORIC_TURNAROUNDS.find((item) => item.id === preservedSave.flags.turnaroundScenarioId)
    : null;
  const score = complete?.grade
    ? scoreHistoricTurnaround(scenario, {
        finalWins: complete.grade.wins,
        finalLosses: complete.grade.losses,
        playoffRound: complete.grade.round,
        gradeScore: complete.grade.score,
        ownerConfidence: complete.meters.owner,
      })
    : null;
  const todayBest = (profile.turnaroundBests ?? []).find((row) => turnaroundBoardKey(row) === turnaroundBoardKey({ challengeDate: day, scenarioId: scenario.id, rulesVersion, seed }));

  function begin() {
    startTurnaround(scenario, seed, day, rulesVersion);
  }

  return (
    <div className="space-y-5">
      {sharedBoard?.status === "invalid" ? <p role="alert" className="rounded-lg border border-red-400/40 bg-red-400/10 p-3 text-sm">{sharedBoard.reason} Today&apos;s approved board is shown instead; no save was changed.</p> : null}
      <section className="rounded-2xl border border-primary/30 bg-card p-5 sm:p-6">
        <p className="text-[11px] uppercase tracking-[0.18em] text-primary">{acceptedShared ? `Unofficial friend challenge · ${day}` : `Daily historic turnaround · #${challengeNumber + 1}`}</p>
        <h2 className="mt-2 font-display text-5xl leading-none tracking-wide">{scenario.title}</h2>
        <p className="mt-3 max-w-2xl text-sm leading-relaxed text-muted-foreground">{scenario.setup}</p>
        <p className="mt-4 text-lg font-semibold">Beat {scenario.actualWins}-{scenario.actualLosses}. Target: {scenario.objectiveWins} wins.</p>
      </section>

      {score !== null && complete?.grade ? (
        <section className="rounded-xl border border-primary/30 bg-card p-5" data-testid="turnaround-result">
          <p className="text-[11px] uppercase tracking-[0.18em] text-primary">Your simulated result</p>
          <p className="mt-2 font-display text-6xl leading-none tracking-wide">{score.total}</p>
          <p className="mt-2 text-sm">{complete.grade.wins}-{complete.grade.losses} · {formatPlayoffRound(complete.grade.round)} · grade {complete.grade.letter}</p>
          <p className="mt-2 text-xs text-muted-foreground">Rules: {rulesVersion}. Scores compare only with this exact date, scenario, seed and rules version.</p>
          <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
            400 base {signed(score.winImprovement)} normalized win improvement {signed(score.playoffBonus)} playoffs {signed(score.gradeAdjustment)} GM grade {signed(score.ownerAdjustment)} owner confidence.
          </p>
          <p className="mt-2 text-sm text-muted-foreground">{scenario.actualOutcome} This is context, not your simulated result.</p>
        </section>
      ) : isCurrent ? (
        <Button onClick={() => resumeSave("season")}>Continue today’s run</Button>
      ) : (
        <Button onClick={begin} data-testid="start-turnaround">{acceptedShared ? "Start this unofficial challenge" : "Start the shared setup"}</Button>
      )}

      {preservedSave ? (
        <section className="rounded-xl border border-amber-300/30 bg-amber-300/5 p-4" data-testid="preserved-turnaround-save">
          <p className="text-[11px] uppercase tracking-[0.18em] text-amber-100">Preserved saved Turnaround</p>
          <p className="mt-2 text-sm">
            {preservedScenario?.title ?? String(preservedSave.flags.turnaroundScenarioId)} · {String(preservedSave.flags.turnaroundDate ?? "saved date")} · {String(preservedSave.flags.turnaroundRulesVersion ?? "legacy unversioned rules")}
          </p>
          {preservedSave.grade ? <p className="mt-1 text-sm text-muted-foreground">Recorded result: {preservedSave.grade.wins}-{preservedSave.grade.losses} · grade {preservedSave.grade.letter}. It is not mixed into this board.</p> : <p className="mt-1 text-sm text-muted-foreground">This in-progress save remains on its original rules and is not mixed into this board.</p>}
          <Button className="mt-3" variant="outline" onClick={() => resumeSave("season")}>Resume preserved run</Button>
        </section>
      ) : null}

      {score !== null && complete?.grade ? (
        <ShareCard
          kicker={`Historic Turnaround · ${day}`}
          title={`${score.total} points`}
          line={`${complete.grade.wins}-${complete.grade.losses} · ${formatPlayoffRound(complete.grade.round)} · grade ${complete.grade.letter}`}
          text={turnaroundShareText({
            title: scenario.title,
            score: score.total,
            record: `${complete.grade.wins}-${complete.grade.losses}`,
            grade: complete.grade.letter,
            date: day,
            scenarioId: scenario.id,
            seed,
            rulesVersion,
            challengeUrl,
          })}
          challengePath={challengePath}
        />
      ) : null}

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

function subscribeToLocation(onChange: () => void) {
  window.addEventListener("popstate", onChange);
  return () => window.removeEventListener("popstate", onChange);
}

function readChallengeFromLocation() {
  return new URLSearchParams(window.location.search).get("challenge") ?? "";
}

"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useGame } from "@/components/profile";
import { Meters } from "@/components/game/meters";
import { ShareCard } from "@/components/game/share-card";
import { TeamMark } from "@/components/game/team-mark";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { capSpace, committedPayroll, financialLimitLabel, financialRoomLabel, marketAsk, offerYears, salaryScale, usesSimulatedTeamBudget } from "@/lib/engine/cap";
import { ROLE_LABEL } from "@/lib/data/staff";
import { HISTORIC_TURNAROUNDS } from "@/lib/data/historic-turnarounds";
import { teamById, teamLabel } from "@/lib/data/teams";
import { seasonShareText } from "@/lib/share";
import { advancedLines, buyTradeProposalStatus, buyTradeTargetTeam, buyTradeTargets, campCapSpaceAfterCuts, campCutDeadMoney, campCutImpactPreview, campCutProtections, campSuggestionPlan, capActionImpactPreview, capCutDeadMoney, closeFreeAgencyImpactPreview, coachPlanPreview, coachPlanReceipt, divisionTable, draftCapImpact, draftFinishOverage, draftPickImpactPreview, draftScoutTier, franchiseTagImpactPreview, freeAgencyMarketStatus, freeAgentNegotiationPreview, freeAgentSecondCounterPreview, freeAgentSigningImpactPreview, introChoicePreview, lateSeasonStakes, latestPracticeDecisionLine, ownerPriorityProgress, playoffReadiness, playoffReadinessRating, weeklyChoicePreview, weeklyRiskPreview, pendingInjuryPlayer, playerAvailabilityLabel, playerContractLabel, playerRatingLabel, prospectCardDetails, prospectRosterFit, rosterDepthWarnings, rosterForDisplay, rosterNeedPositions, rosterNeeds, scoutGrade, scoutingRevealLabel, seasonDrivers, shopTradeImpactPreview, staffBudgetRemaining, staffImpactPreview, standings, teamRecord, tradeImpactPreview, tradeIncomingName, tradeOutgoingLabel, tradeValueLabel, usesStaffBudgetAndFit, weekMatchup, yourRoster } from "@/lib/engine/season";
import type { GameResult, Phase, Player, Pos, Prospect, SeasonState, StaffRole } from "@/lib/types";
import { staffSchemeFit } from "@/lib/engine/ratings";
import { hasFullAccess } from "@/lib/access";
import { formatContractTerm, formatMoney, formatPlayoffRound } from "@/lib/format";
import { titledGmName } from "@/lib/gm-name";
import { seasonReport } from "@/lib/season-report";
import { PhaseNavigation } from "@/components/game/phase-navigation";
import { phaseNavigationMarker, samePhaseMarker } from "@/lib/phase-navigation";

const ROLES: StaffRole[] = ["hc", "oc", "dc", "scout"];
const DEPTH_POSITIONS: Pos[] = ["QB", "RB", "WR", "TE", "OL", "EDGE", "DL", "LB", "CB", "S", "K"];

function signed(value: number): string {
  const rounded = Math.round(value * 10) / 10;
  return rounded > 0 ? `+${rounded}` : rounded < 0 ? `−${Math.abs(rounded)}` : "0";
}

type MeterPreviewEffect = { before?: number; after?: number; requested: number; applied: number };

function meterPreview(effect: MeterPreviewEffect, ceiling: number): string {
  if (Math.abs(effect.requested - effect.applied) < 0.05) return signed(effect.applied);
  if (effect.requested > 0 && effect.after === ceiling) {
    return `${signed(effect.applied)} applied (${signed(effect.requested)} requested, capped at ${ceiling})`;
  }
  if (effect.requested < 0 && effect.after === 0) {
    return `${signed(effect.applied)} applied (${signed(effect.requested)} requested, stopped at 0)`;
  }
  return effect.before !== undefined && effect.after !== undefined
    ? `${signed(effect.applied)} applied after whole-point rounding (${signed(effect.requested)} requested)`
    : `${signed(effect.applied)} applied (${signed(effect.requested)} requested after meter adjustment)`;
}

function TradeApproval({ impact }: { impact: { owner: MeterPreviewEffect; fans: MeterPreviewEffect; locker: MeterPreviewEffect } }) {
  return <>Owner {meterPreview(impact.owner, 96)} · Fans {meterPreview(impact.fans, 100)} · Locker {meterPreview(impact.locker, 96)}</>;
}

function draftPickNote(note: string | undefined, year: number): string {
  if (!note) return "";
  if (note.startsWith("Acquired for ")) return note;
  if (note.startsWith("Acquired · ")) return `Acquired for ${year} draft · ${note.slice("Acquired · ".length)}`;
  return note;
}

const PHASE_TITLE: Record<Phase, string> = {
  intro: "Owner meeting",
  staff: "Front office",
  cap: "Salary cap",
  fa: "Free agency",
  trade: "Trade calls",
  draft: "The draft",
  camp: "Training camp",
  regular: "Regular season",
  playoffs: "Playoffs",
  recap: "Season recap",
  fired: "Fired",
};

function money(value: number) {
  return formatMoney(value);
}

export function seasonMilestone(season: SeasonState): { title: string; detail: string } | null {
  const record = teamRecord(season, season.teamId);
  const scenarioId = typeof season.flags.turnaroundScenarioId === "string" ? season.flags.turnaroundScenarioId : null;
  const scenario = scenarioId ? HISTORIC_TURNAROUNDS.find((item) => item.id === scenarioId) : null;
  if (scenario && record.wins === scenario.objectiveWins) {
    return {
      title: "Turnaround target reached",
      detail: `${record.wins} simulated wins clears the ${scenario.objectiveWins}-win target. The season still has to be finished.`,
    };
  }
  if (season.phase === "playoffs") {
    return { title: "Playoff berth secured", detail: `${record.wins}-${record.losses} earned a place in the simulated bracket.` };
  }
  const winningRecordWins = Math.floor(season.seasonLength / 2) + 1;
  if (record.wins === winningRecordWins) {
    return { title: "Winning record secured", detail: `${record.wins} wins guarantees a finish above .500.` };
  }
  return null;
}

function MilestoneBanner({ season }: { season: SeasonState }) {
  const milestone = seasonMilestone(season);
  if (!milestone) return null;
  return (
    <section className="milestone-flash rounded-xl border border-amber-300/40 bg-amber-300/10 px-4 py-3" role="status" aria-label="Season milestone" data-testid="season-milestone">
      <p className="text-xs uppercase tracking-[0.18em] text-amber-200">Milestone</p>
      <p className="font-display text-2xl tracking-wide">{milestone.title}</p>
      <p className="text-sm text-muted-foreground">{milestone.detail}</p>
    </section>
  );
}

export function Desk() {
  const game = useGame();
  const { season, ready, interactionLocked, error, clearError, dispatch, profile, update, advanceYear, openJobOffers, acceptJob, retire } = game;
  const [note, setNote] = useState("");
  const [shopId, setShopId] = useState("");
  const [rosterView, setRosterView] = useState<"depth" | "division">("depth");
  const phasePanelRef = useRef<HTMLElement>(null);
  const previousMarkerRef = useRef<ReturnType<typeof phaseNavigationMarker> | null>(null);

  const cutIds = useMemo(() => {
    if (!season || season.phase !== "camp") return [];
    return season.campCutIds;
  }, [season]);
  const navigationMarker = season ? phaseNavigationMarker(season) : null;

  useEffect(() => {
    if (!navigationMarker) return;
    if (!previousMarkerRef.current) {
      previousMarkerRef.current = navigationMarker;
      return;
    }
    if (samePhaseMarker(previousMarkerRef.current, navigationMarker)) return;
    previousMarkerRef.current = navigationMarker;
    const frame = window.requestAnimationFrame(() => phasePanelRef.current?.focus({ preventScroll: true }));
    return () => window.cancelAnimationFrame(frame);
  }, [navigationMarker]);

  if (!ready) return <p className="text-sm text-muted-foreground">Pulling the binder…</p>;
  if (!season) {
    return (
      <section className="stadium-panel yard-lines rounded-2xl border bg-card p-6">
        <p className="text-xs uppercase tracking-[0.18em] text-primary">Empty desk</p>
        <h2 className="mt-2 font-display text-4xl tracking-wide">Nobody has given you the keys.</h2>
        <p className="mt-3 max-w-lg text-sm leading-relaxed text-muted-foreground">
          Take one team from the owner meeting through the Super Bowl, or build a free multi-season career.
        </p>
        <div className="mt-5 flex flex-wrap gap-2">
          <Button className="!h-12 !px-4" nativeButton={false} render={<Link href="/season" />}>
            Start a season
          </Button>
          <Button variant="outline" className="!h-12 !px-4" nativeButton={false} render={<Link href="/daily" />}>
            Today&apos;s challenge
          </Button>
        </div>
      </section>
    );
  }

  const live = season;
  const team = teamById(live.teamId, live.directory);
  const record = teamRecord(season, season.teamId);
  const space = capSpace(season);
  const roster = rosterForDisplay(season);
  const role = ROLES[season.staffStep] ?? "hc";
  const matchup = weekMatchup(season);
  const remaining = roster.length - cutIds.length;
  const keptQb = roster.some((player) => player.pos === "QB" && !cutIds.includes(player.id));
  const campCapSpace = season.phase === "camp" ? campCapSpaceAfterCuts(season, cutIds) : space;
  const campCapOk = season.capMode !== "hard" || campCapSpace >= -0.05;
  const campOk = remaining >= 22 && remaining <= 26 && keptQb && campCapOk;
  const activeModeName = season.flags.turnaroundScenarioId
    ? "Historic Turnaround"
    : season.mode === "historical"
      ? "Classic Team"
      : profile.active === "career"
        ? "Career"
        : "Single Season";
  const currentMarker = navigationMarker ?? phaseNavigationMarker(season);
  const phaseContext = season.phase === "regular" ? `Week ${season.week}` : currentMarker.step.replaceAll("-", " ");
  const tutorial = profile.settings.gameplayTutorial;
  const tutorialIsHere = tutorial?.seasonId === season.id && (tutorial.status === "pending" || tutorial.status === "active");
  const tutorialActive = tutorialIsHere && tutorial.status === "active";
  const setTutorialStatus = (status: "active" | "completed" | "dismissed") => update((current) => ({
    ...current,
    settings: {
      ...current.settings,
      gameplayTutorial: { status, seasonId: season.id },
    },
  }));

  return (
    <div className={`space-y-4 ${interactionLocked ? "pointer-events-none select-none" : ""}`} aria-busy={interactionLocked}>
      <PhaseNavigation marker={currentMarker} currentLabel={`${PHASE_TITLE[season.phase]} · ${phaseContext}`} />
      <section className="stadium-panel yard-lines overflow-hidden rounded-2xl border bg-card">
        <div className="flex items-start gap-3 border-b border-white/10 px-3 py-3 sm:px-4 sm:py-4">
          <span className="hidden sm:block"><TeamMark team={team} size="lg" /></span>
          <div className="min-w-0 flex-1">
            <p className="text-[11px] uppercase tracking-[0.18em] text-primary">
              {activeModeName} · {season.year} {team.city}
            </p>
            <h2 data-testid="phase-title" className="font-display text-3xl leading-none tracking-wide sm:text-4xl">
              {PHASE_TITLE[season.phase]}
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              {teamLabel(team)} · {record.wins}-{record.losses}
              {season.phase === "regular" ? (season.activeDecision?.id === "deadline" ? " · Trade deadline, after Week 9" : ` · Week ${season.week}`) : ""} · {titledGmName(season.gmName)}
            </p>
            <details className="mt-1 text-xs text-muted-foreground" data-testid="run-seed-details">
              <summary className="w-fit cursor-pointer">Run details</summary>
              <p className="mt-1">Seed {season.seed}. The same setup and seed recreate the same simulated season, so friends can compare the same starting conditions.</p>
            </details>
            {["cap", "fa", "camp", "regular", "playoffs"].includes(season.phase) ? (
              <dl
                aria-label="Team cap"
                aria-describedby={tutorialActive && ["cap", "fa", "camp"].includes(season.phase) ? "gameplay-tutorial-copy" : undefined}
                data-testid="team-cap-summary"
                className={`mt-3 flex flex-wrap gap-x-6 gap-y-2 rounded-lg text-xs ${tutorialActive && ["cap", "fa", "camp"].includes(season.phase) ? "-m-2 border border-primary/70 bg-primary/10 p-2 ring-2 ring-primary/30" : ""}`}
              >
                <div><dt className="text-muted-foreground">{financialLimitLabel(season)}</dt><dd>{money(season.capLimit)}</dd></div>
                <div><dt className="text-muted-foreground">Committed payroll</dt><dd>{money(committedPayroll(roster))}</dd></div>
                <div><dt className="text-muted-foreground">{financialRoomLabel(season)}</dt><dd>{money(space)}</dd></div>
              </dl>
            ) : null}
          </div>
        </div>
        <div className="px-3 py-2 sm:px-4 sm:py-4">
          <Meters season={season} />
        </div>
      </section>

      <MeterHistory season={season} />

      {tutorialIsHere ? (
        <section aria-label="30-second game tutorial" className="rounded-xl border border-primary/40 bg-primary/10 p-4" data-testid="gameplay-tutorial">
          <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-primary">
            {tutorial.status === "pending" ? "Optional 30-second tour" : "Cap guide · in context"}
          </p>
          {tutorial.status === "pending" ? (
            <>
              <h3 className="mt-1 font-display text-2xl tracking-wide">Learn the meters while you make the calls</h3>
              <p className="mt-2 max-w-2xl text-sm text-muted-foreground">
                Owner, fans and locker room react to your decisions. The tour will highlight cap room when you reach your first signing or cut; it never makes a choice for you.
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                <Button onClick={() => setTutorialStatus("active")} data-testid="start-gameplay-tutorial">Show me</Button>
                <Button variant="ghost" onClick={() => setTutorialStatus("dismissed")}>Skip tour</Button>
              </div>
            </>
          ) : (
            <>
              <p id="gameplay-tutorial-copy" className="mt-1 max-w-2xl text-sm leading-relaxed">
                {["cap", "fa", "camp"].includes(season.phase)
                  ? "Watch Cap room, not just the player rating. A signing lowers room; a cut can create room but may leave dead money. Review the displayed before-and-after terms, then confirm only the move you want."
                  : "Keep making your own calls. When you reach cap management, free agency or camp, the cap-room ledger will be highlighted beside the decision."}
              </p>
              <p className="mt-2 text-xs text-muted-foreground">The tour completes after your first confirmed signing or cut. You can also finish it now.</p>
              <div className="mt-3 flex flex-wrap gap-2">
                <Button variant="outline" onClick={() => setTutorialStatus("completed")}>Finish tour</Button>
                <Button variant="ghost" onClick={() => setTutorialStatus("dismissed")}>Dismiss</Button>
              </div>
            </>
          )}
        </section>
      ) : null}

      {["cap", "trade", "draft", "camp", "regular"].includes(season.phase) ? (
        <RosterNeedsStrip roster={roster.filter((player) => season.phase === "camp" ? !cutIds.includes(player.id) : player.years > 0)} camp={season.phase === "camp"} />
      ) : null}

      {error ? (
        <div className="flex items-start justify-between gap-3 rounded-xl border border-red-400/40 bg-red-500/10 px-4 py-3 text-sm">
          <p>{error}</p>
          <button type="button" className="text-xs uppercase tracking-wider text-muted-foreground" onClick={clearError}>
            Dismiss
          </button>
        </div>
      ) : null}

      {season.meters.owner <= 35 && season.phase !== "fired" && season.phase !== "recap" ? (
        <p role="status" className="rounded-xl border border-red-400/40 bg-red-500/10 px-4 py-3 text-sm text-red-100">
          Hot seat: owner confidence is {season.meters.owner}. Another setback can trigger dismissal at 20.
        </p>
      ) : null}

      <MilestoneBanner season={season} />

      {season.phase !== "regular" ? <Headlines season={season} /> : null}

      {profile.settings.testerMode ? (
        <p className="rounded-lg border border-amber-300/30 bg-amber-300/5 px-3 py-2 text-xs leading-relaxed text-muted-foreground">
          Tester note: schedules are generated, draft prospects and outside free agents are fictional, and modern roster contracts and cap hits are estimates.
        </p>
      ) : null}

      <section
        ref={phasePanelRef}
        tabIndex={-1}
        data-testid="phase-content"
        aria-label={`${PHASE_TITLE[season.phase]} · ${phaseContext}`}
        className="scroll-mt-16 rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-primary"
      >
        {season.phase === "intro" ? <Intro season={season} note={note} setNote={setNote} /> : null}
        {season.phase === "staff" ? <Staff season={season} role={role} /> : null}
        {season.phase === "cap" ? <Cap season={season} roster={roster} space={space} /> : null}
        {season.phase === "fa" ? <FreeAgency season={season} space={space} /> : null}
        {season.phase === "trade" ? (
          <Trades season={season} roster={roster} shopId={shopId} setShopId={setShopId} />
        ) : null}
        {season.phase === "draft" ? <Draft season={season} /> : null}
        {season.phase === "camp" ? (
          <Camp
            season={season}
            roster={roster}
            cutIds={cutIds}
            remaining={remaining}
            campOk={campOk}
            campCapSpace={campCapSpace}
            keptQb={keptQb}
            onToggle={(id) => {
              const next = cutIds.includes(id) ? cutIds.filter((item) => item !== id) : [...cutIds, id];
              dispatch({ type: "camp-selection", cutIds: next });
            }}
            onSubmit={() => dispatch({ type: "camp", cutIds })}
            onSuggest={(suggested) => dispatch({ type: "camp-selection", cutIds: suggested })}
            onClear={() => dispatch({ type: "camp-selection", cutIds: [] })}
          />
        ) : null}
        {season.phase === "regular" ? <Regular season={season} matchup={matchup} roster={roster} /> : null}
        {season.phase === "playoffs" ? <Playoffs season={season} /> : null}
        {season.phase === "recap" ? (
          <Recap
            season={season}
            fullAccess={hasFullAccess(profile)}
            career={profile.active === "career"}
            onNext={advanceYear}
            onRetire={retire}
          />
        ) : null}
        {season.phase === "fired" ? (
          <Fired
            season={season}
            career={profile.active === "career" ? profile.career : null}
            onOffers={openJobOffers}
            onJob={acceptJob}
            onRetire={retire}
          />
        ) : null}
      </section>

      {season.phase === "regular" ? <Headlines season={season} /> : null}

      {season.phase === "regular" && season.week > 1 ? <CoachPlanControls season={season} /> : null}
      {season.phase === "playoffs" ? (
        <Button variant="ghost" onClick={() => dispatch({ type: "sim", until: "recap" })}>
          Finish the postseason
        </Button>
      ) : null}

      <RecentBoxScores season={season} />

      <details className="rounded-xl border border-white/10 bg-card px-4 py-3" data-testid="full-roster-depth-chart">
        <summary className="cursor-pointer text-sm font-medium">Full roster, depth chart and division</summary>
        <div className="mt-3 flex gap-2" role="tablist" aria-label="Roster information">
          <Button id="depth-tab" role="tab" aria-selected={rosterView === "depth"} aria-controls="depth-panel" variant={rosterView === "depth" ? "default" : "outline"} onClick={() => setRosterView("depth")} onKeyDown={(event) => {
            if (event.key === "ArrowRight" || event.key === "ArrowLeft") { event.preventDefault(); setRosterView("division"); document.getElementById("division-tab")?.focus(); }
          }}>Depth chart</Button>
          <Button id="division-tab" role="tab" aria-selected={rosterView === "division"} aria-controls="division-panel" variant={rosterView === "division" ? "default" : "outline"} onClick={() => setRosterView("division")} onKeyDown={(event) => {
            if (event.key === "ArrowRight" || event.key === "ArrowLeft") { event.preventDefault(); setRosterView("depth"); document.getElementById("depth-tab")?.focus(); }
          }}>Division</Button>
        </div>
        {rosterView === "depth" ? (
          <div id="depth-panel" role="tabpanel" aria-labelledby="depth-tab" className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {DEPTH_POSITIONS.map((position) => {
              const players = roster.filter((player) => player.pos === position);
              if (!players.length) return null;
              return <section key={position} className="rounded-lg border border-white/10 bg-black/20 p-3" aria-labelledby={`depth-${position}`}>
                <h3 id={`depth-${position}`} className="text-xs uppercase tracking-[0.16em] text-primary">{position} · {players.length}</h3>
                <ol className="mt-2 space-y-2">
                  {players.map((player, index) => <li key={player.id} className="text-sm">
                    <p className={player.injured ? "text-red-300" : ""}>{index + 1}. {player.name}{playerAvailabilityLabel(season, player) ? ` · ${playerAvailabilityLabel(season, player)}` : ""}</p>
                    <p className="text-xs text-muted-foreground">{playerRatingLabel(season, player)} · {money(player.cap)} · {playerContractLabel(season, player)}</p>
                  </li>)}
                </ol>
              </section>;
            })}
            <p className="text-xs text-muted-foreground sm:col-span-2 lg:col-span-3">All {roster.length} players in the current save are shown by position and the grade currently visible. <Link className="text-primary underline-offset-4 hover:underline" href="/stats">Open full season statistics and contract outlook.</Link></p>
          </div>
        ) : (
          <div id="division-panel" role="tabpanel" aria-labelledby="division-tab" className="mt-4">
            <ul className="max-w-md space-y-2 text-sm">
              {divisionTable(season).map((row) => <li key={row.id} className="flex justify-between gap-3 rounded-lg border border-white/10 bg-black/20 px-3 py-2"><span className={row.id === season.teamId ? "text-primary" : ""}>{row.abbr} {row.name}</span><span className="text-muted-foreground">{row.wins}-{row.losses}</span></li>)}
            </ul>
          </div>
        )}
      </details>
    </div>
  );
}

function CoachPlanControls({ season }: { season: SeasonState }) {
  const { dispatch, interactionLocked } = useGame();
  const preview = coachPlanPreview(season);
  const receipt = coachPlanReceipt(season);
  const canRun = preview.games > 0 || preview.choices > 0;
  const destination = preview.stopReason === "playoffs" ? "the playoffs" : preview.stopLabel.replace(/[.!?]$/, "");
  return (
    <section className="rounded-xl border border-white/10 bg-card p-4" aria-label="Coach plan fast-forward">
      <p className="text-xs uppercase tracking-[0.16em] text-primary">Fast-forward</p>
      <h2 className="mt-1 font-display text-2xl tracking-wide">Weekly choices stay yours by default</h2>
      <p className="mt-1 text-sm text-muted-foreground">
        The balanced unit plan can resolve only routine practice and matchup focus. It always stops before injuries, roster moves, owner meetings, extensions, rest calls, the trade deadline, trade offers, or the playoffs.
      </p>
      {receipt ? (
        <p role="status" data-testid="coach-plan-receipt" className="mt-3 rounded-lg border border-primary/25 bg-primary/5 px-3 py-2 text-sm">
          Coach-plan receipt: {receipt.choices} routine choice{receipt.choices === 1 ? "" : "s"} and {receipt.games} game{receipt.games === 1 ? "" : "s"} from Week {receipt.startWeek} through Week {receipt.endWeek}; stopped before {receipt.stopLabel.replace(/[.!?]$/, "")}.
        </p>
      ) : null}
      <p className="mt-3 text-sm" data-testid="coach-plan-preview">
        Preview: {preview.choices} routine choice{preview.choices === 1 ? "" : "s"}, {preview.games} game{preview.games === 1 ? "" : "s"}, ending at Week {preview.endWeek} before {destination}.
      </p>
      {canRun ? (
        <Dialog>
          <DialogTrigger data-testid="coach-plan-review" render={<Button className="mt-3 !h-12 !px-4" variant="outline" />}>
            Review balanced coach plan
          </DialogTrigger>
          <DialogContent className="max-h-[calc(100dvh-2rem)] overflow-y-auto sm:max-w-md" data-testid="coach-plan-dialog">
            <DialogHeader>
              <DialogTitle>Use the balanced unit plan?</DialogTitle>
              <DialogDescription>
                This will make exactly {preview.choices} routine choice{preview.choices === 1 ? "" : "s"} and play {preview.games} game{preview.games === 1 ? "" : "s"}, then stop before {destination}. Major calls remain manual.
              </DialogDescription>
            </DialogHeader>
            <p className="text-sm text-muted-foreground">
              The coach gives the weaker unit the extra weekly work. The update is one atomic save: closing before confirmation keeps the current week; after it completes, this receipt survives reload.
            </p>
            <DialogFooter>
              <DialogClose render={<Button variant="outline" />}>Keep deciding myself</DialogClose>
              <Button data-testid="coach-plan-confirm" disabled={interactionLocked} onClick={() => dispatch({ type: "coach-sim" })}>Auto-resolve routine choices</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      ) : (
        <p role="status" className="mt-3 text-sm text-amber-100">Coach plan is stopped here. Resolve {destination} yourself.</p>
      )}
    </section>
  );
}

function RecentBoxScores({ season }: { season: SeasonState }) {
  const games = season.results.filter((game) => game.home === season.teamId || game.away === season.teamId).slice(-3).reverse();
  if (!games.length) return null;
  return (
    <details className="rounded-xl border border-white/10 bg-card px-4 py-3" data-testid="recent-box-scores">
      <summary className="cursor-pointer text-sm font-medium">Recent short box scores ({games.length})</summary>
      <p className="mt-2 text-xs text-muted-foreground">Player leaders are deterministic modeled lines recorded with that game—not official statistics or season-total estimates.</p>
      <div className="mt-3 grid gap-3 lg:grid-cols-3">
        {games.map((game) => <BoxScore key={`${game.round}-${game.week}-${game.home}-${game.away}`} season={season} game={game} />)}
      </div>
    </details>
  );
}

function BoxScore({ season, game }: { season: SeasonState; game: GameResult }) {
  const home = teamById(game.home, season.directory);
  const away = teamById(game.away, season.directory);
  const leaders = game.playerLeaders?.teamId === season.teamId ? game.playerLeaders : null;
  const label = game.round === "regular" ? `Week ${game.week}` : formatPlayoffRound(game.round);
  return (
    <article className="rounded-lg border border-white/10 bg-black/20 p-3" aria-label={`${label}: ${away.abbr} ${game.awayScore}, ${home.abbr} ${game.homeScore}`}>
      <p className="text-[10px] uppercase tracking-[0.16em] text-primary">{label}</p>
      <h3 className="mt-1 font-display text-2xl tracking-wide">{away.abbr} {game.awayScore} · {home.abbr} {game.homeScore}</h3>
      {leaders ? <dl className="mt-3 space-y-2 text-xs">
        {leaders.passer ? <Leader label="Pass" name={`${leaders.passer.name} (${leaders.passer.pos})`} line={`${leaders.passer.completions}/${leaders.passer.attempts}, ${leaders.passer.yards} yd, ${leaders.passer.touchdowns} TD, ${leaders.passer.interceptions} INT`} /> : null}
        {leaders.rusher ? <Leader label="Rush" name={`${leaders.rusher.name} (${leaders.rusher.pos})`} line={`${leaders.rusher.attempts} att, ${leaders.rusher.yards} yd, ${leaders.rusher.touchdowns} TD`} /> : null}
        {leaders.receiver ? <Leader label="Receive" name={`${leaders.receiver.name} (${leaders.receiver.pos})`} line={`${leaders.receiver.receptions}/${leaders.receiver.targets}, ${leaders.receiver.yards} yd, ${leaders.receiver.touchdowns} TD`} /> : null}
        {leaders.defender ? <Leader label="Defense" name={`${leaders.defender.name} (${leaders.defender.pos})`} line={`${leaders.defender.tackles} tkl, ${leaders.defender.sacks} sk, ${leaders.defender.interceptions} INT`} /> : null}
      </dl> : <p className="mt-3 text-xs leading-relaxed text-muted-foreground">Player leaders were not recorded with this legacy game. No season-total line was substituted.</p>}
    </article>
  );
}

function Leader({ label, name, line }: { label: string; name: string; line: string }) {
  return <div><dt className="font-medium text-foreground">{label} · {name}</dt><dd className="text-muted-foreground">{line}</dd></div>;
}

function Headlines({ season }: { season: SeasonState }) {
  const counterExplanation = season.faNegotiation?.status === "counter" ? season.faNegotiation.message?.trim() : undefined;
  return (
    <section className="flex snap-x snap-mandatory gap-2 overflow-x-auto pb-2 md:grid md:snap-none md:grid-cols-3 md:overflow-visible md:pb-0" aria-label="Team headlines" data-testid="headline-carousel">
      {season.headlines.map((headline) => {
        const text = counterExplanation && headline.text.startsWith(counterExplanation)
          ? headline.text.slice(counterExplanation.length).trim()
          : headline.text;
        return (
          <article key={headline.outlet} tabIndex={0} aria-label={`${headline.outletName}: ${text}`} className="min-w-[82%] snap-center rounded-xl border border-white/10 bg-card p-3 focus-visible:ring-2 focus-visible:ring-primary md:min-w-0">
            <p className="text-[10px] uppercase tracking-[0.16em] text-primary">{headline.outletName}</p>
            <p className="mt-1 text-sm leading-snug">{text}</p>
          </article>
        );
      })}
      <p className="min-w-full text-xs text-muted-foreground md:col-span-3 md:min-w-0">Headlines are generated on this device from your decisions.</p>
    </section>
  );
}

function RosterNeedsStrip({ roster, camp }: { roster: Player[]; camp: boolean }) {
  const needs = camp ? rosterDepthWarnings(roster) : rosterNeeds(roster);
  const label = camp ? "Recommended camp depth" : "Roster needs";
  return (
    <section className="rounded-xl border border-white/10 bg-black/20 px-3 py-2" aria-label={label} data-testid="shared-needs-strip">
      <p className="text-[10px] uppercase tracking-[0.16em] text-muted-foreground">{label}</p>
      <p className="mt-1 text-sm">
        {needs.length ? needs.map(({ pos, count, target }) => `${pos} ${count}/${target}`).join(" · ") : camp ? "All recommended camp depth targets are met." : "No position is below the compact roster target."}
      </p>
    </section>
  );
}

function MeterHistory({ season }: { season: SeasonState }) {
  const snapshots = season.meterHistory?.length ? season.meterHistory : [{
    year: season.year,
    week: season.week,
    phase: season.phase,
    owner: season.meters.owner,
    fans: season.meters.fans,
    locker: season.meters.locker,
    label: "Current saved value",
  }];
  const series = [
    { key: "owner" as const, label: "Owner", color: "#ff9f4a" },
    { key: "fans" as const, label: "Fans", color: "#8dceff" },
    { key: "locker" as const, label: "Locker", color: "#a98af0" },
  ];
  const points = (key: "owner" | "fans" | "locker") => snapshots.map((snapshot, index) => {
    const x = snapshots.length === 1 ? 50 : (index / (snapshots.length - 1)) * 100;
    return `${x},${100 - snapshot[key]}`;
  }).join(" ");
  return (
    <details className="rounded-xl border border-white/10 bg-card px-3 py-2" data-testid="meter-history">
      <summary className="cursor-pointer text-xs uppercase tracking-[0.16em] text-muted-foreground">Meter history · {snapshots.length} known point{snapshots.length === 1 ? "" : "s"}</summary>
      <div className="mt-3 grid grid-cols-3 gap-3">
        {series.map(({ key, label, color }) => (
          <figure key={key} className="min-w-0">
            <figcaption className="flex items-baseline justify-between gap-1 text-xs"><span>{label}</span><span className="font-display text-base">{Math.round(season.meters[key])}</span></figcaption>
            <svg className="mt-1 h-8 w-full" viewBox="0 0 100 100" preserveAspectRatio="none" role="img" aria-label={`${label} history from ${snapshots[0][key]} to ${snapshots.at(-1)![key]}`}>
              <title>{label} history from {snapshots[0][key]} to {snapshots.at(-1)![key]}</title>
              <polyline points={points(key)} fill="none" stroke={color} strokeWidth="5" vectorEffect="non-scaling-stroke" />
            </svg>
          </figure>
        ))}
      </div>
      <ol className="sr-only">
        {snapshots.map((snapshot, index) => <li key={`${snapshot.year}-${snapshot.week}-${snapshot.phase}-${index}`}>{snapshot.label}: Owner {snapshot.owner}, Fans {snapshot.fans}, Locker {snapshot.locker}</li>)}
      </ol>
    </details>
  );
}

function Intro({
  season,
  note,
  setNote,
}: {
  season: SeasonState;
  note: string;
  setNote: (value: string) => void;
}) {
  const { dispatch } = useGame();
  const ownerGoal = season.owner.priority === "win"
    ? "you to win now"
    : season.owner.priority === "youth"
      ? "you to build young"
      : season.owner.priority === "stars"
        ? "you to chase stars"
        : season.owner.priority === "fiscal"
          ? "cap discipline"
          : "you to protect the culture";
  return (
    <section className="stadium-panel space-y-3 rounded-2xl border p-4">
      <p className="text-xs uppercase tracking-[0.16em] text-muted-foreground">{season.owner.name} · fictional owner</p>
      <h2 className="font-display text-2xl tracking-wide">The owner wants {ownerGoal}.</h2>
      <p className="text-sm leading-relaxed text-muted-foreground">{season.owner.note}</p>
      <p className="rounded-lg border border-white/10 bg-black/20 px-3 py-2 text-sm" data-testid="owner-progress-path"><strong>How to make progress:</strong> {ownerPriorityProgress(season.owner.priority)}</p>
      <label className="block text-sm">
        <span className="text-xs uppercase tracking-wider text-muted-foreground">A note in your own words, optional</span>
        <textarea
          value={note}
          onChange={(event) => setNote(event.target.value)}
          placeholder="Tell them you want to win now, build young, chase stars, stay fiscal, or protect the culture."
          className="mt-1 min-h-20 w-full rounded-lg border border-white/10 bg-black/20 px-3 py-2 text-sm outline-none focus:border-primary"
        />
      </label>
      <div className="grid gap-2">
        {[
          ["embrace", "Embrace the brief", "Match the owner's stated plan. Owner confidence +8."],
          ["balance", "Split the difference", "Keep the owner's brief on the board, but run a balanced plan. Owner confidence +2."],
          ["defy", "Push back", "Tell the owner the brief is wrong. Owner confidence −6."],
        ].map(([id, label, detail]) => {
          const impact = introChoicePreview(season, id, note);
          return (
          <button
            key={id}
            type="button"
            data-testid={`choice-${id}`}
            className="rounded-xl border border-white/10 bg-black/20 px-4 py-3 text-left hover:border-primary/60"
            onClick={() => dispatch({ type: "intro", choice: id, text: note })}
          >
            <span className="block font-medium">{label}</span>
            <span className="mt-1 block text-sm text-muted-foreground">{detail.split(" Owner confidence")[0]}</span>
            <span className="mt-1 block text-xs text-muted-foreground" data-testid="owner-choice-effects"><TradeApproval impact={impact} /></span>
          </button>
          );
        })}
      </div>
    </section>
  );
}

function Staff({ season, role }: { season: SeasonState; role: StaffRole }) {
  const { dispatch } = useGame();
  const budgetEnabled = usesStaffBudgetAndFit(season);
  const remaining = budgetEnabled ? staffBudgetRemaining(season) : null;
  const roster = yourRoster(season);
  return (
    <section className="space-y-3">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <h2 className="font-display text-2xl tracking-wide">Hire your {ROLE_LABEL[role].toLowerCase()}</h2>
        {budgetEnabled ? <p className="font-medium text-primary" data-testid="staff-budget">Staff budget: {remaining}/{season.staffBudget?.limit ?? 10}</p> : null}
      </div>
      {budgetEnabled ? <p className="text-sm text-muted-foreground">Staff points are a separate coaching resource, not player cap. Unspent points carry through this hiring round, so an expensive hire leaves fewer choices for the remaining offices.</p> : null}
      <div className="grid gap-2">
        {season.market[role].map((member) => {
          const impact = staffImpactPreview(season, member);
          const fit = budgetEnabled ? staffSchemeFit(roster, member) : null;
          const affordable = !budgetEnabled || member.cost <= remaining!;
          return (
          <button
            key={member.id}
            type="button"
            data-testid={`choice-${member.id}`}
            className="rounded-xl border border-white/10 bg-card px-4 py-3 text-left hover:border-primary/60 disabled:cursor-not-allowed disabled:opacity-50"
            disabled={!affordable}
            onClick={() => dispatch({ type: "hire", id: member.id })}
          >
            <span className="flex items-center justify-between gap-2">
              <span className="font-medium">
                {member.name}
                {member.legend ? " · already in the building" : ""}
              </span>
              <Badge variant="outline">{member.scheme}</Badge>
            </span>
            <span className="mt-1 block text-sm text-muted-foreground">{member.blurb}</span>
            <span className="mt-2 block text-xs uppercase tracking-wider text-muted-foreground">
              {role === "scout"
                ? `Accuracy ${member.leadership} · Range ${member.development} · Speed ${member.aggression}${budgetEnabled ? ` · Cost ${member.cost}` : ""}`
                : `Lead ${member.leadership} · Develop ${member.development} · Aggression ${member.aggression}${budgetEnabled ? ` · Cost ${member.cost}` : ""}`}
            </span>
            {budgetEnabled && fit ? <span className="mt-2 block text-sm">
              Roster fit: <strong>{fit.label} ({fit.score}/5)</strong> · {fit.detail}
            </span> : null}
            {budgetEnabled ? <span className="mt-1 block text-sm">
              Staff cost: <strong>{member.cost}</strong> · {affordable ? `${remaining! - member.cost} points remain after hiring` : `Need ${member.cost - remaining!} more point${member.cost - remaining! === 1 ? "" : "s"}`}
            </span> : null}
            {role === "scout" ? <span className="mt-1 block text-xs text-muted-foreground">Accuracy grades consistency, Range covers how many player types the department handles well, and Speed reflects turnaround before the draft.</span> : null}
            <span className="mt-2 block text-xs text-muted-foreground">
              If hired: owner {meterPreview(impact.owner, 96)}, fans {meterPreview(impact.fans, 100)}, locker {meterPreview(impact.locker, 96)}.
            </span>
          </button>
          );
        })}
      </div>
    </section>
  );
}

function Cap({ season, roster, space }: { season: SeasonState; roster: Player[]; space: number }) {
  const { dispatch } = useGame();
  const [cutReviewId, setCutReviewId] = useState<string | null>(null);
  const cutReview = roster.find((player) => player.id === cutReviewId);
  const label = financialRoomLabel(season);
  const expiring = roster.filter((player) => player.years <= 0);
  const modeledRetention = Math.round(expiring.reduce((total, player) => total + marketAsk(player, salaryScale(season.capLimit)) * 0.95, 0) * 10) / 10;
  return (
    <section className="space-y-3">
      <div className="flex items-end justify-between gap-3">
        <h2 className="font-display text-2xl tracking-wide">{space < 0 ? "Get under the number" : "Put your cap room to work"}</h2>
        <p className={space < 0 ? "text-red-300" : "text-emerald-300"}>
          {money(space)} {label}
        </p>
      </div>
      <p className="text-sm text-muted-foreground">
        {financialLimitLabel(season)} {money(season.capLimit)}. Current-year dead money {money(season.deadMoney)}. Pushed into next year {money(season.futureDead)}.
      </p>
      <details className="rounded-lg border border-white/10 bg-black/20 px-3 py-2 text-xs text-muted-foreground">
        <summary className="cursor-pointer font-medium text-foreground">How cap accounting works</summary>
        <div className="mt-2 space-y-2 leading-relaxed">
          <p>
            {season.capMode === "hard"
              ? "Only active contracts and current dead money count. Expired deals use no room until you re-sign or tag them. Current dead money clears at rollover; restructure money becomes next year's dead charge."
              : usesSimulatedTeamBudget(season)
                ? "Simulated team budget: 2010 had no NFL salary cap. This modeled spending target is not a historical league limit; overspending is allowed, but the owner will penalize it."
                : "This is a historical payroll guide: overspending is allowed, but the owner will penalize it."}
          </p>
          {season.mode === "historical" || season.flags.historicalRosterScenarioId ? (
            <p>
              Starting dead money is a modeled gameplay input with no claimed historical transaction origin. The contract economy uses modeled values scaled to the displayed cap, payroll guide, or simulated team budget; it is not verified historical accounting.
            </p>
          ) : null}
        </div>
      </details>
      <p className="text-xs text-muted-foreground">
        Showing the {Math.min(8, roster.length)} highest-rated players from a {roster.length}-player roster. Open <Link href="/stats" className="text-primary underline-offset-2 hover:underline">Stats &amp; contracts</Link> for the complete roster and contract outlook.
      </p>
      {season.capMode === "hard" && expiring.length ? (
        <p className="rounded-lg border border-white/10 bg-black/20 px-3 py-2 text-xs text-muted-foreground">
          Opening room excludes {expiring.length} expired contract{expiring.length === 1 ? "" : "s"}. Retaining all of them at modeled asks would use about {money(modeledRetention)}; you will choose those deals in the next step.
        </p>
      ) : null}
      <div className="space-y-2">
        {roster.slice(0, 8).map((player) => {
          const alreadyRestructured = Boolean(season.restructuredIds?.includes(player.id));
          return (
          <div key={player.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/10 bg-card px-3 py-2">
            <div>
              <p className="text-sm font-medium">
                {player.pos} {player.name}
              </p>
              <p className="text-xs text-muted-foreground">
                {playerRatingLabel(season, player)} · {money(player.cap)} · {playerContractLabel(season, player)}
              </p>
            </div>
            <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row">
              <Button className="h-auto whitespace-normal" variant="outline" disabled={player.years <= 1 || alreadyRestructured} data-testid={`choice-re-${player.id}`} onClick={() => dispatch({ type: "cap", choice: "restructure", playerId: player.id })}>
                {player.years <= 0 ? "Expired — decide in free agency" : player.years === 1 ? "Final season — cannot restructure" : alreadyRestructured ? "Already restructured" : "Restructure · Owner 0 · Locker −1"}
              </Button>
              <Button className="h-auto whitespace-normal" variant="ghost" disabled={player.years <= 0} data-testid={`choice-cut-${player.id}`} onClick={() => setCutReviewId(player.id)}>
                {player.years <= 0
                  ? "No active deal"
                  : alreadyRestructured
                    ? `Cut · ${money(capCutDeadMoney(player))} added current dead · team’s ${money(season.futureDead)} pushed total remains`
                    : `Cut · ${money(capCutDeadMoney(player))} added current dead`}
              </Button>
            </div>
          </div>
          );
        })}
      </div>
      <Dialog open={Boolean(cutReview)} onOpenChange={(open) => { if (!open) setCutReviewId(null); }}>
        <DialogContent className="max-h-[calc(100dvh-2rem)] overflow-y-auto sm:max-w-md" data-testid="confirm-cap-cut-dialog">
          <DialogHeader>
            <DialogTitle>Confirm cap-phase cut</DialogTitle>
            <DialogDescription>This release cannot be undone after confirmation.</DialogDescription>
          </DialogHeader>
          {cutReview ? (
            <div className="space-y-2 text-sm">
              <p>{cutReview.pos} {cutReview.name} · {playerRatingLabel(season, cutReview)} · {money(cutReview.cap)}</p>
              <p>Added dead money: {money(capCutDeadMoney(cutReview))}</p>
              <p data-testid="cap-cut-effects"><TradeApproval impact={capActionImpactPreview(season, "cut", cutReview)} /></p>
            </div>
          ) : null}
          <DialogFooter>
            <DialogClose render={<Button variant="outline" />}>Keep player</DialogClose>
            <Button data-testid="confirm-cap-cut" onClick={() => { if (cutReview) dispatch({ type: "cap", choice: "cut", playerId: cutReview.id }); setCutReviewId(null); }}>Confirm release</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      <p className="text-xs text-muted-foreground" data-testid="cap-hold-effects">Closing the sheet: <TradeApproval impact={capActionImpactPreview(season, "hold")} /></p>
      <Button className="!h-12 !px-4" disabled={space < 0 && season.capMode === "hard"} data-testid="choice-hold" onClick={() => dispatch({ type: "cap", choice: "hold" })}>
        {space < 0 && season.capMode === "hard" ? "Still over the cap" : "Take this sheet into free agency"}
      </Button>
    </section>
  );
}

function FreeAgency({ season, space }: { season: SeasonState; space: number }) {
  const { dispatch } = useGame();
  const remainingOwnExpiring = season.faBoard.filter((player) => player.origin === season.teamId).length;
  const negotiatingPlayer = season.faNegotiation
    ? season.faBoard.find((player) => player.id === season.faNegotiation?.playerId)
    : undefined;
  const negotiationPreview = negotiatingPlayer ? freeAgentNegotiationPreview(season, negotiatingPlayer) : null;
  const askImpact = negotiatingPlayer && negotiationPreview ? freeAgentSigningImpactPreview(season, negotiatingPlayer, negotiationPreview.askAnnual) : null;
  const securityImpact = negotiatingPlayer && negotiationPreview ? freeAgentSigningImpactPreview(season, negotiatingPlayer, negotiationPreview.securityAnnual) : null;
  const teamImpact = negotiatingPlayer && negotiationPreview ? freeAgentSigningImpactPreview(season, negotiatingPlayer, negotiationPreview.teamAnnual) : null;
  const secondCounterPreview = negotiatingPlayer ? freeAgentSecondCounterPreview(season, negotiatingPlayer) : null;
  const expiringKicker = season.faWave === 1 && !yourRoster(season).some((player) => player.pos === "K" && player.years > 0)
    ? season.faBoard.find((player) => player.pos === "K")
    : undefined;
  const bestQuarterbackUnderContract = yourRoster(season)
    .filter((player) => player.pos === "QB" && player.years > 0)
    .sort((a, b) => b.ovr - a.ovr)[0];
  const expiringQuarterbacks = season.faWave === 1
    ? season.faBoard.filter((player) => player.pos === "QB" && player.origin === season.teamId)
    : [];
  const marketStatus = freeAgencyMarketStatus(season);
  const closingDepthWarnings = season.faWave === 3
    ? rosterDepthWarnings(yourRoster(season).filter((player) => player.years > 0))
    : [];
  return (
    <section className="space-y-3">
      <div className="flex items-end justify-between">
        <h2 className="font-display text-2xl tracking-wide">
          {season.faWave === 1 ? "Retention stage" : `Outside market · Wave ${season.faWave - 1} of 2`}
        </h2>
        <p className="text-sm text-muted-foreground">{money(space)} left</p>
      </div>
      <p className="text-sm text-muted-foreground">
        {season.faWave === 1
          ? remainingOwnExpiring > 0
            ? `${remainingOwnExpiring} expiring player${remainingOwnExpiring === 1 ? "" : "s"} still need a decision. Re-sign, use your one franchise tag, or advance and let them reach the market.`
            : "Your expiring-player decisions are complete. Open the outside market when you are ready."
          : "Up to six outside free agents after CPU-team retention. Elite starters are scarce and carry market premiums; the board includes an affordable option when one exists."}
      </p>
      {typeof season.flags["retention-skip"] === "string" ? (
        <p className="rounded-lg border border-primary/30 bg-primary/5 px-3 py-2 text-sm" role="status" data-testid="retention-skip-note">{String(season.flags["retention-skip"])}</p>
      ) : null}
      <section className="rounded-xl border border-white/10 bg-black/20 p-3" aria-label="Roster needs" data-testid="fa-needs-strip">
        <p className="text-xs uppercase tracking-[0.16em] text-muted-foreground">Roster needs</p>
        <p className="mt-1 text-sm">{marketStatus.positions.length ? marketStatus.positions.join(" · ") : "No position is below the compact roster target."}</p>
        {season.faWave > 1 && marketStatus.positions.length ? (
          <p className="mt-1 text-xs text-muted-foreground">
            {marketStatus.affordableNeedMatches.length
              ? `${marketStatus.affordableNeedMatches.length} need match${marketStatus.affordableNeedMatches.length === 1 ? "" : "es"} on this wave fit the current ${money(space)} room.`
              : marketStatus.needMatches.length
                ? `Need matches reached this wave, but none fit the current ${money(space)} room.`
                : "No available player in this wave matches the listed shortages; advancing may reveal a different mix."}
          </p>
        ) : null}
      </section>
      {season.faWave > 1 && marketStatus.starBrief ? (
        <p className={`rounded-lg border px-3 py-2 text-sm ${marketStatus.affordableStars.length ? "border-primary/40 bg-primary/5" : "border-amber-300/30 bg-amber-300/5 text-amber-100"}`} data-testid="fa-star-path">
          {marketStatus.affordableStars.length
            ? `Owner brief path: ${marketStatus.affordableStars[0].name} is a ${marketStatus.affordableStars[0].ovr} OVR headline player whose ask fits your current room.`
            : marketStatus.stars.length
              ? `No star offer fits: the lowest headline-player ask is ${money(Math.min(...marketStatus.stars.map((player) => player.cap)))}, with ${money(space)} available.`
              : "No headline player reached this wave. The owner request cannot be satisfied here without inventing an automatic signing."}
        </p>
      ) : null}
      {season.faWave === 1 ? (
        <p className="rounded-lg border border-white/10 bg-black/20 px-3 py-2 text-xs text-muted-foreground">
          The room shown excludes expired prior contracts. Re-signing or tagging one adds the new charge immediately.
          Your modeled retention asks include a small incumbent discount; reaching the open market can raise the later
          price through scarcity.
        </p>
      ) : null}
      {expiringKicker ? (
        <p role="status" className="rounded-lg border border-amber-300/30 bg-amber-300/5 px-3 py-2 text-sm text-amber-100">
          Last kicker warning: {expiringKicker.name} is expiring and no kicker is under contract. Re-sign, tag, or plan for a replacement before opening the season.
        </p>
      ) : null}
      {!bestQuarterbackUnderContract || bestQuarterbackUnderContract.ovr < 70 ? (
        <p className="rounded-lg border border-amber-300/30 bg-amber-300/5 px-3 py-2 text-sm text-amber-100">
          Quarterback warning: {bestQuarterbackUnderContract
            ? `your best QB already under contract is ${bestQuarterbackUnderContract.name} at ${bestQuarterbackUnderContract.ovr} overall.`
            : expiringQuarterbacks.length
              ? `your quarterback${expiringQuarterbacks.length === 1 ? " is" : "s are all"} expiring.`
              : "you do not have a quarterback under contract."} Re-sign or tag an expiring QB now if the board offers one.
        </p>
      ) : null}
      {negotiatingPlayer && negotiationPreview && season.faNegotiation ? (
        <article className="rounded-xl border border-primary/40 bg-card p-4" aria-live="polite" data-testid="fa-negotiation-sheet">
          <p className="text-xs uppercase tracking-[0.16em] text-primary">Contract talks</p>
          <h3 className="mt-1 font-display text-xl tracking-wide">{negotiatingPlayer.name} · {negotiatingPlayer.pos}</h3>
          {season.faNegotiation.status === "counter" ? null : (
            <p className="mt-2 text-sm text-muted-foreground">{negotiationPreview.demandReason} {negotiationPreview.fitReason}</p>
          )}
          {season.faNegotiation.status === "counter" ? (
            <>
              <p className="mt-3 rounded-lg border border-white/10 bg-black/20 px-3 py-2 text-sm">
                Counter: {money(season.faNegotiation.counterAnnual ?? negotiationPreview.askAnnual)} per year on a {formatContractTerm(season.faNegotiation.counterYears ?? negotiationPreview.askYears)}.
              </p>
              <p className="mt-2 text-xs text-muted-foreground">{season.faNegotiation.message}</p>
              <p className="mt-2 text-xs text-muted-foreground" data-testid="fa-counter-effects"><TradeApproval impact={freeAgentSigningImpactPreview(season, negotiatingPlayer, season.faNegotiation.counterAnnual ?? negotiationPreview.askAnnual)} /></p>
              {secondCounterPreview ? (
                <p className="mt-2 rounded-lg border border-amber-300/30 bg-amber-300/5 px-3 py-2 text-xs text-amber-100" data-testid="fa-second-counter-risk">
                  One final counter: {money(secondCounterPreview.annual)} per year for {formatContractTerm(secondCounterPreview.years)} · {secondCounterPreview.acceptChance}% accepts · {secondCounterPreview.walkChance}% ends talks. {secondCounterPreview.reason}. The seeded result is not revealed until you submit.
                </p>
              ) : null}
              {season.capMode === "hard" && (season.faNegotiation.counterAnnual ?? negotiationPreview.askAnnual) > space + 0.05 ? (
                <p role="status" className="mt-2 text-sm text-amber-200">
                  This counter is {money((season.faNegotiation.counterAnnual ?? negotiationPreview.askAnnual) - space)} above your cap room. Walk away or create room before accepting it.
                </p>
              ) : null}
              <div className="mt-3 flex flex-wrap gap-2">
                <Button
                  disabled={season.capMode === "hard" && (season.faNegotiation.counterAnnual ?? negotiationPreview.askAnnual) > space + 0.05}
                  data-testid="choice-fa-counter-accept"
                  onClick={() => dispatch({ type: "fa-counter", accept: true })}
                >
                  Accept counter
                </Button>
                <Button variant="outline" data-testid="choice-fa-counter-decline" onClick={() => dispatch({ type: "fa-counter", accept: false })}>
                  Walk away
                </Button>
                <Button
                  variant="outline"
                  disabled={!secondCounterPreview || (season.capMode === "hard" && secondCounterPreview.annual > space + 0.05)}
                  data-testid="choice-fa-second-counter"
                  onClick={() => dispatch({ type: "fa-second-counter" })}
                >
                  Counter once
                </Button>
              </div>
            </>
          ) : (
            <>
              <div className="mt-3 grid gap-2 sm:grid-cols-3">
                <Button
                  disabled={season.capMode === "hard" && negotiationPreview.askAnnual > space + 0.05}
                  data-testid="choice-fa-offer-ask"
                  onClick={() => dispatch({ type: "fa-offer", playerId: negotiatingPlayer.id, strategy: "ask" })}
                >
                  Meet ask · {money(negotiationPreview.askAnnual)}/yr · {formatContractTerm(negotiationPreview.askYears)}
                </Button>
                <Button
                  variant="outline"
                  disabled={season.capMode === "hard" && negotiationPreview.securityAnnual > space + 0.05}
                  data-testid="choice-fa-offer-security"
                  onClick={() => dispatch({ type: "fa-offer", playerId: negotiatingPlayer.id, strategy: "security" })}
                >
                  Longer term · {money(negotiationPreview.securityAnnual)}/yr · {formatContractTerm(negotiationPreview.securityYears)}
                </Button>
                <Button
                  variant="outline"
                  disabled={season.capMode === "hard" && negotiationPreview.teamAnnual > space + 0.05}
                  data-testid="choice-fa-offer-team"
                  onClick={() => dispatch({ type: "fa-offer", playerId: negotiatingPlayer.id, strategy: "team" })}
                >
                  Lower annual · {money(negotiationPreview.teamAnnual)}/yr · {formatContractTerm(negotiationPreview.teamYears)}
                </Button>
              </div>
              <p className="mt-2 text-xs text-muted-foreground">
                Total commitment: ask {money(negotiationPreview.askAnnual * negotiationPreview.askYears)} · security {money(negotiationPreview.securityAnnual * negotiationPreview.securityYears)} · team-friendly {money(negotiationPreview.teamAnnual * negotiationPreview.teamYears)}. Only the annual charge counts against each season&apos;s cap.
              </p>
              {askImpact && securityImpact && teamImpact ? (
                <div className="mt-2 space-y-1 text-xs text-muted-foreground" data-testid="fa-offer-effects">
                  <p>Meet ask: <TradeApproval impact={askImpact} /></p>
                  <p>Longer term: <TradeApproval impact={securityImpact} /></p>
                  <p>Lower annual: <TradeApproval impact={teamImpact} /></p>
                </div>
              ) : null}
              <p className="mt-2 text-xs text-muted-foreground">Meeting the ask is guaranteed. A lower offer can be accepted, countered, or end talks. You get one submitted offer per player in this market window.</p>
              <Button className="mt-3" variant="ghost" data-testid="choice-fa-cancel" onClick={() => dispatch({ type: "fa-cancel-negotiation" })}>
                Not now
              </Button>
            </>
          )}
        </article>
      ) : null}
      {season.faBoard.length === 0 ? (
        <p className="rounded-xl border border-dashed border-white/15 px-4 py-6 text-sm text-muted-foreground">
          {season.faWave === 1 ? "No expiring contracts require a decision. Open the outside market." : "No players remain in this modeled market wave. Move the market along."}
        </p>
      ) : (
        season.faBoard.map((player) => {
          const own = player.origin === season.teamId;
          const tagPrice = Math.round((player.cap / 0.95) * 1.08 * 10) / 10;
          const tagAffordable = season.capMode !== "hard" || tagPrice <= space + 0.05;
          const talksEnded = (season.faNegotiatedIds ?? []).includes(player.id) && season.faNegotiation?.playerId !== player.id;
          const negotiationMessage = season.flags[`fa-negotiation:${player.id}`];
          const preview = freeAgentNegotiationPreview(season, player);
          const lowestListedOffer = Math.min(preview.askAnnual, preview.securityAnnual, preview.teamAnnual);
          const listedOfferFits = season.capMode !== "hard" || lowestListedOffer <= space + 0.05;
          return (
          <div key={player.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/10 bg-card px-3 py-3">
            <div>
              <p className="font-medium">
                {player.pos} {player.name}
              </p>
              <p className="text-xs text-muted-foreground">
                {player.ovr} OVR · age {player.age} · ask {money(player.cap)} / year · projected {formatContractTerm(offerYears(player))}
                {own ? " · your own" : player.origin === "modeled-historical-market" ? " · modeled historical market" : player.origin === "modeled-owner-brief-market" ? " · fictional owner-brief market path" : player.origin === "modeled-open-market" ? " · modeled open market" : player.origin ? ` · from ${player.origin}` : " · modeled open market"}
                {player.age >= 31 ? " · veteran-adjusted annual ask" : ""}
              </p>
              {marketStatus.positions.includes(player.pos) ? <p className="mt-1 text-xs text-primary">Roster need match · {player.pos}</p> : null}
              {marketStatus.starBrief && player.ovr >= 86 ? <p className="mt-1 text-xs text-primary">Owner brief · headline-player route</p> : null}
              {own && player.ovr >= 76 ? <p className="mt-1 text-xs text-primary">Core retention candidate</p> : null}
              {!listedOfferFits ? (
                <p className="mt-1 max-w-xl text-xs text-amber-200">
                  No listed offer fits your current room. You can review the terms, but must create at least {money(lowestListedOffer - space)} more room before submitting one.
                </p>
              ) : null}
              {talksEnded ? <p className="mt-1 max-w-xl text-xs text-amber-200">{typeof negotiationMessage === "string" ? negotiationMessage : "This player's camp ended talks for this market window."}</p> : null}
            </div>
            <div className="flex flex-wrap gap-2">
              <Button
                disabled={Boolean(season.faNegotiation) || talksEnded}
                data-testid={`choice-negotiate-${player.id}`}
                aria-label={`${talksEnded ? "Talks ended with" : season.faNegotiation?.playerId === player.id ? "Reviewing offers for" : listedOfferFits ? "Review offers for" : "Review terms for"} ${player.name}`}
                onClick={() => dispatch({ type: "fa-negotiate", playerId: player.id })}
              >
                {talksEnded ? "Talks ended" : season.faNegotiation?.playerId === player.id ? "Reviewing offers" : listedOfferFits ? "Review offers" : "Review terms · no offer fits"}
              </Button>
              {own && !season.franchiseTagUsed ? (
                <div className="max-w-sm">
                  <Button variant="outline" disabled={!tagAffordable || Boolean(season.faNegotiation)} data-testid={`choice-tag-${player.id}`} onClick={() => dispatch({ type: "tag", playerId: player.id })}>
                    {tagAffordable ? `Tag · ${money(tagPrice)}` : "Tag won’t fit"}
                  </Button>
                  <p className="mt-1 text-xs text-muted-foreground" data-testid={`tag-effects-${player.id}`}><TradeApproval impact={franchiseTagImpactPreview(season, player)} /></p>
                </div>
              ) : null}
            </div>
          </div>
          );
        })
      )}
      {season.faWave > 1 && season.capMode === "hard" && season.faBoard.length > 0 && season.faBoard.every((player) => {
        const preview = freeAgentNegotiationPreview(season, player);
        return Math.min(preview.askAnnual, preview.securityAnnual, preview.teamAnnual) > space + 0.05;
      }) ? (
        <p className="rounded-lg border border-amber-300/30 bg-amber-300/5 px-3 py-2 text-sm text-muted-foreground">
          No offer in this wave fits your remaining cap space. Advance the market, or continue without another signing.
        </p>
      ) : null}
      {season.faWave > 1 && (season.mode === "historical" || season.flags.historicalRosterScenarioId) ? (
        <p className="rounded-lg border border-white/10 bg-black/20 px-3 py-2 text-xs text-muted-foreground">
          Outside free agents in historical modes are fictional, deterministic gameplay candidates. They are not claimed as players from the original season.
        </p>
      ) : null}
      {season.faWave === 1 && season.faBoard.length > 0 ? (
        <p className="rounded-lg border border-amber-300/30 bg-amber-300/5 px-3 py-2 text-sm text-amber-100">
          Opening the outside market leaves every unsigned player on this list available to other teams. An unsigned player is not guaranteed to appear again.
        </p>
      ) : null}
      {season.faNegotiation ? (
        <p role="status" className="text-sm text-amber-200">
          {season.faNegotiation.status === "counter"
            ? "Answer the counteroffer or walk away before advancing the market."
            : "Finish or close the open negotiation before advancing the market."}
        </p>
      ) : null}
      {closingDepthWarnings.length > 0 ? (
        <p role="status" className="rounded-lg border border-amber-300/30 bg-amber-300/5 px-3 py-2 text-sm text-amber-100">
          Below recommended camp depth: {closingDepthWarnings.map(({ pos, count, target }) => `${pos} ${count}/${target}`).join(" · ")}.
          You can close free agency, but the draft may leave some positions short.
        </p>
      ) : null}
      <Button variant="outline" className="mobile-next-action !h-11" disabled={Boolean(season.faNegotiation)} data-testid="choice-next-wave" onClick={() => dispatch({ type: "next-wave" })}>
        {season.faNegotiation?.status === "counter"
          ? "Answer counteroffer first"
          : season.faNegotiation
            ? "Finish negotiation first"
            : season.faWave === 1
              ? "Open the outside market"
              : season.faWave < 3
                ? "Next wave"
                : "Close free agency"}
      </Button>
      {season.faWave === 3 ? <p className="text-xs text-muted-foreground" data-testid="close-market-effects">Closing this market: <TradeApproval impact={closeFreeAgencyImpactPreview(season)} /></p> : null}
      {season.walked.length ? <p className="text-xs text-muted-foreground">Already walked: {season.walked.join(", ")}</p> : null}
    </section>
  );
}

function Trades({
  season,
  roster,
  shopId,
  setShopId,
}: {
  season: SeasonState;
  roster: Player[];
  shopId: string;
  setShopId: (id: string) => void;
}) {
  const { dispatch } = useGame();
  const [buyBrowse, setBuyBrowse] = useState<"team" | "need">("need");
  const [buyTeam, setBuyTeam] = useState("");
  const [buyPosition, setBuyPosition] = useState<Pos | "">(rosterNeedPositions(season)[0] ?? "");
  const [buyPlayerId, setBuyPlayerId] = useState("");
  const [buyRound, setBuyRound] = useState(2);
  const buyTargets = buyTradeTargets(season);
  const filteredBuyTargets = buyTargets
    .filter((player) => buyBrowse === "team"
      ? !buyTeam || buyTradeTargetTeam(season, player.id) === buyTeam
      : !buyPosition || player.pos === buyPosition)
    .slice(0, 16);
  const proposalStatus = buyTradeProposalStatus(season);
  const proposal = season.buyProposal;
  const proposalPlayer = proposal
    ? season.teams[proposal.targetTeamId]?.roster.find((player) => player.id === proposal.targetPlayerId)
    : null;
  return (
    <section className="space-y-3">
      <h2 className="font-display text-2xl tracking-wide">Three calls, and one name you can shop</h2>
      {season.tradeOffers.map((offer) => {
        const impact = tradeImpactPreview(season, offer);
        const projectedSpace = Math.round((capSpace(season) + impact.capRoomChange) * 10) / 10;
        const fitsHardCap = season.capMode !== "hard" || projectedSpace >= -0.05 || impact.capRoomChange >= -0.05;
        const outgoing = tradeOutgoingLabel(season, offer);
        return (
        <article key={offer.id} className="rounded-xl border border-white/10 bg-card p-4">
          <div className="flex items-center justify-between gap-2">
            <p className="font-medium">{teamById(offer.fromTeamId, season.directory).city} called about {outgoing}</p>
            <Badge variant={offer.fair === "fleece" ? "destructive" : "outline"}>
              {offer.fair === "bargain" ? "Good value for you" : offer.fair === "fleece" ? "Poor value for you" : "Fair value for you"}
            </Badge>
          </div>
          <p className="mt-1 text-sm text-muted-foreground">{offer.blurb}</p>
          <dl className="mt-2 grid gap-1 text-xs text-muted-foreground sm:grid-cols-2">
            <div><dt className="inline text-foreground">You send:</dt> <dd className="inline">{outgoing}</dd></div>
            <div><dt className="inline text-foreground">You receive:</dt> <dd className="inline">{offer.incoming ? `${tradeIncomingName(offer.incoming)} (${offer.incoming.ovr} OVR)` : "no player"}{offer.pickRound ? ` · ${offer.pickYear} round ${offer.pickRound}` : ""}</dd></div>
          </dl>
          {!offer.incoming ? <p className="mt-2 text-xs text-amber-200">No player comes back. This return is draft compensation only.</p> : null}
          <p className="mt-2 text-xs text-muted-foreground">
            <TradeApproval impact={impact} />. Cap room {impact.capRoomChange >= 0 ? "increases" : "decreases"} by {money(Math.abs(impact.capRoomChange))}.
          </p>
          {!fitsHardCap ? <p role="status" className="mt-2 text-sm text-red-200">Cannot accept: this would put the club {money(Math.abs(projectedSpace))} over the hard cap.</p> : null}
          <div className="mt-3 flex gap-2">
            <Button disabled={!fitsHardCap} data-testid={`choice-accept-${offer.id}`} onClick={() => dispatch({ type: "trade", offerId: offer.id, accept: true })}>
              Accept
            </Button>
            <Button variant="outline" onClick={() => dispatch({ type: "trade", offerId: offer.id, accept: false })}>
              Pass
            </Button>
          </div>
        </article>
        );
      })}
      {season.shop ? (
        <article className="rounded-xl border border-primary/40 bg-card p-4">
          <div className="flex items-center justify-between gap-2">
            <p className="font-medium">The market answered on {tradeOutgoingLabel(season, season.shop)}</p>
            <Badge variant={season.shop.fair === "fleece" ? "destructive" : "outline"}>{tradeValueLabel(season.shop.fair)}</Badge>
          </div>
          <p className="mt-1 text-sm text-muted-foreground">{season.shop.blurb}</p>
          <p className="mt-2 text-xs text-muted-foreground"><TradeApproval impact={shopTradeImpactPreview(season, season.shop)} /></p>
          <div className="mt-3 flex gap-2">
            <Button onClick={() => dispatch({ type: "shop-resolve", accept: true })}>Take the pick</Button>
            <Button variant="outline" onClick={() => dispatch({ type: "shop-resolve", accept: false })}>
              Keep him
            </Button>
          </div>
        </article>
      ) : null}
      {!season.shopUsed ? (
        <div className="flex flex-wrap items-center gap-2">
          <label htmlFor="shop-player" className="text-sm font-medium">Shop a player</label>
          <select
            id="shop-player"
            value={shopId}
            onChange={(event) => setShopId(event.target.value)}
            className="h-10 rounded-lg border border-white/10 bg-black/30 px-2 text-sm"
          >
            <option value="">Shop a player…</option>
            {roster
              .filter((player) => player.pos !== "K")
              .slice(0, 16)
              .map((player) => (
                <option key={player.id} value={player.id}>
                  {player.pos} {player.name} ({player.ovr})
                </option>
              ))}
          </select>
          <Button variant="outline" disabled={!shopId} aria-describedby={!shopId ? "shop-player-hint" : undefined} onClick={() => dispatch({ type: "shop", playerId: shopId })}>
            Make the call
          </Button>
          {!shopId ? <p id="shop-player-hint" className="basis-full text-xs text-muted-foreground">Choose one of your players to shop for offers.</p> : null}
        </div>
      ) : season.shop ? null : (
        <p className="rounded-lg border border-white/10 bg-black/20 px-3 py-2 text-xs text-muted-foreground">
          You used this offseason&apos;s one shop request. Incoming calls remain available, and the shop control resets next season.
        </p>
      )}
      <section className="rounded-xl border border-primary/30 bg-card p-4" aria-label="Shop for a player">
        <p className="text-xs uppercase tracking-[0.16em] text-primary">Buy-side call</p>
        <h3 className="mt-1 font-display text-2xl tracking-wide">Shop for a player</h3>
        <p className="mt-1 text-sm text-muted-foreground">Browse another team or a position of need. A quote changes no roster or pick ownership. Only the final confirmation can complete an accepted trade.</p>
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          <label className="text-sm">
            Find players by
            <select data-testid="buy-browse" className="mt-1 h-11 w-full rounded-lg border border-white/10 bg-black/30 px-2" value={buyBrowse} onChange={(event) => { setBuyBrowse(event.target.value === "team" ? "team" : "need"); setBuyPlayerId(""); }}>
              <option value="need">Position need</option>
              <option value="team">Team</option>
            </select>
          </label>
          {buyBrowse === "team" ? (
            <label className="text-sm">
              Team
              <select data-testid="buy-team" className="mt-1 h-11 w-full rounded-lg border border-white/10 bg-black/30 px-2" value={buyTeam} onChange={(event) => { setBuyTeam(event.target.value); setBuyPlayerId(""); }}>
                <option value="">All teams</option>
                {season.directory.filter((team) => team.id !== season.teamId && buyTargets.some((player) => buyTradeTargetTeam(season, player.id) === team.id)).map((team) => <option key={team.id} value={team.id}>{team.city} {team.name}</option>)}
              </select>
            </label>
          ) : (
            <label className="text-sm">
              Position need
              <select data-testid="buy-need" className="mt-1 h-11 w-full rounded-lg border border-white/10 bg-black/30 px-2" value={buyPosition} onChange={(event) => { setBuyPosition(event.target.value as Pos); setBuyPlayerId(""); }}>
                {(["QB", "RB", "WR", "TE", "OL", "DL", "EDGE", "LB", "CB", "S"] satisfies Pos[]).map((pos) => <option key={pos} value={pos}>{pos}{rosterNeedPositions(season).includes(pos) ? " · roster need" : ""}</option>)}
              </select>
            </label>
          )}
          <label className="text-sm">
            Player
            <select data-testid="buy-player" className="mt-1 h-11 w-full rounded-lg border border-white/10 bg-black/30 px-2" value={buyPlayerId} onChange={(event) => setBuyPlayerId(event.target.value)}>
              <option value="">Choose a player…</option>
              {filteredBuyTargets.map((player) => {
                const teamId = buyTradeTargetTeam(season, player.id)!;
                return <option key={`${teamId}-${player.id}`} value={player.id}>{teamById(teamId, season.directory).abbr} · {player.pos} {player.name} · {player.ovr} OVR · {money(player.cap)}</option>;
              })}
            </select>
          </label>
          <label className="text-sm">
            Offer your {season.year + 1} pick
            <select data-testid="buy-round" className="mt-1 h-11 w-full rounded-lg border border-white/10 bg-black/30 px-2" value={buyRound} onChange={(event) => setBuyRound(Number(event.target.value))}>
              {[1, 2, 3, 4, 5, 6, 7].map((round) => <option key={round} value={round}>Round {round}</option>)}
            </select>
          </label>
        </div>
        <Button className="mt-3" variant="outline" data-testid="buy-request-quote" disabled={!buyPlayerId} onClick={() => dispatch({ type: "buy-quote", playerId: buyPlayerId, offerRound: buyRound })}>Request trade quote</Button>

        {proposal && proposalStatus ? (
          <article className="mt-4 rounded-xl border border-white/10 bg-black/20 p-4" data-testid="buy-quote-card">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <p className="font-medium">{teamById(proposal.targetTeamId, season.directory).city}: {proposal.targetName}{proposalPlayer ? ` · ${proposalPlayer.pos} · ${proposalPlayer.ovr} OVR` : ""}</p>
                <p className="text-xs text-muted-foreground">Your offer: {proposal.offerYear} round {proposal.offerRound}</p>
              </div>
              <Badge variant={proposalStatus.stale || !proposalStatus.quote.accepted ? "destructive" : "outline"}>{proposalStatus.stale ? "Requote required" : proposalStatus.quote.accepted ? "Club accepts" : "Club declines"}</Badge>
            </div>
            <dl className="mt-3 grid gap-2 text-sm sm:grid-cols-2">
              <div><dt className="text-muted-foreground">Total value</dt><dd>Pick {proposalStatus.quote.pickValue} · Player {proposalStatus.quote.playerValue}</dd></div>
              <div><dt className="text-muted-foreground">Cap room</dt><dd>{money(capSpace(season))} → {money(proposalStatus.quote.projectedCapRoom)} ({money(proposalStatus.quote.capRoomChange)})</dd></div>
            </dl>
            <p className="mt-3 text-sm" role="status">{proposalStatus.stale ? "The saved terms no longer match the roster, phase, cap, or available pick. Request a fresh quote." : proposalStatus.quote.reason}</p>
            <div className="mt-3 flex flex-wrap gap-2">
              {proposalStatus.stale ? (
                <Button data-testid="buy-requote" onClick={() => dispatch({ type: "buy-quote", playerId: proposal.targetPlayerId, offerRound: proposal.offerRound })}>Requote current terms</Button>
              ) : proposalStatus.quote.accepted ? (
                <Dialog>
                  <DialogTrigger data-testid="buy-review-complete" render={<Button />} >Review final trade</DialogTrigger>
                  <DialogContent className="max-h-[calc(100dvh-2rem)] overflow-y-auto sm:max-w-md" data-testid="buy-confirm-dialog">
                    <DialogHeader>
                      <DialogTitle>Complete this trade?</DialogTitle>
                      <DialogDescription>This final confirmation alone transfers {proposal.targetName} and your {proposal.offerYear} round-{proposal.offerRound} pick.</DialogDescription>
                    </DialogHeader>
                    <p className="text-sm">Value: pick {proposal.pickValue}, player {proposal.playerValue}. Cap room becomes {money(proposal.projectedCapRoom)}.</p>
                    <DialogFooter>
                      <DialogClose render={<Button variant="outline" />}>Keep negotiating</DialogClose>
                      <Button data-testid="buy-confirm-complete" onClick={() => dispatch({ type: "buy-complete", signature: proposal.signature })}>Confirm and complete trade</Button>
                    </DialogFooter>
                  </DialogContent>
                </Dialog>
              ) : null}
              <Button variant="ghost" onClick={() => dispatch({ type: "buy-cancel" })}>Clear quote</Button>
            </div>
          </article>
        ) : null}
      </section>
      <Button className="mobile-next-action !h-12 !px-4" data-testid="choice-trade-done" onClick={() => dispatch({ type: "trade-done" })}>
        Close the phones and go to the draft
      </Button>
    </section>
  );
}

function Draft({ season }: { season: SeasonState }) {
  const { dispatch, confirmAction } = useGame();
  const [position, setPosition] = useState<"ALL" | Pos>("ALL");
  const [draftSort, setDraftSort] = useState<"grade" | "position">("grade");
  const pick = season.draftPicks[season.draftCursor];
  const available = season.prospects.filter((prospect) => prospect.perceived > 0 && !season.draftPicks.some((made) => made.prospectId === prospect.id));
  const board = available
    .filter((prospect) => position === "ALL" || prospect.pos === position)
    .sort((a, b) => draftSort === "position" ? a.pos.localeCompare(b.pos) || scoutGrade(b) - scoutGrade(a) : scoutGrade(b) - scoutGrade(a))
    .slice(0, 8);
  const picked = season.draftPicks.filter((made) => made.prospectName && made.overall < (pick?.overall ?? Number.POSITIVE_INFINITY)).slice(-8);
  const pickImpact = draftPickImpactPreview();

  if (!pick) {
    const overage = draftFinishOverage(season);
    return (
      <section className="space-y-3">
        <h2 className="font-display text-2xl tracking-wide">Draft complete</h2>
        <p className="text-sm text-muted-foreground">Minimum roster additions would leave you {money(overage)} over the hard cap. You will need to free that room before opening the season.</p>
        <Button onClick={() => confirmAction(
          `Open camp ${money(overage)} over the hard cap after minimum roster additions? You will need to clear that room at camp.`,
          () => dispatch({ type: "draft-finish", confirmedOverage: overage }),
          { title: "Review cap room before camp", confirmLabel: "Open camp over the cap" },
        )}>Review camp cap impact</Button>
      </section>
    );
  }

  const projection = draftCapImpact(season, pick.round, "WR");

  function chooseProspect(prospect: Prospect) {
    const currentPick = season.draftPicks[season.draftCursor];
    const { capHit, overage } = draftCapImpact(season, currentPick.round, prospect.pos);
    if (overage > 0) {
      confirmAction(
        `${prospect.name}'s ${money(capHit)} rookie contract would leave you ${money(overage)} over the hard cap after any minimum roster additions. You will need to clear that room at camp.`,
        () => dispatch({ type: "draft", prospectId: prospect.id, capConfirmation: { overall: currentPick.overall, overage } }),
        { title: "Confirm draft pick over the hard cap", confirmLabel: `Draft ${prospect.name}` },
      );
      return;
    }
    dispatch({ type: "draft", prospectId: prospect.id });
    setPosition("ALL");
  }

  return (
    <section className="space-y-3">
      <h2 className="font-display text-2xl tracking-wide">
        {pick.slot > season.directory.length
          ? `Bonus pick in Round ${pick.round} · overall pick ${pick.overall}`
          : season.mode === "historical" || season.flags.historicalRosterScenarioId
            ? `Round ${pick.round} · modeled overall pick ${pick.overall} · slot ${pick.slot} of ${season.directory.length}`
            : `Round ${pick.round}, pick ${pick.overall}`}
        {pick.note ? ` · ${draftPickNote(pick.note, season.year)}` : null}
      </h2>
      <p className="text-sm text-muted-foreground">Rookie contract {money(projection.capHit)} · Current room {money(capSpace(season))}</p>
      <p className="text-sm text-muted-foreground">
        You are looking at the scout card, not the truth. Camp will show what you actually drafted. Prospects in this class are fictional.
      </p>
      <p className="text-xs text-muted-foreground" data-testid="draft-pick-effects">
        Owner {signed(pickImpact.owner.min)} · Fans {signed(pickImpact.fans.min)} to {signed(pickImpact.fans.max)} · Locker {signed(pickImpact.locker.min)}. {pickImpact.explanation}
      </p>
      {season.mode === "historical" || season.flags.historicalRosterScenarioId ? (
        <p className="rounded-lg border border-white/10 bg-black/20 px-3 py-2 text-xs text-muted-foreground">
          This compact historical simulation has {season.directory.length} teams. Overall pick numbers use that modeled league, not the original season&apos;s full league size or verified draft order.
        </p>
      ) : null}
      {picked.length ? (
        <section className="rounded-xl border border-white/10 bg-black/20 p-3" aria-label="Draft picks so far" data-testid="draft-history">
          <div className="flex items-baseline justify-between gap-2">
            <h3 className="font-medium">Draft so far</h3>
            <span className="text-xs text-muted-foreground">Scout grades only</span>
          </div>
          <ol className="mt-2 grid gap-1 text-sm sm:grid-cols-2">
            {picked.map((made) => {
              const prospect = season.prospects.find((item) => item.id === made.prospectId);
              return <li key={`${made.overall}-${made.teamId}-${made.prospectId}`}><span className="text-muted-foreground">#{made.overall} {teamById(made.teamId, season.directory).abbr}</span> · {made.prospectName}{prospect ? ` · ${prospect.pos} · ${scoutGrade(prospect)}` : ""}</li>;
            })}
          </ol>
        </section>
      ) : null}
      <div className="flex flex-wrap gap-2 text-sm">
        <label>
          Position
          <select className="ml-2 h-10 rounded-lg border border-white/10 bg-black/30 px-2" value={position} onChange={(event) => setPosition(event.target.value as "ALL" | Pos)}>
            <option value="ALL">All</option>
            {(["QB", "RB", "WR", "TE", "OL", "DL", "EDGE", "LB", "CB", "S", "K"] satisfies Pos[]).map((pos) => <option key={pos} value={pos}>{pos === "K" ? "K / specialists" : pos}</option>)}
          </select>
        </label>
        <label>
          Sort
          <select className="ml-2 h-10 rounded-lg border border-white/10 bg-black/30 px-2" value={draftSort} onChange={(event) => setDraftSort(event.target.value === "position" ? "position" : "grade")}>
            <option value="grade">Scout grade</option>
            <option value="position">Position</option>
          </select>
        </label>
      </div>
      <p className="text-xs text-muted-foreground">Punting is included in the game&apos;s special-teams abstraction; there is no separate punter roster or draft position.</p>
      {season.pendingDraftTrade ? (
        <article className="rounded-xl border border-primary/40 bg-card p-4">
          <p className="font-medium">{season.pendingDraftTrade.from} wants to move you back</p>
          <p className="mt-1 text-sm text-muted-foreground">
            Move exactly {season.pendingDraftTrade.slotsBack} slot{season.pendingDraftTrade.slotsBack === 1 ? "" : "s"} in this round, plus a {season.year + 1} round {Math.min(3, (pick?.round ?? 1) + 1)} pick.
          </p>
          <p className="mt-2 text-xs text-amber-200">Answer this offer before selecting a prospect. The board is dimmed, not gone.</p>
          <div className="mt-3 flex gap-2">
            <Button data-sound="reveal" data-testid="choice-trade-down" onClick={() => dispatch({ type: "draft-trade", accept: true })}>
              Trade down
            </Button>
            <Button variant="outline" onClick={() => dispatch({ type: "draft-trade", accept: false })}>
              Stay
            </Button>
          </div>
        </article>
      ) : null}
      {season.extraPicks.filter((extra) => extra.year === season.year).length ? (
        <p className="rounded-lg border border-white/10 bg-black/20 px-3 py-2 text-xs text-muted-foreground">
          Current draft extra picks: {season.extraPicks.filter((extra) => extra.year === season.year).map((extra) => `round ${extra.round}${extra.source ? ` (${extra.source})` : " (earlier trade)"}`).join(" · ")}
        </p>
      ) : null}
      {season.extraPicks.filter((extra) => extra.year > season.year).length ? (
        <p className="rounded-lg border border-white/10 bg-black/20 px-3 py-2 text-xs text-muted-foreground">
          Future picks owned: {season.extraPicks.filter((extra) => extra.year > season.year).map((extra) => `${extra.year} round ${extra.round}${extra.source ? ` (${extra.source})` : " (earlier trade)"}`).join(" · ")}
        </p>
      ) : null}
      <Dialog>
        <DialogTrigger disabled={Boolean(season.pendingDraftTrade)} data-testid="draft-staff-finish-review" render={<Button variant="outline" />}>Let staff finish from round {pick.round}</DialogTrigger>
        <DialogContent className="max-h-[calc(100dvh-2rem)] overflow-y-auto sm:max-w-md" data-testid="draft-staff-finish-dialog">
          <DialogHeader>
            <DialogTitle>Hand the board to staff?</DialogTitle>
            <DialogDescription>Staff will make every remaining featured pick, then auto-pick rounds 4–7. Roster needs boost a prospect’s priority, but staff can still pick a higher-graded prospect at another position. Staff never reveals hidden ratings and passes if no rookie contract fits the hard cap.</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <DialogClose render={<Button variant="outline" />}>Keep control</DialogClose>
            <Button data-testid="draft-staff-finish-confirm" onClick={() => dispatch({ type: "draft-staff-finish" })}>Staff finishes draft</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      <div className="grid gap-2">
        {board.map((prospect) => {
          const details = prospectCardDetails(prospect);
          const fit = prospectRosterFit(season, prospect);
          return (
          <button
            key={prospect.id}
            type="button"
            data-sound="reveal"
            disabled={Boolean(season.pendingDraftTrade)}
            data-testid={`choice-draft-${prospect.id}`}
            className="rounded-xl border border-white/10 bg-card px-4 py-3 text-left hover:border-primary/60 disabled:opacity-50"
            onClick={() => chooseProspect(prospect)}
          >
            <span className="flex items-center justify-between">
              <span className="font-medium">
                {prospect.pos} {prospect.name}
              </span>
              <span className="font-display text-xl text-primary">{scoutGrade(prospect)}</span>
            </span>
            <span className="mt-1 block text-xs text-muted-foreground">
              {prospect.college} · age {prospect.age} · {draftScoutTier(prospect)}
            </span>
            <span className="mt-2 block text-sm">{details.measurable} · Strength: {details.strength}</span>
            <span className="mt-1 block text-xs text-muted-foreground">Fit: <strong className="text-foreground">{fit.label}</strong> · {fit.detail}</span>
          </button>
          );
        })}
      </div>
      {projection.overage > 0 || !available.length ? (
        <Button variant="outline" disabled={Boolean(season.pendingDraftTrade)} onClick={() => dispatch({ type: "draft-pass" })}>Pass on this pick</Button>
      ) : null}
      <p className="text-xs text-muted-foreground">Staff weighs roster needs alongside scout grades in later rounds and stops before a pick would exceed the hard cap. Every selection appears in the draft log and camp roster.</p>
      {season.draftPicks.filter((made) => made.teamId === season.teamId && made.prospectName).length ? (
        <ul className="text-sm text-muted-foreground">
          {season.draftPicks
            .filter((made) => made.prospectName && made.teamId === season.teamId)
            .map((made) => (
              <li key={`${made.round}-${made.overall}`}>
                Round {made.round}: {made.prospectName}{made.note ? ` · ${draftPickNote(made.note, season.year)}` : ""}
              </li>
            ))}
        </ul>
      ) : null}
    </section>
  );
}

function Camp({
  season,
  roster,
  cutIds,
  remaining,
  campOk,
  campCapSpace,
  keptQb,
  onToggle,
  onSubmit,
  onSuggest,
  onClear,
}: {
  season: SeasonState;
  roster: Player[];
  cutIds: string[];
  remaining: number;
  campOk: boolean;
  campCapSpace: number;
  keptQb: boolean;
  onToggle: (id: string) => void;
  onSubmit: () => void;
  onSuggest: (cutIds: string[]) => void;
  onClear: () => void;
}) {
  const [reviewOpen, setReviewOpen] = useState(false);
  const depthWarnings = rosterDepthWarnings(roster, cutIds);
  const selected = new Set(cutIds);
  const selectedPlayers = roster.filter((player) => selected.has(player.id));
  const deadMoney = campCutDeadMoney(season, cutIds);
  const safeSuggestion = campSuggestionPlan(season);
  const canSuggest = safeSuggestion.ready && safeSuggestion.cutIds.length > 0 && roster.some((player) => player.pos === "QB");
  const positionGroups = Array.from(new Set(roster.map((player) => player.pos))).map((pos) => ({
    pos,
    players: roster.filter((player) => player.pos === pos),
  }));
  const playerRow = (player: Player) => {
    const cut = selected.has(player.id);
    const protections = cut ? campCutProtections(season, player) : [];
    return (
      <label key={player.id} className={`flex items-center justify-between gap-3 rounded-lg px-2 py-2 hover:bg-white/5 ${cut ? "bg-red-500/5 ring-1 ring-inset ring-red-300/20" : ""}`}>
        <span className="flex min-w-0 items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={cut}
            aria-label={`Cut ${player.pos} ${player.name}`}
            className="h-5 w-5 shrink-0 accent-primary"
            onChange={() => onToggle(player.id)}
          />
          <span className="min-w-0">
            <span className={cut ? "text-muted-foreground line-through" : ""}>{player.pos} {player.name}</span>
            {scoutingRevealLabel(player) ? <span className="block text-xs text-primary">{scoutingRevealLabel(player)}</span> : null}
            {protections.length ? (
              <span className="block text-xs text-amber-200">{protections.join(" · ")}</span>
            ) : null}
            {cut ? <span className="block text-xs text-muted-foreground">{money(campCutDeadMoney(season, [player.id]))} dead money if released</span> : null}
          </span>
        </span>
        <span className="shrink-0 text-right text-xs text-muted-foreground">
          {cut ? <span className="block text-red-200">Selected cut</span> : null}
          {playerRatingLabel(season, player)} · {money(player.cap)}
        </span>
      </label>
    );
  };
  const campActionLabel = remaining > 26
    ? `Cut ${remaining - 26} more player${remaining - 26 === 1 ? "" : "s"} to open the season`
    : remaining < 22
      ? "Keep at least 22 players to open the season"
      : !keptQb
        ? "Keep a quarterback to open the season"
        : season.capMode === "hard" && campCapSpace < -0.05
          ? `Clear ${money(Math.abs(campCapSpace))} more room to open the season`
          : "Open the season";
  return (
    <section className="space-y-3">
      <div className="flex items-end justify-between">
        <h2 className="font-display text-2xl tracking-wide">Keep 22–26 players</h2>
        <p className={campOk ? "text-emerald-300" : "text-red-300"}>{remaining} kept</p>
      </div>
      <p className="text-sm text-muted-foreground">Keep at least one quarterback{season.capMode === "hard" ? " and stay under the hard cap" : ""}. Positional depth targets are recommendations for manual cuts.</p>
      <p className="text-xs text-muted-foreground">Drafted rookie contracts already count against the cap. Projected room after these cuts and their dead-money charges: {money(campCapSpace)}.</p>
      <div className="flex flex-wrap items-center gap-2">
        <Button type="button" variant="outline" data-testid="camp-suggest" disabled={!canSuggest} onClick={() => {
          if (canSuggest) onSuggest(safeSuggestion.cutIds);
        }}>Select safe suggested cuts</Button>
        <Button type="button" variant="outline" onClick={onClear} disabled={!cutIds.length}>Clear all</Button>
        <span className="text-xs text-muted-foreground">{cutIds.length ? `${cutIds.length} selected to cut` : "No cuts selected yet"}</span>
      </div>
      {cutIds.length ? (
        <p className="text-xs text-amber-100">Estimated added dead money for the selected cuts: {money(deadMoney)}. Review each player&apos;s charge below.</p>
      ) : null}
      {campOk && !cutIds.length ? (
        <p className="text-xs text-muted-foreground">No cuts needed. This roster can open the season.</p>
      ) : canSuggest ? (
        <p className="text-xs text-muted-foreground">
          Safe suggestions protect this year&apos;s signings, draft picks, and players rated 80 or higher. Eligible veterans can still carry dead money. Review the projected charges before confirming.
        </p>
      ) : !safeSuggestion.ready && !campOk ? (
        <p role="status" className="rounded-lg border border-amber-300/30 bg-amber-300/5 px-3 py-2 text-sm text-amber-100" data-testid="camp-suggestion-blocked">
          No complete suggestion fits the roster and cap rules while protecting players and camp depth. Review your cuts manually.
          {safeSuggestion.rosterExcess > 0 ? (
            <> From the original {roster.length}-player roster, you need {roster.length - 26} cuts. The plan found {safeSuggestion.cutIds.length} eligible {safeSuggestion.cutIds.length === 1 ? "cut" : "cuts"}, leaving {safeSuggestion.rosterExcess} still needed. The plan does not select those cuts for you.</>
          ) : null}
          {safeSuggestion.capShortfall > 0.05 ? ` Even after eligible cuts, ${money(safeSuggestion.capShortfall)} more cap room would be required.` : ""}
        </p>
      ) : null}
      {!keptQb ? <p className="rounded-lg border border-red-400/40 bg-red-500/10 px-3 py-2 text-sm">Keep at least one quarterback before opening the season.</p> : null}
      {season.capMode === "hard" && campCapSpace < -0.05 ? (
        <p role="status" className="rounded-lg border border-red-400/40 bg-red-500/10 px-3 py-2 text-sm text-red-100">
          Hard-cap hold: clear {money(Math.abs(campCapSpace))} more room before opening the season. Suggested cuts never select this year’s draftees or 80+ players. If suggestions cannot get you under the cap, review additional cuts yourself.
        </p>
      ) : null}
      {depthWarnings.length ? (
        <p role="status" className="rounded-lg border border-amber-300/30 bg-amber-300/5 px-3 py-2 text-sm text-amber-100">
          Depth warning: {depthWarnings.map(({ pos, count, target }) => `${pos} ${count}/${target}`).join(" · ")}.
          {" "}If a cut thinned one of these groups, deselect that player to restore depth. A shortage you brought into camp needs a roster addition.
          {" "}You can still open the season if you meet the roster and cap rules.
        </p>
      ) : null}
      <section className="rounded-xl border border-white/10 bg-black/20 p-3" aria-label="Your draft class">
        <p className="text-xs uppercase tracking-[0.16em] text-muted-foreground">Draft class added to camp</p>
        <ul className="mt-2 space-y-1 text-sm">
          {season.draftPicks
            .filter((pick) => pick.teamId === season.teamId && pick.prospectName)
            .map((pick) => {
              const position = season.prospects.find((prospect) => prospect.id === pick.prospectId)?.pos
                ?? roster.find((player) => player.id === `draft-${pick.prospectId}`)?.pos;
              return (
              <li key={`${pick.round}-${pick.overall}-${pick.prospectId}`}>
                Round {pick.round}: {pick.prospectName}{position ? ` · ${position}` : ""}{pick.note ? ` · ${draftPickNote(pick.note, season.year)}` : ""}
              </li>
              );
            })}
        </ul>
      </section>
      <div className="space-y-2 md:hidden" data-testid="mobile-camp-groups">
        {positionGroups.map(({ pos, players }) => {
          const selectedCount = players.filter((player) => selected.has(player.id)).length;
          return (
            <details key={pos} className="rounded-xl border border-white/10 bg-card px-2 py-1">
              <summary className="cursor-pointer px-1 py-2 text-sm font-medium" aria-label={`${pos}, ${players.length} players, ${selectedCount} selected to cut`}>
                {pos} · {players.length} player{players.length === 1 ? "" : "s"}{selectedCount ? ` · ${selectedCount} selected` : ""}
              </summary>
              <div className="grid gap-1 pb-1">{players.map(playerRow)}</div>
            </details>
          );
        })}
      </div>
      <div className="hidden gap-1 md:grid" data-testid="desktop-camp-list">
        {roster.map(playerRow)}
      </div>
      <Dialog open={reviewOpen} onOpenChange={setReviewOpen}>
        <DialogTrigger disabled={!campOk} data-testid="choice-camp" render={<Button className="mobile-next-action !h-12 !px-4" />}>
          {campActionLabel}
        </DialogTrigger>
        <DialogContent className="max-h-[calc(100dvh-2rem)] overflow-y-auto sm:max-w-md" data-testid="confirm-cuts-dialog">
          <DialogHeader>
            <DialogTitle>Confirm cuts</DialogTitle>
            <DialogDescription>Review the players leaving the roster before you open Week 1.</DialogDescription>
          </DialogHeader>
          {selectedPlayers.length ? (
            <ul className="space-y-2" aria-label="Players to cut">
              {selectedPlayers.map((player) => {
                const protections = campCutProtections(season, player);
                return (
                  <li key={player.id} className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1 border-b border-white/10 pb-2">
                    <span>{player.pos} {player.name}</span>
                    <span className="text-xs text-muted-foreground">{money(campCutDeadMoney(season, [player.id]))} dead money</span>
                    {protections.length ? <span className="w-full text-xs text-amber-200">{protections.join(" · ")}</span> : null}
                  </li>
                );
              })}
            </ul>
          ) : <p>No cuts selected.</p>}
          <dl className="grid grid-cols-2 gap-3 rounded-lg bg-white/5 p-3">
            <div><dt className="text-muted-foreground">Added dead money</dt><dd>{money(deadMoney)}</dd></div>
            <div><dt className="text-muted-foreground">Projected cap room</dt><dd>{money(campCapSpace)}</dd></div>
          </dl>
          <p className="text-sm text-muted-foreground" data-testid="camp-cut-effects"><TradeApproval impact={campCutImpactPreview(season, cutIds)} /></p>
          {depthWarnings.length ? (
            <p role="alert" className="rounded-lg border border-amber-300/40 bg-amber-300/10 px-3 py-2 text-sm text-amber-100">
              Below recommended camp depth: {depthWarnings.map(({ pos, count, target }) => `${pos === "DL" ? "Defensive line (DL)" : pos} ${count}/${target}`).join(" · ")}. This is allowed when the roster meets the season-opening rules.
            </p>
          ) : null}
          <DialogFooter>
            <DialogClose render={<Button variant="outline" />}>Back to camp</DialogClose>
            <Button data-sound="success" disabled={!campOk} onClick={() => { setReviewOpen(false); onSubmit(); }}>
              {depthWarnings.length ? "Confirm depth override and open season" : "Confirm cuts and open season"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </section>
  );
}

function Regular({
  season,
  matchup,
  roster,
}: {
  season: SeasonState;
  matchup: { week: number; home: string; away: string } | null;
  roster: Player[];
}) {
  const { dispatch } = useGame();
  const decision = season.activeDecision;
  const pendingInjury = pendingInjuryPlayer(season);
  const deadlineOption = decision?.id === "deadline" ? decision.options.find((option) => option.id === "deal") : undefined;
  const tradedPlayer = roster.find((player) => player.id === deadlineOption?.tag?.split(":")[1]);
  const beforeTradeRoom = capSpace(season);
  const afterTradeRoom = beforeTradeRoom + (tradedPlayer?.years && tradedPlayer.years > 0 ? tradedPlayer.cap : 0);
  const opp = matchup ? (matchup.home === season.teamId ? matchup.away : matchup.home) : null;
  const home = matchup?.home === season.teamId;
  const recentGames = season.results
    .filter((game) => game.round === "regular" && (game.home === season.teamId || game.away === season.teamId))
    .slice(-4)
    .reverse();
  return (
    <section className="space-y-3">
      {season.flags.rookieDevelopmentLatest ? (
        <p role="status" className="rounded-xl border border-emerald-400/30 bg-emerald-400/10 px-3 py-2 text-sm" data-testid="rookie-development">
          Rookie progress after Week {String(season.flags.rookieDevelopmentWeek)} · {String(season.flags.rookieDevelopmentLatest)}. Development applies to current OVR after the recorded checkpoint; the draft scout grade stays unchanged.
        </p>
      ) : null}
      {season.shop ? (
        <article className="rounded-2xl border border-primary/40 bg-card p-4" aria-label="Contract-year trade offer">
          <p className="text-xs uppercase tracking-[0.16em] text-primary">Trade offer · no move yet</p>
          <h2 className="mt-1 font-display text-2xl tracking-wide">{teamById(season.shop.fromTeamId, season.directory).city} called about {tradeOutgoingLabel(season, season.shop)}</h2>
          <p className="mt-2 text-sm text-muted-foreground">{season.shop.blurb}</p>
          <p className="mt-2 text-xs text-muted-foreground"><TradeApproval impact={shopTradeImpactPreview(season, season.shop)} /></p>
          <div className="mt-3 flex flex-wrap gap-2">
            <Button data-testid="choice-contract-trade-accept" onClick={() => dispatch({ type: "shop-resolve", accept: true })}>Accept the offer</Button>
            <Button data-testid="choice-contract-trade-decline" variant="outline" onClick={() => dispatch({ type: "shop-resolve", accept: false })}>Keep {season.shop.wantName}</Button>
          </div>
        </article>
      ) : null}
      {lateSeasonStakes(season) ? (
        <div className="rounded-xl border border-primary/30 bg-card p-3 text-sm" data-testid="playoff-readiness">
          <p className="font-semibold">Playoff readiness {signed(playoffReadiness(season))}</p>
          <p className="text-muted-foreground">Late-season choices have larger approval swings and can build or cost preparation. Readiness adjusts your offense and defense in playoff games, not your seed or qualification. Approval gains slow above 85.</p>
        </div>
      ) : null}
      {decision ? (
        <div className="space-y-3 rounded-2xl border border-primary/30 bg-card p-4">
          <p className="text-xs uppercase tracking-[0.16em] text-primary">{decision.id === "deadline" ? "Trade deadline, after Week 9" : `Week ${season.week} · ${decision.kicker}`}</p>
          <h2 className="font-display text-3xl tracking-wide">{decision.title}</h2>
          <p className="text-sm leading-relaxed text-muted-foreground">{decision.body}</p>
          {decision.options.map((option) => {
            const impact = weeklyChoicePreview(season, decision, option);
            const risk = weeklyRiskPreview(season, option);
            return (
              <button
                key={option.id}
                type="button"
                data-testid={`choice-${option.id}`}
                className="block w-full rounded-xl border border-white/10 bg-black/20 px-4 py-3 text-left hover:border-primary/60"
                onClick={() => dispatch({ type: "decide", choiceId: option.id })}
              >
                <span className="block font-medium">{option.label}</span>
                <span className="mt-1 block text-sm font-semibold text-foreground" data-testid="weekly-choice-effects">
                  {decision.id === "deadline" ? <TradeApproval impact={impact} /> : <>
                    Owner {signed(impact.owner.applied)} · Fans {signed(impact.fans.applied)} · Locker {signed(impact.locker.applied)}
                  </>}
                  {lateSeasonStakes(season) ? <> · Playoff readiness {signed(impact.readiness.after - impact.readiness.before)}</> : null}
                </span>
                <span className="mt-1 block text-sm text-muted-foreground">
                  {decision.id === "deadline" && option.id === "deal" ? (
                    <>
                      {option.detail.split(" Brief reaction:")[0]}
                      {tradedPlayer ? <> Cap room {money(beforeTradeRoom)} to {money(afterTradeRoom)}. The outside market is closed for the season.</> : null}
                    </>
                  ) : decision.id === "extension" || decision.id === "injury" ? option.detail.split(/ (?:Owner|Fans) [0+−]/)[0] : option.detail}
                  {risk ? <span className="mt-1 block text-amber-100" data-testid="weekly-choice-risk">{risk}</span> : null}
                </span>
              </button>
            );
          })}
          <p role="status" className="text-xs text-muted-foreground">Resolve this desk decision before playing or simming ahead.</p>
          <Button className="mobile-next-action !h-12 w-full px-5 sm:w-auto" type="button" disabled data-testid="play-week">
            Choose an option to unlock Week {season.week}
          </Button>
        </div>
      ) : (
        <div className="reveal-panel rounded-2xl border bg-card p-4">
          <p className="text-xs uppercase tracking-[0.16em] text-muted-foreground">Week {season.week}</p>
          <h2 className="mt-1 font-display text-4xl tracking-wide">
            {opp ? (
              <>
                {home ? "vs" : "at"} {teamLabel(teamById(opp, season.directory))}
              </>
            ) : (
              "Open date"
            )}
          </h2>
          <p className="mt-2 text-sm text-muted-foreground">
            The rest of the league plays the same week. A win moves the owner. A collapse can end the job before February.
          </p>
          <Button className="mobile-next-action mt-4 !h-12 w-full px-5 sm:w-auto" type="button" data-sound="reveal" disabled={Boolean(season.shop)} data-testid="play-week" onClick={() => dispatch({ type: "play-week" })}>
            Play Week {season.week}
          </Button>
        </div>
      )}
      {recentGames.length ? (
        <section aria-label="Recent scores">
          <p className="mb-2 text-xs uppercase tracking-[0.16em] text-muted-foreground">Recent scores</p>
          <div className="grid gap-2 sm:grid-cols-2">
            {recentGames.map((game, index) => {
              const yourScore = game.home === season.teamId ? game.homeScore : game.awayScore;
              const theirScore = game.home === season.teamId ? game.awayScore : game.homeScore;
              const opponentId = game.home === season.teamId ? game.away : game.home;
              const won = yourScore > theirScore;
              return (
                <div
                  key={`${game.week}-${game.home}`}
                  className={`rounded-xl border p-3 ${index === 0 ? "score-flash" : ""} ${won ? "border-emerald-400/30 bg-emerald-400/5" : "border-red-400/30 bg-red-400/5"}`}
                  role={index === 0 ? "status" : undefined}
                  aria-label={index === 0 ? `Latest result, Week ${game.week}, ${won ? "win" : "loss"}, ${yourScore} to ${theirScore}` : undefined}
                  data-testid={index === 0 ? "latest-score-reveal" : undefined}
                >
                  <p className="text-xs uppercase tracking-wider text-muted-foreground">Week {game.week} · {won ? "Win" : "Loss"}</p>
                  <p className="mt-1 font-display text-2xl tracking-wide">{yourScore}–{theirScore}</p>
                  <p className="text-xs text-muted-foreground">{game.home === season.teamId ? "vs" : "at"} {teamLabel(teamById(opponentId, season.directory))}</p>
                </div>
              );
            })}
          </div>
        </section>
      ) : null}
      <section className="rounded-xl border border-white/10 bg-card p-3" aria-label="Injury report">
        <p className="text-xs uppercase tracking-[0.16em] text-muted-foreground">Injury report</p>
        {roster.some((player) => player.injured || player.limited) || pendingInjury ? (
          <ul className="mt-2 space-y-1 text-sm">
            {roster.filter((player) => player.injured || player.limited).map((player) => (
              <li key={player.id} className={player.injured ? "text-red-300" : "text-amber-200"}>
                {player.pos} {player.name} · {playerAvailabilityLabel(season, player)}
              </li>
            ))}
            {pendingInjury && !pendingInjury.injured && !pendingInjury.limited ? (
              <li key={`pending-${pendingInjury.id}`} className="text-amber-200">
                {pendingInjury.pos} {pendingInjury.name} · Questionable · desk decision pending
              </li>
            ) : null}
          </ul>
        ) : <p className="mt-2 text-sm text-emerald-300">No players currently listed out.</p>}
      </section>
    </section>
  );
}

function Playoffs({ season }: { season: SeasonState }) {
  const { dispatch } = useGame();
  const playoff = season.playoff;
  const yours = playoff?.pending.find((game) => game.home === season.teamId || game.away === season.teamId);
  return (
    <section className="space-y-3 rounded-2xl border border-white/10 bg-card p-4">
      <p className="text-xs uppercase tracking-[0.16em] text-primary">{playoff ? formatPlayoffRound(playoff.round) : "Playoffs"}</p>
      <h2 className="font-display text-3xl tracking-wide">{playoff?.bye && !yours ? "You have the bye" : "The bracket is live"}</h2>
      <p className="text-sm leading-relaxed text-muted-foreground">
        Regular-season records set seeds and home field. Current roster strength, staff effects, injuries, and deterministic game variance decide each matchup, so upsets remain possible.
      </p>
      {season.mode !== "historical" ? <p className="text-sm" data-testid="playoff-readiness">Playoff readiness {signed(playoffReadiness(season))} · {signed(Number(playoffReadinessRating(season).toFixed(2)))} to offense and defense ratings in your playoff games.</p> : null}
      <ul className="space-y-1 text-sm">
        {(playoff?.seeds.AFC ?? []).map((seed) => (
          <li key={`A-${seed.teamId}`} className={seed.teamId === season.teamId ? "text-primary" : ""}>
            AFC {seed.seed}. {teamById(seed.teamId, season.directory).abbr}
          </li>
        ))}
        {(playoff?.seeds.NFC ?? []).map((seed) => (
          <li key={`N-${seed.teamId}`} className={seed.teamId === season.teamId ? "text-primary" : ""}>
            NFC {seed.seed}. {teamById(seed.teamId, season.directory).abbr}
          </li>
        ))}
      </ul>
      {yours ? (
        <p className="text-sm">
          {yours.round === "superbowl"
            ? `Your Super Bowl (neutral site): ${teamById(yours.away, season.directory).abbr} vs ${teamById(yours.home, season.directory).abbr}`
            : `Your game: ${teamById(yours.away, season.directory).abbr} at ${teamById(yours.home, season.directory).abbr}`}
        </p>
      ) : (
        <p className="text-sm text-muted-foreground">The other games sort the path. Advance the round when you are ready.</p>
      )}
      <Button className="mobile-next-action !h-12 !px-4" data-sound="reveal" data-testid="play-week" onClick={() => dispatch({ type: "playoff" })}>
        {yours ? "Play your game" : "Advance the round"}
      </Button>
    </section>
  );
}

function Recap({
  season,
  fullAccess,
  career,
  onNext,
  onRetire,
}: {
  season: SeasonState;
  fullAccess: boolean;
  career: boolean;
  onNext: () => void;
  onRetire: () => void;
}) {
  const grade = season.grade;
  const lines = advancedLines(season);
  const rows = standings(season).slice(0, 8);
  const superBowl = season.results.find((game) => game.round === "superbowl");
  const superBowlWinner = superBowl ? (superBowl.homeScore > superBowl.awayScore ? superBowl.home : superBowl.away) : null;
  const superBowlRunnerUp = superBowl ? (superBowlWinner === superBowl.home ? superBowl.away : superBowl.home) : null;
  const winnerScore = superBowl ? (superBowlWinner === superBowl.home ? superBowl.homeScore : superBowl.awayScore) : null;
  const runnerUpScore = superBowl ? (superBowlRunnerUp === superBowl.home ? superBowl.homeScore : superBowl.awayScore) : null;
  const playoffResults = season.results.filter((game) => game.round !== "regular" && (game.home === season.teamId || game.away === season.teamId));
  const seasonTrades = season.decisions.filter((entry) => (entry.title === "Trade" || entry.title === "Trade deadline" || entry.log.includes(" at the deadline.")) && entry.log.startsWith("Traded "));
  const campCuts = season.decisions.find((entry) => entry.title === "Camp");
  const playedSuperBowl = Boolean(superBowl && (superBowl.home === season.teamId || superBowl.away === season.teamId));
  const finish = grade?.champ ? "Champion" : grade?.round === "missed" ? "Missed playoffs" : grade?.round ? formatPlayoffRound(grade.round) : "Season complete";
  const eliminatedFinish = grade?.round === "missed" ? "You missed the playoffs" : grade?.round ? `Your run ended in the ${formatPlayoffRound(grade.round)}` : "Your season was complete";
  const drivers = seasonDrivers(season);
  const report = seasonReport(season);
  const latestPractice = latestPracticeDecisionLine(season);
  return (
    <section className="space-y-4">
      <div className="reveal-panel rounded-2xl border bg-card p-5">
        <p className="text-xs uppercase tracking-[0.18em] text-primary">GM grade</p>
        <p className="font-display text-7xl leading-none tracking-wide">{grade?.letter ?? "—"}</p>
        <p className="mt-2 font-display text-2xl tracking-wide">
          {grade?.wins}-{grade?.losses} · {finish}
        </p>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{grade?.headline}</p>
        <p className="mt-3 rounded-lg border border-white/10 bg-black/20 px-3 py-2 text-xs leading-relaxed text-muted-foreground">
          The grade weighs regular-season record, playoff finish, owner confidence, locker room, and cap health. A championship carries a major bonus, but the record remains part of the score.
        </p>
        {season.mode === "historical" ? (
          <p className="mt-3 rounded-lg border border-white/10 bg-black/20 px-3 py-2 text-sm text-muted-foreground">
            Historical goal: win the championship. Ultimate: finish undefeated and win it all. These are gameplay targets, not claims about the real season.
          </p>
        ) : null}
        {superBowl && superBowlWinner && superBowlRunnerUp ? (
          <article className="mt-3 rounded-xl border border-primary/30 bg-black/20 p-3" data-testid="super-bowl-recap">
            <p className="text-xs uppercase tracking-[0.16em] text-primary">{playedSuperBowl ? "Your Super Bowl" : `League Super Bowl · ${eliminatedFinish}`}</p>
            <p className="mt-1 font-display text-2xl tracking-wide">Champion: {teamLabel(teamById(superBowlWinner, season.directory))}</p>
            <p className="text-sm text-muted-foreground">
              {winnerScore}–{runnerUpScore} over runner-up {teamLabel(teamById(superBowlRunnerUp, season.directory))}
            </p>
          </article>
        ) : null}
        {playoffResults.length ? (
          <details className="mt-3 rounded-lg border border-white/10 bg-black/20 px-3 py-2">
            <summary className="cursor-pointer text-sm">Your playoff games ({playoffResults.length})</summary>
            <ul className="mt-2 space-y-1 text-xs text-muted-foreground">
              {playoffResults.map((game, index) => (
                <li key={`${game.round}-${game.home}-${game.away}-${index}`}>
                  {formatPlayoffRound(game.round as "wildcard" | "divisional" | "conference" | "superbowl")}: {teamById(game.away, season.directory).abbr} {game.awayScore} {game.round === "superbowl" ? "vs" : "at"} {teamById(game.home, season.directory).abbr} {game.homeScore}{game.round === "superbowl" ? " · neutral site" : ""}
                </li>
              ))}
            </ul>
          </details>
        ) : null}
        {campCuts ? <p className="mt-3 text-sm"><strong>Training camp:</strong> {campCuts.log}</p> : null}
        {seasonTrades.length ? <section className="mt-3 text-sm" aria-label="Trades this season">
          <h3 className="font-medium">Trades this season</h3>
          <ul className="mt-1 list-disc pl-5 text-muted-foreground">
            {seasonTrades.map((entry, index) => <li key={index}>{entry.title === "Trade deadline" || entry.log.includes(" at the deadline.") ? "Deadline, after Week 9" : entry.week > 1 ? `Week ${entry.week}` : "Offseason"}: {entry.log}</li>)}
          </ul>
        </section> : null}
        {(report.biggestWin || report.biggestLoss) ? (
          <section className="mt-3 rounded-xl border border-white/10 bg-black/20 p-3 text-sm" aria-label="Recorded season score markers" data-testid="season-score-markers">
            <h3 className="font-medium">Season score markers</h3>
            {report.biggestWin ? <p className="mt-1 text-muted-foreground"><span className="text-foreground">Biggest win:</span> {report.biggestWin}</p> : null}
            {report.biggestLoss ? <p className="text-muted-foreground"><span className="text-foreground">Biggest loss:</span> {report.biggestLoss}</p> : null}
          </section>
        ) : null}
        {(report.freeAgentSignings.length || report.draftSelections.length) ? (
          <details className="mt-3 rounded-lg border border-white/10 bg-black/20 px-3 py-2" data-testid="season-additions">
            <summary className="cursor-pointer text-sm">Recorded additions ({report.freeAgentSignings.length + report.draftSelections.length})</summary>
            <div className="mt-2 grid gap-3 text-xs text-muted-foreground sm:grid-cols-2">
              <div><p className="font-medium text-foreground">Free-agent signings</p>{report.freeAgentSignings.length ? <ul className="mt-1 list-disc space-y-1 pl-4">{report.freeAgentSignings.map((line, index) => <li key={index}>{line}</li>)}</ul> : <p className="mt-1">None recorded.</p>}</div>
              <div><p className="font-medium text-foreground">Draft selections</p>{report.draftSelections.length ? <ul className="mt-1 list-disc space-y-1 pl-4">{report.draftSelections.map((line, index) => <li key={index}>{line}</li>)}</ul> : <p className="mt-1">None recorded.</p>}</div>
            </div>
          </details>
        ) : null}
        {latestPractice ? <p className="mt-3 text-sm"><strong>Latest practice call:</strong> {latestPractice}</p> : null}
        <p className={latestPractice ? "text-sm" : "mt-3 text-sm"}>Best call, including offseason: {grade?.best}</p>
        <p className="text-sm text-muted-foreground">Lowest-rated call: {grade?.worst}</p>
        <div className="mt-4 rounded-xl border border-white/10 bg-black/20 p-3">
          <p className="text-xs uppercase tracking-[0.16em] text-primary">Why the season ended this way</p>
          <ul className="mt-2 space-y-1 text-sm text-muted-foreground">
            {drivers.map((driver) => <li key={driver}>• {driver}</li>)}
          </ul>
        </div>
      </div>
      <ShareCard
        kicker={`${season.year} ${teamById(season.teamId, season.directory).abbr}`}
        title={`${grade?.letter ?? "—"} · ${grade?.champ ? "CHAMP" : grade?.round === "superbowl" ? "RUNNER-UP" : (grade?.round ?? "missed").toUpperCase()}`}
        line={`${grade?.wins ?? 0}-${grade?.losses ?? 0}`}
        text={seasonShareText(season)}
      />
      {fullAccess ? (
        <div className="rounded-xl border border-white/10 bg-card p-4 text-sm">
          <p className="text-xs uppercase tracking-[0.16em] text-primary">Advanced</p>
          <p className="mt-2">Pythagorean wins {lines.pythWins}</p>
          <p>Point differential {lines.diff}</p>
          <p>Roster rating total {lines.rosterValue} · {lines.rosterCount} players</p>
          <p className="text-xs text-muted-foreground">Sum of the current visible overall ratings on your roster—not dollars, a league rank, or a separate grade.</p>
          <p>
            Cap space {money(lines.cap)} · current dead {money(lines.dead)} · pushed to next year {money(season.futureDead)}
          </p>
        </div>
      ) : (
        <p className="text-sm text-muted-foreground">
          Start a new season to see the advanced lines.
        </p>
      )}
      <ul className="text-sm text-muted-foreground">
        {rows.map((row) => (
          <li key={row.id}>
            {row.abbr} {row.wins}-{row.losses}
          </li>
        ))}
      </ul>
      {career ? (
        <div className="flex flex-wrap gap-2">
          <Button className="!h-12 !px-4" data-sound="success" onClick={onNext}>
            Open the next season
          </Button>
          <Button variant="outline" className="!h-12 !px-4" onClick={onRetire}>
            Retire and write the retrospective
          </Button>
        </div>
      ) : (
        <Button variant="outline" className="!h-11" nativeButton={false} render={<Link href="/season" />}>
          Run it back with another team
        </Button>
      )}
    </section>
  );
}

function Fired({
  season,
  career,
  onOffers,
  onJob,
  onRetire,
}: {
  season: SeasonState;
  career: { jobOffers: { teamId: string; teamName: string; blurb: string }[]; status: string } | null;
  onOffers: () => void;
  onJob: (teamId: string) => void;
  onRetire: () => void;
}) {
  const drivers = seasonDrivers(season);
  return (
    <section className="space-y-3 rounded-2xl border border-red-400/40 bg-card p-5">
      <p className="text-xs uppercase tracking-[0.18em] text-red-300">The owner pulled the chair</p>
      <h2 className="font-display text-4xl tracking-wide">You are fired.</h2>
      <p className="text-sm leading-relaxed text-muted-foreground">{season.firedReason}</p>
      <p className="text-sm">
        Final line: {season.grade?.wins ?? 0}-{season.grade?.losses ?? 0}. Grade {season.grade?.letter ?? "F"}.
      </p>
      <div className="rounded-xl border border-white/10 bg-black/20 p-3">
        <p className="text-xs uppercase tracking-[0.16em] text-red-200">Why the job ended</p>
        <ul className="mt-2 space-y-1 text-sm text-muted-foreground">
          {drivers.map((driver) => <li key={driver}>• {driver}</li>)}
        </ul>
      </div>
      {career && career.status === "active" ? (
        <div className="space-y-2">
          {career.jobOffers.length === 0 ? (
            <Button className="!h-11" onClick={onOffers}>
              See who else will take the call
            </Button>
          ) : (
            career.jobOffers.map((offer) => (
              <button
                key={offer.teamId}
                type="button"
                data-testid={`team-card-${offer.teamId}`}
                className="block w-full rounded-xl border border-white/10 px-4 py-3 text-left hover:border-primary/60"
                onClick={() => onJob(offer.teamId)}
              >
                <span className="font-medium">{offer.teamName}</span>
                <span className="mt-1 block text-sm text-muted-foreground">{offer.blurb}</span>
              </button>
            ))
          )}
          <Button variant="ghost" onClick={onRetire}>
            Walk away and file the career retrospective
          </Button>
        </div>
      ) : (
        <Button className="!h-11" nativeButton={false} render={<Link href="/season" />}>
          Take another one-year job
        </Button>
      )}
    </section>
  );
}

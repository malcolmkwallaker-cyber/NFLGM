import { describe, expect, it } from "vitest";
import { advanceCareer, createCareer, recordCompletedSeason, retireCareer, takeJob, withJobOffers } from "@/lib/engine/career";
import { advancedLines, applyAction, applyChampionshipMeterBonus, campCapSpaceAfterCuts, campCutDeadMoney, campCutProtections, campSuggestionPlan, capCutDeadMoney, capSpace, createSeason, draftCapImpact, draftFinishOverage, ensureMinimumRoster, latestPracticeDecisionLine, meterImpactPreview, nextCareerCap, ownerGameChange, payroll, pendingInjuryPlayer, playerAvailabilityLabel, playerContractLabel, playerRatingLabel, playerTradeValue, recapDecisionLines, rolloverSeason, rosterDepthWarnings, rosterForDisplay, scoutGrade, scoutingRevealLabel, seasonDrivers, simulateUntil, staffImpactPreview, suggestedCuts, suggestAction, tradeFairness, tradeImpactPreview, tradeIncomingName, tradeOutgoingLabel, tradeValueLabel, visiblePlayerOverall, yourRoster } from "@/lib/engine/season";
import type { Phase, Player, Pos, SeasonState, TradeOffer } from "@/lib/types";
import { freshProfile, migrateProfile } from "@/lib/storage";
import { FREE_TESTING_MODE, hasFullAccess } from "@/lib/access";
import { gmSubject, normalizeGmName, titledGmName } from "@/lib/gm-name";
import { capHealth, committedPayroll, marketAgeFactor, marketAsk, offerYears, salaryScale } from "@/lib/engine/cap";
import { effectiveOvr } from "@/lib/engine/ratings";
import { resultHeadlines } from "@/lib/engine/headlines";
import { makeRng } from "@/lib/engine/rng";
import { seasonShareText } from "@/lib/share";

function advanceTo(state: SeasonState, phase: Phase): SeasonState {
  let current = state;
  for (let guard = 0; guard < 300 && current.phase !== phase; guard += 1) {
    const action = suggestAction(current);
    if (!action) throw new Error(`No action while advancing from ${current.phase} to ${phase}`);
    current = applyAction(current, action);
  }
  expect(current.phase).toBe(phase);
  return current;
}

function finalManualPick() {
  let draft = advanceTo(createSeason({ teamId: "SEA", gmName: "Tight Draft Audit", seed: 3868239877, mode: "career" }), "draft");
  draft.capLimit += 40;
  while (draft.draftPicks.slice(draft.draftCursor + 1).some((pick) => pick.teamId === draft.teamId)) {
    const action = suggestAction(draft);
    if (!action) throw new Error("Draft fixture could not advance");
    draft = applyAction(draft, action);
  }
  if (draft.pendingDraftTrade) draft = applyAction(draft, { type: "draft-trade", accept: false });
  const pick = draft.draftPicks[draft.draftCursor];
  const taken = new Set(draft.draftPicks.map((entry) => entry.prospectId));
  const prospect = draft.prospects.find((entry) => entry.perceived > 0 && !taken.has(entry.id));
  if (!pick || !prospect) throw new Error("Final pick fixture missing");
  return { draft, pick, prospect };
}

function setRoom(state: SeasonState, room: number) {
  state.deadMoney = Math.round((state.capLimit - committedPayroll(yourRoster(state)) - room) * 10) / 10;
}

function campDepthRoster(): Player[] {
  const positions: Pos[] = ["QB", "QB", "RB", "RB", "WR", "WR", "WR", "TE", "OL", "OL", "OL", "DL", "DL", "EDGE", "EDGE", "LB", "LB", "CB", "CB", "CB", "S", "S", "K"];
  return positions.map((pos, index) => ({
    id: `camp-depth-${index}`, name: `Camp Depth ${index}`, pos, ovr: 70, age: 28, cap: 2, years: 1, potential: 70, real: false,
  }));
}

describe("audit regressions", () => {
  it("adds accessible sound defaults without changing legacy save progress", () => {
    const legacy = freshProfile("Sound Migration");
    legacy.settings = { experimentalNarrative: false, testerMode: true };
    legacy.daily.streak = 12;
    const migrated = migrateProfile(JSON.parse(JSON.stringify(legacy)));
    expect(migrated.settings.soundEnabled).toBe(true);
    expect(migrated.settings.soundVolume).toBe(0.45);
    expect(migrated.settings.testerMode).toBe(true);
    expect(migrated.daily.streak).toBe(12);

    const clamped = migrateProfile({
      ...freshProfile(),
      settings: { experimentalNarrative: false, soundEnabled: false, soundVolume: 3 },
    });
    expect(clamped.settings.soundEnabled).toBe(false);
    expect(clamped.settings.soundVolume).toBe(1);
  });

  it("opens public testing for anonymous and existing free saves without changing entitlement data", () => {
    const anonymous = freshProfile();
    expect(FREE_TESTING_MODE).toBe(true);
    expect(anonymous.pro).toBe(false);
    expect(hasFullAccess(anonymous)).toBe(true);

    const savedCareer = createCareer("Existing Save", "KC", 27);
    savedCareer.season.phase = "recap";
    savedCareer.season.grade = { letter: "B", score: 76, round: "divisional", champ: false, wins: 11, losses: 6, pf: 390, pa: 330, headline: "Kept the job", best: "Draft", worst: "Deadline" };
    const existing = migrateProfile(JSON.parse(JSON.stringify({ ...anonymous, active: "career", career: savedCareer })));

    expect(existing.pro).toBe(false);
    expect(hasFullAccess(existing)).toBe(true);
    if (!existing.career) throw new Error("Existing career save was lost");
    expect(existing.career.history).toHaveLength(1);
    expect(recordCompletedSeason(existing.career).history).toHaveLength(1);
    const yearTwo = advanceCareer(existing.career);
    expect(yearTwo.history).toHaveLength(1);
    expect(yearTwo.season.year).toBe(savedCareer.season.year + 1);
    expect(yearTwo.season.phase).toBe("intro");
  });

  it("lets an existing free career accept a fired-GM job in the next year", () => {
    const savedCareer = createCareer("Fired Save", "KC", 28);
    savedCareer.season.year = 2031;
    savedCareer.season.phase = "fired";
    savedCareer.season.grade = { letter: "F", score: 34, round: "missed", champ: false, wins: 3, losses: 14, pf: 220, pa: 430, headline: "Fired", best: "Draft", worst: "Record" };
    const existing = migrateProfile(JSON.parse(JSON.stringify({ ...freshProfile(), active: "career", career: savedCareer })));

    expect(hasFullAccess(existing)).toBe(true);
    if (!existing.career) throw new Error("Existing fired career save was lost");
    const offered = withJobOffers(existing.career);
    expect(offered.jobOffers).toHaveLength(3);
    const hired = takeJob(offered, offered.jobOffers[0].teamId);
    expect(hired.season.year).toBe(2032);
    expect(hired.season.phase).toBe("intro");
    expect(hired.fired).toBe(1);
    expect(hired.jobs).toBe(2);
  });

  it("round-trips and resumes from every reachable gameplay phase", () => {
    const seen = new Set<Phase>();
    let last = createSeason({ teamId: "KC", gmName: "Save Audit", seed: 1, mode: "career" });

    for (let seed = 1; seed <= 12 && !seen.has("playoffs"); seed += 1) {
      let state = createSeason({ teamId: "KC", gmName: "Save Audit", seed, mode: "career" });
      for (let guard = 0; guard < 300 && state.phase !== "recap" && state.phase !== "fired"; guard += 1) {
        seen.add(state.phase);
        state = JSON.parse(JSON.stringify(state)) as SeasonState;
        const action = suggestAction(state);
        if (!action) throw new Error(`No action in ${state.phase}`);
        state = applyAction(state, action);
      }
      seen.add(state.phase);
      last = state;
    }

    const fired = JSON.parse(JSON.stringify({ ...last, phase: "fired" })) as SeasonState;
    seen.add(fired.phase);

    expect([...seen].sort()).toEqual(
      (["camp", "cap", "draft", "fa", "fired", "intro", "playoffs", "recap", "regular", "staff", "trade"] satisfies Phase[]).sort(),
    );
  });

  it("records deterministic user player statistics without inventing legacy-game lines", () => {
    const first = simulateUntil(createSeason({ teamId: "KC", gmName: "Stats Audit", seed: 301 }), "recap");
    const replay = simulateUntil(createSeason({ teamId: "KC", gmName: "Stats Audit", seed: 301 }), "recap");
    expect(first.playerStats).toEqual(replay.playerStats);
    expect(Object.keys(first.playerStats ?? {}).length).toBeGreaterThan(0);
    const mahomes = first.teams.KC.roster.find((player) => player.name === "Patrick Mahomes");
    expect(mahomes && first.playerStats?.[mahomes.id]?.passYards).toBeGreaterThan(0);
    const userPoints = first.results.reduce((total, result) => total + (result.home === "KC" ? result.homeScore : result.away === "KC" ? result.awayScore : 0), 0);
    const statLines = Object.values(first.playerStats ?? {});
    expect(statLines.reduce((total, stats) => total + stats.points, 0)).toBe(userPoints);
    expect(statLines.reduce((total, stats) => total + stats.passYards, 0)).toBe(statLines.reduce((total, stats) => total + stats.receivingYards, 0));
    const gameBoxes = first.results.filter((result) => result.home === "KC" || result.away === "KC");
    expect(gameBoxes.length).toBeGreaterThanOrEqual(17);
    expect(gameBoxes.every((result) => result.playerLeaders?.version === 1 && result.playerLeaders.teamId === "KC")).toBe(true);
    for (const result of gameBoxes) {
      const box = result.playerLeaders!;
      const teamScore = result.home === "KC" ? result.homeScore : result.awayScore;
      expect(box.teamTotals.points).toBe(teamScore);
      expect(box.teamTotals.touchdowns * 7 + box.teamTotals.fieldGoals * 3 + box.teamTotals.otherPoints).toBe(teamScore);
      expect(box.teamTotals.passYards).toBe(box.passer?.yards ?? 0);
      expect(box.rusher?.yards ?? 0).toBeLessThanOrEqual(box.teamTotals.rushYards);
      expect(box.receiver?.yards ?? 0).toBeLessThanOrEqual(box.teamTotals.passYards);
      expect(box.defender?.tackles ?? 0).toBeLessThanOrEqual(box.teamTotals.tackles);
    }
    expect(replay.results).toEqual(first.results);

    const legacy = advanceTo(createSeason({ teamId: "KC", gmName: "Legacy Stats", seed: 302 }), "regular");
    delete legacy.playerStats;
    delete legacy.statsTrackingStartedWeek;
    legacy.results.push({ week: 0, round: "legacy", home: "KC", away: "BUF", homeScore: 20, awayScore: 17 });
    const resumed = simulateUntil(legacy, "recap");
    expect(resumed.results.find((result) => result.round === "legacy")?.playerLeaders).toBeUndefined();
    expect(resumed.results.filter((result) => result.round !== "legacy" && (result.home === "KC" || result.away === "KC")).every((result) => result.playerLeaders)).toBe(true);
    expect(resumed.statsTrackingStartedWeek).toBeGreaterThanOrEqual(1);
  });

  it("rejects repeated phase submissions without changing accepted state", () => {
    const intro = createSeason({ teamId: "KC", gmName: "Double Click", seed: 12 });
    const staff = applyAction(intro, { type: "intro", choice: "embrace" });
    const snapshot = JSON.stringify(staff);

    expect(() => applyAction(staff, { type: "intro", choice: "embrace" })).toThrow("No owner meeting");
    expect(JSON.stringify(staff)).toBe(snapshot);

    let camp = advanceTo(staff, "camp");
    const cuts = suggestedCuts(camp);
    camp = applyAction(camp, { type: "camp", cutIds: cuts });
    const regularSnapshot = JSON.stringify(camp);

    expect(() => applyAction(camp, { type: "camp", cutIds: cuts })).toThrow("Camp cuts are done");
    expect(JSON.stringify(camp)).toBe(regularSnapshot);
  });

  it("removes the outgoing player and moves the incoming player and pick exactly once", () => {
    let state = advanceTo(createSeason({ teamId: "KC", gmName: "Trade Audit", seed: 7 }), "trade");
    const offer = state.tradeOffers.find((candidate) => candidate.incoming && candidate.pickRound);
    expect(offer).toBeTruthy();
    if (!offer?.incoming || !offer.pickRound || !offer.pickYear) return;

    const outgoing = offer.wantId;
    const incoming = offer.incoming.id;
    const source = offer.fromTeamId;
    state = applyAction(state, { type: "trade", offerId: offer.id, accept: true });

    expect(yourRoster(state).some((player) => player.id === outgoing)).toBe(false);
    expect(state.teams[source].roster.filter((player) => player.id === outgoing)).toHaveLength(1);
    expect(yourRoster(state).filter((player) => player.id === incoming)).toHaveLength(1);
    expect(state.teams[source].roster.some((player) => player.id === incoming)).toBe(false);
    expect(state.extraPicks.filter((pick) => pick.round === offer.pickRound && pick.year === offer.pickYear)).toHaveLength(1);
    expect(() => applyAction(state, { type: "trade", offerId: offer.id, accept: true })).toThrow("That offer expired");
  });

  it("assigns every CPU draft choice to the team that made the pick", () => {
    const draft = advanceTo(createSeason({ teamId: "KC", gmName: "Draft Audit", seed: 18 }), "draft");
    draft.capLimit += 25;
    const state = advanceTo(draft, "camp");
    expect(state.campCutIds).toEqual([]);
    expect(yourRoster(state).length).toBeGreaterThan(26);
    for (const pick of state.draftPicks) {
      expect(pick.prospectId).toBeTruthy();
      expect(state.teams[pick.teamId].roster.filter((player) => player.id === `draft-${pick.prospectId}`)).toHaveLength(1);
    }
    const laterRounds = state.draftPicks.filter((pick) => pick.teamId === state.teamId && pick.round >= 4);
    expect(laterRounds.map((pick) => pick.round)).toEqual([4, 5, 6, 7]);
    expect(laterRounds.every((pick) => pick.note === "Staff auto-pick")).toBe(true);
  });

  it("requires acknowledgement of a specific over-cap draft pick before applying it", () => {
    const { draft, pick, prospect } = finalManualPick();
    setRoom(draft, 0);
    const { overage } = draftCapImpact(draft, pick.round, prospect.pos);
    const action = { type: "draft", prospectId: prospect.id } as const;
    const before = structuredClone(draft);

    expect(overage).toBeGreaterThan(0);
    expect(() => applyAction(draft, action)).toThrow("over the hard cap");
    expect(() => applyAction(draft, { ...action, capConfirmation: { overall: pick.overall - 1, overage } })).toThrow("Confirm this pick");
    expect(draft).toEqual(before);

    const camp = applyAction(draft, { ...action, capConfirmation: { overall: pick.overall, overage } });
    expect(camp.phase).toBe("camp");
    expect(yourRoster(camp).filter((player) => player.id === `draft-${prospect.id}`)).toHaveLength(1);
    expect(capSpace(camp)).toBe(-overage);
    expect(camp.draftPicks.filter((entry) => entry.round >= 4)).toHaveLength(0);
  });

  it("stops staff and acquired late picks when the next contract would cross zero room", () => {
    const { draft, pick, prospect } = finalManualPick();
    draft.extraPicks.push({ round: 4, year: draft.year, source: "Acquired pick fixture" });
    const rookieCharge = draftCapImpact(draft, pick.round, prospect.pos).capHit;
    const staffCharge = draftCapImpact(draft, 4, prospect.pos).capHit;

    setRoom(draft, rookieCharge + staffCharge);
    const camp = applyAction(draft, { type: "draft", prospectId: prospect.id });
    expect(camp.phase).toBe("camp");
    expect(capSpace(camp)).toBeCloseTo(0, 10);
    expect(camp.draftPicks.filter((entry) => entry.round >= 4).map((entry) => entry.round)).toEqual([4]);
    expect(camp.log.some((line) => line.includes("Staff stopped before round 5"))).toBe(true);

    setRoom(draft, rookieCharge + staffCharge - 0.1);
    const tighterCamp = applyAction(draft, { type: "draft", prospectId: prospect.id });
    expect(tighterCamp.draftPicks.filter((entry) => entry.round >= 4)).toHaveLength(0);
    expect(capSpace(tighterCamp)).toBeGreaterThan(0);
  });

  it("holds the draft for review when minimum-roster additions would independently exceed the cap", () => {
    const { draft } = finalManualPick();
    const team = draft.teams[draft.teamId];
    team.roster = team.roster.filter((player) => player.pos !== "QB").slice(0, 21);
    setRoom(draft, 0);
    const waiting = applyAction(draft, { type: "draft-pass" });
    const overage = draftFinishOverage(waiting);

    expect(waiting.phase).toBe("draft");
    expect(waiting.draftCursor).toBe(waiting.draftPicks.length);
    expect(overage).toBeGreaterThan(0);
    expect(() => applyAction(waiting, { type: "draft-finish", confirmedOverage: 0 })).toThrow("Review the updated cap projection");

    const camp = applyAction(waiting, { type: "draft-finish", confirmedOverage: overage });
    expect(camp.phase).toBe("camp");
    expect(capSpace(camp)).toBe(-overage);
    expect(yourRoster(camp).some((player) => player.pos === "QB")).toBe(true);
  });

  it("never offers a trade with an empty return", () => {
    const state = advanceTo(createSeason({ teamId: "KC", gmName: "Return Audit", seed: 222 }), "trade");
    expect(state.tradeOffers.length).toBeGreaterThan(0);
    expect(state.tradeOffers.every((offer) => Boolean(offer.incoming || offer.pickRound))).toBe(true);
  });

  it("protects a new signing from offseason calls and remembers contacted players into the next season", () => {
    let state = advanceTo(createSeason({ teamId: "NE", gmName: "Trade Contact Audit", seed: 10301 }), "fa");
    state.capMode = "payroll";
    state = applyAction(state, { type: "next-wave" });
    const signing = state.faBoard[0];
    if (!signing) throw new Error("Free-agent signing fixture missing");
    signing.ovr = 80;
    signing.pos = "WR";
    state = applyAction(state, { type: "sign", playerId: signing.id });
    state = applyAction(state, { type: "next-wave" });
    state = applyAction(state, { type: "next-wave" });
    expect(state.phase).toBe("trade");
    expect(state.tradeOffers.some((offer) => offer.wantId === signing.id)).toBe(false);

    const contacted = state.tradeOffers.find((offer) => yourRoster(state).some((player) => player.id === offer.wantId));
    if (!contacted) throw new Error("Trade-contact fixture missing");
    expect(state.flags[`trade-contact:${contacted.wantId}`]).toBe(state.year);
    const contactedNames = state.tradeOffers.map((offer) => offer.wantName);
    let deadlineProbe = advanceTo(state, "regular");
    deadlineProbe.activeDecision = null;
    deadlineProbe.week = 9;
    deadlineProbe = applyAction(deadlineProbe, { type: "play-week" });
    expect(deadlineProbe.week).toBe(10);
    expect(deadlineProbe.activeDecision?.id).toBe("deadline");
    expect(contactedNames.some((name) => deadlineProbe.activeDecision?.title.includes(name))).toBe(false);

    let nextSeasonProbe = JSON.parse(JSON.stringify(state)) as SeasonState;
    nextSeasonProbe.year += 1;
    nextSeasonProbe.phase = "fa";
    nextSeasonProbe.faWave = 3;
    nextSeasonProbe.faBoard = [];
    nextSeasonProbe.recentTradeTargets = [];
    nextSeasonProbe.recentTradeTeams = [];
    nextSeasonProbe = applyAction(nextSeasonProbe, { type: "next-wave" });
    expect(nextSeasonProbe.tradeOffers.some((offer) => offer.wantId === contacted.wantId)).toBe(false);
  });

  it("values age, position, contract control, and protects young franchise quarterbacks in trade calls", () => {
    const base = createSeason({ teamId: "NYG", gmName: "Trade Value Audit", seed: 225 });
    const winston = base.teams.NYG.roster.find((player) => player.name === "Jameis Winston");
    const maye = base.teams.NE.roster.find((player) => player.name === "Drake Maye");
    if (!winston || !maye) throw new Error("Quarterback trade fixtures missing");
    expect(playerTradeValue(maye)).toBeGreaterThan(playerTradeValue(winston) * 2);

    for (let seed = 1; seed <= 40; seed += 1) {
      const state = advanceTo(createSeason({ teamId: "NYG", gmName: "Trade Guard", seed }), "trade");
      for (const offer of state.tradeOffers) {
        const outgoing = state.teams.NYG.roster.find((player) => player.id === offer.wantId);
        if (!outgoing || !offer.incoming) continue;
        const protectedYoungQuarterback = offer.incoming.pos === "QB" && offer.incoming.age <= 27 && offer.incoming.ovr >= 82;
        if (protectedYoungQuarterback) {
          expect(outgoing.pos).toBe("QB");
          expect(outgoing.age).toBeLessThanOrEqual(27);
          expect(outgoing.ovr).toBeGreaterThanOrEqual(offer.incoming.ovr - 2);
        }
      }
    }
  }, 10_000);

  it("normalizes blank and already-titled GM names without duplicate labels", () => {
    expect(normalizeGmName("   ")).toBe("GM");
    expect(titledGmName("GM")).toBe("GM");
    expect(titledGmName("GM Morgan")).toBe("GM Morgan");
    expect(titledGmName("Morgan")).toBe("GM Morgan");
    expect(gmSubject(" ")).toBe("The GM");
    const migrated = migrateProfile({ ...freshProfile(), name: " ", season: createSeason({ teamId: "KC", gmName: " ", seed: 223 }) });
    expect(migrated.name).toBe("GM");
    expect(migrated.season?.gmName).toBe("GM");
  });

  it("explains weak quarterback and unused-cap season signals", () => {
    const state = createSeason({ teamId: "KC", gmName: "Driver Audit", seed: 224 });
    state.teams.KC.roster = state.teams.KC.roster.filter((player) => player.pos !== "QB");
    state.teams.KC.roster.push({ id: "audit-qb", name: "Camp QB", pos: "QB", ovr: 62, age: 25, cap: 1, years: 1, potential: 64, real: false });
    state.teams.KC.wins = 8;
    state.teams.KC.losses = 9;
    state.teams.KC.pf = 371;
    state.teams.KC.pa = 314;
    state.results = Array.from({ length: 17 }, (_, index) => ({ week: index + 1, home: "KC", away: "BUF", homeScore: index < 8 ? 27 : 10, awayScore: 24, played: true, round: "regular" as const }));
    const drivers = seasonDrivers(state);
    expect(drivers[0]).toContain("across an 8-9 record");
    expect(drivers.some((line) => line.includes("top remaining QB at 62"))).toBe(true);
    expect(drivers.some((line) => line.includes("Cap use:"))).toBe(true);
  });

  it("fires a GM when owner confidence reaches the visible threshold", () => {
    const state = createSeason({ teamId: "KC", gmName: "Hot Seat Audit", seed: 219 });
    state.phase = "regular";
    state.meters.owner = 21;
    state.activeDecision = {
      id: "hot-seat-test",
      kicker: "Owner",
      title: "Final warning",
      body: "Test decision.",
      options: [{ id: "fail", label: "Lose confidence", detail: "Test.", owner: -1, log: "Lost the owner.", swing: -1 }],
    };
    const fired = applyAction(state, { type: "decide", choiceId: "fail" });
    expect(fired.phase).toBe("fired");
    expect(fired.meters.owner).toBe(20);
  });

  it("restores a minimum viable roster and quarterback without duplicates", () => {
    const state = createSeason({ teamId: "KC", gmName: "Roster Audit", seed: 21, mode: "career" });
    state.teams.KC.roster = state.teams.KC.roster.filter((player) => player.pos !== "QB").slice(0, 9);
    const first = ensureMinimumRoster(state, "KC");
    const second = ensureMinimumRoster(state, "KC");
    expect(first.length).toBeGreaterThan(0);
    expect(second).toHaveLength(0);
    expect(state.teams.KC.roster).toHaveLength(22);
    expect(state.teams.KC.roster.some((player) => player.pos === "QB")).toBe(true);
    expect(new Set(state.teams.KC.roster.map((player) => player.id)).size).toBe(22);
  });

  it("suggests balanced cuts instead of keeping redundant specialists over receivers", () => {
    const state = createSeason({ teamId: "NYG", gmName: "Cut Balance", seed: 226 });
    const roster = state.teams.NYG.roster;
    roster.filter((player) => player.pos === "WR").forEach((player) => { player.ovr = 61; });
    roster.push(
      { id: "extra-k", name: "Second Kicker", pos: "K", ovr: 92, age: 25, cap: 1, years: 2, potential: 92, real: false },
      { id: "extra-te-a", name: "Extra Tight End A", pos: "TE", ovr: 90, age: 25, cap: 2, years: 2, potential: 90, real: false },
      { id: "extra-te-b", name: "Extra Tight End B", pos: "TE", ovr: 89, age: 25, cap: 2, years: 2, potential: 89, real: false },
    );
    while (roster.length < 32) roster.push({ id: `depth-wr-${roster.length}`, name: `Depth Receiver ${roster.length}`, pos: "WR", ovr: 60, age: 24, cap: 1, years: 2, potential: 64, real: false });
    const cuts = new Set(suggestedCuts(state));
    const kept = roster.filter((player) => !cuts.has(player.id));
    expect(kept).toHaveLength(26);
    expect(kept.filter((player) => player.pos === "K")).toHaveLength(1);
    expect(kept.filter((player) => player.pos === "WR").length).toBeGreaterThanOrEqual(3);
    expect(kept.some((player) => player.pos === "QB")).toBe(true);
  });

  it("gives a freshly re-signed player meaningful camp protection without breaking position minimums", () => {
    const state = createSeason({ teamId: "NYG", gmName: "New Deal Cut Audit", seed: 1226 });
    const roster = state.teams.NYG.roster;
    const protectedReceiver = roster.filter((player) => player.pos === "WR").sort((a, b) => a.ovr - b.ovr)[0];
    if (!protectedReceiver) throw new Error("Receiver fixture missing");
    protectedReceiver.ovr = 64;
    state.flags[`signed:${protectedReceiver.id}`] = state.year;
    while (roster.length < 33) roster.push({ id: `camp-depth-${roster.length}`, name: `Camp Depth ${roster.length}`, pos: roster.length % 2 ? "WR" : "TE", ovr: 66, age: 24, cap: 1, years: 2, potential: 68, real: false });
    const cuts = new Set(suggestedCuts(state));
    const kept = roster.filter((player) => !cuts.has(player.id));
    expect(cuts.has(protectedReceiver.id)).toBe(false);
    expect(kept.filter((player) => player.pos === "WR").length).toBeGreaterThanOrEqual(3);
    expect(kept.filter((player) => player.pos === "K")).toHaveLength(1);
  });

  it("protects early draft picks in suggested cuts while still preserving position depth", () => {
    let state = advanceTo(createSeason({ teamId: "SEA", gmName: "Draft Cut Audit", seed: 3868239877, mode: "career" }), "draft");
    for (let guard = 0; guard < 200 && state.phase === "draft"; guard += 1) {
      const action = suggestAction(state);
      if (!action) throw new Error("Draft fixture could not advance");
      state = applyAction(state, action);
    }
    expect(state.phase).toBe("camp");
    const earlyIds = state.draftPicks
      .filter((pick) => pick.teamId === state.teamId && pick.round <= 2 && pick.prospectId)
      .map((pick) => `draft-${pick.prospectId}`);
    expect(earlyIds.length).toBeGreaterThan(0);
    for (const id of earlyIds) {
      const rookie = yourRoster(state).find((player) => player.id === id);
      if (rookie) rookie.ovr = 61;
    }
    while (yourRoster(state).length < 36) {
      const index = yourRoster(state).length;
      yourRoster(state).push({ id: `veteran-cut-${index}`, name: `Veteran Depth ${index}`, pos: index % 2 ? "WR" : "TE", ovr: 64, age: 28, cap: 1, years: 1, potential: 64, real: false });
    }
    state.capLimit = committedPayroll(yourRoster(state)) + state.deadMoney + 100;

    const cuts = new Set(suggestedCuts(state));
    expect(earlyIds.filter((id) => cuts.has(id))).toEqual([]);
    const kept = yourRoster(state).filter((player) => !cuts.has(player.id));
    expect(rosterDepthWarnings(kept)).toEqual([]);
  });

  it("protects a nine-player draft class and a recent re-sign from expendable veterans at camp", () => {
    const state = createSeason({ teamId: "SEA", gmName: "Camp Protection Audit", seed: 3868239877, mode: "career" });
    state.phase = "camp";
    const roster = campDepthRoster();
    state.teams.SEA.roster = roster;
    const rookies = roster.slice(0, 9);
    rookies.forEach((player, index) => {
      const prospectId = `p-${state.year}-${index}-rookie`;
      player.id = `draft-${prospectId}`;
      player.ovr = 62;
      player.drafted = true;
      state.draftPicks.push({ round: Math.min(7, index + 1), slot: 1, overall: index + 1, teamId: state.teamId, prospectId });
    });
    const reSigned = roster[10];
    reSigned.ovr = 63;
    state.flags[`signed:${reSigned.id}`] = state.year;
    roster.push(...campDepthRoster().slice(0, 9).map((player, index) => ({ ...player, id: `vet-${index}`, ovr: 75, age: 32 })));

    const cuts = suggestedCuts(state);
    expect(cuts).toHaveLength(roster.length - 26);
    expect(cuts.filter((id) => [...rookies, reSigned].some((player) => player.id === id))).toEqual([]);
    expect(rosterDepthWarnings(roster, cuts)).toEqual([]);
    const regular = applyAction(state, { type: "camp", cutIds: cuts });
    for (const id of cuts) {
      const player = roster.find((candidate) => candidate.id === id)!;
      expect(regular.decisions.find((entry) => entry.title === "Camp")?.log).toContain(player.name);
    }
    expect(regular.deadMoney - state.deadMoney).toBeCloseTo(campCutDeadMoney(state, cuts));
  });

  it("uses the smallest sufficient net saving and stops with room zero and the roster floors intact", () => {
    const state = createSeason({ teamId: "SEA", gmName: "Cap Fit Cut Audit", seed: 3868239877 });
    state.phase = "camp";
    const roster = campDepthRoster().map((player) => ({ ...player, cap: 0.5 }));
    const receiver = roster.find((player) => player.pos === "WR")!;
    roster.push(
      { ...receiver, id: "net-1.4", cap: 2 },
      { ...receiver, id: "net-7", cap: 10 },
      { ...receiver, id: "net-14", cap: 20, ovr: 88 },
    );
    state.teams.SEA.roster = roster;
    setRoom(state, -1.4);

    const cuts = suggestedCuts(state);
    expect(cuts).toEqual(["net-1.4"]);
    expect(campCapSpaceAfterCuts(state, cuts)).toBeCloseTo(0, 10);
    expect(rosterDepthWarnings(roster, cuts)).toEqual([]);
  });

  it("requires the GM to select an unavoidable protected cut manually", () => {
    const state = createSeason({ teamId: "SEA", gmName: "Protected Cap Cut Audit", seed: 3868239877 });
    state.phase = "camp";
    const roster = campDepthRoster().slice(1).map((player) => ({ ...player, cap: 0.1 }));
    const quarterback = roster[0];
    quarterback.cap = 22;
    const protectedPlayer: Player = { ...roster[4], id: "protected-veteran", pos: "WR", ovr: 85, cap: 10 };
    roster.push(protectedPlayer);
    state.teams.SEA.roster = roster;
    state.flags[`signed:${protectedPlayer.id}`] = state.year;
    setRoom(state, -5);

    const cuts = suggestedCuts(state);
    const plan = campSuggestionPlan(state);
    expect(cuts).not.toContain(protectedPlayer.id);
    expect(cuts).not.toContain(quarterback.id);
    expect(campCapSpaceAfterCuts(state, cuts)).toBeLessThan(0);
    expect(plan).toMatchObject({ ready: false, capShortfall: 4.9, rosterExcess: 0 });
    expect(campCutProtections(state, protectedPlayer)).toEqual(["Signed this year", "80+ overall"]);
    expect(campCutDeadMoney(state, [protectedPlayer.id])).toBe(4.5);
    expect(campCapSpaceAfterCuts(state, [protectedPlayer.id])).toBe(0.5);
    const manual = applyAction(state, { type: "camp", cutIds: [protectedPlayer.id] });
    expect(manual.phase).toBe("regular");
    expect(yourRoster(manual).some((player) => player.id === protectedPlayer.id)).toBe(false);
  });

  it("reports an unsatisfiable roster without suggesting lone specialists or minimum-depth cuts", () => {
    const state = createSeason({ teamId: "SEA", gmName: "Camp Constraint Audit", seed: 3868239877 });
    state.phase = "camp";
    const roster = campDepthRoster();
    const kicker = roster.find((player) => player.pos === "K")!;
    const quarterback = roster.find((player) => player.pos === "QB")!;
    roster.push(
      { ...roster.find((player) => player.pos === "WR")!, id: "protected-signing", ovr: 65 },
      { ...roster.find((player) => player.pos === "CB")!, id: `draft-p-${state.year}-protected`, ovr: 65, drafted: true },
      { ...roster.find((player) => player.pos === "OL")!, id: "protected-starter", ovr: 82 },
      { ...roster.find((player) => player.pos === "RB")!, id: "protected-rb", ovr: 81 },
    );
    state.flags["signed:protected-signing"] = state.year;
    state.teams.SEA.roster = roster;
    setRoom(state, -30);

    const plan = campSuggestionPlan(state);
    expect(plan.ready).toBe(false);
    expect(plan.capShortfall).toBeGreaterThan(0);
    expect(plan.cutIds).not.toContain(kicker.id);
    expect(plan.cutIds).not.toContain(quarterback.id);
    expect(plan.cutIds).not.toContain("protected-signing");
    expect(plan.cutIds).not.toContain(`draft-p-${state.year}-protected`);
    expect(plan.cutIds).not.toContain("protected-starter");
    expect(plan.cutIds).not.toContain("protected-rb");
  });

  it("distinguishes the reported 33-player partial plan from a complete camp plan", () => {
    const state = createSeason({ teamId: "SEA", gmName: "Camp QA", seed: 3868239877 });
    state.phase = "camp";
    state.capMode = "hard";
    state.capLimit = 999;
    const veteran = (pos: Pos, id: string, cap: number, ovr: number): Player => ({
      id, name: id, pos, age: 27, ovr, cap, years: 2, potential: ovr, real: false,
    });
    const protectedCB = veteran("CB", "protected-cb", 5, 85);
    const roster = campDepthRoster().map((player) => ({ ...player, ovr: 80 })).concat(
      veteran("OL", "expensive-ol", 43.7, 78),
      ...(["QB", "RB", "WR", "EDGE", "LB"] as const).map((pos) => veteran(pos, `surplus-${pos}`, 2, 67)),
      veteran("WR", "protected-wr", 5, 85),
      veteran("TE", "protected-te", 5, 85),
      protectedCB,
      veteran("S", "protected-s", 5, 85),
    );
    state.teams.SEA.roster = roster;
    expect(roster).toHaveLength(33);
    const partial = campSuggestionPlan(state);
    expect(partial).toMatchObject({ ready: false, rosterExcess: 1, depthWarnings: [] });
    expect(partial.cutIds).toHaveLength(6);
    expect(partial.cutIds).toContain("expensive-ol");
    expect(campCutDeadMoney(state, partial.cutIds)).toBe(16.1);
    expect(() => applyAction(state, { type: "camp", cutIds: partial.cutIds })).toThrow(/between 22 and 26/);

    protectedCB.ovr = 70;
    const complete = campSuggestionPlan(state);
    expect(complete).toMatchObject({ ready: true, rosterExcess: 0, depthWarnings: [] });
    expect(complete.cutIds).toHaveLength(7);
    expect(yourRoster(applyAction(state, { type: "camp", cutIds: complete.cutIds }))).toHaveLength(26);
  });

  it("does not celebrate or blame a drafted player in the recap after that player was cut", () => {
    const state = createSeason({ teamId: "SEA", gmName: "Recap Roster Audit", seed: 1110, mode: "career" });
    state.draftPicks.push({ round: 2, slot: 2, overall: 34, teamId: "SEA", prospectId: "beau-delgado", prospectName: "Beau Delgado" });
    state.decisions = [
      { week: 0, title: "Owner", choice: "Stay patient", log: "Stayed patient with the plan.", swing: 1 },
      { week: 0, title: "Draft", choice: "Beau Delgado", log: "Round 2: Beau Delgado, CB. Scout grade 78; the full grade reveals at camp.", swing: -5 },
    ];

    expect(recapDecisionLines(state)).toEqual({
      best: "Stayed patient with the plan.",
      worst: "Stayed patient with the plan.",
    });
    yourRoster(state).push({ id: "draft-beau-delgado", name: "Beau Delgado", pos: "CB", ovr: 73, age: 22, cap: 2, years: 4, potential: 78, real: false, drafted: true });
    expect(recapDecisionLines(state).worst).toContain("Round 2: Beau Delgado");
  });

  it("labels an offseason trade in the recap and reports zero games before opening day", () => {
    const season = createSeason({ teamId: "SEA", gmName: "Recap Phase Audit", seed: 3868239877 });
    season.phase = "camp";
    expect(advancedLines(season).games).toBe(0);
    season.decisions = [
      { week: 1, title: "Trade", choice: "Moved Leo Frost", log: "Traded Leo Frost to Detroit.", swing: -4 },
      { week: 10, title: "Trade deadline", choice: "Moved Shane Brooks", log: "Traded Shane Brooks at the deadline.", swing: -1 },
    ];
    expect(recapDecisionLines(season)).toEqual({
      best: "Deadline, after Week 9. Traded Shane Brooks at the deadline.",
      worst: "Offseason trade. Traded Leo Frost to Detroit.",
    });
  });

  it("identifies the actual latest practice call separately from the lowest-rated call", () => {
    const state = createSeason({ teamId: "SEA", gmName: "Practice Recap Audit", seed: 11051, mode: "career" });
    state.decisions = [
      { week: 3, title: "Who gets the last full-speed period?", choice: "Secondary", log: "The secondary got the last full-speed period.", swing: -1 },
      { week: 11, title: "Who gets the last full-speed period?", choice: "Secondary", log: "The secondary got the last full-speed period.", swing: -1 },
      { week: 15, title: "Who gets the last full-speed period?", choice: "Offensive line", log: "The offensive line got the last full-speed period.", swing: 1 },
    ];

    expect(latestPracticeDecisionLine(state)).toBe("Week 15: The offensive line received that week's final full-speed period.");
    expect(recapDecisionLines(state).worst).toBe("The secondary got the last full-speed period.");
  });

  it("allows only one restructure per player per season", () => {
    const state = createSeason({ teamId: "KC", gmName: "Contract Audit", seed: 22 });
    state.phase = "cap";
    const player = state.teams.KC.roster.filter((candidate) => candidate.years > 0).sort((a, b) => b.cap - a.cap)[0];
    const once = applyAction(state, { type: "cap", choice: "restructure", playerId: player.id });
    const snapshot = JSON.stringify(once);
    expect(() => applyAction(once, { type: "cap", choice: "restructure", playerId: player.id })).toThrow("already restructured");
    expect(JSON.stringify(once)).toBe(snapshot);
    const next = rolloverSeason(once);
    expect(next.restructuredIds).toEqual([]);
  });

  it("explains that a restructure has no owner-approval bump", () => {
    let state = advanceTo(createSeason({ teamId: "KC", gmName: "Restructure Copy", seed: 1221 }), "cap");
    const player = yourRoster(state).filter((candidate) => candidate.years > 0).sort((a, b) => b.cap - a.cap)[0];
    if (!player) throw new Error("No active contract fixture");
    const before = state.meters.owner;
    state = applyAction(state, { type: "cap", choice: "restructure", playerId: player.id });
    expect(state.meters.owner).toBe(before);
    expect(state.headlines.find((headline) => headline.outlet === "analytics")?.text).toContain("no owner-approval bump");
    expect(state.headlines.find((headline) => headline.outlet === "national")?.text).toContain("does not erase salary");
  });

  it("keeps pushed restructure money when the restructured player is later cut", () => {
    let state = advanceTo(createSeason({ teamId: "PHI", gmName: "Restructure Cut Audit", seed: 1422569074 }), "cap");
    const player = yourRoster(state).filter((candidate) => candidate.years > 0).sort((a, b) => b.cap - a.cap)[0];
    if (!player) throw new Error("No active contract fixture");
    const originalCutDead = capCutDeadMoney(player);
    state = applyAction(state, { type: "cap", choice: "restructure", playerId: player.id });
    const restructured = yourRoster(state).find((candidate) => candidate.id === player.id);
    if (!restructured) throw new Error("Restructured player missing");
    const pushed = state.futureDead;
    const currentCutDead = capCutDeadMoney(restructured);
    expect(currentCutDead).toBeLessThan(originalCutDead);
    const currentDeadBeforeCut = state.deadMoney;
    state = applyAction(state, { type: "cap", choice: "cut", playerId: player.id });
    expect(state.futureDead).toBe(pushed);
    expect(state.deadMoney).toBe(Math.round((currentDeadBeforeCut + currentCutDead) * 10) / 10);
  });

  it("does not offer a kicker-based Week 1 plan when the roster has no kicker", () => {
    let state = advanceTo(createSeason({ teamId: "SEA", gmName: "Kicker Copy Audit", seed: 1101 }), "camp");
    state.teams.SEA.roster = yourRoster(state).filter((player) => player.pos !== "K");
    state = applyAction(state, { type: "camp", cutIds: suggestedCuts(state) });
    expect(state.activeDecision?.id).toBe("identity");
    const conservative = state.activeDecision?.options.find((option) => option.id === "conservative");
    expect(conservative?.label).toBe("Trust the defense and field position");
    expect(conservative?.detail).not.toMatch(/kicker/i);
  });

  it("shows the exact weekly owner-confidence change and its components", () => {
    let state = advanceTo(createSeason({ teamId: "PHI", gmName: "Weekly Owner Audit", seed: 1936146732 }), "regular");
    if (state.activeDecision) {
      state = applyAction(state, { type: "decide", choiceId: state.activeDecision.options[0]?.id ?? "" });
    }
    const before = { ...state.meters };
    state = applyAction(state, { type: "play-week" });
    const analytics = state.headlines.find((headline) => headline.outlet === "analytics")?.text ?? "";
    expect(analytics).toContain(`Owner ${before.owner} → ${state.meters.owner}`);
    expect(analytics).toContain(`Fans ${before.fans} → ${state.meters.fans}`);
    expect(analytics).toContain(`Locker ${before.locker} → ${state.meters.locker}`);
    expect(analytics).toMatch(/win|loss|quarterly unused-cap review|close result|decisive result/);
    expect(state.log.at(-1)).toContain(`Owner ${before.owner} → ${state.meters.owner}`);
    expect(state.log.at(-1)).toContain(`Fans ${before.fans} → ${state.meters.fans}`);
    expect(state.log.at(-1)).toContain(`Locker ${before.locker} → ${state.meters.locker}`);
  });

  it("explains requested meter gains that are reduced by the confidence ceiling", () => {
    let decision = createSeason({ teamId: "SEA", gmName: "Ceiling Audit", seed: 1027 });
    decision.meters.owner = 96;
    decision = applyAction(decision, { type: "intro", choice: "embrace" });
    expect(decision.headlines.find((headline) => headline.outlet === "analytics")?.text)
      .toContain("Owner confidence 96 → 96 (0 applied; +8 requested, capped at 96)");

    let cappedWeek: SeasonState | null = null;
    for (let seed = 1; seed <= 20 && !cappedWeek; seed += 1) {
      let state = advanceTo(createSeason({ teamId: "KC", gmName: "Weekly Ceiling Audit", seed }), "regular");
      if (state.activeDecision) state = applyAction(state, { type: "decide", choiceId: state.activeDecision.options[0].id });
      state.meters.owner = 96;
      state = applyAction(state, { type: "play-week" });
      const analytics = state.headlines.find((headline) => headline.outlet === "analytics")?.text ?? "";
      if (analytics.includes("win +1")) cappedWeek = state;
    }
    expect(cappedWeek).not.toBeNull();
    expect(cappedWeek?.headlines.find((headline) => headline.outlet === "analytics")?.text)
      .toContain("win +1; 0 applied; +1 requested, capped at 96");
    expect(cappedWeek?.log.at(-1)).toContain("0 applied; +1 requested, capped at 96");
  });

  it("asks for explicit acceptance after listening to contract-year trade calls", () => {
    let state = advanceTo(createSeason({ teamId: "DAL", gmName: "Listen Audit", seed: 1227 }), "regular");
    for (let guard = 0; guard < 40 && state.activeDecision?.id !== "extension"; guard += 1) {
      if (state.activeDecision) state = applyAction(state, { type: "decide", choiceId: state.activeDecision.options[0]?.id ?? "wait" });
      else state = applyAction(state, { type: "play-week" });
    }
    expect(state.activeDecision?.id).toBe("extension");
    expect(state.activeDecision?.options.find((choice) => choice.id === "wait")?.detail).toContain("Owner +1; fans −1; locker −2");
    const shopChoice = state.activeDecision?.options.find((choice) => choice.id === "shop");
    const playerId = shopChoice?.tag?.slice("shopstar:".length);
    if (!playerId) throw new Error("Contract-year trade fixture missing");
    const before = yourRoster(state).map((player) => player.id);
    state = applyAction(state, { type: "decide", choiceId: "shop" });
    expect(state.shop?.wantId).toBe(playerId);
    expect(yourRoster(state).map((player) => player.id)).toEqual(before);
    expect(() => applyAction(state, { type: "play-week" })).toThrow("Review the trade offer");
    const kept = applyAction(state, { type: "shop-resolve", accept: false });
    expect(kept.shop).toBeNull();
    expect(yourRoster(kept).map((player) => player.id)).toEqual(before);

    const accepted = applyAction(state, { type: "shop-resolve", accept: true });
    expect(yourRoster(accepted).some((player) => player.id === playerId)).toBe(false);
    expect(accepted.extraPicks.some((pick) => pick.year === state.year + 1 && pick.round === state.shop?.pickRound && pick.source?.includes("Trade with"))).toBe(true);
  });

  it("identifies the exact outgoing player when a legacy save has duplicate names", () => {
    const state = createSeason({ teamId: "SEA", gmName: "Duplicate Name Audit", seed: 1105, mode: "career" });
    const cb = { ...yourRoster(state)[0], id: "legacy-felix-cb", name: "Felix Brooks", pos: "CB" as const, ovr: 82, cap: 18.9 };
    const edge = { ...yourRoster(state)[1], id: "legacy-felix-edge", name: "Felix Brooks", pos: "EDGE" as const, ovr: 74, cap: 2.8 };
    state.teams.SEA.roster.push(cb, edge);
    const offer: TradeOffer = {
      id: "legacy-duplicate-offer",
      fromTeamId: "CLE",
      wantId: edge.id,
      wantName: edge.name,
      incoming: null,
      pickRound: 3,
      pickYear: 2035,
      blurb: "Legacy duplicate-name fixture.",
      fair: "fleece",
    };

    expect(tradeOutgoingLabel(state, offer)).toBe("EDGE Felix Brooks · 74 OVR · $2.8M");
  });

  it("moves the exact incoming player by id when two rosters contain the same display name", () => {
    const state = createSeason({ teamId: "SEA", gmName: "Incoming Identity Audit", seed: 1106, mode: "career" });
    state.phase = "trade";
    state.capMode = "payroll";
    const sent = yourRoster(state).find((player) => player.pos !== "K")!;
    const existing = { ...yourRoster(state).find((player) => player.id !== sent.id)!, id: "sea-grant-whitaker", name: "Grant Whitaker", pos: "EDGE" as const };
    const incoming = { ...state.teams.CLE.roster[0], id: "cle-grant-whitaker", name: "Grant Whitaker", pos: "EDGE" as const, cap: 10.6 };
    state.teams.SEA.roster.push(existing);
    state.teams.CLE.roster.push(incoming);
    const offer: TradeOffer = {
      id: "duplicate-incoming-offer",
      fromTeamId: "CLE",
      wantId: sent.id,
      wantName: sent.name,
      incoming: { ...incoming },
      pickRound: null,
      pickYear: null,
      blurb: "Duplicate incoming-name fixture.",
      fair: "fair",
    };
    state.tradeOffers = [offer];

    const accepted = applyAction(state, { type: "trade", offerId: offer.id, accept: true });
    expect(yourRoster(accepted).filter((player) => player.name === "Grant Whitaker").map((player) => player.id).sort())
      .toEqual([existing.id, incoming.id].sort());
    expect(accepted.teams.CLE.roster.some((player) => player.id === incoming.id)).toBe(false);
    expect(yourRoster(accepted).some((player) => player.id === sent.id)).toBe(false);
  });

  it("labels unsigned market players and separates scout, actual, and current ratings", () => {
    const state = createSeason({ teamId: "SEA", gmName: "Label Audit", seed: 11051, mode: "career" });
    const drafted = {
      ...yourRoster(state)[0],
      id: "draft-label-fixture",
      drafted: true,
      perceived: 91,
      ovr: 88,
      years: 0,
    };

    state.phase = "draft";
    expect(playerRatingLabel(state, drafted)).toBe("scout 91");
    state.phase = "camp";
    expect(playerRatingLabel(state, drafted)).toBe("actual 88 · scout 91");
    expect(scoutingRevealLabel(drafted)).toBe("Your scouts were 3 points high.");
    expect(scoutingRevealLabel({ ...drafted, perceived: 86 })).toBe("Your scouts were 2 points low.");
    expect(scoutingRevealLabel({ ...drafted, perceived: 88 })).toBe("Your scouts matched the actual grade.");
    state.phase = "regular";
    drafted.ovr = 86;
    expect(playerRatingLabel(state, drafted)).toBe("current 86 · draft scout 91");
    expect(playerContractLabel(state, drafted)).toBe("Expiring");
    state.phase = "fa";
    state.faWave = 2;
    expect(playerContractLabel(state, drafted)).toBe("Unsigned · on market until free agency closes");
  });

  it("explains offseason meter resets using the actual formulas", () => {
    const state = createSeason({ teamId: "SEA", gmName: "Rollover Audit", seed: 11052, mode: "career" });
    state.meters = { owner: 76, fans: 98, locker: 95 };
    const next = rolloverSeason(state);
    const analytics = next.headlines.find((headline) => headline.outlet === "analytics")?.text ?? "";

    expect(next.meters).toEqual({ owner: 73, fans: 90, locker: 90 });
    expect(analytics).toContain(`Modeled league limit moved from $${state.capLimit.toFixed(1)}M to $${next.capLimit.toFixed(1)}M for the new season`);
    expect(analytics).toContain("owner confidence moved from 76 to 73 (70% prior, 30% baseline 66)");
    expect(analytics).toContain("fans 98 → 90 (80% prior, 20% baseline 58)");
    expect(analytics).toContain("locker 95 → 90 (85% prior, 15% baseline 64)");
    expect(next.log.at(-1)).toContain("Offseason reset");
  });

  it("discloses when an extension replaces a larger current annual charge", () => {
    let state = advanceTo(createSeason({ teamId: "SEA", gmName: "Extension Audit", seed: 11053, mode: "career" }), "regular");
    const player = yourRoster(state).filter((candidate) => candidate.pos !== "K").sort((a, b) => b.ovr - a.ovr)[0];
    if (!player) throw new Error("Extension fixture missing");
    player.name = "Justin Jefferson";
    player.ovr = 99;
    player.years = 1;
    player.cap = 47;

    for (let guard = 0; guard < 30 && state.activeDecision?.id !== "extension"; guard += 1) {
      if (state.activeDecision) state = applyAction(state, { type: "decide", choiceId: state.activeDecision.options[0]?.id ?? "" });
      else state = applyAction(state, { type: "play-week" });
    }

    expect(state.activeDecision?.id).toBe("extension");
    const pay = state.activeDecision?.options.find((option) => option.id === "pay");
    expect(state.activeDecision?.body).toContain("replaces the current annual cap charge immediately");
    expect(pay?.detail).toContain("replace the current $47.0M annual charge");
    expect(pay?.detail).toMatch(/Current cap room (increases|decreases|is unchanged)/);
  });

  it("keeps acquired picks through their draft and logs late-round staff selections", () => {
    let state = advanceTo(createSeason({ teamId: "LV", gmName: "Pick Ownership Audit", seed: 1228 }), "trade");
    state.capLimit += 25;
    state.extraPicks.push(
      { year: state.year, round: 2, source: "Trade with TB" },
      { year: state.year, round: 4, source: "Trade with TB" },
    );
    state.tradeOffers = [];
    state = applyAction(state, { type: "trade-done" });
    expect(state.draftPicks.some((pick) => pick.round === 2 && pick.teamId === "LV" && pick.note?.includes("Trade with TB"))).toBe(true);
    state = advanceTo(state, "camp");
    expect(state.draftPicks.some((pick) => pick.round === 4 && pick.teamId === "LV" && pick.note?.includes(`Acquired for ${state.year} draft · Trade with TB`))).toBe(true);
    expect(state.extraPicks.some((pick) => pick.year === state.year)).toBe(false);
  });

  it("moves to the exact displayed draft slot and never offers a last-pick trade down", () => {
    let state = advanceTo(createSeason({ teamId: "NYJ", gmName: "Draft Slot Audit", seed: 1229 }), "draft");
    state.pendingDraftTrade = null;
    const pick = state.draftPicks[state.draftCursor];
    const target = state.draftPicks.find((candidate) => candidate.round === pick.round && candidate.overall > pick.overall && candidate.teamId !== state.teamId);
    if (!target) throw new Error("Later pick fixture missing");
    const targetOwner = target.teamId;
    state.pendingDraftTrade = { offer: "Exact slot", from: targetOwner, fromTeamId: targetOwner, slotsBack: target.overall - pick.overall, targetOverall: target.overall };
    const moved = applyAction(state, { type: "draft-trade", accept: true });
    expect(moved.draftPicks.find((candidate) => candidate.overall === target.overall)?.teamId).toBe("NYJ");
    expect(moved.decisions.at(-1)?.log).toContain(`pick ${pick.overall} to pick ${target.overall}`);

    state = advanceTo(createSeason({ teamId: "NYJ", gmName: "Last Pick Audit", seed: 1230 }), "draft");
    const lastRoundOne = state.draftPicks.filter((candidate) => candidate.round === 1).at(-1);
    if (!lastRoundOne) throw new Error("Last pick fixture missing");
    state.draftPicks.forEach((candidate) => { if (candidate.teamId === "NYJ") candidate.teamId = "BUF"; });
    lastRoundOne.teamId = "NYJ";
    state.draftCursor = state.draftPicks.indexOf(lastRoundOne);
    state.pendingDraftTrade = null;
    const taken = new Set(state.draftPicks.map((candidate) => candidate.prospectId).filter(Boolean));
    const available = state.prospects.find((prospect) => prospect.perceived > 0 && !taken.has(prospect.id));
    state = applyAction(state, { type: "draft", prospectId: available?.id ?? "missing" });
    expect(state.pendingDraftTrade).toBeNull();
  });

  it("indexes only new market and rookie contracts as the cap grows", () => {
    const old = { id: "old", name: "Existing Deal", pos: "WR" as const, ovr: 84, age: 27, cap: 12, years: 2, potential: 85, real: false };
    expect(marketAsk(old, salaryScale(322))).toBeLessThan(marketAsk(old, salaryScale(644)));
    const state = createSeason({ teamId: "KC", gmName: "Salary Index Audit", seed: 1231, mode: "career" });
    const existingCharge = state.teams.KC.roster[0]?.cap;
    let future = state;
    for (let index = 0; index < 8; index += 1) future = rolloverSeason(future);
    expect(future.capLimit).toBe(state.capLimit + 56);
    expect(state.teams.KC.roster[0]?.cap).toBe(existingCharge);
    expect(salaryScale(future.capLimit)).toBeGreaterThan(1);
  });

  it("caps new careers and grandfathers high legacy commitments without compounding their limit", () => {
    expect(nextCareerCap(518)).toBe(520);
    expect(nextCareerCap(520)).toBe(520);
    expect(nextCareerCap(1145.3, 1140)).toBe(1140);
    expect(nextCareerCap(1145.3, 1170)).toBe(1145.3);
    const state = createSeason({ teamId: "SEA", gmName: "Legacy commitments", seed: 3868239877, mode: "career" });
    state.capLimit = 1145.3;
    const roster = yourRoster(state);
    for (const player of roster) {
      player.cap = 1137 / roster.length;
      player.age = 26;
      player.years = 3;
    }
    const rolled = rolloverSeason(state);
    expect(rolled.capLimit).toBe(state.capLimit);
    expect(capSpace(rolled)).toBeCloseTo(8.3, 1);
    expect(yourRoster(rolled).find((player) => player.id === roster[0].id)?.cap).toBe(roster[0].cap);
  });

  it("automatically clears open camp selections at the loading boundary", () => {
    const state = createSeason({ teamId: "SEA", gmName: "Reload audit", seed: 3868239877, mode: "season" });
    state.phase = "camp";
    state.campCutIds = [yourRoster(state)[0].id];
    const reloaded = migrateProfile({ ...freshProfile(), season: state });
    expect(reloaded.season?.campCutIds).toEqual([]);
    expect(state.campCutIds).toHaveLength(1);
  });

  it("offers a quarterback in both outside-market waves even when all pool QBs were shown", () => {
    let state = advanceTo(createSeason({ teamId: "SEA", gmName: "Open market audit", seed: 3868239877 }), "fa");
    state = applyAction(state, { type: "next-wave" });
    expect(state.faBoard.some((player) => player.pos === "QB")).toBe(true);
    state.flags.faShown = state.faPool?.filter((player) => player.pos === "QB").map((player) => player.id).join(",") ?? "";
    state = applyAction(state, { type: "next-wave" });
    expect(state.faBoard.some((player) => player.pos === "QB")).toBe(true);
    expect(state.faBoard.length).toBeLessThanOrEqual(6);
  });

  it("discounts older new-market asks while protecting elite positional value", () => {
    const base = { id: "age-price", name: "Market Player", pos: "WR" as const, ovr: 86, age: 28, cap: 18, years: 0, potential: 86, real: false };
    const ageThirtyFive = { ...base, age: 35 };
    expect(marketAsk(ageThirtyFive)).toBeLessThan(marketAsk(base));
    expect(marketAgeFactor(ageThirtyFive)).toBeGreaterThanOrEqual(0.6);
    const eliteQuarterback = { ...base, pos: "QB" as const, ovr: 92, age: 36, cap: 40 };
    expect(marketAgeFactor(eliteQuarterback)).toBeGreaterThanOrEqual(0.78);
    expect(marketAsk(eliteQuarterback)).toBeGreaterThan(marketAsk(ageThirtyFive));
  });

  it("resets seasonal strategy boosts and applies position-aware veteran decline", () => {
    const state = createSeason({ teamId: "NYJ", gmName: "Dynasty Audit", seed: 1232, mode: "career" });
    state.teamMod = 18;
    const veteran = state.teams.NYJ.roster.find((player) => player.pos === "WR");
    if (!veteran) throw new Error("Veteran receiver fixture missing");
    veteran.age = 34;
    veteran.ovr = 98;
    veteran.years = 10;
    const next = rolloverSeason(state);
    expect(next.teamMod).toBe(0);
    expect(next.teams.NYJ.roster.find((player) => player.id === veteran.id)?.ovr).toBe(95);
  });

  it("uses the prior season record for next year's base draft order", () => {
    const state = createSeason({ teamId: "NYJ", gmName: "Draft Record Audit", seed: 1233, mode: "career" });
    state.teams.NYJ.wins = 4;
    state.teams.NYJ.losses = 13;
    state.teams.KC.wins = 15;
    state.teams.KC.losses = 2;
    let next = rolloverSeason(state);
    next.phase = "trade";
    next.tradeOffers = [];
    next = applyAction(next, { type: "trade-done" });
    const jets = next.draftPicks.find((pick) => pick.round === 1 && pick.teamId === "NYJ");
    const chiefs = next.draftPicks.find((pick) => pick.round === 1 && pick.teamId === "KC");
    expect(jets?.overall).toBeLessThan(chiefs?.overall ?? 0);
  });

  it("round-trips a legacy-shaped 20-year career without repricing existing contracts", () => {
    let career = createCareer("Long Save Audit", "NYJ", 8001);
    for (let year = 1; year <= 20; year += 1) {
      career = { ...career, season: simulateUntil(career.season, "recap") };
      expect(career.season.phase).toBe("recap");
      if (year < 20) career = advanceCareer(career);
    }
    const expectedYear = career.season.year;
    const expectedCap = career.season.capLimit;
    const expectedContract = career.season.teams.NYJ.roster.find((player) => player.years > 0);
    delete career.season.restructuredIds;
    delete career.season.faPool;
    const migrated = migrateProfile(JSON.parse(JSON.stringify({ ...freshProfile(), active: "career", career })));
    expect(migrated.career?.season.year).toBe(expectedYear);
    expect(migrated.career?.history).toHaveLength(20);
    expect(new Set(migrated.career?.history.map((row) => `${row.year}-${row.teamId}`))).toHaveLength(20);
    expect(migrated.career?.season.capLimit).toBe(expectedCap);
    expect(migrated.career?.season.teams.NYJ.roster.find((player) => player.id === expectedContract?.id)?.cap).toBe(expectedContract?.cap);
  }, 15_000);

  it("does not restructure an expired contract before the retention window", () => {
    const state = createSeason({ teamId: "KC", gmName: "Expired Contract Audit", seed: 220 });
    state.phase = "cap";
    const mahomes = state.teams.KC.roster.find((player) => player.name === "Patrick Mahomes");
    if (!mahomes) throw new Error("Patrick Mahomes fixture missing");
    mahomes.years = 0;
    const snapshot = JSON.stringify(state);
    expect(() => applyAction(state, { type: "cap", choice: "restructure", playerId: mahomes.id })).toThrow("Expired contracts");
    expect(JSON.stringify(state)).toBe(snapshot);
  });

  it("does not start the projected 2027 Kansas City roster with Mahomes expiring", () => {
    const state = createSeason({ teamId: "KC", gmName: "Roster Data Audit", seed: 221 });
    const mahomes = state.teams.KC.roster.find((player) => player.name === "Patrick Mahomes");
    expect(mahomes?.years).toBeGreaterThan(0);
  });

  it("uses a stable free-agent pool across waves", () => {
    let state = advanceTo(createSeason({ teamId: "KC", gmName: "FA Audit", seed: 23 }), "fa");
    expect(state.faPool?.length).toBeGreaterThanOrEqual(8);
    expect((state.faPool ?? []).every((player) => !player.origin || !state.teams[player.origin]?.roster.some((candidate) => candidate.id === player.id))).toBe(true);
    state.capMode = "payroll";
    if (state.faWave === 1) state = applyAction(state, { type: "next-wave" });
    expect(state.faBoard).toHaveLength(6);
    const firstOutsideWave = state.faBoard.map((player) => player.id);
    const first = state.faBoard[0];
    state = applyAction(state, { type: "sign", playerId: first.id });
    state = applyAction(state, { type: "next-wave" });
    expect(state.faBoard.every((player) => !firstOutsideWave.includes(player.id))).toBe(true);
  });

  it("puts an affordable modeled kicker on the market when the roster has none", () => {
    const initial = createSeason({ teamId: "SEA", gmName: "Specialist Market Audit", seed: 3868239877, mode: "career" });
    initial.teams.SEA.roster = initial.teams.SEA.roster.filter((player) => player.pos !== "K");
    let state = advanceTo(initial, "fa");
    state = applyAction(state, { type: "next-wave" });
    const kicker = state.faBoard.find((player) => player.pos === "K");
    expect(kicker).toBeDefined();
    expect(kicker?.real).toBe(false);
    expect(kicker?.cap).toBeLessThanOrEqual(capSpace(state));
  });

  it("opens and cancels free-agent talks without consuming the one submitted offer", () => {
    let state = advanceTo(createSeason({ teamId: "KC", gmName: "Negotiation Cancel Audit", seed: 10291 }), "fa");
    state = applyAction(state, { type: "next-wave" });
    const player = state.faBoard[0];
    if (!player) throw new Error("Outside free-agent fixture missing");
    const before = capSpace(state);
    state = applyAction(state, { type: "fa-negotiate", playerId: player.id });

    const reloaded = migrateProfile({ ...freshProfile(), active: "season", season: JSON.parse(JSON.stringify(state)) }).season;
    if (!reloaded) throw new Error("Negotiation save was lost");
    expect(reloaded.faNegotiation).toEqual({ playerId: player.id, status: "open" });
    state = applyAction(reloaded, { type: "fa-cancel-negotiation" });
    expect(state.faNegotiation).toBeNull();
    expect(state.faNegotiatedIds).toEqual([]);
    expect(state.faBoard.some((candidate) => candidate.id === player.id)).toBe(true);
    expect(capSpace(state)).toBe(before);

    state = applyAction(state, { type: "fa-negotiate", playerId: player.id });
    expect(state.faNegotiation?.playerId).toBe(player.id);
  });

  it("signs a guaranteed ask with exact annual cap accounting", () => {
    let state = advanceTo(createSeason({ teamId: "KC", gmName: "Negotiation Ask Audit", seed: 10292 }), "fa");
    state.capMode = "payroll";
    state = applyAction(state, { type: "next-wave" });
    const player = state.faBoard[0];
    if (!player) throw new Error("Outside free-agent fixture missing");
    player.age = 34;
    const before = capSpace(state);
    const ask = player.cap;
    const years = offerYears(player);

    state = applyAction(state, { type: "fa-negotiate", playerId: player.id });
    state = applyAction(state, { type: "fa-offer", playerId: player.id, strategy: "ask" });
    const signed = yourRoster(state).find((candidate) => candidate.id === player.id);
    expect(signed?.cap).toBe(ask);
    expect(signed?.years).toBe(years);
    expect(years).toBe(1);
    expect(state.headlines.find((headline) => headline.outlet === "beat")?.text).toContain("1 year on the sheet");
    expect(state.headlines.find((headline) => headline.outlet === "beat")?.text).not.toContain("1 years");
    expect(state.decisions.at(-1)?.log).toContain("over 1 year;");
    expect(capSpace(state)).toBeCloseTo(before - ask, 5);
    expect(state.faNegotiation).toBeNull();
    expect(state.faBoard.some((candidate) => candidate.id === player.id)).toBe(false);
    expect(() => applyAction(state, { type: "fa-offer", playerId: player.id, strategy: "security" })).toThrow("Open this player's negotiation");
  });

  it("persists one deterministic counter and applies its longer contract exactly once", () => {
    let state = advanceTo(createSeason({ teamId: "KC", gmName: "Negotiation Counter Audit", seed: 10293 }), "fa");
    state.capMode = "payroll";
    state = applyAction(state, { type: "next-wave" });
    const player = state.faBoard[0];
    if (!player) throw new Error("Outside free-agent fixture missing");
    player.ovr = 90;
    player.age = 25;
    player.pos = "QB";
    player.cap = 20;
    player.origin = "BUF";
    const before = capSpace(state);

    state = applyAction(state, { type: "fa-negotiate", playerId: player.id });
    state = applyAction(state, { type: "fa-offer", playerId: player.id, strategy: "security" });
    expect(state.faNegotiation?.status).toBe("counter");
    expect(state.faNegotiatedIds).toContain(player.id);
    const counter = state.faNegotiation?.counterAnnual;
    const years = state.faNegotiation?.counterYears;
    expect(counter).toBeGreaterThan(0);
    expect(years).toBe(offerYears(player) + 1);
    expect(() => applyAction(state, { type: "next-wave" })).toThrow("Finish or leave the open negotiation");

    const reloaded = migrateProfile({ ...freshProfile(), active: "season", season: JSON.parse(JSON.stringify(state)) }).season;
    if (!reloaded) throw new Error("Counteroffer save was lost");
    expect(() => applyAction(reloaded, { type: "fa-offer", playerId: player.id, strategy: "team" })).toThrow("Open this player's negotiation");
    const walkedAway = applyAction(reloaded, { type: "fa-counter", accept: false });
    expect(walkedAway.faNegotiation).toBeNull();
    expect(walkedAway.faBoard.some((candidate) => candidate.id === player.id)).toBe(true);
    expect(() => applyAction(walkedAway, { type: "fa-negotiate", playerId: player.id })).toThrow("ended talks");
    state = applyAction(reloaded, { type: "fa-counter", accept: true });
    const signed = yourRoster(state).find((candidate) => candidate.id === player.id);
    expect(signed?.cap).toBe(counter);
    expect(signed?.years).toBe(years);
    expect(capSpace(state)).toBeCloseTo(before - Number(counter), 5);
    expect(() => applyAction(state, { type: "fa-counter", accept: true })).toThrow("No counteroffer");
  });

  it("ends talks after a rejected lowball and blocks repeat offer switching", () => {
    let state = advanceTo(createSeason({ teamId: "KC", gmName: "Negotiation Lowball Audit", seed: 10294 }), "fa");
    state.capMode = "payroll";
    state = applyAction(state, { type: "next-wave" });
    const player = state.faBoard[0];
    if (!player) throw new Error("Outside free-agent fixture missing");
    player.ovr = 95;
    player.age = 25;
    player.pos = "QB";
    player.cap = 30;
    player.origin = "BUF";
    const before = capSpace(state);

    state = applyAction(state, { type: "fa-negotiate", playerId: player.id });
    state = applyAction(state, { type: "fa-offer", playerId: player.id, strategy: "team" });
    expect(state.faNegotiation).toBeNull();
    expect(state.faNegotiatedIds).toContain(player.id);
    expect(state.flags[`fa-negotiation:${player.id}`]).toContain("too far below");
    expect(capSpace(state)).toBe(before);
    expect(() => applyAction(state, { type: "fa-negotiate", playerId: player.id })).toThrow("ended talks");
    expect(() => applyAction(state, { type: "sign", playerId: player.id })).toThrow("ended talks");
  });

  it("recommends retaining affordable core players before opening the outside market", () => {
    let state = rolloverSeason(createSeason({ teamId: "SEA", gmName: "Retention Audit", seed: 1235, mode: "career" }));
    state = advanceTo(state, "fa");
    const action = suggestAction(state);
    expect(action?.type).toBe("sign");
    if (action?.type !== "sign") throw new Error("Expected a retention signing");
    const candidate = state.faBoard.find((player) => player.id === action.playerId);
    expect(candidate?.origin).toBe("SEA");
    expect(candidate?.cap).toBeLessThanOrEqual(capSpace(state) - 3);
  });

  it("places remaining quality free agents with CPU teams after the user market closes", () => {
    let state = advanceTo(createSeason({ teamId: "NYJ", gmName: "CPU Market Audit", seed: 1234, mode: "career" }), "fa");
    const qualityIds = new Set((state.faPool ?? []).filter((player) => player.ovr >= 70).map((player) => player.id));
    state = applyAction(state, { type: "next-wave" });
    state = applyAction(state, { type: "next-wave" });
    state = applyAction(state, { type: "next-wave" });
    const placements = Object.entries(state.teams)
      .filter(([teamId]) => teamId !== state.teamId)
      .flatMap(([, team]) => team.roster)
      .filter((player) => qualityIds.has(player.id));
    expect(placements.length).toBeGreaterThan(0);
    expect(new Set(placements.map((player) => player.id)).size).toBe(placements.length);
    expect(state.faPool).toEqual([]);
  });

  it("makes elite outside free agents scarce and charges a market premium", () => {
    let allThreeAvailable = 0;
    for (let seed = 1; seed <= 50; seed += 1) {
      let state = rolloverSeason(createSeason({ teamId: "NYG", gmName: "Scarcity Audit", seed, mode: "career" }));
      state = advanceTo(state, "fa");
      const eliteNames = new Set((state.faPool ?? []).filter((player) => ["Lamar Jackson", "Fred Warner", "Derrick Henry"].includes(player.name)).map((player) => player.name));
      if (eliteNames.size === 3) allThreeAvailable += 1;
      for (const player of state.faPool ?? []) {
        if (player.ovr >= 90) expect(player.cap).toBeGreaterThanOrEqual(marketAsk({ ...player, cap: 0.9 }) * 1.1);
      }
    }
    expect(allThreeAvailable).toBe(0);
  });

  it("keeps owner changes bounded and makes poor roster management a firing risk", () => {
    let state = advanceTo(createSeason({ teamId: "NYG", gmName: "Meter Audit", seed: 227 }), "regular");
    while (state.phase === "regular" && state.week < 9) {
      const action = suggestAction(state);
      if (!action) throw new Error("No regular-season action");
      state = applyAction(state, action);
    }
    expect(state.activeDecision?.id).toBe("owner-check");
    state.meters.owner = 80;
    const afterPatience = applyAction(state, { type: "decide", choiceId: "patience" });
    expect(afterPatience.meters.owner).toBeLessThanOrEqual(81);

    const bad = createSeason({ teamId: "NYG", gmName: "Hot Seat Season", seed: 228, mode: "career" });
    bad.phase = "regular";
    bad.activeDecision = null;
    bad.week = 17;
    bad.meters.owner = 22;
    bad.teams.NYG.roster = bad.teams.NYG.roster.filter((player) => player.pos !== "QB");
    bad.capLimit = payroll(bad.teams.NYG.roster) + bad.deadMoney + 30;
    bad.teamMod = -30;
    for (const [teamId, team] of Object.entries(bad.teams)) {
      if (teamId === "NYG") continue;
      team.lockOff = 99;
      team.lockDef = 99;
    }
    const finished = applyAction(bad, { type: "play-week" });
    expect(["fired", "playoffs", "recap"]).toContain(finished.phase);
    expect(finished.meters.owner).toBeLessThan(22);
  });

  it("does not penalize unused cap when there is no reliable in-season spend path", () => {
    const state = createSeason({ teamId: "SEA", gmName: "Owner Ledger Audit", seed: 1236, mode: "career" });
    state.capLimit = payroll(yourRoster(state)) + state.deadMoney + 100;
    state.week = 2;
    const ordinaryLoss = ownerGameChange(state, false, -7);
    expect(ordinaryLoss.delta).toBe(-3);
    expect(ordinaryLoss.reasons).not.toContain("quarterly unused-cap review −1");
    state.week = 4;
    const reviewLoss = ownerGameChange(state, false, -7);
    expect(reviewLoss.delta).toBe(-3);
    expect(reviewLoss.reasons).not.toContain("quarterly unused-cap review −1");
    const blowout = ownerGameChange(state, false, -17);
    expect(blowout.delta).toBe(-4);
    expect(blowout.reasons).toContain("blowout −1");
  });

  it("rotates trade targets, callers, and prose across consecutive seasons", () => {
    const first = advanceTo(createSeason({ teamId: "SEA", gmName: "Trade Variety Audit", seed: 1237, mode: "career" }), "trade");
    const firstTargets = new Set(first.tradeOffers.map((offer) => offer.wantId));
    const firstTeams = new Set(first.tradeOffers.map((offer) => offer.fromTeamId));
    first.phase = "recap";
    first.grade = { letter: "B", score: 78, round: "missed", champ: false, wins: 9, losses: 8, pf: 340, pa: 330, headline: "Audit", best: "Draft", worst: "Loss" };
    const second = advanceTo(rolloverSeason(first), "trade");
    expect(second.tradeOffers.every((offer) => !firstTargets.has(offer.wantId))).toBe(true);
    expect(second.tradeOffers.every((offer) => !firstTeams.has(offer.fromTeamId))).toBe(true);
    expect(new Set([...first.tradeOffers, ...second.tradeOffers].map((offer) => offer.blurb.replace(/[A-Z]{2,3}/g, "TEAM"))).size).toBeGreaterThan(3);
  });

  it("varies score lines across seeded seasons without breaking deterministic replay", () => {
    const seasons = Array.from({ length: 24 }, (_, index) => simulateUntil(createSeason({ teamId: "NYG", gmName: "Score Audit", seed: index + 400 }), "recap"));
    const distinctCounts = seasons.map((season) => {
      const scoreLines = season.results
        .filter((result) => result.round === "regular" && (result.home === "NYG" || result.away === "NYG"))
        .map((result) => `${result.homeScore}-${result.awayScore}`);
      return new Set(scoreLines).size;
    });
    expect(distinctCounts.reduce((sum, count) => sum + count, 0) / distinctCounts.length).toBeGreaterThan(10);
    const replayA = simulateUntil(createSeason({ teamId: "NYG", gmName: "Score Replay", seed: 499 }), "recap");
    const replayB = simulateUntil(createSeason({ teamId: "NYG", gmName: "Score Replay", seed: 499 }), "recap");
    expect(replayB.results).toEqual(replayA.results);
  }, 15_000);

  it("retires once, includes the completed year, and writes clean Super Bowl and A+ copy", () => {
    const career = createCareer("Retire Audit", "NYG", 229);
    career.season.phase = "recap";
    career.season.grade = { letter: "A+", score: 96, round: "superbowl", champ: false, wins: 17, losses: 0, pf: 500, pa: 210, headline: "Out in the Super Bowl.", best: "Draft", worst: "Final" };
    const retired = retireCareer(career);
    const repeated = retireCareer(retired);
    expect(retired.status).toBe("retired");
    expect(retired.history).toHaveLength(1);
    expect(retired.wikipedia).toContain("an A+");
    expect(retired.wikipedia).toContain("Super Bowl");
    expect(retired.wikipedia).not.toContain(".).");
    expect(repeated).toEqual(retired);
  });

  it("writes a year-aware owner brief and avoids owner/staff surname collisions", () => {
    for (let seed = 1; seed <= 50; seed += 1) {
      const career = createCareer("Brief Audit", "NYG", seed);
      const ownerSurname = career.season.owner.name.split(" ").at(-1);
      const staffSurnames = Object.values(career.season.market).flat().map((member) => member.name.split(" ").at(-1));
      expect(staffSurnames).not.toContain(ownerSurname);
    }
    const career = createCareer("Brief Audit", "NYG", 230);
    const firstBrief = career.season.owner.note;
    career.season.phase = "recap";
    career.season.grade = { letter: "B", score: 75, round: "divisional", champ: false, wins: 11, losses: 6, pf: 400, pa: 330, headline: "Divisional finish", best: "Draft", worst: "Cap" };
    const next = advanceCareer(career);
    expect(next.season.owner.note).not.toBe(firstBrief);
    expect(next.season.owner.note).toContain("2028");
    expect(next.season.owner.note).toContain("11-6");
  });

  it("offers expiring stars before the outside market and supports one franchise tag", () => {
    let state = createSeason({ teamId: "KC", gmName: "Retention Audit", seed: 230 });
    const star = state.teams.KC.roster.find((player) => player.name === "Patrick Mahomes");
    expect(star).toBeTruthy();
    if (!star) throw new Error("Patrick Mahomes is missing from the Kansas City roster fixture");
    star.years = 0;
    state = advanceTo(state, "fa");

    expect(state.faWave).toBe(1);
    expect(state.faBoard.some((player) => player.id === star.id)).toBe(true);
    state.capMode = "payroll";
    state = applyAction(state, { type: "tag", playerId: star.id });
    expect(state.teams.KC.roster.find((player) => player.id === star.id)?.years).toBe(1);
    expect(state.franchiseTagUsed).toBe(true);
    expect(() => applyAction(state, { type: "tag", playerId: state.faBoard[0]?.id ?? "missing" })).toThrow();
  });

  it("itemizes staff and free-agent meter changes and keeps outside-wave labels aligned", () => {
    let staff = applyAction(createSeason({ teamId: "DEN", gmName: "Meter Audit", seed: 1029 }), { type: "intro", choice: "embrace" });
    const role = ["hc", "oc", "dc"][staff.staffStep] as "hc" | "oc" | "dc";
    const hire = staff.market[role][0];
    const beforeHire = { ...staff.meters };
    const preview = staffImpactPreview(staff, hire);
    staff = applyAction(staff, { type: "hire", id: hire.id });
    expect(staff.meters.owner - beforeHire.owner).toBe(preview.owner.applied);
    expect(staff.meters.fans - beforeHire.fans).toBe(preview.fans.applied);
    expect(staff.meters.locker - beforeHire.locker).toBe(preview.locker.applied);
    const hireAnalytics = staff.headlines.find((headline) => headline.outlet === "analytics")?.text ?? "";
    expect(hireAnalytics).toContain(`Owner ${beforeHire.owner} → ${staff.meters.owner}`);
    expect(hireAnalytics).toContain(`Fans ${beforeHire.fans} → ${staff.meters.fans}`);
    expect(hireAnalytics).toContain(`Locker ${beforeHire.locker} → ${staff.meters.locker}`);
    expect(staff.log.at(-1)).toContain(`Owner ${beforeHire.owner} → ${staff.meters.owner}`);

    let market = advanceTo(createSeason({ teamId: "NE", gmName: "Market Audit", seed: 1029 }), "fa");
    market = applyAction(market, { type: "next-wave" });
    expect(market.headlines.find((headline) => headline.outlet === "analytics")?.text).toContain("Outside market · Wave 1 of 2");
    const freeAgent = market.faBoard[0];
    const beforeSigning = { ...market.meters };
    market.capMode = "payroll";
    market = applyAction(market, { type: "sign", playerId: freeAgent.id });
    const signingAnalytics = market.headlines.find((headline) => headline.outlet === "analytics")?.text ?? "";
    expect(signingAnalytics).toContain(`Owner ${beforeSigning.owner} → ${market.meters.owner}`);
    expect(signingAnalytics).toContain(`Fans ${beforeSigning.fans} → ${market.meters.fans}`);
    expect(signingAnalytics).toContain(`Locker ${beforeSigning.locker} → ${market.meters.locker}`);
    expect(market.log.at(-1)).toContain(`Fans ${beforeSigning.fans} → ${market.meters.fans}`);
  });

  it("keeps the scouting-director meter delta visible after the cap sheet opens", () => {
    let state = applyAction(createSeason({ teamId: "NE", gmName: "Scout Delta Audit", seed: 10302 }), { type: "intro", choice: "embrace" });
    while (state.phase === "staff" && state.staffStep < 3) {
      const role = ["hc", "oc", "dc", "scout"][state.staffStep] as "hc" | "oc" | "dc" | "scout";
      const candidate = state.market[role][0];
      state = applyAction(state, { type: "hire", id: candidate.id });
    }
    expect(state.phase).toBe("staff");
    const scout = state.market.scout[0];
    const before = { ...state.meters };
    state = applyAction(state, { type: "hire", id: scout.id });

    expect(state.phase).toBe("cap");
    const analytics = state.headlines.find((headline) => headline.outlet === "analytics")?.text ?? "";
    expect(analytics).toContain(`Owner ${before.owner} → ${state.meters.owner}`);
    expect(analytics).toContain(`Fans ${before.fans} → ${state.meters.fans}`);
    expect(analytics).toContain(`Locker ${before.locker} → ${state.meters.locker}`);
    expect(analytics).toContain("Cap room now");
    expect(state.decisions.at(-1)?.title).toBe("Hire SCOUT");
    expect(state.decisions.at(-1)?.log).toContain(`Owner ${before.owner} → ${state.meters.owner}`);
  });

  it("does not claim expiring players were retained when none reached the market", () => {
    let state = advanceTo(createSeason({ teamId: "KC", gmName: "Closing Copy Audit", seed: 1029 }), "cap");
    for (const player of yourRoster(state)) player.years = Math.max(1, player.years);
    state.capMode = "payroll";
    state = applyAction(state, { type: "cap", choice: "hold" });
    expect(state.faWave).toBe(2);
    expect(state.flags["retention-skip"]).toContain("No expiring contracts");
    state = applyAction(state, { type: "next-wave" });
    state = applyAction(state, { type: "next-wave" });
    expect(state.headlines.find((headline) => headline.outlet === "beat")?.text).toBe("None of your players hit free agency.");
  });

  it("excludes expired prior contracts from room and preserves that room when unsigned players walk", () => {
    let state = createSeason({ teamId: "NYJ", gmName: "Retention Cap Audit", seed: 1, mode: "career" });
    const roster = yourRoster(state);
    const expiredCharges = payroll(roster.filter((player) => player.years <= 0));
    expect(expiredCharges).toBeGreaterThan(70);
    expect(capSpace(state)).toBeCloseTo(state.capLimit - committedPayroll(roster) - state.deadMoney, 5);
    expect(capSpace(state)).toBeGreaterThan(60);
    const expired = roster.find((player) => player.name === "Garrett Wilson");
    if (!expired) throw new Error("Garrett Wilson fixture missing");
    state.phase = "cap";
    expect(() => applyAction(state, { type: "cap", choice: "cut", playerId: expired.id })).toThrow("no active contract");

    state = applyAction(state, { type: "cap", choice: "hold" });
    expect(state.futureDead).toBe(0);
    const offer = state.faBoard.find((player) => player.name === "Garrett Wilson");
    if (!offer) throw new Error("Garrett Wilson retention offer missing");
    expect(offer.cap).toBe(Math.round(marketAsk(expired, salaryScale(state.capLimit)) * 0.95 * 10) / 10);
    expect(offer.cap).toBeLessThanOrEqual(capSpace(state));
    state = applyAction(state, { type: "sign", playerId: offer.id });
    expect(yourRoster(state).find((player) => player.id === offer.id)?.years).toBeGreaterThan(0);
    const afterSigning = capSpace(state);
    state = applyAction(state, { type: "next-wave" });
    state = applyAction(state, { type: "next-wave" });
    state = applyAction(state, { type: "next-wave" });
    expect(capSpace(state)).toBe(afterSigning);
  });

  it("surfaces an affordable outside free agent when one exists", () => {
    let state = advanceTo(createSeason({ teamId: "KC", gmName: "Budget Audit", seed: 231 }), "fa");
    state.capMode = "hard";
    state.capLimit = payroll(yourRoster(state)) + state.deadMoney + 4;
    state = applyAction(state, { type: "next-wave" });
    const affordablePool = state.faPool?.some((player) => player.cap <= 4.05);
    if (affordablePool) expect(state.faBoard.some((player) => player.cap <= capSpace(state) + 0.05)).toBe(true);
  });

  it("consumes current picks, prunes stale picks, and retains only future picks", () => {
    let state = advanceTo(createSeason({ teamId: "KC", gmName: "Pick Audit", seed: 24 }), "trade");
    state.extraPicks = [
      { round: 1, year: state.year - 1 },
      { round: 2, year: state.year, source: "Draft-day trade with BUF" },
      { round: 3, year: state.year + 1 },
    ];
    state = applyAction(state, { type: "trade-done" });
    expect(state.draftPicks.some((pick) => pick.note === `Acquired for ${state.year} draft · Draft-day trade with BUF` && pick.round === 2)).toBe(true);
    expect(state.extraPicks).toEqual([{ round: 3, year: state.year + 1 }]);
  });

  it("preserves league state and advances the year when changing jobs", () => {
    const career = createCareer("Job Audit", "KC", 25);
    career.season.year = 2036;
    career.season.phase = "fired";
    career.season.grade = { letter: "F", score: 35, round: "missed", champ: false, wins: 3, losses: 14, pf: 200, pa: 400, headline: "Fired", best: "None", worst: "Record" };
    const markerId = career.season.teams.BUF.roster[0].id;
    const priorOwner = career.season.owner.name;
    const hired = takeJob(career, "BUF");
    expect(hired.season.year).toBe(2037);
    expect(hired.season.teamId).toBe("BUF");
    expect(hired.season.teams.BUF.roster.some((player) => player.id === markerId)).toBe(true);
    expect(hired.season.staffStep).toBe(0);
    expect(hired.season.phase).toBe("intro");
    expect(hired.season.owner.name).not.toBe(priorOwner);
    expect(hired.season.owner.note).toContain("2037");
    expect(hired.season.headlines.find((headline) => headline.outlet === "beat")?.outletName).toBe("Buffalo Ledger");
    expect(hired.season.headlines.find((headline) => headline.outlet === "analytics")?.text).toContain("Owner confidence starts at 58");
    expect(hired.season.log.join(" ")).toContain("Old-team liabilities stayed with KC");
  });

  it("keeps trade grades consistent and shows unique names across a draft class", () => {
    expect(tradeValueLabel("bargain")).toBe("Good value for you");
    expect(tradeValueLabel("fair")).toBe("Fair value for you");
    expect(tradeValueLabel("fleece")).toBe("Poor value for you");
    expect(tradeFairness(92, 100)).toBe("bargain");
    expect(tradeFairness(55, 100)).toBe("fair");
    expect(tradeFairness(54, 100)).toBe("fleece");

    const draft = advanceTo(createSeason({ teamId: "DAL", gmName: "Draft Name Audit", seed: 2601, mode: "career" }), "draft");
    const names = draft.prospects.map((prospect) => prospect.name);
    expect(new Set(names).size).toBe(names.length);

    let collision = advanceTo(createSeason({ teamId: "DAL", gmName: "League Name Audit", seed: 2602, mode: "career" }), "trade");
    const reference = applyAction(JSON.parse(JSON.stringify(collision)) as SeasonState, { type: "trade-done" });
    const occupiedName = reference.prospects[0].name;
    const opponent = Object.values(collision.teams).find((team) => team.id !== collision.teamId && team.roster.length > 0);
    if (!opponent) throw new Error("Opponent roster fixture missing");
    opponent.roster[0].name = occupiedName;
    collision = applyAction(collision, { type: "trade-done" });
    expect(collision.prospects.some((prospect) => prospect.name === occupiedName)).toBe(false);

    let priorMarket = advanceTo(createSeason({ teamId: "DAL", gmName: "Market Name Audit", seed: 2603, mode: "career" }), "trade");
    const marketReference = applyAction(JSON.parse(JSON.stringify(priorMarket)) as SeasonState, { type: "trade-done" });
    const marketName = marketReference.prospects[0].name;
    priorMarket.flags.faMarketNames = marketName;
    priorMarket = applyAction(priorMarket, { type: "trade-done" });
    expect(priorMarket.prospects.some((prospect) => prospect.name === marketName)).toBe(false);
  });

  it("uses team city names instead of internal abbreviations in trade-call prose", () => {
    let state = advanceTo(createSeason({ teamId: "DET", gmName: "Trade Prose Audit", seed: 10311 }), "trade");
    const offer = state.tradeOffers[0];
    if (!offer) throw new Error("Trade-call fixture missing");
    offer.fromTeamId = "NO";
    state = applyAction(state, { type: "trade", offerId: offer.id, accept: false });
    expect(state.decisions.at(-1)?.log).toContain("New Orleans call");
    expect(state.decisions.at(-1)?.log).not.toContain("the NO call");
  });

  it("replaces an accepted-trade headline after the next call is declined", () => {
    let state = advanceTo(createSeason({ teamId: "SEA", gmName: "Trade Headline Audit", seed: 11016 }), "trade");
    expect(state.tradeOffers.length).toBeGreaterThanOrEqual(2);
    const accepted = state.tradeOffers[0];
    const ownerBefore = state.meters.owner;
    state = applyAction(state, { type: "trade", offerId: accepted.id, accept: true });
    const acceptedAnalytics = state.headlines.find((headline) => headline.outlet === "analytics")?.text ?? "";
    expect(acceptedAnalytics).toContain(`Owner ${ownerBefore} → ${state.meters.owner}`);
    const declined = state.tradeOffers[0];
    state = applyAction(state, { type: "trade", offerId: declined.id, accept: false });
    const declinedAnalytics = state.headlines.find((headline) => headline.outlet === "analytics")?.text ?? "";
    expect(declinedAnalytics).toContain("Declined");
    expect(declinedAnalytics).toContain(`Owner ${state.meters.owner} → ${state.meters.owner} (0)`);
    expect(state.headlines.some((headline) => headline.text.includes(accepted.wantName))).toBe(false);
  });

  it("records the exact owner year-end review and labels a Super Bowl loss as runner-up", () => {
    let recap: SeasonState | null = null;
    for (let seed = 1; seed <= 60 && !recap; seed += 1) {
      const completed = simulateUntil(createSeason({ teamId: "DAL", gmName: "Recap Delta Audit", seed, mode: "career" }), "recap");
      if (completed.phase === "recap") recap = completed;
    }
    expect(recap).not.toBeNull();
    expect(String(recap?.flags["owner-year-end-review"])).toMatch(/Owner year-end review \d+ → \d+:/);
    expect(recap?.headlines.find((headline) => headline.outlet === "analytics")?.text).toContain("Owner year-end review");

    if (!recap?.grade) throw new Error("Recap fixture missing grade");
    recap.grade = { ...recap.grade, champ: false, round: "superbowl" };
    expect(seasonShareText(recap)).toContain("RUNNER-UP");
    expect(seasonShareText(recap)).not.toContain("SUPERBOWL");

    recap.grade.round = "wildcard";
    const share = seasonShareText(recap);
    expect(share.split("\n")[2]).toContain("WILD CARD");
    expect(share.split("\n").at(-1)).toContain("|WILDCARD|");
  });

  it("itemizes the championship meter bonus before the separate year-end review", () => {
    const state = createSeason({ teamId: "LAR", gmName: "Championship Meter Audit", seed: 1931538838, mode: "historical", historicalId: "1999-rams" });
    state.meters = { owner: 82, fans: 91, locker: 80 };

    expect(applyChampionshipMeterBonus(state)).toBe(
      "Championship clinch bonus: Owner 82 → 92 (+10); Fans 91 → 99 (+8); Locker 80 → 84 (+4).",
    );
    expect(state.flags["championship-meter-change"]).toBe(state.log.at(-1));
  });

  it("explains the fiscal-brief owner change when the cap sheet advances to free agency", () => {
    const state = createSeason({ teamId: "LAR", gmName: "Cap Review Audit", seed: 1931538838, mode: "historical", historicalId: "1999-rams" });
    state.phase = "cap";
    state.owner.priority = "fiscal";
    state.meters.owner = 73;

    const freeAgency = applyAction(state, { type: "cap", choice: "hold" });
    expect(freeAgency.meters.owner).toBe(75);
    expect(freeAgency.flags["last-cap-meter-change"]).toContain("Cap discipline brief");
    expect(freeAgency.flags["last-cap-meter-change"]).toContain("Owner 73 → 75 (+2)");
    expect(freeAgency.headlines.find((headline) => headline.outlet === "analytics")?.text).toContain("Owner 73 → 75 (+2)");
  });

  it("scales historical-market asks to the scenario cap without changing the modern baseline", () => {
    const historical = createSeason({ teamId: "LAR", gmName: "Historical Ask Audit", seed: 1931538838, mode: "historical", historicalId: "1999-rams" });
    const toddLyght = yourRoster(historical).find((player) => player.name === "Todd Lyght");
    if (!toddLyght) throw new Error("Todd Lyght fixture missing");

    expect(salaryScale(historical.capLimit)).toBeCloseTo(57.3 / 322, 5);
    expect(marketAsk(toddLyght, salaryScale(historical.capLimit))).toBeLessThan(4);
    expect(salaryScale(322)).toBe(1);
  });

  it("keeps restructure liabilities with the old team after a fired GM changes jobs", () => {
    const career = createCareer("Cap Ownership Audit", "CAR", 2501);
    career.season.phase = "fired";
    career.season.futureDead = 8.3;
    career.season.teamCapLiabilities = {
      ...(career.season.teamCapLiabilities ?? {}),
      CAR: { deadMoney: career.season.deadMoney, futureDead: 8.3 },
    };
    career.season.grade = { letter: "F", score: 30, round: "missed", champ: false, wins: 3, losses: 14, pf: 210, pa: 420, headline: "Fired", best: "Draft", worst: "Record" };

    const hired = takeJob(career, "LV");
    expect(hired.season.teamId).toBe("LV");
    expect(hired.season.deadMoney).toBe(0);
    expect(hired.season.futureDead).toBe(0);
    expect(hired.season.teamCapLiabilities?.CAR).toEqual({ deadMoney: 8.3, futureDead: 0 });
    expect(hired.season.teamCapLiabilities?.LV).toEqual({ deadMoney: 0, futureDead: 0 });

    const reloaded = migrateProfile({ ...freshProfile(), active: "career", career: JSON.parse(JSON.stringify(hired)) });
    expect(reloaded.career?.season.deadMoney).toBe(0);
    expect(reloaded.career?.season.teamCapLiabilities?.CAR).toEqual({ deadMoney: 8.3, futureDead: 0 });
  });

  it("migrates legacy cap liabilities without assigning the old team's debt to a new job", () => {
    const career = createCareer("Legacy Cap Audit", "TB", 2502);
    career.season.phase = "fired";
    career.season.deadMoney = 4.2;
    career.season.futureDead = 18.7;
    delete career.season.teamCapLiabilities;
    career.season.grade = { letter: "F", score: 28, round: "missed", champ: false, wins: 2, losses: 15, pf: 190, pa: 440, headline: "Fired", best: "Draft", worst: "Record" };
    const migrated = migrateProfile({ ...freshProfile(), active: "career", career });
    if (!migrated.career) throw new Error("Legacy career was lost");

    const hired = takeJob(migrated.career, "CLE");
    expect(hired.season.deadMoney).toBe(0);
    expect(hired.season.teamCapLiabilities?.TB).toEqual({ deadMoney: 18.7, futureDead: 0 });
    expect(hired.season.teamCapLiabilities?.CLE).toEqual({ deadMoney: 0, futureDead: 0 });
  });

  it("charges transparent dead money for active contracts released at camp", () => {
    const state = createSeason({ teamId: "KC", gmName: "Camp Cap Audit", seed: 2503, mode: "career" });
    state.phase = "camp";
    while (yourRoster(state).length < 27) {
      const index = yourRoster(state).length;
      state.teams.KC.roster.push({ id: `camp-replacement-${index}`, name: `Camp Replacement ${index}`, pos: index % 2 ? "WR" : "LB", ovr: 60, age: 24, cap: 0.9, years: 1, potential: 62, real: false, origin: "replacement" });
    }
    const veteran = yourRoster(state).filter((player) => player.pos !== "QB" && player.cap > 1).sort((a, b) => b.cap - a.cap)[0];
    if (!veteran) throw new Error("Camp contract fixture missing");
    const cutIds = [veteran.id, ...yourRoster(state)
      .filter((player) => player.id !== veteran.id && player.pos !== "QB")
      .slice(0, Math.max(0, yourRoster(state).length - 27))
      .map((player) => player.id)];
    const before = state.deadMoney;
    const expected = campCutDeadMoney(state, cutIds);
    expect(expected).toBeGreaterThan(0);

    const regular = applyAction(state, { type: "camp", cutIds });
    expect(regular.deadMoney).toBe(Math.round((before + expected) * 10) / 10);
    expect(regular.teamCapLiabilities?.KC?.deadMoney).toBe(regular.deadMoney);
    expect(regular.decisions[0]?.log).toContain(`$${expected.toFixed(1)}M`);
  });

  it("previews the exact dead-money charge for an offseason cut", () => {
    let state = createSeason({ teamId: "DET", gmName: "Cap Cut Preview", seed: 1031, mode: "season" });
    state = applyAction(state, { type: "intro", choice: "embrace" });
    while (state.phase === "staff") {
      const role = ["hc", "oc", "dc", "scout"][state.staffStep] as "hc" | "oc" | "dc" | "scout";
      state = applyAction(state, { type: "hire", id: state.market[role][0].id });
    }
    const player = yourRoster(state).filter((candidate) => candidate.years > 0).sort((a, b) => b.cap - a.cap)[0];
    if (!player) throw new Error("Cap-cut fixture missing");
    const expected = capCutDeadMoney(player);
    const before = state.deadMoney;
    state = applyAction(state, { type: "cap", choice: "cut", playerId: player.id });
    expect(state.deadMoney).toBe(Math.round((before + expected) * 10) / 10);
    expect(state.decisions.at(-1)?.log).toContain(`$${expected.toFixed(1)}M`);
  });

  it("migrates an older deadlocked camp save without losing the original", () => {
    const season = createSeason({ teamId: "KC", gmName: "Migration Audit", seed: 26, mode: "career" });
    season.phase = "camp";
    season.teams.KC.roster = season.teams.KC.roster.filter((player) => player.pos !== "QB").slice(0, 9);
    delete season.restructuredIds;
    delete season.faPool;
    const profile = { ...freshProfile(), active: "season" as const, season };
    const migrated = migrateProfile(profile);
    if (!migrated.season) throw new Error("Migration removed the active season");

    expect(profile.season?.teams.KC.roster).toHaveLength(9);
    expect(migrated.season.restructuredIds).toEqual([]);
    expect(migrated.season.faPool).toEqual([]);
    expect(migrated.season.faNegotiation).toBeNull();
    expect(migrated.season.faNegotiatedIds).toEqual([]);
    expect(migrated.season.teams.KC.roster).toHaveLength(22);
    expect(migrated.season.teams.KC.roster.some((player) => player.pos === "QB")).toBe(true);
    expect(migrated.season.campCutIds).toEqual(suggestedCuts(migrated.season));
  });

  it("keeps a play-through injury active at reduced effectiveness until the game resolves", () => {
    let state = advanceTo(createSeason({ teamId: "CHI", gmName: "Injury Audit", seed: 502, mode: "career" }), "regular");
    while (state.week < 4) {
      if (state.activeDecision) state = applyAction(state, { type: "decide", choiceId: state.activeDecision.options[0]?.id ?? "balanced" });
      else state = applyAction(state, { type: "play-week" });
    }
    expect(state.activeDecision?.id).toBe("injury");
    const play = state.activeDecision?.options.find((option) => option.id === "play");
    const sit = state.activeDecision?.options.find((option) => option.id === "sit");
    expect(play?.detail).toContain("reinjury risk");
    expect({ owner: play?.owner, fans: play?.fans, locker: play?.locker }).toEqual({ owner: 1, fans: 2, locker: -1 });
    expect(sit?.detail).toContain("prioritize health");
    expect({ owner: sit?.owner, fans: sit?.fans, locker: sit?.locker }).toEqual({ owner: 0, fans: -2, locker: 1 });
    const playerId = play?.tag?.slice("playhurt:".length);
    if (!playerId) throw new Error("Play-through injury fixture missing");
    state = applyAction(state, { type: "decide", choiceId: "play" });
    const limited = yourRoster(state).find((player) => player.id === playerId);
    expect(limited?.injured).not.toBe(true);
    expect(limited?.limited).toBe(true);
    expect(limited && effectiveOvr(limited)).toBeLessThan(limited?.ovr ?? 0);

    state = JSON.parse(JSON.stringify(state)) as SeasonState;
    state = applyAction(state, { type: "play-week" });
    const resolved = yourRoster(state).find((player) => player.id === playerId);
    expect(resolved?.limited).toBe(false);
    expect(state.log.some((line) => line.includes("reduced effectiveness"))).toBe(true);
  });

  it("labels season-long injuries honestly and warns when camp lacks position depth", () => {
    const state = createSeason({ teamId: "NE", gmName: "Availability Audit", seed: 10303, mode: "season" });
    const brown = yourRoster(state).find((player) => player.name === "A.J. Brown");
    if (!brown) throw new Error("A.J. Brown fixture missing");
    expect(brown.injured).toBe(true);
    expect(playerAvailabilityLabel(state, brown)).toBe("Out for the season · no projected return this season");
    state.flags[`return-${brown.id}`] = 6;
    expect(playerAvailabilityLabel(state, brown)).toBe("Out · projected return Week 6");

    const underContract = yourRoster(state).filter((player) => player.years > 0);
    const warnings = rosterDepthWarnings(underContract);
    expect(warnings).toContainEqual({ pos: "RB", count: 1, target: 2 });
    const onlyRunningBack = underContract.find((player) => player.pos === "RB");
    expect(onlyRunningBack?.name).toBe("TreVeyon Henderson");
  });

  it("keeps the 1999 Green injury and a pending questionable player in the shared availability state", () => {
    let state = advanceTo(createSeason({ teamId: "LAR", gmName: "Historical Injury Audit", seed: 1931538838, mode: "historical", historicalId: "1999-rams" }), "regular");
    const green = yourRoster(state).find((player) => player.name === "Trent Green");
    if (!green) throw new Error("Trent Green fixture missing");
    expect(playerAvailabilityLabel(state, green)).toBe("Out for the season · no projected return this season");

    while (state.week < 4) {
      if (state.activeDecision) state = applyAction(state, { type: "decide", choiceId: state.activeDecision.options[0]?.id ?? "balanced" });
      else state = applyAction(state, { type: "play-week" });
    }
    expect(state.activeDecision?.id).toBe("injury");
    expect(pendingInjuryPlayer(state)?.name).toBe("Marshall Faulk");
  });

  it("explains dead-money and owner-confidence rollover without losing pushed obligations", () => {
    const state = createSeason({ teamId: "CHI", gmName: "Rollover Audit", seed: 503, mode: "career" });
    state.deadMoney = 16.5;
    state.futureDead = 9;
    state.meters.owner = 32;
    state.grade = { letter: "C", score: 62, round: "missed", champ: false, wins: 6, losses: 11, pf: 280, pa: 360, headline: "A difficult season", best: "Draft", worst: "Record" };
    const next = rolloverSeason(state);
    expect(next.deadMoney).toBe(9);
    expect(next.futureDead).toBe(0);
    expect(next.meters.owner).toBe(42);
    expect(next.log.some((line) => line.includes("$16.5M") && line.includes("$9.0M"))).toBe(true);
    expect(next.log.some((line) => line.includes("32 to 42"))).toBe(true);
    expect(capHealth(next)).toBeLessThan(100);
    expect(next.owner.note).toContain("missed the playoffs");
    expect(next.owner.note).not.toContain("a Missed");
  });

  it("discloses modeled veteran retirements instead of silently dropping them from retention", () => {
    const state = createSeason({ teamId: "SEA", gmName: "Retirement Audit", seed: 3868239877, mode: "career" });
    const quarterbacks = yourRoster(state).filter((player) => player.pos === "QB").slice(0, 2);
    expect(quarterbacks).toHaveLength(2);
    quarterbacks[0].name = "Josh Allen";
    quarterbacks[1].name = "Joe Burrow";
    for (const player of quarterbacks) {
      player.age = 38;
      player.years = 1;
      player.ovr = 88;
    }

    const next = rolloverSeason(state);
    expect(yourRoster(next).some((player) => quarterbacks.some((quarterback) => quarterback.id === player.id))).toBe(false);
    expect(next.log.some((line) => line.includes("Modeled retirements") && line.includes("Josh Allen") && line.includes("Joe Burrow") && line.includes("not free agents"))).toBe(true);
    expect(next.headlines.find((headline) => headline.outlet === "analytics")?.text).toContain("Modeled retirements");
  });

  it("explains free-agent fan and locker reactions from actual rating and age inputs", () => {
    let state = advanceTo(createSeason({ teamId: "SEA", gmName: "FA Reaction Audit", seed: 1108, mode: "career" }), "fa");
    state = applyAction(state, { type: "next-wave" });
    const player = state.faBoard[0];
    if (!player) throw new Error("Outside free-agent fixture missing");
    player.ovr = 86;
    player.age = 32;
    player.cap = 8;
    state = applyAction(state, { type: "sign", playerId: player.id });

    expect(state.decisions.at(-1)?.log).toContain("star arrival: fans +4");
    expect(state.decisions.at(-1)?.log).toContain("veteran competition: locker −1");
    expect(state.headlines.find((headline) => headline.outlet === "analytics")?.text).toContain("star arrival: fans +4");
  });

  it("identifies the league champion without implying a missed-playoff team won the trophy", () => {
    let missed: SeasonState | null = null;
    for (let seed = 1; seed <= 30 && !missed; seed += 1) {
      const completed = simulateUntil(createSeason({ teamId: "CHI", gmName: "Recap Audit", seed, mode: "career" }), "recap");
      if (completed.phase === "recap" && completed.grade?.round === "missed" && completed.playoff?.champion) missed = completed;
    }
    expect(missed).not.toBeNull();
    expect(missed?.headlines.some((headline) => headline.text.includes("missed the playoffs."))).toBe(true);
    expect(missed?.headlines.some((headline) => headline.text.includes("Your season had already ended."))).toBe(false);
    expect(missed?.headlines.some((headline) => headline.text.includes("leave with the trophy"))).toBe(false);
  });

  it("does not repeat substantive result headlines in consecutive weeks after save reload", () => {
    const state = createSeason({ teamId: "CHI", gmName: "Headline Audit", seed: 504, mode: "career" });
    state.week = 4;
    const first = resultHeadlines(state, true, "21-10", "GB", makeRng(77));
    const reloaded = JSON.parse(JSON.stringify({ ...state, week: 5, headlines: first })) as SeasonState;
    const second = resultHeadlines(reloaded, true, "21-10", "GB", makeRng(77));
    const stripWeek = (line: string) => line.replace(/^Week \d+:\s*/, "");

    expect(first.every((headline) => headline.text.startsWith("Week 4: "))).toBe(true);
    expect(second.every((headline) => headline.text.startsWith("Week 5: "))).toBe(true);
    for (const earlier of first) {
      const later = second.find((headline) => headline.outlet === earlier.outlet);
      expect(later).toBeTruthy();
      expect(stripWeek(later?.text ?? "")).not.toBe(stripWeek(earlier.text));
    }
  });

  it("keeps modern playoff champions varied without clustering most losing scores at ten or fewer", () => {
    const seasons = Array.from({ length: 20 }, (_, index) =>
      simulateUntil(createSeason({ teamId: "NYJ", gmName: "Playoff Distribution Audit", seed: 600 + index, mode: "career" }), "recap"),
    );
    const champions = seasons.map((state) => state.playoff?.champion).filter(Boolean);
    const losingScores = seasons.map((state) => {
      const game = state.results.find((result) => result.round === "superbowl");
      if (!game) throw new Error("Completed season has no Super Bowl");
      return Math.min(game.homeScore, game.awayScore);
    });

    expect(new Set(champions).size).toBeGreaterThanOrEqual(6);
    expect(losingScores.filter((score) => score <= 10).length).toBeLessThanOrEqual(6);
    expect(losingScores.reduce((sum, score) => sum + score, 0) / losingScores.length).toBeGreaterThan(14);
  }, 10_000);

  it("stops a player-initiated fast-forward when a new desk decision appears and preserves it on reload", () => {
    let state = advanceTo(createSeason({ teamId: "SEA", gmName: "Fast Forward Audit", seed: 1028, mode: "career" }), "regular");
    expect(state.activeDecision).toBeTruthy();
    state = applyAction(state, { type: "decide", choiceId: state.activeDecision?.options[0]?.id ?? "balanced" });
    state = applyAction(state, { type: "play-week" });
    expect(state.week).toBe(2);
    expect(state.activeDecision?.id).toBe("week-matchup");
    expect(applyAction(state, { type: "sim", until: "playoffs" }).results).toEqual(state.results);
    state = applyAction(state, { type: "decide", choiceId: "attack" });

    const stopped = applyAction(state, { type: "sim", until: "playoffs" });
    expect(stopped.phase).toBe("regular");
    expect(stopped.week).toBe(3);
    expect(stopped.activeDecision?.id).toBe("week-practice");
    expect(stopped.results.filter((result) => result.round === "regular")).toHaveLength(2 * 16);

    const reloaded = migrateProfile({ ...freshProfile(), active: "season", season: JSON.parse(JSON.stringify(stopped)) });
    expect(reloaded.season?.week).toBe(3);
    expect(reloaded.season?.activeDecision?.id).toBe("week-practice");
    expect(simulateUntil(state, "playoffs").phase).not.toBe("regular");
  });

  it("previews exact clamped trade-meter and cap effects and hides replacement identifiers", () => {
    const state = createSeason({ teamId: "SEA", gmName: "Trade Preview Audit", seed: 2028, mode: "career" });
    const sent = yourRoster(state).find((player) => player.ovr < 85 && player.pos !== "K");
    if (!sent) throw new Error("Trade preview fixture missing");
    state.meters.owner = 96;
    const incoming = { ...sent, id: "replacement-CIN-2028-21", name: "CIN Replacement RB 21", pos: "RB" as const, cap: sent.cap + 6.6, origin: "replacement" };
    const offer: TradeOffer = {
      id: "preview-offer",
      fromTeamId: "CIN",
      wantId: sent.id,
      wantName: sent.name,
      incoming,
      pickRound: 2,
      pickYear: state.year + 1,
      blurb: "Preview fixture",
      fair: "fair",
    };
    const impact = tradeImpactPreview(state, offer);
    expect(impact.owner).toEqual({ requested: 1, applied: 0 });
    expect(impact.fans).toEqual({ requested: 0, applied: 0 });
    expect(impact.locker).toEqual({ requested: 0, applied: 0 });
    expect(impact.capRoomChange).toBe(-6.6);
    expect(tradeIncomingName(incoming)).toBe("depth RB");
    state.phase = "trade";
    state.tradeOffers = [offer];
    const accepted = applyAction(state, { type: "trade", offerId: offer.id, accept: true });
    const acquired = yourRoster(accepted).find((player) => player.id === incoming.id);
    expect(acquired?.name).toBe("Cincinnati depth player");
    expect(acquired?.name).not.toMatch(/Replacement|2028|21/);
    expect(accepted.decisions.at(-1)?.log).toContain(`Cap room $${capSpace(state).toFixed(1)}M → $${capSpace(accepted).toFixed(1)}M`);
    expect(accepted.decisions.at(-1)?.log).toContain("decreased by $6.6M");
    expect(accepted.headlines.find((headline) => headline.outlet === "analytics")?.text).toContain("annual charges exchanged");
    expect(accepted.headlines.find((headline) => headline.outlet === "analytics")?.text).toContain("Owner 96 → 96 (0)");
  });

  it("reports the exact deltas for a saved deadline offer at the meter limits", () => {
    const state = createSeason({ teamId: "SEA", gmName: "Trade Deadline Audit", seed: 3868239877, mode: "career" });
    state.phase = "regular";
    state.week = 10;
    state.meters = { owner: 96, fans: 2, locker: 1 };
    const option = { id: "deal", label: "Trade the player", detail: "Stored offer", owner: 4, fans: -3, locker: -2, log: "Traded at the deadline." };
    state.activeDecision = { id: "deadline", title: "Deadline offer", body: "Stored offer", kicker: "Trade deadline", options: [option] };

    const impact = meterImpactPreview(state, option);
    const accepted = applyAction(state, { type: "decide", choiceId: "deal" });
    expect(accepted.meters).toEqual({ owner: 96, fans: 0, locker: 0 });
    expect(impact.owner).toEqual({ requested: 4, applied: 0 });
    expect(impact.fans).toEqual({ requested: -3, applied: -2 });
    expect(impact.locker).toEqual({ requested: -2, applied: -1 });
  });

  it("rejects a trade that would cross the hard cap without moving either player", () => {
    const state = createSeason({ teamId: "SEA", gmName: "Hard Cap Trade Audit", seed: 3868239877, mode: "career" });
    const sent = yourRoster(state).find((player) => player.pos !== "K" && player.cap > 0);
    const from = state.teams.CIN;
    const incoming = from?.roster.find((player) => player.cap > (sent?.cap ?? 0) + 2);
    if (!sent || !incoming) throw new Error("Hard-cap trade fixture missing");
    state.phase = "trade";
    state.capMode = "hard";
    state.deadMoney = Math.round((state.capLimit - committedPayroll(yourRoster(state)) - 0.4) * 10) / 10;
    const offer: TradeOffer = {
      id: "hard-cap-offer",
      fromTeamId: "CIN",
      wantId: sent.id,
      wantName: sent.name,
      incoming: { ...incoming },
      pickRound: 2,
      pickYear: state.year + 1,
      blurb: "Cap fixture",
      fair: "fair",
    };
    state.tradeOffers = [offer];
    const userIds = yourRoster(state).map((player) => player.id);
    const callerIds = from.roster.map((player) => player.id);

    expect(capSpace(state)).toBe(0.4);
    expect(() => applyAction(state, { type: "trade", offerId: offer.id, accept: true })).toThrow("over the hard cap");
    expect(yourRoster(state).map((player) => player.id)).toEqual(userIds);
    expect(from.roster.map((player) => player.id)).toEqual(callerIds);
    expect(state.tradeOffers).toHaveLength(1);

    const improving = createSeason({ teamId: "SEA", gmName: "Cap Relief Trade Audit", seed: 3868239877, mode: "career" });
    const costly = yourRoster(improving).slice().sort((a, b) => b.cap - a.cap)[0];
    const cheaper = improving.teams.CIN.roster.slice().sort((a, b) => a.cap - b.cap)[0];
    if (!costly || !cheaper || cheaper.cap >= costly.cap) throw new Error("Cap-relief trade fixture missing");
    improving.phase = "trade";
    improving.capMode = "hard";
    improving.deadMoney = Math.round((improving.capLimit - committedPayroll(yourRoster(improving)) + 10) * 10) / 10;
    const reliefOffer: TradeOffer = { ...offer, id: "cap-relief-offer", wantId: costly.id, wantName: costly.name, incoming: { ...cheaper } };
    improving.tradeOffers = [reliefOffer];
    const relieved = applyAction(improving, { type: "trade", offerId: reliefOffer.id, accept: true });
    expect(capSpace(relieved)).toBeGreaterThan(capSpace(improving));
  });

  it("blocks the season from opening over the hard cap and finds cap-clearing cuts", () => {
    let state = advanceTo(createSeason({ teamId: "SEA", gmName: "Camp Cap Audit", seed: 3868239877, mode: "career" }), "camp");
    state.capMode = "hard";
    const rosterBefore = yourRoster(state).map((player) => player.id);
    const basicCuts = yourRoster(state).slice(26).map((player) => player.id);
    const basicRemaining = yourRoster(state).filter((player) => !basicCuts.includes(player.id));
    state.deadMoney = Math.round((state.capLimit - committedPayroll(basicRemaining) - campCutDeadMoney(state, basicCuts) + 8) * 10) / 10;
    expect(campCapSpaceAfterCuts(state, basicCuts)).toBeLessThan(0);
    expect(() => applyAction(state, { type: "camp", cutIds: basicCuts })).toThrow("more cap room");
    expect(yourRoster(state).map((player) => player.id)).toEqual(rosterBefore);

    const cuts = suggestedCuts(state);
    expect(cuts.length).toBeGreaterThanOrEqual(basicCuts.length);
    expect(yourRoster(state).length - cuts.length).toBeGreaterThanOrEqual(22);
    expect(campCapSpaceAfterCuts(state, cuts)).toBeGreaterThanOrEqual(-0.05);
    state = applyAction(state, { type: "camp", cutIds: cuts });
    expect(state.phase).toBe("regular");
    expect(capSpace(state)).toBeGreaterThanOrEqual(-0.05);

    const legacyCamp = advanceTo(createSeason({ teamId: "SEA", gmName: "Legacy Camp Cap Audit", seed: 3868239877, mode: "career" }), "camp");
    legacyCamp.capMode = "hard";
    legacyCamp.teams.SEA.roster = legacyCamp.teams.SEA.roster.slice(0, 26);
    legacyCamp.deadMoney = Math.round((legacyCamp.capLimit - committedPayroll(yourRoster(legacyCamp)) + 4) * 10) / 10;
    expect(capSpace(legacyCamp)).toBe(-4);
    expect(suggestedCuts(legacyCamp).length).toBeGreaterThan(0);
  });

  it("keeps new draft names distinct from the current roster and hides true grades until camp", () => {
    const baseline = advanceTo(createSeason({ teamId: "SEA", gmName: "Draft Collision Audit", seed: 3028, mode: "career" }), "draft");
    const collision = baseline.prospects[0]?.name;
    if (!collision) throw new Error("Draft name fixture missing");

    const withCollision = createSeason({ teamId: "SEA", gmName: "Draft Collision Audit", seed: 3028, mode: "career" });
    withCollision.teams.SEA.roster.push({ id: "name-collision", name: collision, pos: "CB", ovr: 70, age: 24, cap: 1, years: 2, potential: 74, real: false });
    let draft = advanceTo(withCollision, "draft");
    expect(draft.prospects.some((prospect) => prospect.name === collision)).toBe(false);
    expect(new Set(draft.prospects.map((prospect) => prospect.name)).size).toBe(draft.prospects.length);

    if (draft.pendingDraftTrade) draft = applyAction(draft, { type: "draft-trade", accept: false });
    const prospect = draft.prospects.find((candidate) => candidate.perceived > 0 && candidate.perceived !== candidate.trueOvr && !draft.draftPicks.some((pick) => pick.prospectId === candidate.id));
    if (!prospect) throw new Error("Draft rating-gap fixture missing");
    draft = applyAction(draft, { type: "draft", prospectId: prospect.id });
    const latestLog = draft.log.at(-1) ?? "";
    const analytics = draft.headlines.find((headline) => headline.outlet === "analytics")?.text ?? "";
    expect(latestLog).toContain("full grade reveals at camp");
    expect(latestLog).not.toMatch(/truth|player is \d+/i);
    expect(analytics).not.toContain("truth");

    const draftedBeforeCamp = yourRoster(draft).find((player) => player.id === `draft-${prospect.id}`);
    if (!draftedBeforeCamp) throw new Error("Drafted player missing before camp");
    expect(draftedBeforeCamp.ovr).toBe(prospect.trueOvr);
    expect(visiblePlayerOverall(draft, draftedBeforeCamp)).toBe(scoutGrade(prospect));
    expect(advancedLines(draft).rosterValue).toBe(yourRoster(draft).reduce((sum, player) => sum + visiblePlayerOverall(draft, player), 0));
    expect(advancedLines(draft).rosterCount).toBe(yourRoster(draft).length);

    const orderingFixture = structuredClone(draft);
    const hiddenRookie = yourRoster(orderingFixture).find((player) => player.id === `draft-${prospect.id}`);
    if (!hiddenRookie) throw new Error("Drafted ordering fixture missing");
    hiddenRookie.ovr = 82;
    hiddenRookie.perceived = 79;
    orderingFixture.teams[orderingFixture.teamId].roster.push({ id: "disclosed-80", name: "Disclosed Veteran", pos: "WR", ovr: 80, age: 27, cap: 8, years: 2, potential: 80, real: false });
    const displayed = rosterForDisplay(orderingFixture);
    expect(displayed.findIndex((player) => player.id === "disclosed-80")).toBeLessThan(displayed.findIndex((player) => player.id === hiddenRookie.id));

    const camp = advanceTo(draft, "camp");
    const draftedAtCamp = yourRoster(camp).find((player) => player.id === `draft-${prospect.id}`);
    if (!draftedAtCamp) throw new Error("Drafted player missing at camp");
    expect(visiblePlayerOverall(camp, draftedAtCamp)).toBe(prospect.trueOvr);
  });
});

import { describe, expect, it } from "vitest";
import {
  DALLAS_2010_MODELED_BUDGET,
  CALIBRATED_HISTORIC_TURNAROUND_RULES_VERSION,
  LEGACY_HISTORIC_TURNAROUND_RULES_VERSION,
  createHistoricTurnaroundSeason,
  historicScenarioForDate,
  isPublishableHistoricScenario,
  scoreHistoricTurnaround,
  type HistoricTurnaroundScenario,
} from "@/lib/engine/historic-turnaround";
import { HISTORIC_TURNAROUNDS } from "@/lib/data/historic-turnarounds";
import { HISTORICAL_TURNAROUND_ROSTERS } from "@/lib/data/historical-rosters";
import { applyAction, campSuggestionPlan, createSeason, rosterDepthWarnings, simulateUntil, suggestAction, suggestedCuts, yourRoster } from "@/lib/engine/season";
import { capSpace, committedPayroll, marketAsk, modeledHistoricalContract, salaryScale } from "@/lib/engine/cap";
import { freshProfile, migrateProfile } from "@/lib/storage";

function advanceToFreeAgency(initial: ReturnType<typeof createSeason>) {
  let season = initial;
  for (let guard = 0; guard < 30 && season.phase !== "fa"; guard += 1) {
    const action = suggestAction(season);
    if (!action) throw new Error(`No action available in ${season.phase}`);
    season = applyAction(season, action);
  }
  expect(season.phase).toBe("fa");
  return season;
}

const verifiedFixture: HistoricTurnaroundScenario = {
  id: "synthetic-verified-fixture",
  status: "verified",
  season: 2000,
  teamId: "TST",
  title: "Synthetic test season",
  setup: "Test data only.",
  actualWins: 6,
  actualLosses: 10,
  actualGames: 16,
  actualOutcome: "Synthetic test outcome.",
  objectiveWins: 10,
  initialStateHash: "fixture-v1",
  verifiedAt: "2026-10-23",
  sources: ["https://example.test/source"],
};

describe("historic turnaround challenge contract", () => {
  it("makes the modeled 2010 Dallas budget constrain upgrades without claiming an NFL cap", () => {
    const scenario = HISTORIC_TURNAROUNDS.find((item) => item.id === "dal-2010");
    if (!scenario) throw new Error("2010 Dallas fixture missing");
    let season = createHistoricTurnaroundSeason(scenario, "Budget Audit", 3062602313, "2026-11-05", LEGACY_HISTORIC_TURNAROUND_RULES_VERSION);
    const initial = { payroll: committedPayroll(season.teams.DAL.roster), dead: season.deadMoney, limit: season.capLimit, room: capSpace(season) };
    expect(season.capMode).toBe("payroll");
    expect(season.capLimit).toBe(DALLAS_2010_MODELED_BUDGET);
    expect(season.flags.financialModel).toBe("simulated-team-budget");
    expect(initial.room / initial.limit).toBeCloseTo(0.1502, 3);
    expect(initial.room / initial.limit).toBeLessThan(0.2);
    for (let guard = 0; guard < 100 && season.phase !== "camp"; guard += 1) {
      const action = suggestAction(season);
      if (!action) throw new Error(`No action available in ${season.phase}`);
      season = applyAction(season, action);
    }
    const atCamp = { payroll: committedPayroll(season.teams.DAL.roster), room: capSpace(season), size: season.teams.DAL.roster.length };
    const safeCuts = suggestedCuts(season);
    expect(campSuggestionPlan(season)).toMatchObject({ ready: false, rosterExcess: 1 });
    const manualDepthOverride = yourRoster(season).find((player) => player.name === "Alan Ball");
    if (!manualDepthOverride) throw new Error("Manual depth-override fixture missing");
    season = applyAction(season, { type: "camp", cutIds: [...safeCuts, manualDepthOverride.id] });
    const afterCamp = { payroll: committedPayroll(season.teams.DAL.roster), room: capSpace(season), size: season.teams.DAL.roster.length };
    const premiumQuarterback = marketAsk({ id: "fixture-qb", name: "Fixture QB", pos: "QB", ovr: 90, age: 27, cap: 0, years: 0, potential: 90, real: false }, salaryScale(season.capLimit));
    const startingCorner = marketAsk({ id: "fixture-cb", name: "Fixture CB", pos: "CB", ovr: 84, age: 27, cap: 0, years: 0, potential: 84, real: false }, salaryScale(season.capLimit));
    const needs = rosterDepthWarnings(season.teams.DAL.roster);
    expect(atCamp).toEqual({ payroll: 200.7, room: 14.1, size: 30 });
    expect(afterCamp.room / initial.limit).toBeCloseTo(0.1333, 3);
    expect(needs).toContainEqual({ pos: "CB", target: 3, count: 2 });
    expect(premiumQuarterback).toBe(23.6);
    expect(startingCorner).toBe(10.7);
    expect(premiumQuarterback).toBeLessThanOrEqual(afterCamp.room);
    expect(startingCorner).toBeLessThanOrEqual(afterCamp.room);
    expect(premiumQuarterback + startingCorner).toBeGreaterThan(afterCamp.room);
  });

  it("prices equal ratings differently by age, position, and signing year", () => {
    const common = { overall: 84, age: 27, season: 2010, signingYear: 2010 } as const;
    expect(modeledHistoricalContract({ ...common, pos: "QB" }))
      .toBeGreaterThan(modeledHistoricalContract({ ...common, pos: "RB" }));
    expect(modeledHistoricalContract({ ...common, pos: "OL" }))
      .toBeGreaterThan(modeledHistoricalContract({ ...common, pos: "OL", age: 35 }));
    expect(modeledHistoricalContract({ ...common, pos: "WR" }))
      .toBeGreaterThan(modeledHistoricalContract({ ...common, pos: "WR", signingYear: 2007 }));

    const dallas = HISTORICAL_TURNAROUND_ROSTERS.find((definition) => definition.scenarioId === "dal-2010");
    const dez = dallas?.roster.find((player) => player.name === "Dez Bryant");
    const leonard = dallas?.roster.find((player) => player.name === "Leonard Davis");
    expect(dez?.ovr).toBe(84);
    expect(leonard?.ovr).toBe(84);
    expect(dez?.cap).toBeLessThan(leonard?.cap ?? 0);
  });

  it("does not reprice or invalidate a serialized pre-balance Turnaround save", () => {
    const scenario = HISTORIC_TURNAROUNDS.find((item) => item.id === "dal-2010");
    if (!scenario) throw new Error("2010 Dallas fixture missing");
    const legacy = createHistoricTurnaroundSeason(scenario, "Legacy GM", 3062602313, "2026-11-05");
    legacy.capMode = "hard";
    legacy.capLimit = 322;
    legacy.deadMoney = 12.4;
    legacy.futureDead = 3.3;
    legacy.flags.financialModel = false;
    legacy.teams.DAL.roster[0].cap = 9.5;
    const profile = freshProfile("Legacy GM");
    profile.active = "season";
    profile.season = JSON.parse(JSON.stringify(legacy));

    const migrated = migrateProfile(profile);
    expect(migrated.season?.capLimit).toBe(322);
    expect(migrated.season?.deadMoney).toBe(12.4);
    expect(migrated.season?.futureDead).toBe(3.3);
    expect(migrated.season?.teams.DAL.roster[0].cap).toBe(9.5);
    expect(scoreHistoricTurnaround(scenario, {
      finalWins: 10,
      finalLosses: 7,
      playoffRound: "missed",
      gradeScore: 70,
      ownerConfidence: 60,
    }).total).toBeGreaterThan(0);
  });

  it("samples calibrated 2010 Dallas outcomes without forcing the historical record", () => {
    const scenario = HISTORIC_TURNAROUNDS.find((item) => item.id === "dal-2010");
    if (!scenario) throw new Error("2010 Dallas fixture missing");
    const outcomes = Array.from({ length: 12 }, (_, index) => {
      const seed = 201000 + index;
      const result = simulateUntil(createHistoricTurnaroundSeason(
        scenario,
        "Distribution Audit",
        seed,
        "2026-11-05",
        CALIBRATED_HISTORIC_TURNAROUND_RULES_VERSION,
      ), "recap");
      const dallasGames = result.results.filter((game) => game.round === "regular" && (game.home === "DAL" || game.away === "DAL"));
      const pointsFor = dallasGames.reduce((sum, game) => sum + (game.home === "DAL" ? game.homeScore : game.awayScore), 0);
      const pointsAgainst = dallasGames.reduce((sum, game) => sum + (game.home === "DAL" ? game.awayScore : game.homeScore), 0);
      const wins = dallasGames.filter((game) => game.home === "DAL" ? game.homeScore > game.awayScore : game.awayScore > game.homeScore).length;
      return { seed, wins, net: pointsFor - pointsAgainst };
    });
    expect(outcomes).toEqual([
      { seed: 201000, wins: 11, net: 100 },
      { seed: 201001, wins: 8, net: -60 },
      { seed: 201002, wins: 9, net: -42 },
      { seed: 201003, wins: 12, net: 104 },
      { seed: 201004, wins: 10, net: 43 },
      { seed: 201005, wins: 12, net: 76 },
      { seed: 201006, wins: 9, net: 4 },
      { seed: 201007, wins: 8, net: 26 },
      { seed: 201008, wins: 11, net: 45 },
      { seed: 201009, wins: 10, net: 61 },
      { seed: 201010, wins: 7, net: -7 },
      { seed: 201011, wins: 11, net: 89 },
    ]);
  });

  it("preserves the published v2 Dallas outcomes when that rules version is requested", () => {
    const scenario = HISTORIC_TURNAROUNDS.find((item) => item.id === "dal-2010");
    if (!scenario) throw new Error("2010 Dallas fixture missing");
    const outcomes = Array.from({ length: 12 }, (_, index) => {
      const seed = 201000 + index;
      const result = simulateUntil(createHistoricTurnaroundSeason(
        scenario,
        "Legacy Distribution Audit",
        seed,
        "2026-11-05",
        LEGACY_HISTORIC_TURNAROUND_RULES_VERSION,
      ), "recap");
      const games = result.results.filter((game) => game.round === "regular" && (game.home === "DAL" || game.away === "DAL"));
      const pointsFor = games.reduce((sum, game) => sum + (game.home === "DAL" ? game.homeScore : game.awayScore), 0);
      const pointsAgainst = games.reduce((sum, game) => sum + (game.home === "DAL" ? game.awayScore : game.homeScore), 0);
      const wins = games.filter((game) => game.home === "DAL" ? game.homeScore > game.awayScore : game.awayScore > game.homeScore).length;
      return { seed, wins, net: pointsFor - pointsAgainst };
    });
    expect(outcomes).toEqual([
      { seed: 201000, wins: 15, net: 234 },
      { seed: 201001, wins: 11, net: 76 },
      { seed: 201002, wins: 11, net: 103 },
      { seed: 201003, wins: 16, net: 241 },
      { seed: 201004, wins: 14, net: 178 },
      { seed: 201005, wins: 13, net: 206 },
      { seed: 201006, wins: 11, net: 153 },
      { seed: 201007, wins: 14, net: 156 },
      { seed: 201008, wins: 14, net: 185 },
      { seed: 201009, wins: 14, net: 196 },
      { seed: 201010, wins: 14, net: 142 },
      { seed: 201011, wins: 15, net: 231 },
    ]);
  });
  it("labels a turnaround with its source year while retaining modern simulation rules", () => {
    const scenario = HISTORIC_TURNAROUNDS.find((item) => item.id === "det-2008");
    if (!scenario) throw new Error("Detroit fixture missing");
    const season = createHistoricTurnaroundSeason(scenario, "Test GM", 12, "2026-10-23");
    expect(season.year).toBe(2008);
    expect(season.historicalTitle).toBe("Detroit’s winless season");
    expect(season.seasonLength).toBe(17);
    expect(season.flags.turnaroundScenarioId).toBe("det-2008");
    expect(season.flags.historicalRosterScenarioId).toBe("det-2008");
    expect(season.teams.DET.roster.some((player) => player.name === "Calvin Johnson")).toBe(true);
    expect(season.teams.DET.roster.some((player) => player.name === "Jared Goff")).toBe(false);
  });

  it("gives every verified turnaround an original compact roster without modern player leakage", () => {
    expect(HISTORICAL_TURNAROUND_ROSTERS).toHaveLength(HISTORIC_TURNAROUNDS.length);
    expect(HISTORICAL_TURNAROUND_ROSTERS.find((definition) => definition.scenarioId === "det-2008")?.sourceRosterCount).toBe(52);
    const modernLeaks: Record<string, string[]> = {
      "det-2008": ["Jared Goff"],
      "cle-2017": ["Deshaun Watson", "Shedeur Sanders"],
      "cle-2019": ["Deshaun Watson", "Shedeur Sanders"],
      "tb-1976": ["Baker Mayfield"],
      "phi-2011": ["Jalen Hurts"],
      "dal-2010": ["Dak Prescott"],
      "den-2022": ["Bo Nix"],
      "hou-2013": ["C.J. Stroud"],
    };
    for (const scenario of HISTORIC_TURNAROUNDS) {
      const season = createHistoricTurnaroundSeason(scenario, "Roster Audit", 91, "2026-10-24");
      const roster = season.teams[scenario.teamId].roster;
      expect(roster.length).toBeGreaterThanOrEqual(19);
      expect(new Set(roster.map((player) => player.id)).size).toBe(roster.length);
      expect(new Set(roster.map((player) => player.name)).size).toBe(roster.length);
      expect(roster.every((player) => player.real && !(modernLeaks[scenario.id] ?? []).includes(player.name))).toBe(true);
      expect(Object.entries(season.teams).filter(([teamId]) => teamId !== scenario.teamId).every(([, team]) => team.roster.length === 0 && Boolean(team.lockOff) && Boolean(team.lockDef))).toBe(true);
      expect((JSON.parse(JSON.stringify(season)) as typeof season).teams[scenario.teamId].roster).toEqual(roster);
    }
  });

  it("keeps the kicker-based Week 1 option when the 2010 Dallas roster has a kicker", () => {
    const scenario = HISTORIC_TURNAROUNDS.find((item) => item.id === "dal-2010");
    if (!scenario) throw new Error("2010 Dallas fixture missing");
    let season = createHistoricTurnaroundSeason(scenario, "Specialist Audit", 3062602313, "2026-11-05");
    expect(season.teams.DAL.roster.some((player) => player.name === "David Buehler" && player.pos === "K")).toBe(true);
    for (let guard = 0; guard < 60 && season.phase !== "regular"; guard += 1) {
      const action = suggestAction(season);
      if (!action) throw new Error(`No action available in ${season.phase}`);
      season = applyAction(season, action);
    }
    expect(season.phase).toBe("regular");
    expect(season.activeDecision?.kicker).toBe("Opening week");
    expect(season.activeDecision?.options.find((option) => option.id === "conservative")?.label)
      .toBe("Trust the defense and the kicker");
  });

  it("provides deterministic fictional outside markets without leaking modern players into historical modes", () => {
    const cle = HISTORIC_TURNAROUNDS.find((item) => item.id === "cle-2019");
    if (!cle) throw new Error("Cleveland fixture missing");
    const starts = [
      createSeason({ teamId: "NE", gmName: "Historical Market", seed: 2007, mode: "historical", historicalId: "2007-patriots" }),
      createHistoricTurnaroundSeason(cle, "Turnaround Market", 2455793462, "2026-10-25"),
    ];
    for (const initial of starts) {
      let season = advanceToFreeAgency(initial);
      expect(season.owner.note).toContain(String(season.year));
      if (season.faWave === 1) season = applyAction(season, { type: "next-wave" });
      const firstWave = season.faBoard;
      expect(firstWave).toHaveLength(6);
      expect(firstWave.every((player) => !player.real && player.origin === "modeled-historical-market")).toBe(true);
      const reloaded = JSON.parse(JSON.stringify(season)) as typeof season;
      expect(reloaded.faBoard).toEqual(firstWave);
      season = applyAction(reloaded, { type: "next-wave" });
      expect(season.faBoard).toHaveLength(6);
      expect(season.faBoard.every((player) => !firstWave.some((first) => first.id === player.id))).toBe(true);
    }
  });

  it("makes the historical deadline gate and its meter effects explicit", () => {
    let season = createSeason({ teamId: "NE", gmName: "Deadline Audit", seed: 2007, mode: "historical", historicalId: "2007-patriots" });
    for (let guard = 0; guard < 160; guard += 1) {
      if (season.phase === "regular" && season.activeDecision?.id === "deadline") break;
      const action = suggestAction(season);
      if (!action) throw new Error(`No action available in ${season.phase}`);
      season = applyAction(season, action);
    }
    expect(season.phase).toBe("regular");
    expect(season.activeDecision?.id).toBe("deadline");
    expect(season.activeDecision?.body).toMatch(/good value|fair value|poor value/i);
    expect(season.activeDecision?.options.every((option) => typeof option.owner === "number")).toBe(true);
    expect(season.activeDecision?.options.find((option) => option.id === "keep")?.detail)
      .toContain("pass on the draft asset and cap relief");
    const tradeOption = season.activeDecision?.options.find((option) => option.id === "deal");
    expect(tradeOption?.detail).toMatch(/because the .* brief/);
    expect(tradeOption?.detail).toMatch(/Asset value: (Good|Fair|Poor) value for you/);
    expect(tradeOption?.detail).toContain("Brief reaction:");
    const before = season.meters.owner;
    season = applyAction(season, { type: "decide", choiceId: "keep" });
    const analytics = season.headlines.find((headline) => headline.outlet === "analytics")?.text ?? "";
    expect(analytics).toContain(`Owner ${before} → ${season.meters.owner}`);
  });

  it("offers historical teams a genuine range of trade values instead of grading every call Poor", () => {
    const grades = new Set<string>();
    for (let seed = 1; seed <= 12; seed += 1) {
      let season = createSeason({ teamId: "SEA", gmName: "Trade Distribution", seed, mode: "historical", historicalId: "2013-seahawks" });
      for (let guard = 0; guard < 40 && season.phase !== "trade"; guard += 1) {
        const action = suggestAction(season);
        if (!action) throw new Error(`No action available in ${season.phase}`);
        season = applyAction(season, action);
      }
      expect(season.phase).toBe("trade");
      for (const offer of season.tradeOffers) grades.add(offer.fair);
    }
    expect(grades.has("fleece")).toBe(true);
    expect(grades.has("fair") || grades.has("bargain")).toBe(true);
  });

  it("uses the same trade chart for a player the GM shops", () => {
    let season = createSeason({ teamId: "SEA", gmName: "Shop Audit", seed: 2013, mode: "historical", historicalId: "2013-seahawks" });
    for (let guard = 0; guard < 40 && season.phase !== "trade"; guard += 1) {
      const action = suggestAction(season);
      if (!action) throw new Error(`No action available in ${season.phase}`);
      season = applyAction(season, action);
    }
    const tate = season.teams.SEA.roster.find((player) => player.name === "Golden Tate");
    if (!tate) throw new Error("Golden Tate fixture missing");
    season = applyAction(season, { type: "shop", playerId: tate.id });
    expect(season.shop?.pickRound).toBe(1);
    expect(season.shop?.fair).toBe("fair");
    expect(season.shop?.blurb).toContain("fair value for you");
    season = applyAction(season, { type: "shop-resolve", accept: false });
    expect(season.shop).toBeNull();
    expect(season.shopUsed).toBe(true);
  });

  it("numbers historical picks within the compact modeled league", () => {
    let season = createSeason({ teamId: "LAR", gmName: "Draft Number Audit", seed: 1931538838, mode: "historical", historicalId: "1999-rams" });
    for (let guard = 0; guard < 80 && season.phase !== "draft"; guard += 1) {
      const action = suggestAction(season);
      if (!action) throw new Error(`No action available in ${season.phase}`);
      season = applyAction(season, action);
    }
    expect(season.phase).toBe("draft");
    const userPicks = season.draftPicks.filter((pick) => pick.teamId === season.teamId).slice(0, 3);
    expect(userPicks).toHaveLength(3);
    expect(userPicks.map((pick) => pick.slot)).toEqual([userPicks[0]?.slot, userPicks[0]?.slot, userPicks[0]?.slot]);
    expect(userPicks[1]?.overall).toBe((userPicks[0]?.overall ?? 0) + season.directory.length);
    expect(userPicks[2]?.overall).toBe((userPicks[1]?.overall ?? 0) + season.directory.length);
  });
  it("publishes only sourced season records with explicit game targets", () => {
    expect(HISTORIC_TURNAROUNDS).toHaveLength(8);
    for (const scenario of HISTORIC_TURNAROUNDS) {
      expect(isPublishableHistoricScenario(scenario)).toBe(true);
      expect(scenario.actualWins + scenario.actualLosses).toBe(scenario.actualGames);
      expect(scenario.objectiveWins).toBeGreaterThan(scenario.actualWins);
    }
  });

  it("gives all players the same scenario and seed on a UTC date", () => {
    const morning = historicScenarioForDate(new Date("2026-10-23T01:00:00Z"), [verifiedFixture]);
    const evening = historicScenarioForDate(new Date("2026-10-23T23:59:00Z"), [verifiedFixture]);
    expect(morning.scenario.id).toBe(evening.scenario.id);
    expect(morning.seed).toBe(evening.seed);
  });

  it("rotates through every verified scenario before repeating", () => {
    const ids = Array.from({ length: HISTORIC_TURNAROUNDS.length }, (_, day) =>
      historicScenarioForDate(new Date(Date.UTC(2026, 9, 23 + day)), HISTORIC_TURNAROUNDS).scenario.id,
    );
    expect(new Set(ids).size).toBe(HISTORIC_TURNAROUNDS.length);
  });

  it("replays and resumes the same seeded simulation deterministically", () => {
    const { scenario, seed } = historicScenarioForDate(new Date("2026-10-23T12:00:00Z"), HISTORIC_TURNAROUNDS);
    const first = createHistoricTurnaroundSeason(scenario, "Replay GM", seed, "2026-10-23");
    const replay = createHistoricTurnaroundSeason(scenario, "Replay GM", seed, "2026-10-23");
    expect(replay).toEqual(first);

    const progressed = applyAction(first, { type: "intro", choice: "embrace" });
    const resumed = JSON.parse(JSON.stringify(progressed)) as typeof progressed;
    const directResult = simulateUntil(progressed, "recap");
    const resumedResult = simulateUntil(resumed, "recap");
    expect({ phase: resumedResult.phase, grade: resumedResult.grade, results: resumedResult.results }).toEqual({
      phase: directResult.phase,
      grade: directResult.grade,
      results: directResult.results,
    });
  });

  it("uses the period-appropriate Washington team name in pre-2020 turnaround seasons", () => {
    const scenario = HISTORIC_TURNAROUNDS.find((candidate) => candidate.id === "phi-2011");
    if (!scenario) throw new Error("2011 Philadelphia fixture missing");
    const season = createHistoricTurnaroundSeason(scenario, "Era Label GM", 1422569074, "2026-11-04");
    expect(season.directory.find((team) => team.id === "WAS")?.name).toBe("Redskins");
  });

  it("refuses provisional or unsourced scenarios", () => {
    expect(isPublishableHistoricScenario({ ...verifiedFixture, status: "fixture" })).toBe(false);
    expect(isPublishableHistoricScenario({ ...verifiedFixture, sources: [] })).toBe(false);
    expect(() => historicScenarioForDate(new Date("2026-10-23T12:00:00Z"), [{ ...verifiedFixture, status: "fixture" }])).toThrow(
      "No verified historic turnaround scenarios are available.",
    );
  });

  it("uses the disclosed score formula and never compares a simulation to live players", () => {
    expect(
      scoreHistoricTurnaround(verifiedFixture, {
        finalWins: 10,
        finalLosses: 7,
        playoffRound: "divisional",
        gradeScore: 80,
        ownerConfidence: 70,
      }),
    ).toEqual({ total: 687, winImprovement: 127, playoffBonus: 100, gradeAdjustment: 40, ownerAdjustment: 20 });
  });
});

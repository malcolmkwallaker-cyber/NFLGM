import { describe, expect, it } from "vitest";
import { HISTORIC_TURNAROUNDS } from "@/lib/data/historic-turnarounds";
import {
  HISTORIC_TURNAROUND_RULES_VERSION,
  STAFF_BUDGET_HISTORIC_TURNAROUND_RULES_VERSION,
  createHistoricTurnaroundSeason,
  historicScenarioForDate,
  historicTurnaroundRulesForDate,
  scoreHistoricTurnaround,
} from "@/lib/engine/historic-turnaround";
import { createSeason, developRookies, rolloverSeason, simulateUntil, teamRecord } from "@/lib/engine/season";
import { turnaroundBoardKey } from "@/lib/leaderboard";
import { freshProfile, migrateProfile } from "@/lib/storage";
import type { Player, SeasonState } from "@/lib/types";

function addRookie(state: SeasonState, id: string, round: number, ovr: number, potential = ovr + 4) {
  const player: Player = {
    id: `draft-${id}`,
    name: `${round === 1 ? "Avery" : "Casey"} ${id}`,
    pos: round === 1 ? "OL" : "CB",
    ovr,
    age: 22,
    cap: 2,
    years: 4,
    potential,
    real: false,
    drafted: true,
    perceived: ovr + 2,
  };
  state.teams[state.teamId]!.roster.push(player);
  state.draftPicks.push({
    round,
    slot: 1,
    overall: round === 1 ? 12 : 96,
    teamId: state.teamId,
    prospectId: id,
    prospectName: player.name,
  });
  return player;
}

describe("versioned rookie development", () => {
  it("keeps the served November 30 board on v5 and activates v6 at the next UTC board", () => {
    expect(historicTurnaroundRulesForDate(new Date("2026-11-30T23:59:59.999Z"))).toBe(STAFF_BUDGET_HISTORIC_TURNAROUND_RULES_VERSION);
    expect(historicTurnaroundRulesForDate(new Date("2026-12-01T00:00:00.000Z"))).toBe(HISTORIC_TURNAROUND_RULES_VERSION);
  });

  it("records guaranteed top-pick gains once at each checkpoint without changing scout grades", () => {
    const state = createSeason({ teamId: "KC", gmName: "Rookie QA", seed: 2801 });
    const rookie = addRookie(state, "top-pick", 1, 74, 76);
    state.week = 6;
    expect(developRookies(state)).toEqual(["Avery top-pick to 75 OVR"]);
    expect(rookie).toMatchObject({ ovr: 75, perceived: 76 });
    expect(state.flags.rookieDevelopmentWeek).toBe(6);
    expect(developRookies(state)).toEqual([]);

    const reloaded = migrateProfile({ ...freshProfile(), active: "season", season: structuredClone(state) }).season!;
    expect(developRookies(reloaded)).toEqual([]);
    expect(reloaded.teams.KC!.roster.find((player) => player.id === rookie.id)).toMatchObject({ ovr: 75, perceived: 76 });

    reloaded.week = 12;
    expect(developRookies(reloaded)).toEqual(["Avery top-pick to 76 OVR"]);
    expect(developRookies(reloaded)).toEqual([]);
    expect(reloaded.teams.KC!.roster.find((player) => player.id === rookie.id)?.ovr).toBe(76);
  });

  it("uses one deterministic Week 12 draw for later picks and clears an obsolete receipt", () => {
    const first = createSeason({ teamId: "SEA", gmName: "Later Pick QA", seed: 2802 });
    addRookie(first, "later-pick", 4, 68);
    first.flags.rookieDevelopmentLatest = "Old receipt";
    first.week = 12;
    const second = structuredClone(first);
    expect(developRookies(first)).toEqual(developRookies(second));
    expect(first.teams.SEA!.roster.find((player) => player.id === "draft-later-pick")?.ovr)
      .toBe(second.teams.SEA!.roster.find((player) => player.id === "draft-later-pick")?.ovr);
    expect(String(first.flags.rookieDevelopmentLatest ?? "")).not.toContain("Old receipt");
  });

  it("does not backfill legacy saves and enables only the next season at rollover", () => {
    const legacy = createSeason({ teamId: "KC", gmName: "Legacy Rookie QA", seed: 2803 });
    delete legacy.flags.rookieDevelopmentVersion;
    const rookie = addRookie(legacy, "legacy-pick", 1, 74);
    legacy.week = 6;
    expect(developRookies(legacy)).toEqual([]);
    expect(rookie.ovr).toBe(74);

    const migrated = migrateProfile({ ...freshProfile(), active: "season", season: structuredClone(legacy) }).season!;
    expect(migrated.flags.rookieDevelopmentVersion).toBeUndefined();
    expect(developRookies(migrated)).toEqual([]);
    expect(migrated.teams.KC!.roster.find((player) => player.id === rookie.id)?.ovr).toBe(74);

    const next = rolloverSeason(migrated);
    expect(next.flags.rookieDevelopmentVersion).toBe(1);
    expect(next.flags.rookieDevelopmentLatest).toBeUndefined();
  });

  it("keeps v5 Turnaround saves unchanged and isolates new v6 boards and ranking keys", () => {
    const scenario = HISTORIC_TURNAROUNDS.find((candidate) => candidate.id === "den-2022")!;
    const v5 = createHistoricTurnaroundSeason(
      scenario,
      "Rules QA",
      2271723170,
      "2026-11-30",
      STAFF_BUDGET_HISTORIC_TURNAROUND_RULES_VERSION,
    );
    const v6 = createHistoricTurnaroundSeason(scenario, "Rules QA", 3130461996, "2026-11-30");
    expect(v5.flags.rookieDevelopmentVersion).toBeUndefined();
    expect(v5.flags.draftGradeVersion).toBeUndefined();
    expect(v6.flags.rookieDevelopmentVersion).toBe(1);
    expect(v6.flags.draftGradeVersion).toBe(2);
    expect(v5.flags.turnaroundRulesVersion).toBe(STAFF_BUDGET_HISTORIC_TURNAROUND_RULES_VERSION);
    expect(v6.flags.turnaroundRulesVersion).toBe(HISTORIC_TURNAROUND_RULES_VERSION);
    expect(v5.flags.turnaroundRulesVersion).not.toBe(v6.flags.turnaroundRulesVersion);
    expect(turnaroundBoardKey({ challengeDate: "2026-11-30", scenarioId: scenario.id, rulesVersion: STAFF_BUDGET_HISTORIC_TURNAROUND_RULES_VERSION, seed: 2271723170 }))
      .not.toBe(turnaroundBoardKey({ challengeDate: "2026-11-30", scenarioId: scenario.id, rulesVersion: HISTORIC_TURNAROUND_RULES_VERSION, seed: 3130461996 }));

    const saved = migrateProfile({ ...freshProfile(), active: "season", season: structuredClone(v5) }).season!;
    expect(saved.flags.turnaroundRulesVersion).toBe(STAFF_BUDGET_HISTORIC_TURNAROUND_RULES_VERSION);
    expect(saved.flags.rookieDevelopmentVersion).toBeUndefined();
  });

  it("pins the first published v6 seed, completed result, score, and drafted identities", () => {
    const board = historicScenarioForDate(new Date("2026-12-01T12:00:00Z"), HISTORIC_TURNAROUNDS, HISTORIC_TURNAROUND_RULES_VERSION);
    expect({ id: board.scenario.id, seed: board.seed }).toEqual({ id: "hou-2013", seed: 757201347 });
    const completed = simulateUntil(createHistoricTurnaroundSeason(board.scenario, "V6 Result QA", board.seed, "2026-12-01"), "recap");
    const grade = completed.grade!;
    expect(teamRecord(completed, board.scenario.teamId)).toMatchObject({ wins: 11, losses: 6 });
    expect(completed.draftPicks.filter((pick) => pick.teamId === board.scenario.teamId && pick.prospectName).map((pick) => `${pick.round}:${pick.prospectName}`)).toEqual([
      "1:Corbin Maddox", "2:Jamal Sampson", "3:Myles Drake", "4:Orion Hubbard", "5:Rylan Ford", "6:Sterling Harper", "7:Sterling Klein",
    ]);
    expect({ letter: grade.letter, score: grade.score, round: grade.round }).toEqual({ letter: "B+", score: 80, round: "divisional" });
    expect(scoreHistoricTurnaround(board.scenario, {
      finalWins: grade.wins,
      finalLosses: grade.losses,
      playoffRound: grade.round,
      gradeScore: grade.score,
      ownerConfidence: completed.meters.owner,
    }).total).toBe(875);

    const migrated = migrateProfile({ ...freshProfile(), active: "season", season: structuredClone(completed) }).season!;
    expect(migrated.grade).toEqual(completed.grade);
    expect(migrated.results).toEqual(completed.results);
    expect(migrated.flags.turnaroundRulesVersion).toBe(HISTORIC_TURNAROUND_RULES_VERSION);
  });
});

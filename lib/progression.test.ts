import { describe, expect, it } from "vitest";
import { HISTORIC_TURNAROUNDS } from "@/lib/data/historic-turnarounds";
import { createHistoricTurnaroundSeason, historicScenarioForDate } from "@/lib/engine/historic-turnaround";
import { simulateUntil } from "@/lib/engine/season";
import { classicMastery, recordCompletedProgression } from "@/lib/progression";
import { freshProfile, migrateProfile } from "@/lib/storage";

describe("local progression", () => {
  it("awards only exact, newly completed events and never replays one season", () => {
    const board = historicScenarioForDate(new Date("2026-11-30T12:00:00Z"), HISTORIC_TURNAROUNDS);
    const before = createHistoricTurnaroundSeason(board.scenario, "Badge QA", board.seed, "2026-11-30");
    const completed = simulateUntil(before, "recap");
    completed.grade!.wins = Math.max(completed.grade!.wins, board.scenario.objectiveWins);
    let profile = recordCompletedProgression(freshProfile(), before, completed, "2026-11-30T12:00:00Z");
    expect(profile.progression?.achievements.map((row) => row.id)).toContain("season-complete");
    expect(profile.progression?.achievements.map((row) => row.id)).toContain("turnaround-target");
    expect(profile.progression?.classicCompletions).toEqual([expect.objectContaining({ scenarioId: board.scenario.id, seasonId: completed.id })]);
    profile = recordCompletedProgression(profile, before, completed, "2026-11-30T13:00:00Z");
    expect(profile.progression?.classicCompletions).toHaveLength(1);
    expect(new Set(profile.progression?.achievements.map((row) => row.id)).size).toBe(profile.progression?.achievements.length);
  });

  it("does not infer retroactive achievements from an incomplete legacy record", () => {
    const legacy = freshProfile();
    delete legacy.progression;
    legacy.turnaroundBests = [{ challengeDate: "2026-11-29", scenarioId: "det-2008", rulesVersion: "legacy", seed: 1, score: 900, finalWins: 12, finalLosses: 5, playoffRound: "champion", completedAt: "2026-11-29T12:00:00Z" }];
    const migrated = migrateProfile(legacy);
    expect(migrated.progression).toEqual({ achievements: [], classicCompletions: [] });
    expect(classicMastery(migrated)).toMatchObject({ distinct: 0, earned: [] });
  });

  it("uses exact distinct completion criteria for mastery tiers", () => {
    const profile = freshProfile();
    profile.progression!.classicCompletions = [
      { seasonId: "1", kind: "historical", scenarioId: "1985-bears", completedAt: "2026-11-01T00:00:00Z", wins: 12, losses: 4 },
      { seasonId: "2", kind: "historical", scenarioId: "1985-bears", completedAt: "2026-11-02T00:00:00Z", wins: 13, losses: 3 },
      { seasonId: "3", kind: "turnaround", scenarioId: "det-2008", completedAt: "2026-11-03T00:00:00Z", wins: 7, losses: 10 },
      { seasonId: "4", kind: "historical", scenarioId: "1999-rams", completedAt: "2026-11-04T00:00:00Z", wins: 11, losses: 5 },
    ];
    expect(classicMastery(profile)).toMatchObject({ distinct: 3, earned: [{ id: "bronze" }, { id: "silver" }], next: { id: "gold", required: 6 } });
  });
});

import { describe, expect, it } from "vitest";
import { applyAction, createSeason, rosterNeeds, rolloverSeason, yourRoster } from "@/lib/engine/season";
import { freshProfile, migrateProfile } from "@/lib/storage";

describe("player experience state", () => {
  it("starts a legacy meter timeline from the known saved values only", () => {
    const state = createSeason({ teamId: "SEA", gmName: "Legacy Meter QA", seed: 5101 });
    state.meters = { owner: 47, fans: 62, locker: 71 };
    delete state.meterHistory;
    const migrated = migrateProfile({ ...freshProfile(), active: "season", season: JSON.parse(JSON.stringify(state)) }).season!;
    expect(migrated.meterHistory).toEqual([{
      year: state.year,
      week: state.week,
      phase: state.phase,
      owner: 47,
      fans: 62,
      locker: 71,
      label: "History begins from this saved value",
    }]);
    const next = applyAction(migrated, { type: "intro", choice: "balance" });
    expect(next.meterHistory).toHaveLength(2);
    expect(next.meterHistory?.at(-1)).toMatchObject(next.meters);
  });

  it("records the known offseason reset without fabricating intervening weeks", () => {
    const state = createSeason({ teamId: "SEA", gmName: "Rollover Meter QA", seed: 5102, mode: "career" });
    state.meterHistory = [{ year: state.year, week: 18, phase: "recap", owner: 80, fans: 75, locker: 70, label: "Known season end" }];
    state.meters = { owner: 80, fans: 75, locker: 70 };
    state.phase = "recap";
    const next = rolloverSeason(state);
    expect(next.meterHistory).toHaveLength(2);
    expect(next.meterHistory?.at(-1)?.label).toBe("Offseason reset");
    expect(next.meterHistory?.at(-1)).toMatchObject(next.meters);
  });

  it("reports live compact-roster shortages and clears them as players are added", () => {
    const state = createSeason({ teamId: "SEA", gmName: "Needs QA", seed: 5103 });
    const roster = yourRoster(state).filter((player) => player.years > 0);
    const initial = rosterNeeds(roster);
    expect(initial.every(({ count, target }) => count < target)).toBe(true);
    const quarterbackNeed = rosterNeeds(roster.filter((player) => player.pos !== "QB")).find(({ pos }) => pos === "QB");
    expect(quarterbackNeed).toMatchObject({ pos: "QB", count: 0, target: 2 });
  });
});

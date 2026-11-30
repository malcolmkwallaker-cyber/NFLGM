import { describe, expect, it } from "vitest";
import { HISTORICAL } from "@/lib/data/historical";
import { staffSchemeFit, teamRatings } from "@/lib/engine/ratings";
import { applyAction, createSeason, rolloverSeason, simulateUntil, staffBudgetRemaining } from "@/lib/engine/season";
import { freshProfile, migrateProfile } from "@/lib/storage";

function openStaff(seed = 2701) {
  return applyAction(createSeason({ teamId: "SEA", gmName: "Staff QA", seed }), { type: "intro", choice: "embrace" });
}

describe("staff budget and roster fit", () => {
  it("persists a mid-hiring budget and safely migrates pre-budget saves", () => {
    const state = openStaff();
    const first = state.market.hc[0];
    const hired = applyAction(state, { type: "hire", id: first.id });
    const reloaded = migrateProfile({ ...freshProfile(), active: "season", season: JSON.parse(JSON.stringify(hired)) }).season!;
    expect(reloaded.staffBudget).toEqual(hired.staffBudget);
    expect(reloaded.staff.hc?.id).toBe(first.id);

    const legacy = JSON.parse(JSON.stringify(hired));
    delete legacy.staffBudget;
    const migrated = migrateProfile({ ...freshProfile(), active: "season", season: legacy }).season!;
    expect(migrated.staff.hc?.id).toBe(first.id);
    expect(migrated.staffBudget?.spent).toBe(first.cost);
    expect(staffBudgetRemaining(migrated)).toBeGreaterThanOrEqual(3);
  });

  it("rejects an unaffordable hire without changing staff, meters, or budget", () => {
    const state = openStaff(2702);
    const candidate = state.market.hc.find((member) => member.cost > 1) ?? state.market.hc[0];
    state.staffBudget = { season: state.year, limit: candidate.cost, spent: candidate.cost - 1 };
    const before = JSON.stringify(state);
    expect(() => applyAction(state, { type: "hire", id: candidate.id })).toThrow("staff points");
    expect(JSON.stringify(state)).toBe(before);
  });

  it("resets the annual coaching resource at a season transition without replacing retained staff", () => {
    const state = openStaff(2703);
    const hired = applyAction(state, { type: "hire", id: state.market.hc[0].id });
    const retained = hired.staff.hc?.id;
    hired.staffBudget = { season: hired.year, limit: 10, spent: 9 };
    const next = rolloverSeason(hired);
    expect(next.staffBudget).toEqual({ season: hired.year + 1, limit: 10, spent: 0 });
    expect(next.staff.hc?.id).toBe(retained);
  });

  it("keeps automated season and historical modes able to complete staff hiring", () => {
    const season = simulateUntil(createSeason({ teamId: "KC", gmName: "Auto Staff", seed: 2704 }), "playoffs");
    expect(season.phase).not.toBe("staff");
    expect(Object.keys(season.staff)).toHaveLength(4);
    expect(season.staffBudget!.spent).toBeLessThanOrEqual(season.staffBudget!.limit);

    const historical = simulateUntil(createSeason({ teamId: "CHI", gmName: "Auto History", seed: 2705, mode: "historical", historicalId: HISTORICAL[0].id }), "playoffs");
    expect(historical.phase).not.toBe("staff");
    expect(Object.keys(historical.staff)).toHaveLength(4);
    expect(historical.staffBudget!.spent).toBeLessThanOrEqual(historical.staffBudget!.limit);
  });

  it("turns displayed roster fit into a bounded simulation effect", () => {
    const state = openStaff(2706);
    const roster = state.teams[state.teamId].roster.map((player) => ({ ...player }));
    for (const player of roster) {
      if (["OL", "RB", "TE"].includes(player.pos)) player.ovr = 92;
      if (["QB", "WR"].includes(player.pos)) player.ovr = 66;
    }
    const base = state.market.oc[0];
    const zone = { ...base, scheme: "Shanahan tree" };
    const spread = { ...base, scheme: "Air raid" };
    expect(staffSchemeFit(roster, zone).score).toBeGreaterThan(staffSchemeFit(roster, spread).score);
    state.teams[state.teamId].roster = roster;
    state.flags.staffModelVersion = "staff-budget-fit-v1";
    state.staff.oc = zone;
    const zoneRating = teamRatings(state, state.teamId).off;
    state.staff.oc = spread;
    expect(zoneRating).toBeGreaterThan(teamRatings(state, state.teamId).off);
    delete state.flags.staffModelVersion;
    const unversionedSpread = teamRatings(state, state.teamId).off;
    state.staff.oc = zone;
    expect(teamRatings(state, state.teamId).off).toBe(unversionedSpread);
  });
});

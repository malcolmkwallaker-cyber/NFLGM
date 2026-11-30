import { describe, expect, it } from "vitest";
import { applyAction, capActionImpactPreview, createSeason, draftFinishOverage, suggestAction, yourRoster } from "@/lib/engine/season";
import { freshProfile, migrateProfile } from "@/lib/storage";
import type { Phase, SeasonState } from "@/lib/types";

function advanceTo(state: SeasonState, phase: Phase): SeasonState {
  let current = state;
  for (let guard = 0; current.phase !== phase && guard < 300; guard += 1) {
    const action = suggestAction(current);
    if (!action) throw new Error(`No action in ${current.phase}`);
    current = applyAction(current, action);
  }
  if (current.phase !== phase) throw new Error(`Did not reach ${phase}`);
  return current;
}

function draftState(seed = 3601) {
  let state = advanceTo(createSeason({ teamId: "SEA", gmName: "Phase Safety QA", seed }), "draft");
  if (state.pendingDraftTrade) state = applyAction(state, { type: "draft-trade", accept: false });
  return state;
}

describe("cap, retention, and draft phase safety", () => {
  it("rejects final-season restructures and gives longer restructures no owner bump", () => {
    const state = advanceTo(createSeason({ teamId: "KC", gmName: "Restructure QA", seed: 3601 }), "cap");
    const finalYear = yourRoster(state).find((player) => player.years > 0)!;
    finalYear.years = 1;
    const snapshot = JSON.stringify(state);
    expect(() => applyAction(state, { type: "cap", choice: "restructure", playerId: finalYear.id })).toThrow("final season");
    expect(JSON.stringify(state)).toBe(snapshot);

    const longer = yourRoster(state).find((player) => player.id !== finalYear.id)!;
    longer.years = 3;
    const before = { ...state.meters };
    const preview = capActionImpactPreview(state, "restructure", longer);
    const next = applyAction(state, { type: "cap", choice: "restructure", playerId: longer.id });
    expect(next.meters.owner).toBe(before.owner);
    expect(next.meters.locker - before.locker).toBe(preview.locker.applied);
    expect(next.headlines.find((headline) => headline.outlet === "analytics")?.text).toContain("no owner-approval bump");
  });

  it("skips only a truly empty retention step and preserves the explanation on reload", () => {
    let empty = advanceTo(createSeason({ teamId: "SEA", gmName: "Empty Retention QA", seed: 3602 }), "cap");
    for (const player of yourRoster(empty)) player.years = Math.max(1, player.years);
    empty = applyAction(empty, { type: "cap", choice: "hold" });
    expect(empty.phase).toBe("fa");
    expect(empty.faWave).toBe(2);
    expect(empty.flags["retention-skip"]).toContain("No expiring contracts");
    const reloaded = migrateProfile({ ...freshProfile(), active: "season", season: JSON.parse(JSON.stringify(empty)) }).season!;
    expect(reloaded.faWave).toBe(2);
    expect(reloaded.flags["retention-skip"]).toBe(empty.flags["retention-skip"]);

    let active = advanceTo(createSeason({ teamId: "SEA", gmName: "Active Retention QA", seed: 3603 }), "cap");
    yourRoster(active)[0].years = 0;
    active = applyAction(active, { type: "cap", choice: "hold" });
    expect(active.faWave).toBe(1);
    expect(active.flags["retention-skip"]).toBeUndefined();
  });

  it("lets staff finish from round one and from a later featured pick", () => {
    const first = draftState(3604);
    const firstRound = first.draftPicks[first.draftCursor].round;
    const resumed = migrateProfile({ ...freshProfile(), active: "season", season: JSON.parse(JSON.stringify(first)) }).season!;
    const completed = applyAction(resumed, { type: "draft-staff-finish" });
    expect(completed.flags["draft-staff-handoff"]).toContain(`round ${firstRound}`);
    expect(["camp", "draft"]).toContain(completed.phase);
    expect(completed.draftCursor).toBe(completed.draftPicks.length);
    expect(new Set(completed.draftPicks.map((pick) => pick.prospectId).filter(Boolean)).size).toBe(completed.draftPicks.map((pick) => pick.prospectId).filter(Boolean).length);

    let later = draftState(3605);
    const pick = later.draftPicks[later.draftCursor];
    const taken = new Set(later.draftPicks.map((made) => made.prospectId));
    const prospect = later.prospects.find((candidate) => candidate.perceived > 0 && !taken.has(candidate.id))!;
    later = applyAction(later, { type: "draft", prospectId: prospect.id, capConfirmation: { overall: pick.overall, overage: 0 } });
    if (later.pendingDraftTrade) later = applyAction(later, { type: "draft-trade", accept: false });
    const laterRound = later.draftPicks[later.draftCursor]?.round;
    const finished = applyAction(later, { type: "draft-staff-finish" });
    expect(finished.flags["draft-staff-handoff"]).toContain(`round ${laterRound}`);
  });

  it("passes rather than exceeding the hard-cap projection during staff handoff", () => {
    const state = draftState(3606);
    state.capLimit = 1;
    const completed = applyAction(state, { type: "draft-staff-finish" });
    expect(completed.decisions.some((decision) => decision.choice === "Staff passed")).toBe(true);
    expect(draftFinishOverage(completed)).toBeGreaterThanOrEqual(0);
    expect(completed.draftPicks.filter((pick) => pick.teamId === completed.teamId && pick.note?.includes("cap safety")).length).toBeGreaterThan(0);
  });
});

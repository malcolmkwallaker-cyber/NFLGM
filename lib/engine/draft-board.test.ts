import { describe, expect, it } from "vitest";
import { applyAction, createSeason, prospectCardDetails, prospectRosterFit, suggestAction } from "@/lib/engine/season";
import { freshProfile, migrateProfile } from "@/lib/storage";
import type { SeasonState } from "@/lib/types";

function draftState(seed = 2930): SeasonState {
  let state = createSeason({ teamId: "KC", gmName: "Draft Board QA", seed });
  for (let guard = 0; state.phase !== "draft" && guard < 200; guard += 1) {
    const action = suggestAction(state);
    if (!action) throw new Error(`No action in ${state.phase}`);
    state = applyAction(state, action);
  }
  if (state.phase !== "draft") throw new Error("Draft did not open");
  return state;
}

describe("draft board and scouting cards", () => {
  it("retains already-picked CPU history with scout information only", () => {
    const state = draftState();
    const current = state.draftPicks[state.draftCursor];
    const prior = state.draftPicks.filter((pick) => pick.overall < current.overall);
    expect(prior.length).toBeGreaterThan(0);
    expect(prior.every((pick) => pick.prospectId && pick.prospectName)).toBe(true);
    for (const pick of prior) {
      const prospect = state.prospects.find((item) => item.id === pick.prospectId);
      expect(prospect?.perceived).toBeGreaterThan(0);
      expect(pick).not.toHaveProperty("trueOvr");
    }
  });

  it("generates deterministic measurables and strengths without using the hidden rating", () => {
    const state = draftState(2931);
    const prospect = state.prospects[0];
    const details = prospectCardDetails(prospect);
    expect(details.measurable).toBeTruthy();
    expect(details.strength).toBeTruthy();
    expect(prospectCardDetails({ ...prospect, trueOvr: prospect.trueOvr + 12 })).toEqual(details);
    expect(`${details.measurable} ${details.strength}`).not.toContain(String(prospect.trueOvr));

    const reloaded = migrateProfile({ ...freshProfile(), active: "season", season: JSON.parse(JSON.stringify(state)) }).season!;
    expect(reloaded.prospects.map(({ id, name, trueOvr, perceived, measurable, strength }) => ({ id, name, trueOvr, perceived, measurable, strength })))
      .toEqual(state.prospects.map(({ id, name, trueOvr, perceived, measurable, strength }) => ({ id, name, trueOvr, perceived, measurable, strength })));
  });

  it("migrates legacy draft cards without changing prospect or drafted-player identity", () => {
    const state = draftState(2932);
    for (const prospect of state.prospects) {
      delete prospect.measurable;
      delete prospect.strength;
    }
    state.pendingDraftTrade = null;
    const taken = new Set(state.draftPicks.map((pick) => pick.prospectId));
    const selected = state.prospects.find((prospect) => prospect.perceived > 0 && !taken.has(prospect.id))!;
    const drafted = applyAction(state, { type: "draft", prospectId: selected.id });
    const playerBefore = drafted.teams[drafted.teamId].roster.find((player) => player.id === `draft-${selected.id}`)!;
    const migrated = migrateProfile({ ...freshProfile(), active: "season", season: JSON.parse(JSON.stringify(drafted)) }).season!;
    const prospectAfter = migrated.prospects.find((prospect) => prospect.id === selected.id)!;
    const playerAfter = migrated.teams[migrated.teamId].roster.find((player) => player.id === playerBefore.id)!;
    expect(prospectAfter).toMatchObject({ id: selected.id, name: selected.name, trueOvr: selected.trueOvr, perceived: selected.perceived });
    expect(prospectAfter.measurable).toBeTruthy();
    expect(prospectAfter.strength).toBeTruthy();
    expect(playerAfter).toEqual(playerBefore);
  });

  it("labels roster need independently of the prospect's hidden rating", () => {
    const state = draftState(2933);
    const prospect = state.prospects.find((item) => item.perceived > 0)!;
    state.teams[state.teamId].roster = state.teams[state.teamId].roster.filter((player) => player.pos !== prospect.pos);
    expect(prospectRosterFit(state, prospect)).toMatchObject({ label: "Priority need" });
    expect(prospectRosterFit(state, { ...prospect, trueOvr: 99 })).toEqual(prospectRosterFit(state, prospect));
  });
});

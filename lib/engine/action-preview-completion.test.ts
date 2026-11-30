import { describe, expect, it } from "vitest";
import {
  applyAction,
  campCutImpactPreview,
  closeFreeAgencyImpactPreview,
  createSeason,
  draftPickImpactPreview,
  franchiseTagImpactPreview,
  suggestAction,
  yourRoster,
} from "@/lib/engine/season";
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

function expectApplied(
  before: SeasonState["meters"],
  after: SeasonState["meters"],
  preview: ReturnType<typeof franchiseTagImpactPreview>,
) {
  expect(after.owner - before.owner).toBe(preview.owner.applied);
  expect(after.fans - before.fans).toBe(preview.fans.applied);
  expect(after.locker - before.locker).toBe(preview.locker.applied);
}

describe("remaining action meter previews", () => {
  it("matches the franchise-tag reaction at ordinary and capped meters", () => {
    for (const fans of [60, 99]) {
      const state = advanceTo(createSeason({ teamId: "KC", gmName: "Tag Preview QA", seed: 4701 + fans }), "fa");
      state.capMode = "payroll";
      const player = yourRoster(state).find((candidate) => candidate.ovr >= 85)!;
      player.years = 0;
      state.faWave = 1;
      state.faBoard = [{ ...player, origin: state.teamId }];
      state.meters.fans = fans;
      const before = { ...state.meters };
      const preview = franchiseTagImpactPreview(state, player);
      const next = applyAction(state, { type: "tag", playerId: player.id });
      expectApplied(before, next.meters, preview);
    }
  });

  it("matches closing-market effects only when an unsigned core player walks", () => {
    for (const coreWalks of [false, true]) {
      const state = advanceTo(createSeason({ teamId: "SEA", gmName: "Market Preview QA", seed: coreWalks ? 4703 : 4704 }), "fa");
      state.faWave = 3;
      state.faNegotiation = null;
      for (const player of yourRoster(state)) player.years = 1;
      if (coreWalks) {
        const core = yourRoster(state).find((player) => player.ovr >= 84)!;
        core.years = 0;
      }
      const before = { ...state.meters };
      const preview = closeFreeAgencyImpactPreview(state);
      const next = applyAction(state, { type: "next-wave" });
      expectApplied(before, next.meters, preview);
    }
  });

  it("shows the complete non-spoiler draft reaction bounds", () => {
    const preview = draftPickImpactPreview();
    expect(preview).toMatchObject({
      owner: { min: 0, max: 0 },
      fans: { min: 0, max: 1 },
      locker: { min: 0, max: 0 },
    });
    expect(preview.explanation).toContain("hidden grade");
  });

  it("matches the accumulated camp reaction for selected core cuts", () => {
    const state = createSeason({ teamId: "SEA", gmName: "Camp Preview QA", seed: 4705 });
    state.phase = "camp";
    const roster = yourRoster(state).slice().sort((a, b) => b.ovr - a.ovr).slice(0, 26);
    state.teams[state.teamId].roster = roster;
    const selected = roster.filter((player) => player.ovr >= 80).slice(0, 2).map((player) => player.id);
    expect(selected).toHaveLength(2);
    const before = { ...state.meters };
    const preview = campCutImpactPreview(state, selected);
    const next = applyAction(state, { type: "camp", cutIds: selected });
    expectApplied(before, next.meters, preview);
  });
});

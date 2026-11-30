import { describe, expect, it } from "vitest";
import { applyAction, createSeason, freeAgentSecondCounterPreview, suggestAction } from "@/lib/engine/season";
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

function counterState(seed = 4001) {
  const state = advanceTo(createSeason({ teamId: "SEA", gmName: "Second Counter QA", seed }), "fa");
  state.capMode = "payroll";
  state.capLimit = 999;
  const deal = state.faBoard[0];
  if (!deal) throw new Error("Counter fixture missing");
  state.faNegotiatedIds = [deal.id];
  state.faNegotiation = {
    playerId: deal.id,
    status: "counter",
    counterAnnual: deal.cap,
    counterYears: 3,
    submittedAnnual: Math.round(deal.cap * 0.94 * 10) / 10,
    submittedYears: 3,
    message: "The camp countered.",
  };
  return { state, deal };
}

describe("one final free-agent counter", () => {
  it("shows bounded acceptance and walk-away risk without exposing the draw", () => {
    const { state, deal } = counterState();
    const preview = freeAgentSecondCounterPreview(state, deal)!;
    expect(preview.annual).toBeLessThan(state.faNegotiation!.counterAnnual!);
    expect(preview.acceptChance).toBeGreaterThanOrEqual(80);
    expect(preview.acceptChance).toBeLessThanOrEqual(90);
    expect(preview.walkChance).toBe(100 - preview.acceptChance);
    expect(preview).not.toHaveProperty("accepted");
  });

  it("is deterministic by seed and resolves both accept and walk outcomes exactly once", () => {
    const fixture = counterState();
    let accepted: SeasonState | undefined;
    let walked: SeasonState | undefined;
    let acceptedBefore: SeasonState | undefined;
    let walkedBefore: SeasonState | undefined;
    for (let seed = 1; seed <= 200 && (!accepted || !walked); seed += 1) {
      const candidate = structuredClone(fixture.state);
      candidate.seed = seed;
      const result = applyAction(candidate, { type: "fa-second-counter" });
      if (result.flags[`signed:${fixture.deal.id}`]) {
        accepted = result;
        acceptedBefore = candidate;
      } else {
        walked = result;
        walkedBefore = candidate;
      }
    }
    expect(accepted).toBeDefined();
    expect(walked).toBeDefined();
    expect(accepted!.faNegotiation).toBeNull();
    expect(accepted!.faBoard.some((player) => player.id === fixture.deal.id)).toBe(false);
    expect(walked!.faNegotiation).toBeNull();
    expect(walked!.faBoard.some((player) => player.id === fixture.deal.id)).toBe(true);
    expect(walked!.flags[`fa-negotiation:${fixture.deal.id}`]).toContain("seeded result ended talks");
    expect(() => applyAction(accepted!, { type: "fa-second-counter" })).toThrow("No counteroffer");
    expect(() => applyAction(walked!, { type: "fa-second-counter" })).toThrow("No counteroffer");

    const acceptedReplay = applyAction(structuredClone(acceptedBefore!), { type: "fa-second-counter" });
    const walkedReplay = applyAction(structuredClone(walkedBefore!), { type: "fa-second-counter" });
    expect(Boolean(acceptedReplay.flags[`signed:${fixture.deal.id}`])).toBe(true);
    expect(Boolean(walkedReplay.flags[`signed:${fixture.deal.id}`])).toBe(false);
  });

  it("survives reload, including a legacy saved counter without submitted terms", () => {
    const { state, deal } = counterState(4002);
    delete state.faNegotiation!.submittedAnnual;
    delete state.faNegotiation!.submittedYears;
    const profile = migrateProfile({ ...freshProfile(), active: "season", season: JSON.parse(JSON.stringify(state)) });
    const reloaded = profile.season!;
    const preview = freeAgentSecondCounterPreview(reloaded, reloaded.faBoard.find((player) => player.id === deal.id)!)!;
    expect(preview.annual).toBeLessThan(reloaded.faNegotiation!.counterAnnual!);
    const direct = applyAction(structuredClone(state), { type: "fa-second-counter" });
    const afterReload = applyAction(reloaded, { type: "fa-second-counter" });
    expect(Boolean(afterReload.flags[`signed:${deal.id}`])).toBe(Boolean(direct.flags[`signed:${deal.id}`]));
    expect(afterReload.faNegotiation).toBeNull();
  });

  it("rejects a second counter that no longer fits without mutating the save", () => {
    const { state, deal } = counterState(4003);
    state.capMode = "hard";
    state.capLimit = 1;
    const snapshot = JSON.stringify(state);
    expect(() => applyAction(state, { type: "fa-second-counter" })).toThrow("does not fit");
    expect(JSON.stringify(state)).toBe(snapshot);
    expect(state.faBoard.some((player) => player.id === deal.id)).toBe(true);
  });
});

import { describe, expect, it } from "vitest";
import { committedPayroll } from "@/lib/engine/cap";
import { CALIBRATED_HISTORIC_TURNAROUND_RULES_VERSION, LEGACY_HISTORIC_TURNAROUND_RULES_VERSION, createHistoricTurnaroundSeason } from "@/lib/engine/historic-turnaround";
import { HISTORIC_TURNAROUNDS } from "@/lib/data/historic-turnarounds";
import { applyAction, createSeason, freeAgencyMarketStatus, freeAgencyNeedPositions, suggestAction, yourRoster } from "@/lib/engine/season";
import { freshProfile, migrateProfile } from "@/lib/storage";
import type { SeasonState } from "@/lib/types";

function outsideMarket(seed: number, room: number, mode: SeasonState["mode"] = "season") {
  let state = createSeason({ teamId: "SEA", gmName: "Market Needs QA", seed, mode });
  for (let guard = 0; state.phase !== "cap" && guard < 100; guard += 1) {
    const action = suggestAction(state);
    if (!action) throw new Error(`No action in ${state.phase}`);
    state = applyAction(state, action);
  }
  state.flags.plan = "stars";
  for (const player of yourRoster(state).filter((player) => player.pos === "CB")) player.years = 0;
  state.capLimit = Math.round((committedPayroll(yourRoster(state)) + state.deadMoney + room) * 10) / 10;
  state = applyAction(state, { type: "cap", choice: "hold" });
  state = applyAction(state, { type: "next-wave" });
  return state;
}

describe("need-aware outside free agency", () => {
  it("keeps v2, v3, and unversioned active saves on the legacy market model", () => {
    const scenario = HISTORIC_TURNAROUNDS.find((candidate) => candidate.id === "den-2022")!;
    for (const version of [LEGACY_HISTORIC_TURNAROUND_RULES_VERSION, CALIBRATED_HISTORIC_TURNAROUND_RULES_VERSION] as const) {
      const state = createHistoricTurnaroundSeason(scenario, "Market Boundary QA", 2112542067, "2026-11-30", version);
      expect(state.flags.marketModelVersion).toBeUndefined();
    }
    const legacy = createSeason({ teamId: "SEA", gmName: "Existing Save QA", seed: 3199 });
    delete legacy.flags.marketModelVersion;
    const reloaded = migrateProfile({ ...freshProfile(), active: "season", season: JSON.parse(JSON.stringify(legacy)) }).season!;
    expect(reloaded.flags.marketModelVersion).toBeUndefined();
  });

  it("keeps a quarterback in both waves and offers feasible shortage choices with rich cap room", () => {
    let state = outsideMarket(3101, 80);
    expect(freeAgencyNeedPositions(state)).toContain("CB");
    expect(state.faBoard.some((player) => player.pos === "QB")).toBe(true);
    expect(freeAgencyMarketStatus(state).affordableNeedMatches.some((player) => player.pos === "CB")).toBe(true);
    expect(freeAgencyMarketStatus(state).affordableStars.length).toBeGreaterThan(0);
    expect(yourRoster(state).some((player) => player.id === freeAgencyMarketStatus(state).affordableStars[0].id)).toBe(false);
    state = applyAction(state, { type: "next-wave" });
    expect(state.faBoard.some((player) => player.pos === "QB")).toBe(true);
  });

  it("explains the genuine constraint instead of creating an unaffordable signing", () => {
    const state = outsideMarket(3102, 0.4);
    const status = freeAgencyMarketStatus(state);
    expect(status.starBrief).toBe(true);
    expect(status.affordableStars).toHaveLength(0);
    expect(state.faBoard.some((player) => player.pos === "QB")).toBe(true);
    expect(yourRoster(state).some((player) => state.faBoard.some((candidate) => candidate.id === player.id && candidate.origin !== state.teamId))).toBe(false);
  });

  it("keeps deterministic need boards across modes and seeds", () => {
    for (const mode of ["season", "career", "historical"] as const) {
      for (const seed of [3103, 3104]) {
        const first = outsideMarket(seed, 50, mode);
        const replay = outsideMarket(seed, 50, mode);
        expect(replay.faBoard.map((player) => [player.id, player.pos, player.cap])).toEqual(first.faBoard.map((player) => [player.id, player.pos, player.cap]));
        expect(first.faBoard.some((player) => player.pos === "QB")).toBe(true);
        expect(first.faBoard.some((player) => freeAgencyNeedPositions(first).includes(player.pos))).toBe(true);
      }
    }
  });

  it("reloads before and after an explicit offer without changing eligibility or signing early", () => {
    const state = outsideMarket(3105, 80);
    const target = freeAgencyMarketStatus(state).affordableNeedMatches[0] ?? state.faBoard.find((player) => player.cap <= 80)!;
    const before = migrateProfile({ ...freshProfile(), active: "season", season: JSON.parse(JSON.stringify(state)) }).season!;
    expect(before.faBoard.map((player) => player.id)).toEqual(state.faBoard.map((player) => player.id));
    expect(yourRoster(before).some((player) => player.id === target.id)).toBe(false);

    const negotiating = applyAction(before, { type: "fa-negotiate", playerId: target.id });
    expect(yourRoster(negotiating).some((player) => player.id === target.id)).toBe(false);
    const resumed = migrateProfile({ ...freshProfile(), active: "season", season: JSON.parse(JSON.stringify(negotiating)) }).season!;
    expect(resumed.faNegotiation?.playerId).toBe(target.id);
    const signed = applyAction(resumed, { type: "fa-offer", playerId: target.id, strategy: "ask" });
    const reloaded = migrateProfile({ ...freshProfile(), active: "season", season: JSON.parse(JSON.stringify(signed)) }).season!;
    expect(yourRoster(reloaded).filter((player) => player.id === target.id)).toHaveLength(1);
    expect(reloaded.faBoard.some((player) => player.id === target.id)).toBe(false);
  });
});

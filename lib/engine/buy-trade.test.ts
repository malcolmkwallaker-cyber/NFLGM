import { describe, expect, it } from "vitest";
import { capSpace } from "@/lib/engine/cap";
import { applyAction, buyTradeProposalStatus, buyTradeQuote, buyTradeTargets, completeAcceptedBuyTrade, createSeason, suggestAction, yourRoster } from "@/lib/engine/season";
import { freshProfile, migrateProfile } from "@/lib/storage";
import type { SeasonState } from "@/lib/types";

function tradeWindow(): SeasonState {
  let state = createSeason({ teamId: "SEA", seed: 3868239877, gmName: "Buy Trade QA" });
  for (let guard = 0; state.phase !== "trade" && guard < 200; guard += 1) {
    const action = suggestAction(state);
    if (!action) throw new Error(`No action in ${state.phase}`);
    state = applyAction(state, action);
  }
  return state;
}

function acceptedFixture(state: SeasonState) {
  for (const target of buyTradeTargets(state)) {
    for (const round of [1, 2, 3, 4, 5, 6, 7]) {
      const quote = buyTradeQuote(state, target.id, round);
      if (quote.accepted) return quote;
    }
  }
  throw new Error("No accepted buy-side fixture");
}

describe("buy-side trade foundation", () => {
  it("quotes asset, cap, and player value without changing either roster", () => {
    const state = tradeWindow();
    const before = JSON.stringify(state);
    const quote = acceptedFixture(state);
    expect(JSON.stringify(state)).toBe(before);
    expect(quote.pickValue).toBeGreaterThanOrEqual(quote.playerValue * 0.72);
    expect(quote.capRoomChange).toBeLessThan(0);
    expect(quote.projectedCapRoom).toBeCloseTo(capSpace(state) + quote.capRoomChange, 1);
    expect(yourRoster(state).some((player) => player.id === quote.targetPlayerId)).toBe(false);
    expect(state.teams[quote.targetTeamId].roster.some((player) => player.id === quote.targetPlayerId)).toBe(true);
  });

  it("moves the player and commits the pick only after an accepted quote is completed", () => {
    const state = tradeWindow();
    const quote = acceptedFixture(state);
    const beforeRoster = yourRoster(state).map((player) => player.id);
    const completed = completeAcceptedBuyTrade(state, quote);

    expect(yourRoster(state).map((player) => player.id)).toEqual(beforeRoster);
    expect(yourRoster(completed).some((player) => player.id === quote.targetPlayerId)).toBe(true);
    expect(completed.teams[quote.targetTeamId].roster.some((player) => player.id === quote.targetPlayerId)).toBe(false);
    expect(completed.sentPicks).toContainEqual({ round: quote.offerRound, year: quote.offerYear, toTeamId: quote.targetTeamId });
    expect(capSpace(completed) - capSpace(state)).toBeCloseTo(quote.capRoomChange, 1);
  });

  it("rejects insufficient value, duplicate assets, and hard-cap failures without mutation", () => {
    const state = tradeWindow();
    const accepted = acceptedFixture(state);
    const target = state.teams[accepted.targetTeamId].roster.find((player) => player.id === accepted.targetPlayerId)!;
    const weak = buyTradeQuote(state, target.id, 7);
    expect(weak.accepted).toBe(false);
    const before = JSON.stringify(state);
    expect(() => completeAcceptedBuyTrade(state, weak)).toThrow();
    expect(JSON.stringify(state)).toBe(before);

    const duplicate = structuredClone(state);
    duplicate.sentPicks = [{ round: accepted.offerRound, year: accepted.offerYear, toTeamId: "SF" }];
    expect(buyTradeQuote(duplicate, target.id, accepted.offerRound)).toMatchObject({ accepted: false });

    const capped = structuredClone(state);
    capped.capMode = "hard";
    capped.deadMoney += Math.max(0, capSpace(capped)) + 1;
    expect(buyTradeQuote(capped, target.id, accepted.offerRound)).toMatchObject({ accepted: false });
  });

  it("transfers a committed pick to the receiving club in that draft", () => {
    const state = tradeWindow();
    const recipient = state.directory.find((team) => team.id !== state.teamId)!.id;
    state.sentPicks = [{ round: 1, year: state.year, toTeamId: recipient }];
    const draft = applyAction(state, { type: "trade-done" });
    expect(draft.draftPicks.some((pick) => pick.round === 1 && pick.teamId === state.teamId)).toBe(false);
    expect(draft.draftPicks.filter((pick) => pick.round === 1 && pick.teamId === recipient)).toHaveLength(2);
    expect(draft.draftPicks.find((pick) => pick.round === 1 && pick.note)?.note).toContain("Acquired from");
  });

  it("persists a quote across reload and requires a fresh quote after an asset change", () => {
    const state = tradeWindow();
    const accepted = acceptedFixture(state);
    const quoted = applyAction(state, { type: "buy-quote", playerId: accepted.targetPlayerId, offerRound: accepted.offerRound });
    expect(yourRoster(quoted)).toEqual(yourRoster(state));
    expect(quoted.buyProposal?.accepted).toBe(true);

    const reloaded = migrateProfile({ ...freshProfile("Buy Trade QA"), active: "season", season: JSON.parse(JSON.stringify(quoted)) }).season!;
    expect(buyTradeProposalStatus(reloaded)).toMatchObject({ stale: false, quote: { signature: accepted.signature } });
    reloaded.sentPicks = [{ round: accepted.offerRound, year: accepted.offerYear, toTeamId: "SF" }];
    expect(buyTradeProposalStatus(reloaded)).toMatchObject({ stale: true, quote: { accepted: false } });
    const before = JSON.stringify(reloaded);
    expect(() => applyAction(reloaded, { type: "buy-complete", signature: accepted.signature })).toThrow("terms changed");
    expect(JSON.stringify(reloaded)).toBe(before);
    const requoted = applyAction(reloaded, { type: "buy-quote", playerId: accepted.targetPlayerId, offerRound: accepted.offerRound });
    expect(requoted.buyProposal).toMatchObject({ accepted: false });
  });

  it("completes exactly once even when the confirmation action is repeated", () => {
    const state = tradeWindow();
    const accepted = acceptedFixture(state);
    const quoted = applyAction(state, { type: "buy-quote", playerId: accepted.targetPlayerId, offerRound: accepted.offerRound });
    const completed = applyAction(quoted, { type: "buy-complete", signature: quoted.buyProposal!.signature });
    expect(yourRoster(completed).filter((player) => player.id === accepted.targetPlayerId)).toHaveLength(1);
    expect(completed.sentPicks?.filter((pick) => pick.round === accepted.offerRound && pick.year === accepted.offerYear)).toHaveLength(1);
    expect(() => applyAction(completed, { type: "buy-complete", signature: accepted.signature })).toThrow("fresh buy-side quote");
    expect(yourRoster(completed).filter((player) => player.id === accepted.targetPlayerId)).toHaveLength(1);
  });
});

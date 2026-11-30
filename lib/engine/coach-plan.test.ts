import { describe, expect, it } from "vitest";
import { applyAction, coachPlanPreview, coachPlanReceipt, createSeason, simulateUntil, suggestAction } from "@/lib/engine/season";
import { freshProfile, migrateProfile } from "@/lib/storage";
import type { SeasonState } from "@/lib/types";

function regularStart(): SeasonState {
  let state = createSeason({ teamId: "KC", seed: 1403389951, gmName: "Coach Plan QA", mode: "career" });
  for (let guard = 0; state.phase !== "regular" && guard < 200; guard += 1) {
    const action = suggestAction(state);
    if (!action) throw new Error(`No action in ${state.phase}`);
    state = applyAction(state, action);
  }
  return state;
}

function resolveAndPlay(state: SeasonState): SeasonState {
  let next = state;
  if (next.activeDecision) next = applyAction(next, { type: "decide", choiceId: next.activeDecision.options[0]!.id });
  return applyAction(next, { type: "play-week" });
}

describe("explicit balanced coach plan", () => {
  it("previews without mutation, resolves only routine choices, and persists an exact receipt", () => {
    const state = resolveAndPlay(regularStart());
    expect(state.week).toBe(2);
    expect(["week-practice", "week-matchup"]).toContain(state.activeDecision?.id);
    const before = JSON.stringify(state);
    const preview = coachPlanPreview(state);

    expect(JSON.stringify(state)).toBe(before);
    expect(preview).toMatchObject({ startWeek: 2, endWeek: 4, choices: 2, games: 2, stopReason: "major-decision" });
    expect(preview.stopLabel).toContain("Injury");

    const decisionsBefore = state.decisions.length;
    const advanced = applyAction(state, { type: "coach-sim" });
    expect(advanced.phase).toBe("regular");
    expect(advanced.week).toBe(4);
    expect(advanced.activeDecision?.id).toBe("injury");
    expect(advanced.decisions).toHaveLength(decisionsBefore + preview.choices);
    expect(coachPlanReceipt(advanced)).toEqual(preview);

    const reloaded = migrateProfile({ ...freshProfile("Coach Plan QA"), active: "season", season: JSON.parse(JSON.stringify(advanced)) }).season!;
    expect(coachPlanReceipt(reloaded)).toEqual(preview);
    expect(reloaded.activeDecision?.id).toBe("injury");
  });

  it("stops without choosing major, deadline, or playoff calls", () => {
    let state = regularStart();
    const opening = coachPlanPreview(state);
    expect(opening).toMatchObject({ choices: 0, games: 0, stopReason: "major-decision" });
    expect(opening.stopLabel).toContain(state.activeDecision?.title ?? "");
    expect(opening.stopLabel).toContain("Opening week");

    while (state.phase === "regular" && state.week < 10) state = resolveAndPlay(state);
    expect(state.week).toBe(10);
    expect(state.activeDecision?.id).toBe("deadline");
    const deadline = coachPlanPreview(state);
    expect(deadline).toMatchObject({ choices: 0, games: 0, stopReason: "major-decision" });
    expect(deadline.stopLabel).toContain("Trade deadline");

    const playoffs = simulateUntil(regularStart(), "playoffs");
    expect(playoffs.phase).toBe("playoffs");
    expect(coachPlanPreview(playoffs)).toMatchObject({ choices: 0, games: 0, stopReason: "playoffs", stopLabel: "the playoffs" });
  });

  it("leaves the prior save intact when the preview or confirmation flow is interrupted", () => {
    const state = resolveAndPlay(regularStart());
    const serialized = JSON.stringify(state);
    coachPlanPreview(state);
    const interruptedReload = migrateProfile({ ...freshProfile("Coach Plan QA"), active: "season", season: JSON.parse(serialized) }).season!;
    expect(interruptedReload.week).toBe(state.week);
    expect(interruptedReload.results).toEqual(state.results);
    expect(coachPlanReceipt(interruptedReload)).toBeNull();
  });
});

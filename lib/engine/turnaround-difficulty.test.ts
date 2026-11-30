import { describe, expect, it } from "vitest";
import { HISTORIC_TURNAROUNDS } from "@/lib/data/historic-turnarounds";
import { CALIBRATED_HISTORIC_TURNAROUND_RULES_VERSION, HISTORIC_TURNAROUND_RULES_VERSION, LEGACY_HISTORIC_TURNAROUND_RULES_VERSION, NEED_AWARE_HISTORIC_TURNAROUND_RULES_VERSION, STAFF_BUDGET_HISTORIC_TURNAROUND_RULES_VERSION, createHistoricTurnaroundSeason, type HistoricTurnaroundScenario } from "@/lib/engine/historic-turnaround";
import { applyAction, simulateUntil, suggestAction, teamRecord, weekMatchup } from "@/lib/engine/season";
import { teamRatings } from "@/lib/engine/ratings";
import { freshProfile, migrateProfile } from "@/lib/storage";

function runPolicy(scenario: HistoricTurnaroundScenario, seed: number, policy: "passive" | "deliberate") {
  let state = createHistoricTurnaroundSeason(scenario, "Difficulty Audit", seed, "2026-11-05", CALIBRATED_HISTORIC_TURNAROUND_RULES_VERSION);
  for (let guard = 0; guard < 400 && state.phase !== "recap" && state.phase !== "fired"; guard += 1) {
    if (state.phase === "regular" && state.activeDecision) {
      const decision = state.activeDecision;
      let choiceId = decision.options[0]?.id ?? "balanced";
      if (policy === "deliberate") {
        if (decision.id === "identity") choiceId = "aggressive";
        else if (decision.id === "injury") choiceId = decision.options.some((choice) => choice.id === "sit") ? "sit" : "sit";
        else if (decision.id === "owner-check") choiceId = "push";
        else if (decision.id === "deadline") choiceId = "keep";
        else if (decision.id === "extension") choiceId = "pay";
        else if (decision.id === "rest") choiceId = "play";
        else if (decision.id === "week-practice") {
          const ratings = teamRatings(state, state.teamId);
          choiceId = ratings.off <= ratings.def ? "reps-offense" : "reps-defense";
        } else if (decision.id === "week-matchup") {
          const game = weekMatchup(state);
          const opponentId = game?.home === state.teamId ? game.away : game?.home;
          const ours = teamRatings(state, state.teamId);
          const theirs = opponentId ? teamRatings(state, opponentId) : ours;
          choiceId = theirs.off - ours.def > ours.off - theirs.def ? "contain" : "attack";
        }
      }
      const chosen = decision.options.find((choice) => choice.id === choiceId) ?? decision.options[0];
      if (!chosen) throw new Error(`No ${policy} choice for ${decision.id}`);
      state = applyAction(state, { type: "decide", choiceId: chosen.id });
      continue;
    }
    if (state.phase === "staff" && policy === "passive") {
      const role = ["hc", "oc", "dc", "scout"][state.staffStep] as "hc" | "oc" | "dc" | "scout";
      const first = state.market[role]?.[0];
      if (!first) throw new Error(`No passive staff choice for ${role}`);
      state = applyAction(state, { type: "hire", id: first.id });
      continue;
    }
    if (state.phase === "cap" && policy === "passive") {
      state = applyAction(state, { type: "cap", choice: "hold" });
      continue;
    }
    if (state.phase === "fa" && policy === "passive") {
      state = applyAction(state, { type: "next-wave" });
      continue;
    }
    if (state.phase === "trade" && state.tradeOffers.length && policy === "passive") {
      state = applyAction(state, { type: "trade", offerId: state.tradeOffers[0]!.id, accept: false });
      continue;
    }
    if (state.phase === "camp") {
      const action = suggestAction(state);
      if (!action) throw new Error("No deterministic camp completion is available");
      state = applyAction(state, action);
      continue;
    }
    const action = suggestAction(state);
    if (!action) throw new Error(`No passive action in ${state.phase}`);
    state = applyAction(state, action);
  }
  return state;
}

describe("Turnaround difficulty calibration", () => {
  it("pins the pre-tuning staff-selected baseline", () => {
    const rows = HISTORIC_TURNAROUNDS.map((scenario) => {
      const wins = Array.from({ length: 12 }, (_, index) => {
        const initial = createHistoricTurnaroundSeason(scenario, "Difficulty Audit", 201000 + index, "2026-11-05", CALIBRATED_HISTORIC_TURNAROUND_RULES_VERSION);
        delete initial.flags.turnaroundDifficultyVersion;
        delete initial.flags.turnaroundStrengthAdjustment;
        const state = simulateUntil(initial, "recap");
        return teamRecord(state, scenario.teamId).wins;
      });
      return {
        id: scenario.id,
        target: scenario.objectiveWins,
        min: Math.min(...wins),
        max: Math.max(...wins),
        mean: Math.round(wins.reduce((sum, value) => sum + value, 0) / wins.length * 10) / 10,
      };
    });
    expect(rows).toEqual([
      { id: "det-2008", target: 6, min: 2, max: 11, mean: 7.9 },
      { id: "cle-2017", target: 6, min: 2, max: 15, mean: 8.3 },
      { id: "cle-2019", target: 10, min: 7, max: 14, mean: 10 },
      { id: "tb-1976", target: 4, min: 1, max: 9, mean: 4.9 },
      { id: "phi-2011", target: 11, min: 10, max: 16, mean: 12.5 },
      { id: "dal-2010", target: 10, min: 11, max: 16, mean: 13.5 },
      { id: "den-2022", target: 10, min: 9, max: 13, mean: 11.1 },
      { id: "hou-2013", target: 8, min: 8, max: 14, mean: 11.8 },
    ]);
  }, 20_000);

  it("makes deliberate decisions outperform passive runs without predetermining the target", () => {
    const ids = HISTORIC_TURNAROUNDS.map((scenario) => scenario.id);
    const rows = ids.map((id) => {
      const scenario = HISTORIC_TURNAROUNDS.find((candidate) => candidate.id === id)!;
      const outcomes = (policy: "passive" | "deliberate") => Array.from({ length: 12 }, (_, index) =>
        teamRecord(runPolicy(scenario, 201000 + index, policy), scenario.teamId).wins);
      const passive = outcomes("passive");
      const deliberate = outcomes("deliberate");
      const mean = (values: number[]) => Math.round(values.reduce((sum, value) => sum + value, 0) / values.length * 10) / 10;
      return {
        id,
        target: scenario.objectiveWins,
        passive: [Math.min(...passive), mean(passive), Math.max(...passive), passive.filter((wins) => wins >= scenario.objectiveWins).length],
        deliberate: [Math.min(...deliberate), mean(deliberate), Math.max(...deliberate), deliberate.filter((wins) => wins >= scenario.objectiveWins).length],
      };
    });
    expect(rows).toEqual([
      { id: "det-2008", target: 6, passive: [1, 6.3, 10, 9], deliberate: [2, 7.4, 12, 10] },
      { id: "cle-2017", target: 6, passive: [2, 6.4, 12, 8], deliberate: [2, 7.8, 14, 10] },
      { id: "cle-2019", target: 10, passive: [7, 10, 13, 8], deliberate: [8, 11.4, 14, 10] },
      { id: "tb-1976", target: 4, passive: [1, 3.9, 8, 7], deliberate: [2, 5.6, 10, 9] },
      { id: "phi-2011", target: 11, passive: [9, 11.8, 15, 8], deliberate: [10, 12.6, 16, 10] },
      { id: "dal-2010", target: 10, passive: [7, 10, 12, 7], deliberate: [7, 10.6, 12, 9] },
      { id: "den-2022", target: 10, passive: [6, 10.3, 12, 8], deliberate: [9, 11.1, 13, 10] },
      { id: "hou-2013", target: 8, passive: [6, 8.6, 13, 7], deliberate: [7, 9, 13, 8] },
    ]);
  }, 30_000);

  it("keeps old saves on their stored difficulty and separates new ranked rules", () => {
    const scenario = HISTORIC_TURNAROUNDS.find((candidate) => candidate.id === "dal-2010")!;
    const current = createHistoricTurnaroundSeason(scenario, "Version Audit", 201000, "2026-11-05");
    expect(current.flags.turnaroundRulesVersion).toBe(HISTORIC_TURNAROUND_RULES_VERSION);
    expect(current.flags.turnaroundDifficultyVersion).toBe("turnaround-difficulty-v1");
    expect(current.flags.marketModelVersion).toBe("need-aware-market-v1");
    expect(current.flags.staffModelVersion).toBe("staff-budget-fit-v1");
    expect(current.flags.rookieDevelopmentVersion).toBe(1);

    const staffBudget = createHistoricTurnaroundSeason(
      scenario,
      "Version Audit",
      201000,
      "2026-11-05",
      STAFF_BUDGET_HISTORIC_TURNAROUND_RULES_VERSION,
    );
    expect(staffBudget.flags.marketModelVersion).toBe("need-aware-market-v1");
    expect(staffBudget.flags.staffModelVersion).toBe("staff-budget-fit-v1");
    expect(staffBudget.flags.rookieDevelopmentVersion).toBeUndefined();

    const needAware = createHistoricTurnaroundSeason(
      scenario,
      "Version Audit",
      201000,
      "2026-11-05",
      NEED_AWARE_HISTORIC_TURNAROUND_RULES_VERSION,
    );
    expect(needAware.flags.marketModelVersion).toBe("need-aware-market-v1");
    expect(needAware.flags.staffModelVersion).toBeUndefined();
    expect(needAware.flags.rookieDevelopmentVersion).toBeUndefined();

    const calibrated = createHistoricTurnaroundSeason(
      scenario,
      "Version Audit",
      201000,
      "2026-11-05",
      CALIBRATED_HISTORIC_TURNAROUND_RULES_VERSION,
    );
    expect(calibrated.flags.turnaroundDifficultyVersion).toBe("turnaround-difficulty-v1");
    expect(calibrated.flags.marketModelVersion).toBeUndefined();
    expect(calibrated.flags.rookieDevelopmentVersion).toBeUndefined();

    const legacy = createHistoricTurnaroundSeason(
      scenario,
      "Version Audit",
      201000,
      "2026-11-05",
      LEGACY_HISTORIC_TURNAROUND_RULES_VERSION,
    );
    const legacyRatings = teamRatings(legacy, legacy.teamId);
    const profile = freshProfile("Version Audit");
    profile.active = "season";
    profile.season = legacy;
    const migrated = migrateProfile(profile).season!;

    expect(migrated.flags.turnaroundRulesVersion).toBe(LEGACY_HISTORIC_TURNAROUND_RULES_VERSION);
    expect(migrated.flags.turnaroundDifficultyVersion).toBeUndefined();
    expect(migrated.flags.marketModelVersion).toBeUndefined();
    expect(migrated.flags.rookieDevelopmentVersion).toBeUndefined();
    expect(teamRatings(migrated, migrated.teamId)).toEqual(legacyRatings);
    expect(teamRatings(calibrated, calibrated.teamId)).toEqual(teamRatings(current, current.teamId));
    expect(teamRatings(current, current.teamId).off).toBeLessThan(legacyRatings.off);
    expect(teamRatings(current, current.teamId).def).toBeLessThan(legacyRatings.def);
  });
});

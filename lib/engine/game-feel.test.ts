import { describe, expect, it } from "vitest";
import { seasonMilestone } from "@/components/game/desk";
import { HISTORIC_TURNAROUNDS } from "@/lib/data/historic-turnarounds";
import { resultHeadlines } from "@/lib/engine/headlines";
import { applyAction, createSeason, ownerNote, suggestAction } from "@/lib/engine/season";
import { makeRng } from "@/lib/engine/rng";
import type { SeasonState } from "@/lib/types";

function regularSeason(): SeasonState {
  let state = createSeason({ teamId: "CHI", gmName: "Feedback QA", seed: 1512, mode: "career" });
  for (let count = 0; state.phase !== "regular" && count < 200; count += 1) {
    const action = suggestAction(state);
    if (!action) throw new Error("Could not reach the regular season");
    state = applyAction(state, action);
  }
  return state;
}

describe("game feel feedback", () => {
  it("uses the spoken article for scores and records", () => {
    expect(ownerNote("youth", 2074, { wins: 11, losses: 6, round: "wildcard" })).toMatch(/^After an 11-6 season/);
    expect(ownerNote("youth", 2074, { wins: 7, losses: 10, round: "missed" })).toMatch(/^After a 7-10 season/);

    const state = createSeason({ teamId: "CHI", gmName: "Headline QA", seed: 88, mode: "career" });
    state.teams.CHI.wins = 8;
    state.teams.CHI.losses = 6;
    const chooseTemplate = (index: number) => ({ ...makeRng(1), pick: <T,>(items: readonly T[]) => items[index]! });
    expect(resultHeadlines(state, false, "8-19", "GB", chooseTemplate(9))[0].text).toContain("after an 8-19 loss");
    expect(resultHeadlines(state, true, "84-6", "GB", chooseTemplate(6))[0].text).toContain("in an 84-6 win");
    expect(resultHeadlines(state, true, "21-10", "GB", chooseTemplate(6))[0].text).toContain("carry an 8-6 record");
  });

  it("gives each outlet a distinct voice without repeating a result template across twelve weeks and reload", () => {
    let state = createSeason({ teamId: "CHI", gmName: "Headline QA", seed: 88, mode: "career" });
    const seen = new Map<string, Set<string>>();
    for (let week = 1; week <= 12; week += 1) {
      state.week = week;
      state.teams.CHI.wins = week;
      state.teams.CHI.losses = 0;
      const headlines = resultHeadlines(state, true, `${20 + week}-10`, "GB", makeRng(week));
      for (const headline of headlines) {
        const lines = seen.get(headline.outlet) ?? new Set<string>();
        expect(lines.has(headline.text.replace(/^Week \d+:\s*/, ""))).toBe(false);
        lines.add(headline.text.replace(/^Week \d+:\s*/, ""));
        seen.set(headline.outlet, lines);
      }
      state.headlines = headlines;
      state = JSON.parse(JSON.stringify(state)) as SeasonState;
    }
    expect(state.resultHeadlineHistory).toHaveLength(36);
    expect(state.headlines.find((item) => item.outlet === "beat")?.text).toMatch(/CHI|Chicago|GB|final/i);
    expect(state.headlines.find((item) => item.outlet === "national")?.text).toMatch(/proof|evidence|result|attention|verdict|teams|roster|week/i);
    expect(state.headlines.find((item) => item.outlet === "analytics")?.text).toMatch(/down|leverage|efficiency|score|margin|data|playbook/i);
  });

  it("makes Prime Cut judge a weekly decision instead of restating its label", () => {
    let state = regularSeason();
    const decision = state.activeDecision;
    if (!decision) throw new Error("Missing desk decision");
    const choice = decision.options[0];
    state = applyAction(state, { type: "decide", choiceId: choice.id });
    const national = state.headlines.find((headline) => headline.outlet === "national")?.text ?? "";
    expect(national).not.toContain(`made a call: ${choice.label}`);
    expect(national.length).toBeGreaterThan(45);
  });

  it("recognizes only known record and Turnaround milestones", () => {
    const state = createSeason({ teamId: "CHI", gmName: "Milestone QA", seed: 99, mode: "career" });
    expect(seasonMilestone(state)).toBeNull();
    state.teams.CHI.wins = Math.floor(state.seasonLength / 2) + 1;
    expect(seasonMilestone(state)?.title).toBe("Winning record secured");

    const turnaround = HISTORIC_TURNAROUNDS[0];
    state.flags.turnaroundScenarioId = turnaround.id;
    state.teams.CHI.wins = turnaround.objectiveWins;
    expect(seasonMilestone(state)).toEqual(expect.objectContaining({ title: "Turnaround target reached" }));

    delete state.flags.turnaroundScenarioId;
    state.phase = "playoffs";
    expect(seasonMilestone(state)?.title).toBe("Playoff berth secured");
  });
});

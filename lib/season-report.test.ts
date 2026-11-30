import { describe, expect, it } from "vitest";
import { createSeason, simulateUntil } from "@/lib/engine/season";
import { seasonReport } from "@/lib/season-report";

describe("season report facts", () => {
  it("derives score extremes and transactions only from recorded save rows", () => {
    const season = createSeason({ teamId: "CHI", gmName: "Report QA", seed: 801, mode: "career" });
    season.results = [
      { week: 1, round: "regular", home: "CHI", away: "GB", homeScore: 31, awayScore: 10 },
      { week: 2, round: "regular", home: "MIN", away: "CHI", homeScore: 27, awayScore: 20 },
      { week: 3, round: "regular", home: "CHI", away: "DET", homeScore: 17, awayScore: 16 },
    ];
    season.decisions.push(
      { week: 1, title: "Free agency", choice: "Signed Test", log: "Signed Test Player for $4.0M per year over 2 years; accepted.", swing: 1 },
      { week: 1, title: "Draft", choice: "Prospect", log: "Round 1: Pat Prospect, WR. Scout grade 78; the full grade reveals at camp.", swing: 2 },
      { week: 1, title: "Owner meeting", choice: "Plan", log: "Not a transaction.", swing: 0 },
    );
    expect(seasonReport(season)).toEqual({
      biggestWin: "Week 1: 31–10 over Green Bay Packers",
      biggestLoss: "Week 2: 20–27 against Minnesota Vikings",
      freeAgentSignings: ["Signed Test Player for $4.0M per year over 2 years; accepted."],
      draftSelections: ["Round 1: Pat Prospect, WR. Scout grade 78; the full grade reveals at camp."],
    });
  });

  it("reads a genuinely completed simulation without requiring invented legacy history", () => {
    const complete = simulateUntil(createSeason({ teamId: "SEA", gmName: "Completion QA", seed: 802, mode: "career" }), "recap");
    expect(complete.phase).toBe("recap");
    const report = seasonReport(complete);
    expect(report.biggestWin || report.biggestLoss).toBeTruthy();
    expect(report.freeAgentSignings.every((line) => line.startsWith("Signed "))).toBe(true);
    expect(report.draftSelections.every((line) => /^Round \d+:/.test(line))).toBe(true);
  });
});

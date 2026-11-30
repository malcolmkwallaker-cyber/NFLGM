import { describe, expect, it } from "vitest";
import { DAILY_CHALLENGES } from "@/lib/data/daily-challenges";
import {
  applyDailyChoice,
  challengeForDate,
  challengeIdForDate,
  optionById,
  utcDay,
} from "@/lib/engine/daily";
import { dailyShareText, resultFromShare } from "@/lib/share";
import { freshProfile, migrateProfile } from "@/lib/storage";
import type { DailyResult, Profile } from "@/lib/types";

function at(day: string, time = "12:00:00.000Z") {
  return new Date(`${day}T${time}`);
}

function choiceFor(day: string) {
  const { challenge } = challengeForDate(at(day));
  return { day, currentDay: day, challengeId: challenge.id, optionId: challenge.options[0].id };
}

function retainedResults(count: number, endDay: string): DailyResult[] {
  const end = at(endDay);
  return Array.from({ length: count }, (_, index) => {
    const date = new Date(end);
    date.setUTCDate(date.getUTCDate() - (count - index));
    return {
      date: utcDay(date),
      puzzle: index,
      challengeId: "walker-1989",
      optionId: "trade",
      grade: "green" as const,
      percentile: 98,
      echo: "Jimmy Johnson",
    };
  });
}

describe("Daily calendar v1", () => {
  it("preserves the legacy boundary and the pinned year-end sequence", () => {
    expect(challengeIdForDate(at("2026-10-23", "23:59:59.999Z"))).toBe("elway-1983");
    expect(challengeIdForDate(at("2026-10-24", "00:00:00.000Z"))).toBe("fictional-001");
    expect(challengeIdForDate(at("2026-12-30"))).toBe("fictional-068");
    expect(challengeIdForDate(at("2026-12-31"))).toBe("walker-1989");
    expect(challengeIdForDate(at("2027-01-01"))).toBe("rg3-2012");
  });

  it("does not move dates when candidate entries are added or the catalog is reordered", () => {
    const candidate = { ...DAILY_CHALLENGES[0], id: "candidate-not-on-calendar" };
    const altered = [candidate, ...DAILY_CHALLENGES.slice().reverse()];
    for (const day of ["2026-10-23", "2026-10-24", "2026-12-30", "2026-12-31", "2027-01-01"]) {
      expect(challengeForDate(at(day), altered).challenge.id).toBe(challengeForDate(at(day)).challenge.id);
    }
  });
});

describe("Daily result identity and deterministic outcomes", () => {
  it("rejects stale boards, mismatched challenge IDs, and unknown options without writing", () => {
    const profile = freshProfile();
    const valid = choiceFor("2035-02-10");
    expect(applyDailyChoice(profile, { ...valid, currentDay: "2035-02-11" }).status).toBe("stale-board");
    expect(applyDailyChoice(profile, { ...valid, challengeId: "walker-1989" }).status).toBe("board-mismatch");
    expect(applyDailyChoice(profile, { ...valid, optionId: "removed-option" }).status).toBe("unknown-option");
    expect(profile.daily.results).toHaveLength(0);
  });

  it("resolves the legacy Walker choice exactly and never falls back to the first option", () => {
    const walker = DAILY_CHALLENGES.find((item) => item.id === "walker-1989");
    expect(walker && optionById(walker, "trade")?.label).toBe("Trade him for the full haul");
    expect(walker && optionById(walker, "removed-option")).toBeNull();
  });

  it("stores a versioned simulation snapshot independent of later catalog changes", () => {
    const challenge = DAILY_CHALLENGES.find((item) => item.id === "fictional-066");
    expect(challenge?.title).toBe("Two weeks without Eli Mercer");
    const option = challenge?.options.find((item) => item.id === "sign-veteran");
    expect(option?.simulation?.conditionsId).toBe("mercer-week-14-v1");

    const original = challengeForDate;
    let selectedDay = "";
    for (let offset = 0; offset < 400; offset += 1) {
      const date = at("2035-01-01");
      date.setUTCDate(date.getUTCDate() + offset);
      if (original(date).challenge.id === "fictional-066") selectedDay = utcDay(date);
    }
    expect(selectedDay).not.toBe("");
    const accepted = applyDailyChoice(freshProfile(), {
      day: selectedDay,
      currentDay: selectedDay,
      challengeId: "fictional-066",
      optionId: "sign-veteran",
    });
    expect(accepted.status).toBe("accepted");
    if (accepted.status !== "accepted" || !option?.simulation) return;
    expect(accepted.result.outcomeSnapshot?.gameResult).toBe("Win, 23–20");
    option.simulation.gameResult = "Changed catalog result";
    expect(accepted.result.outcomeSnapshot?.gameResult).toBe("Win, 23–20");
    option.simulation.gameResult = "Win, 23–20";
  });

  it("keeps RTR1 and legacy share result identity compatible", () => {
    const modern = dailyShareText({ puzzle: 1, category: "Trade", grade: "green", streak: 3, date: "2026-12-31", challengeId: "walker-1989", optionId: "trade" });
    expect(resultFromShare(modern)).toMatchObject({ date: "2026-12-31", challengeId: "walker-1989", optionId: "trade", grade: "green" });
    expect(resultFromShare("NFLGM1|D|2026-12-31|walker-1989|trade|green|81|3")).toMatchObject({ challengeId: "walker-1989", optionId: "trade", percentile: 81 });
  });
});

describe("Daily completion retention and freezes", () => {
  it("migrates 180 retained rows as a lower bound, avoids duplicate progress, and earns at 182", () => {
    const day181 = "2035-08-01";
    const legacy = freshProfile();
    legacy.daily = {
      streak: 180,
      bestStreak: 180,
      lastPlayed: "2035-07-31",
      freezeTokens: 0,
      frozenDates: [],
      results: retainedResults(180, day181),
    };
    const migrated = migrateProfile(legacy);
    expect(migrated.daily.completedCount).toBe(180);
    const first = applyDailyChoice(migrated, choiceFor(day181));
    expect(first.status).toBe("accepted");
    if (first.status !== "accepted") return;
    expect(first.profile.daily.results).toHaveLength(180);
    expect(first.profile.daily.completedCount).toBe(181);
    expect(first.profile.daily.freezeTokens).toBe(0);
    expect(applyDailyChoice(first.profile, choiceFor(day181)).status).toBe("already-played");
    const day182 = "2035-08-02";
    const second = applyDailyChoice(first.profile, choiceFor(day182));
    expect(second.status).toBe("accepted");
    if (second.status !== "accepted") return;
    expect(second.profile.daily.completedCount).toBe(182);
    expect(second.profile.daily.freezeTokens).toBe(1);
  });

  it("earns at seven, respects the two-token ceiling, and can earn and spend together", () => {
    let newProfile = freshProfile();
    for (let index = 0; index < 7; index += 1) {
      const date = at("2036-01-01");
      date.setUTCDate(date.getUTCDate() + index);
      const applied = applyDailyChoice(newProfile, choiceFor(utcDay(date)));
      expect(applied.status).toBe("accepted");
      if (applied.status === "accepted") newProfile = applied.profile;
    }
    expect(newProfile.daily.completedCount).toBe(7);
    expect(newProfile.daily.freezeTokens).toBe(1);

    const capped: Profile = {
      ...freshProfile(),
      daily: { ...freshProfile().daily, completedCount: 6, freezeTokens: 2 },
    };
    const capResult = applyDailyChoice(capped, choiceFor("2036-02-01"));
    expect(capResult.status === "accepted" && capResult.profile.daily.freezeTokens).toBe(2);

    const spendAndEarn: Profile = {
      ...freshProfile(),
      daily: {
        ...freshProfile().daily,
        completedCount: 6,
        streak: 6,
        bestStreak: 6,
        lastPlayed: "2036-02-01",
        freezeTokens: 1,
      },
    };
    const combined = applyDailyChoice(spendAndEarn, choiceFor("2036-02-03"));
    expect(combined.status).toBe("accepted");
    if (combined.status !== "accepted") return;
    expect(combined.profile.daily.freezeTokens).toBe(1);
    expect(combined.profile.daily.frozenDates).toContain("2036-02-02");
    expect(combined.profile.daily.streak).toBe(7);
  });
});

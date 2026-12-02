import { describe, expect, it } from "vitest";
import { DAILY_CHALLENGES } from "@/lib/data/daily-challenges";
import {
  applyDailyChoice,
  archiveBoardsBefore,
  challengeForDate,
  challengeIdForDate,
  DAILY_CALENDAR_V2_IDS,
  DAILY_CALENDAR_V3_IDS,
  DAILY_CALENDAR_V4_IDS,
  DAILY_CALENDAR_V5_IDS,
  nextDailyReset,
  optionById,
  recordedCorrectStreaks,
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

function gradedChoice(day: string, grade: "green" | "red") {
  const { challenge } = challengeForDate(at(day));
  const option = challenge.options.find((item) => item.grade === grade);
  if (!option) throw new Error(`No ${grade} option for ${day}`);
  return { day, currentDay: day, challengeId: challenge.id, optionId: option.id };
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

  it("starts calendar v2 after the pinned year-end sequence without moving earlier dates", () => {
    expect(challengeIdForDate(at("2027-01-01", "23:59:59.999Z"))).toBe("rg3-2012");
    expect(challengeIdForDate(at("2027-01-02", "00:00:00.000Z"))).toBe("kuechly-2012-pick9");
    expect(challengeIdForDate(at("2027-01-03"))).toBe("wagner-2012-pick47");
    expect(challengeIdForDate(at("2027-01-14"))).toBe("rice-1985-pick16");
    expect(challengeIdForDate(at("2027-01-15"))).toBe("brady-2000-pick199");
    expect(challengeIdForDate(at("2027-01-16"))).toBe("lewis-1996-pick26");
    expect(challengeIdForDate(at("2027-01-17"))).toBe("watt-2017-pick30");
    expect(challengeIdForDate(at("2027-01-18"))).toBe("walker-1989");
    expect(new Set(DAILY_CALENDAR_V2_IDS).size).toBe(DAILY_CALENDAR_V2_IDS.length);
  });

  it("starts calendar v3 only after every v2 assignment has appeared", () => {
    expect(challengeIdForDate(at("2027-04-28", "23:59:59.999Z"))).toBe("fictional-068");
    expect(challengeIdForDate(at("2027-04-29", "00:00:00.000Z"))).toBe("donald-2014-pick13");
    expect(challengeIdForDate(at("2027-04-30"))).toBe("kupp-2017-pick69");
    expect(challengeIdForDate(at("2027-05-01"))).toBe("kittle-2017-pick146");
    expect(challengeIdForDate(at("2027-05-02"))).toBe("brown-2010-pick195");
    expect(challengeIdForDate(at("2027-05-03"))).toBe("purdy-2022-pick262");
    expect(challengeIdForDate(at("2027-05-04"))).toBe("kuechly-2012-pick9");
    expect(new Set(DAILY_CALENDAR_V3_IDS).size).toBe(DAILY_CALENDAR_V3_IDS.length);
  });

  it("starts calendar v4 only after every v3 assignment has appeared", () => {
    expect(challengeIdForDate(at("2027-08-28", "23:59:59.999Z"))).toBe("fictional-068");
    expect(challengeIdForDate(at("2027-08-29", "00:00:00.000Z"))).toBe("prescott-2016-pick135");
    expect(challengeIdForDate(at("2027-08-30"))).toBe("sherman-2011-pick154");
    expect(challengeIdForDate(at("2027-08-31"))).toBe("diggs-2015-pick146");
    expect(challengeIdForDate(at("2027-09-01"))).toBe("jkelce-2011-pick191");
    expect(challengeIdForDate(at("2027-09-02"))).toBe("sharpe-1990-pick192");
    expect(challengeIdForDate(at("2027-09-03"))).toBe("davis-1995-pick196");
    expect(challengeIdForDate(at("2027-09-04"))).toBe("nalen-1994-pick218");
    expect(challengeIdForDate(at("2027-09-05"))).toBe("donald-2014-pick13");
    expect(new Set(DAILY_CALENDAR_V4_IDS).size).toBe(DAILY_CALENDAR_V4_IDS.length);
  });

  it("starts calendar v5 only after every v4 assignment has appeared", () => {
    expect(challengeIdForDate(at("2028-01-04", "23:59:59.999Z"))).toBe("fictional-068");
    expect(challengeIdForDate(at("2028-01-05", "00:00:00.000Z"))).toBe("colston-2006-pick252");
    expect(challengeIdForDate(at("2028-01-06"))).toBe("zthomas-1996-pick154");
    expect(challengeIdForDate(at("2028-01-07"))).toBe("mathis-2003-pick138");
    expect(challengeIdForDate(at("2028-01-08"))).toBe("edelman-2009-pick232");
    expect(challengeIdForDate(at("2028-01-09"))).toBe("driver-1999-pick213");
    expect(challengeIdForDate(at("2028-01-10"))).toBe("jallen-2004-pick126");
    expect(challengeIdForDate(at("2028-01-11"))).toBe("atkins-2010-pick120");
    expect(challengeIdForDate(at("2028-01-12"))).toBe("prescott-2016-pick135");
    expect(new Set(DAILY_CALENDAR_V5_IDS).size).toBe(DAILY_CALENDAR_V5_IDS.length);
  });

  it("does not move dates when candidate entries are added or the catalog is reordered", () => {
    const candidate = { ...DAILY_CHALLENGES[0], id: "candidate-not-on-calendar" };
    const altered = [candidate, ...DAILY_CHALLENGES.slice().reverse()];
    for (const day of ["2026-10-23", "2026-10-24", "2026-12-30", "2026-12-31", "2027-01-01", "2027-01-02", "2027-04-28", "2027-04-29", "2027-08-28", "2027-08-29", "2028-01-04", "2028-01-05"]) {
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

describe("Daily retention semantics and archive", () => {
  it("migrates correct streaks only from contiguous recorded green results", () => {
    const results: DailyResult[] = [
      { date: "2026-11-20", puzzle: 1, challengeId: "walker-1989", optionId: "trade", grade: "green", percentile: 98, echo: "Recorded" },
      { date: "2026-11-21", puzzle: 2, challengeId: "walker-1989", optionId: "trade", grade: "green", percentile: 98, echo: "Recorded" },
      { date: "2026-11-23", puzzle: 4, challengeId: "walker-1989", optionId: "trade", grade: "green", percentile: 98, echo: "Recorded" },
    ];
    expect(recordedCorrectStreaks(results)).toEqual({ current: 1, best: 2 });
    const legacy = freshProfile();
    legacy.daily.results = results;
    legacy.daily.lastPlayed = "2026-11-23";
    delete legacy.daily.correctStreak;
    delete legacy.daily.bestCorrectStreak;
    const migrated = migrateProfile(legacy);
    expect(migrated.daily.correctStreak).toBe(1);
    expect(migrated.daily.bestCorrectStreak).toBe(2);
  });

  it("separates play streak from correct streak and never lets a freeze invent correctness", () => {
    let profile = freshProfile();
    const first = applyDailyChoice(profile, gradedChoice("2036-04-01", "green"));
    expect(first.status).toBe("accepted");
    if (first.status !== "accepted") return;
    profile = first.profile;
    expect(profile.daily.streak).toBe(1);
    expect(profile.daily.correctStreak).toBe(1);

    const second = applyDailyChoice(profile, gradedChoice("2036-04-02", "green"));
    expect(second.status).toBe("accepted");
    if (second.status !== "accepted") return;
    profile = second.profile;
    expect(profile.daily.streak).toBe(2);
    expect(profile.daily.correctStreak).toBe(2);

    profile.daily.freezeTokens = 1;
    const afterMiss = applyDailyChoice(profile, gradedChoice("2036-04-04", "green"));
    expect(afterMiss.status).toBe("accepted");
    if (afterMiss.status !== "accepted") return;
    expect(afterMiss.profile.daily.streak).toBe(3);
    expect(afterMiss.profile.daily.correctStreak).toBe(1);
    expect(afterMiss.profile.daily.frozenDates).toContain("2036-04-03");

    const incorrect = applyDailyChoice(afterMiss.profile, gradedChoice("2036-04-05", "red"));
    expect(incorrect.status).toBe("accepted");
    if (incorrect.status !== "accepted") return;
    expect(incorrect.profile.daily.streak).toBe(4);
    expect(incorrect.profile.daily.correctStreak).toBe(0);
    expect(incorrect.profile.daily.bestCorrectStreak).toBe(2);
  });

  it("lists only passed canonical boards and keeps the pinned boundary", () => {
    const boards = archiveBoardsBefore("2026-10-25");
    expect(boards[0]).toEqual({ day: "2026-10-24", puzzle: expect.any(Number), challengeId: "fictional-001" });
    expect(boards[1]).toEqual({ day: "2026-10-23", puzzle: expect.any(Number), challengeId: "elway-1983" });
    expect(boards.some((board) => board.day >= "2026-10-25")).toBe(false);
  });

  it("counts down to canonical UTC midnight without changing the board day", () => {
    const before = nextDailyReset(new Date("2026-11-30T23:59:30Z"));
    expect(before.at.toISOString()).toBe("2026-12-01T00:00:00.000Z");
    expect(before.remainingMs).toBe(30_000);
    const after = nextDailyReset(new Date("2026-12-01T00:00:01Z"));
    expect(after.at.toISOString()).toBe("2026-12-02T00:00:00.000Z");
  });
});

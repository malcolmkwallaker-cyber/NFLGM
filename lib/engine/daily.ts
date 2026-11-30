import { DAILY_CHALLENGES } from "@/lib/data/daily-challenges";
import { EXPANDED_HISTORICAL_DAILY_IDS, FINAL_HISTORICAL_DAILY_IDS, FUTURE_HISTORICAL_DAILY_IDS, NEXT_HISTORICAL_DAILY_IDS } from "@/lib/data/expanded-historical-daily";
import { hashSeed } from "@/lib/engine/rng";
import type { DailyChallenge, DailyOption, DailyResult, GradeColor, Profile } from "@/lib/types";

export const DAILY_EPOCH = Date.UTC(2026, 2, 11);
export const DAILY_EXPANSION_DATE = "2026-10-24";
export const DAILY_CALENDAR_V2_DATE = "2027-01-02";
export const DAILY_CALENDAR_V3_DATE = "2027-04-29";
export const DAILY_CALENDAR_V4_DATE = "2027-08-29";
export const DAILY_CALENDAR_V5_DATE = "2028-01-05";
export const LEGACY_DAILY_IDS = [
  "walker-1989", "rg3-2012", "ricky-1999", "eli-2004", "trubisky-2017", "mahomes-2017",
  "lance-2021", "young-2023", "love-2020", "tua-2020", "lamar-2018", "lt-2001", "goff-2016",
  "manziel-2014", "russell-2007", "peyton-1998", "wilson-2022", "stafford-2021", "hopkins-2020",
  "brown-2018", "moss-2007", "jimmy-2017", "rodgers-2023", "brady-2020", "wilson-2012", "dak-2016",
  "bradford-2015", "gruden-2002", "elway-1983", "luck-2011", "julio-2011", "osweiler-2016", "daniels-2024",
] as const;

// Calendar v1 is immutable. New candidates may be added to the catalog, but a
// released calendar changes only by introducing a separately versioned ID list.
export const DAILY_CALENDAR_V1_IDS = [
  ...LEGACY_DAILY_IDS,
  "fictional-001", "fictional-002", "fictional-003", "fictional-004", "fictional-005", "fictional-006",
  "fictional-007", "fictional-008", "fictional-009", "fictional-010", "fictional-011", "fictional-012",
  "fictional-013", "fictional-014", "fictional-015", "fictional-016", "fictional-017", "fictional-018",
  "fictional-019", "fictional-020", "fictional-021", "fictional-022", "fictional-023", "fictional-024",
  "fictional-025", "fictional-026", "fictional-027", "fictional-028", "fictional-029", "fictional-030",
  "fictional-031", "fictional-032", "fictional-033", "fictional-034", "fictional-035", "fictional-036",
  "fictional-037", "fictional-038", "fictional-039", "fictional-040", "fictional-041", "fictional-042",
  "fictional-043", "fictional-044", "fictional-045", "fictional-046", "fictional-047", "fictional-048",
  "fictional-049", "fictional-050", "fictional-051", "fictional-052", "fictional-053", "fictional-054",
  "fictional-055", "fictional-056", "fictional-057", "fictional-058", "fictional-059", "fictional-060",
  "fictional-061", "fictional-062", "fictional-063", "fictional-064", "fictional-065", "fictional-066",
  "fictional-067", "fictional-068",
] as const;

// Calendar v2 starts only after every v1 entry has appeared once. Its sequence
// is explicit and independent of mutable catalog order or size.
export const DAILY_CALENDAR_V2_IDS = [
  ...EXPANDED_HISTORICAL_DAILY_IDS,
  ...DAILY_CALENDAR_V1_IDS,
] as const;

// v3 begins only after all 117 v2 assignments have appeared. New historical
// candidates lead the next cycle without moving a date already assigned in v2.
export const DAILY_CALENDAR_V3_IDS = [
  ...FUTURE_HISTORICAL_DAILY_IDS,
  ...DAILY_CALENDAR_V2_IDS,
] as const;

export const DAILY_CALENDAR_V4_IDS = [
  ...NEXT_HISTORICAL_DAILY_IDS,
  ...DAILY_CALENDAR_V3_IDS,
] as const;

export const DAILY_CALENDAR_V5_IDS = [
  ...FINAL_HISTORICAL_DAILY_IDS,
  ...DAILY_CALENDAR_V4_IDS,
] as const;

export function utcDay(date = new Date()): string {
  return date.toISOString().slice(0, 10);
}

export function puzzleNumber(date = new Date()): number {
  const utc = Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate());
  return Math.floor((utc - DAILY_EPOCH) / 86400000);
}

export function challengeIdForDate(date = new Date()): string {
  const puzzle = puzzleNumber(date);
  const day = utcDay(date);
  const expansionPuzzle = puzzleNumber(new Date(`${DAILY_EXPANSION_DATE}T00:00:00Z`));
  if (day >= DAILY_CALENDAR_V5_DATE) {
    const v5Puzzle = puzzleNumber(new Date(`${DAILY_CALENDAR_V5_DATE}T00:00:00Z`));
    const v5Index = ((puzzle - v5Puzzle) % DAILY_CALENDAR_V5_IDS.length + DAILY_CALENDAR_V5_IDS.length) % DAILY_CALENDAR_V5_IDS.length;
    return DAILY_CALENDAR_V5_IDS[v5Index] as string;
  }
  if (day >= DAILY_CALENDAR_V4_DATE) {
    const v4Puzzle = puzzleNumber(new Date(`${DAILY_CALENDAR_V4_DATE}T00:00:00Z`));
    const v4Index = ((puzzle - v4Puzzle) % DAILY_CALENDAR_V4_IDS.length + DAILY_CALENDAR_V4_IDS.length) % DAILY_CALENDAR_V4_IDS.length;
    return DAILY_CALENDAR_V4_IDS[v4Index] as string;
  }
  if (day >= DAILY_CALENDAR_V3_DATE) {
    const v3Puzzle = puzzleNumber(new Date(`${DAILY_CALENDAR_V3_DATE}T00:00:00Z`));
    const v3Index = ((puzzle - v3Puzzle) % DAILY_CALENDAR_V3_IDS.length + DAILY_CALENDAR_V3_IDS.length) % DAILY_CALENDAR_V3_IDS.length;
    return DAILY_CALENDAR_V3_IDS[v3Index] as string;
  }
  if (day >= DAILY_CALENDAR_V2_DATE) {
    const v2Puzzle = puzzleNumber(new Date(`${DAILY_CALENDAR_V2_DATE}T00:00:00Z`));
    const v2Index = ((puzzle - v2Puzzle) % DAILY_CALENDAR_V2_IDS.length + DAILY_CALENDAR_V2_IDS.length) % DAILY_CALENDAR_V2_IDS.length;
    return DAILY_CALENDAR_V2_IDS[v2Index] as string;
  }
  const idx = day < DAILY_EXPANSION_DATE
    ? ((puzzle % LEGACY_DAILY_IDS.length) + LEGACY_DAILY_IDS.length) % LEGACY_DAILY_IDS.length
    : ((LEGACY_DAILY_IDS.length + puzzle - expansionPuzzle) % DAILY_CALENDAR_V1_IDS.length + DAILY_CALENDAR_V1_IDS.length) % DAILY_CALENDAR_V1_IDS.length;
  return (day < DAILY_EXPANSION_DATE ? LEGACY_DAILY_IDS[idx] : DAILY_CALENDAR_V1_IDS[idx]) as string;
}

export function challengeForDate(date = new Date(), catalog: DailyChallenge[] = DAILY_CHALLENGES): { challenge: DailyChallenge; puzzle: number } {
  const puzzle = puzzleNumber(date);
  const challengeId = challengeIdForDate(date);
  const challenge = catalog.find((item) => item.id === challengeId);
  if (!challenge) throw new Error(`Daily calendar references missing challenge: ${challengeId}`);
  return { challenge, puzzle };
}

export function challengeById(challengeId: string, catalog: DailyChallenge[] = DAILY_CHALLENGES): DailyChallenge | null {
  return catalog.find((item) => item.id === challengeId) ?? null;
}

export function optionById(challenge: DailyChallenge, optionId: string): DailyOption | null {
  return challenge.options.find((o) => o.id === optionId) ?? null;
}

export function dailyOptionOrder(challenge: DailyChallenge, day: string): DailyOption[] {
  return challenge.options
    .slice()
    .sort((a, b) => hashSeed(day, challenge.id, a.id) - hashSeed(day, challenge.id, b.id));
}

export function percentileFor(challenge: DailyChallenge, optionId: string): number {
  const mine = optionById(challenge, optionId);
  if (!mine) return 0;
  const worse = challenge.options
    .filter((o) => o.score < mine.score)
    .reduce((sum, o) => sum + o.popularity, 0);
  const same = challenge.options
    .filter((o) => o.score === mine.score)
    .reduce((sum, o) => sum + o.popularity, 0);
  return Math.round((worse + same * 0.5) * 100);
}

export const GRADE_WORD: Record<GradeColor, string> = {
  green: "ELITE",
  yellow: "SOLID",
  orange: "COSTLY",
  red: "MISS",
};

export const GRADE_EMOJI: Record<GradeColor, string> = {
  green: "🟩",
  yellow: "🟨",
  orange: "🟧",
  red: "🟥",
};

export function yesterday(date: string): string {
  const [y, m, d] = date.split("-").map(Number);
  const dt = new Date(Date.UTC(y, (m ?? 1) - 1, d ?? 1));
  dt.setUTCDate(dt.getUTCDate() - 1);
  return dt.toISOString().slice(0, 10);
}

export function recordedCorrectStreaks(results: DailyResult[]): { current: number; best: number } {
  const recorded = [...results]
    .filter((row, index, rows) => rows.findIndex((candidate) => candidate.date === row.date) === index)
    .sort((a, b) => a.date.localeCompare(b.date));
  let current = 0;
  let best = 0;
  let previousDate: string | null = null;
  for (const result of recorded) {
    const contiguous = previousDate !== null && yesterday(result.date) === previousDate;
    current = result.grade === "green" ? (contiguous ? current + 1 : 1) : 0;
    best = Math.max(best, current);
    previousDate = result.date;
  }
  return { current, best };
}

export function archiveBoardsBefore(today: string): Array<{ day: string; puzzle: number; challengeId: string }> {
  const end = new Date(`${today}T00:00:00Z`);
  const boards: Array<{ day: string; puzzle: number; challengeId: string }> = [];
  for (let time = DAILY_EPOCH; time < end.getTime(); time += 86400000) {
    const date = new Date(time);
    boards.push({ day: utcDay(date), puzzle: puzzleNumber(date), challengeId: challengeIdForDate(date) });
  }
  return boards.reverse();
}

export function nextDailyReset(now: Date): { at: Date; remainingMs: number } {
  const at = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + 1));
  return { at, remainingMs: Math.max(0, at.getTime() - now.getTime()) };
}

export function nextStreak(lastPlayed: string | null, streak: number, today: string): number {
  if (lastPlayed === today) return streak;
  if (lastPlayed === yesterday(today)) return streak + 1;
  return 1;
}

export function advanceDailyProgress(input: {
  lastPlayed: string | null;
  streak: number;
  freezeTokens: number;
  frozenDates: string[];
  today: string;
  completedBefore: number;
}) {
  if (input.lastPlayed === input.today) return { streak: input.streak, freezeTokens: input.freezeTokens, frozenDates: input.frozenDates };
  const prior = yesterday(input.today);
  const missed = yesterday(prior);
  const useFreeze = input.lastPlayed === missed && input.freezeTokens > 0;
  const streak = input.lastPlayed === prior || useFreeze ? input.streak + 1 : 1;
  const earned = (input.completedBefore + 1) % 7 === 0 ? 1 : 0;
  return {
    streak,
    freezeTokens: Math.min(2, input.freezeTokens - (useFreeze ? 1 : 0) + earned),
    frozenDates: useFreeze ? [...input.frozenDates, prior].slice(-30) : input.frozenDates,
  };
}

export type DailyChoiceResult =
  | { status: "accepted"; profile: Profile; result: DailyResult }
  | { status: "already-played" | "stale-board" | "board-mismatch" | "unknown-option"; profile: Profile };

export function applyDailyChoice(profile: Profile, input: {
  day: string;
  challengeId: string;
  optionId: string;
  currentDay: string;
}): DailyChoiceResult {
  if (profile.daily.results.some((row) => row.date === input.day)) {
    return { status: "already-played", profile };
  }
  if (input.currentDay !== input.day) return { status: "stale-board", profile };

  const { challenge, puzzle } = challengeForDate(new Date(`${input.day}T12:00:00Z`));
  if (challenge.id !== input.challengeId) return { status: "board-mismatch", profile };
  const option = optionById(challenge, input.optionId);
  if (!option) return { status: "unknown-option", profile };

  const completedBefore = profile.daily.completedCount
    ?? new Set(profile.daily.results.map((row) => row.date)).size;
  const progress = advanceDailyProgress({
    lastPlayed: profile.daily.lastPlayed,
    streak: profile.daily.streak,
    freezeTokens: profile.daily.freezeTokens ?? 0,
    frozenDates: profile.daily.frozenDates ?? [],
    today: input.day,
    completedBefore,
  });
  const result: DailyResult = {
    date: input.day,
    puzzle,
    challengeId: challenge.id,
    optionId: option.id,
    grade: option.grade,
    percentile: option.score,
    echo: option.echo,
    outcomeSnapshot: option.simulation ? structuredClone(option.simulation) : undefined,
  };
  const retainedCorrect = recordedCorrectStreaks(profile.daily.results);
  const priorCorrect = profile.daily.correctStreak ?? retainedCorrect.current;
  const priorBestCorrect = profile.daily.bestCorrectStreak ?? retainedCorrect.best;
  const correctStreak = option.grade === "green"
    ? (profile.daily.lastPlayed === yesterday(input.day) ? priorCorrect + 1 : 1)
    : 0;
  return {
    status: "accepted",
    result,
    profile: {
      ...profile,
      daily: {
        ...profile.daily,
        streak: progress.streak,
        bestStreak: Math.max(profile.daily.bestStreak, progress.streak),
        correctStreak,
        bestCorrectStreak: Math.max(priorBestCorrect, correctStreak),
        lastPlayed: input.day,
        freezeTokens: progress.freezeTokens,
        frozenDates: progress.frozenDates,
        completedCount: completedBefore + 1,
        results: [...profile.daily.results, result].slice(-180),
      },
    },
  };
}

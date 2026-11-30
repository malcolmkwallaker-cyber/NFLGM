import { HISTORIC_TURNAROUNDS } from "@/lib/data/historic-turnarounds";
import type { Profile, SeasonState } from "@/lib/types";

type AchievementId = NonNullable<Profile["progression"]>["achievements"][number]["id"];

export const ACHIEVEMENT_CATALOG: Array<{ id: AchievementId; name: string; criterion: string }> = [
  { id: "season-complete", name: "Full season", criterion: "Complete one newly recorded season." },
  { id: "winning-season", name: "Winning office", criterion: "Complete a season with more wins than losses." },
  { id: "playoff-builder", name: "January football", criterion: "Complete a season that reaches the simulated playoffs." },
  { id: "champion", name: "Champion", criterion: "Win the simulated championship." },
  { id: "turnaround-target", name: "Turnaround delivered", criterion: "Meet the published win target on an exact Historic Turnaround board." },
];

export const CLASSIC_MASTERY_TIERS = [
  { id: "bronze", name: "Bronze historian", required: 1 },
  { id: "silver", name: "Silver historian", required: 3 },
  { id: "gold", name: "Gold historian", required: 6 },
] as const;

export function recordCompletedProgression(
  profile: Profile,
  before: SeasonState,
  completed: SeasonState,
  earnedAt = new Date().toISOString(),
): Profile {
  if (before.grade || !completed.grade || (completed.phase !== "recap" && completed.phase !== "fired")) return profile;
  const progression = structuredClone(profile.progression ?? { achievements: [], classicCompletions: [] });
  const grade = completed.grade;
  const additions: Array<{ id: AchievementId; detail: string }> = [
    { id: "season-complete", detail: `${completed.year} ${completed.teamId}: ${grade.wins}-${grade.losses}, grade ${grade.letter}.` },
  ];
  if (grade.wins > grade.losses) additions.push({ id: "winning-season", detail: `${completed.year} ${completed.teamId}: ${grade.wins}-${grade.losses}.` });
  if (grade.round !== "missed") additions.push({ id: "playoff-builder", detail: `${completed.year} ${completed.teamId}: ${grade.round}.` });
  if (grade.champ) additions.push({ id: "champion", detail: `${completed.year} ${completed.teamId}: simulated champion.` });

  const turnaroundId = typeof completed.flags.turnaroundScenarioId === "string" ? completed.flags.turnaroundScenarioId : null;
  const turnaround = turnaroundId ? HISTORIC_TURNAROUNDS.find((scenario) => scenario.id === turnaroundId) : null;
  if (turnaround && grade.wins >= turnaround.objectiveWins) {
    additions.push({ id: "turnaround-target", detail: `${turnaround.title}: ${grade.wins} wins against a ${turnaround.objectiveWins}-win target.` });
  }
  for (const addition of additions) {
    if (!progression.achievements.some((row) => row.id === addition.id)) {
      progression.achievements.push({ ...addition, earnedAt, seasonId: completed.id });
    }
  }

  const scenarioId = turnaroundId ?? completed.historicalId;
  const kind = turnaroundId ? "turnaround" as const : completed.mode === "historical" && completed.historicalId ? "historical" as const : null;
  if (scenarioId && kind && !progression.classicCompletions.some((row) => row.seasonId === completed.id)) {
    progression.classicCompletions.push({ seasonId: completed.id, kind, scenarioId, completedAt: earnedAt, wins: grade.wins, losses: grade.losses });
  }
  return { ...profile, progression };
}

export function classicMastery(profile: Profile) {
  const distinct = new Set((profile.progression?.classicCompletions ?? []).map((row) => `${row.kind}:${row.scenarioId}`)).size;
  const earned = CLASSIC_MASTERY_TIERS.filter((tier) => distinct >= tier.required);
  return { distinct, earned, next: CLASSIC_MASTERY_TIERS.find((tier) => distinct < tier.required) ?? null };
}

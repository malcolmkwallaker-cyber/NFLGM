import type { PlayoffRound } from "@/lib/types";
import { historicalTurnaroundRoster } from "@/lib/data/historical-rosters";
import { hashSeed } from "@/lib/engine/rng";
import { createSeason, ownerNote } from "@/lib/engine/season";
import { teamRatings } from "@/lib/engine/ratings";

export const DALLAS_2010_MODELED_BUDGET = 225;

export const LEGACY_HISTORIC_TURNAROUND_RULES_VERSION = "historic-turnaround-v2-original-rosters";
export const CALIBRATED_HISTORIC_TURNAROUND_RULES_VERSION = "historic-turnaround-v3-calibrated-difficulty";
export const NEED_AWARE_HISTORIC_TURNAROUND_RULES_VERSION = "historic-turnaround-v4-need-aware-market";
export const STAFF_BUDGET_HISTORIC_TURNAROUND_RULES_VERSION = "historic-turnaround-v5-staff-budget-fit";
export const HISTORIC_TURNAROUND_RULES_VERSION = "historic-turnaround-v6-rookie-development";
export const ROOKIE_DEVELOPMENT_RULES_START_DATE = "2026-12-01";
export const HISTORIC_TURNAROUND_RULES_VERSIONS = [
  LEGACY_HISTORIC_TURNAROUND_RULES_VERSION,
  CALIBRATED_HISTORIC_TURNAROUND_RULES_VERSION,
  NEED_AWARE_HISTORIC_TURNAROUND_RULES_VERSION,
  STAFF_BUDGET_HISTORIC_TURNAROUND_RULES_VERSION,
  HISTORIC_TURNAROUND_RULES_VERSION,
] as const;
export type HistoricTurnaroundRulesVersion = (typeof HISTORIC_TURNAROUND_RULES_VERSIONS)[number];
export const HISTORIC_TURNAROUND_EPOCH = Date.UTC(2026, 9, 23);

const TURNAROUND_STRENGTH_ADJUSTMENT: Record<string, number> = {
  "det-2008": -2.5,
  "cle-2017": -2.5,
  "cle-2019": 0,
  "tb-1976": -1,
  "phi-2011": -1.5,
  "dal-2010": -6,
  "den-2022": -1.5,
  "hou-2013": -5,
};

export type HistoricTurnaroundScenario = {
  id: string;
  status: "fixture" | "verified";
  season: number;
  teamId: string;
  title: string;
  setup: string;
  actualWins: number;
  actualLosses: number;
  actualGames: number;
  actualOutcome: string;
  objectiveWins: number;
  initialStateHash: string;
  verifiedAt?: string;
  sources: string[];
};

export type TurnaroundResult = {
  finalWins: number;
  finalLosses: number;
  playoffRound: PlayoffRound;
  gradeScore: number;
  ownerConfidence: number;
};

export type TurnaroundScore = {
  total: number;
  winImprovement: number;
  playoffBonus: number;
  gradeAdjustment: number;
  ownerAdjustment: number;
};

export function createHistoricTurnaroundSeason(
  scenario: HistoricTurnaroundScenario,
  gmName: string,
  seed: number,
  day: string,
  rulesVersion: HistoricTurnaroundRulesVersion = HISTORIC_TURNAROUND_RULES_VERSION,
) {
  const season = createSeason({ teamId: scenario.teamId, gmName, seed });
  const definition = historicalTurnaroundRoster(scenario.id);
  if (!definition) throw new Error(`No original roster is available for ${scenario.id}`);
  const opponentRatings = Object.fromEntries(
    Object.keys(season.teams)
      .filter((teamId) => teamId !== scenario.teamId)
      .map((teamId) => [teamId, teamRatings(season, teamId)]),
  );
  season.teams[scenario.teamId].roster = structuredClone(definition.roster);
  if (scenario.id === "dal-2010") {
    season.capMode = "payroll";
    season.capLimit = DALLAS_2010_MODELED_BUDGET;
    season.flags.financialModel = "simulated-team-budget";
    season.flags.financialModelVersion = "turnaround-economy-v1";
  }
  if (scenario.season < 2020) {
    season.directory = season.directory.map((team) => team.id === "WAS" ? { ...team, name: "Redskins" } : team);
  }
  for (const [teamId, ratings] of Object.entries(opponentRatings)) {
    season.teams[teamId].roster = [];
    season.teams[teamId].lockOff = ratings.off;
    season.teams[teamId].lockDef = ratings.def;
  }
  season.year = scenario.season;
  season.owner.note = ownerNote(season.owner.priority, scenario.season);
  season.historicalTitle = scenario.title;
  season.flags.turnaroundScenarioId = scenario.id;
  season.flags.turnaroundDate = day;
  season.flags.turnaroundRulesVersion = rulesVersion;
  if (rulesVersion !== LEGACY_HISTORIC_TURNAROUND_RULES_VERSION) {
    season.flags.turnaroundDifficultyVersion = "turnaround-difficulty-v1";
    season.flags.turnaroundStrengthAdjustment = TURNAROUND_STRENGTH_ADJUSTMENT[scenario.id] ?? 0;
  }
  if (![NEED_AWARE_HISTORIC_TURNAROUND_RULES_VERSION, STAFF_BUDGET_HISTORIC_TURNAROUND_RULES_VERSION, HISTORIC_TURNAROUND_RULES_VERSION].includes(rulesVersion)) delete season.flags.marketModelVersion;
  if (![STAFF_BUDGET_HISTORIC_TURNAROUND_RULES_VERSION, HISTORIC_TURNAROUND_RULES_VERSION].includes(rulesVersion)) delete season.flags.staffModelVersion;
  if (rulesVersion !== HISTORIC_TURNAROUND_RULES_VERSION) {
    delete season.flags.rookieDevelopmentVersion;
    delete season.flags.draftGradeVersion;
  }
  season.flags.turnaroundSeed = seed;
  season.flags.historicalRosterScenarioId = definition.scenarioId;
  season.flags.historicalRosterConvention = definition.convention;
  season.flags.historicalRosterSources = definition.sources.join("|");
  season.flags.historicalValuesEstimated = true;
  return season;
}

const PLAYOFF_BONUS: Record<PlayoffRound, number> = {
  missed: 0,
  wildcard: 50,
  divisional: 100,
  conference: 160,
  superbowl: 250,
  champion: 350,
};

function utcDayNumber(date: Date): number {
  const utc = Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate());
  return Math.floor((utc - HISTORIC_TURNAROUND_EPOCH) / 86400000);
}

export function isPublishableHistoricScenario(scenario: HistoricTurnaroundScenario): boolean {
  return (
    scenario.status === "verified" &&
    Boolean(scenario.verifiedAt) &&
    scenario.sources.length > 0 &&
    scenario.sources.every((source) => /^https:\/\//.test(source))
  );
}

export function isSupportedHistoricTurnaroundRulesVersion(value: string): value is HistoricTurnaroundRulesVersion {
  return HISTORIC_TURNAROUND_RULES_VERSIONS.some((version) => version === value);
}

export function historicTurnaroundRulesForDate(date: Date): HistoricTurnaroundRulesVersion {
  return date.toISOString().slice(0, 10) >= ROOKIE_DEVELOPMENT_RULES_START_DATE
    ? HISTORIC_TURNAROUND_RULES_VERSION
    : STAFF_BUDGET_HISTORIC_TURNAROUND_RULES_VERSION;
}

export function historicScenarioForDate(
  date: Date,
  scenarios: HistoricTurnaroundScenario[],
  rulesVersion: HistoricTurnaroundRulesVersion = HISTORIC_TURNAROUND_RULES_VERSION,
): { scenario: HistoricTurnaroundScenario; seed: number; challengeNumber: number } {
  const publishable = scenarios.filter(isPublishableHistoricScenario);
  if (!publishable.length) throw new Error("No verified historic turnaround scenarios are available.");
  const challengeNumber = utcDayNumber(date);
  const index = ((challengeNumber % publishable.length) + publishable.length) % publishable.length;
  const scenario = publishable[index];
  const dateKey = date.toISOString().slice(0, 10);
  return {
    scenario,
    challengeNumber,
    seed: hashSeed(rulesVersion, scenario.id, scenario.initialStateHash, dateKey),
  };
}

export function scoreHistoricTurnaround(
  scenario: Pick<HistoricTurnaroundScenario, "actualWins" | "actualGames">,
  result: TurnaroundResult,
): TurnaroundScore {
  const simulatedGames = result.finalWins + result.finalLosses;
  const normalizedBaselineWins = (scenario.actualWins / scenario.actualGames) * simulatedGames;
  const winImprovement = Math.round((result.finalWins - normalizedBaselineWins) * 35);
  const playoffBonus = PLAYOFF_BONUS[result.playoffRound];
  const gradeAdjustment = (result.gradeScore - 60) * 2;
  const ownerAdjustment = result.ownerConfidence - 50;
  const total = Math.max(0, Math.min(1000, Math.round(400 + winImprovement + playoffBonus + gradeAdjustment + ownerAdjustment)));
  return { total, winImprovement, playoffBonus, gradeAdjustment, ownerAdjustment };
}

import { HISTORIC_TURNAROUNDS } from "@/lib/data/historic-turnarounds";
import {
  historicScenarioForDate,
  isPublishableHistoricScenario,
  isSupportedHistoricTurnaroundRulesVersion,
  type HistoricTurnaroundRulesVersion,
} from "@/lib/engine/historic-turnaround";

export const TURNAROUND_CHALLENGE_VERSION = "RTRT1";

export type TurnaroundChallenge = {
  date: string;
  scenarioId: string;
  rulesVersion: HistoricTurnaroundRulesVersion;
  seed: number;
};

function checksum(value: string) {
  let hash = 2166136261;
  for (let index = 0; index < value.length; index += 1) {
    hash ^= value.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return (hash >>> 0).toString(36);
}

function validDate(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const parsed = new Date(`${value}T00:00:00Z`);
  return Number.isFinite(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
}

export function encodeTurnaroundChallenge(input: TurnaroundChallenge): string {
  const body = [TURNAROUND_CHALLENGE_VERSION, input.date, input.scenarioId, input.rulesVersion, String(input.seed)].join("|");
  return `${body}|${checksum(body)}`;
}

export function decodeTurnaroundChallenge(value: string, today = new Date().toISOString().slice(0, 10)):
  | { status: "accepted"; challenge: TurnaroundChallenge; scenario: (typeof HISTORIC_TURNAROUNDS)[number] }
  | { status: "invalid"; reason: string } {
  if (value.length > 512) return { status: "invalid", reason: "That challenge link is too long." };
  const [version, date, scenarioId, rulesVersion, seedText, suppliedChecksum, ...extra] = value.split("|");
  const body = [version, date, scenarioId, rulesVersion, seedText].join("|");
  if (extra.length || !suppliedChecksum || suppliedChecksum !== checksum(body)) return { status: "invalid", reason: "That challenge link is damaged or incomplete." };
  if (version !== TURNAROUND_CHALLENGE_VERSION || !validDate(date) || date > today) return { status: "invalid", reason: "That challenge date is not available." };
  if (!isSupportedHistoricTurnaroundRulesVersion(rulesVersion)) return { status: "invalid", reason: "That challenge uses an incompatible rules version." };
  const seed = Number(seedText);
  if (!Number.isSafeInteger(seed)) return { status: "invalid", reason: "That challenge seed is invalid." };
  const scenario = HISTORIC_TURNAROUNDS.find((item) => item.id === scenarioId);
  if (!scenario || !isPublishableHistoricScenario(scenario)) return { status: "invalid", reason: "That scenario is not an approved published setup." };
  const scheduled = historicScenarioForDate(new Date(`${date}T12:00:00Z`), HISTORIC_TURNAROUNDS, rulesVersion);
  if (scheduled.scenario.id !== scenarioId || scheduled.seed !== seed) return { status: "invalid", reason: "The scenario, date, and seed do not match the approved board." };
  return { status: "accepted", challenge: { date, scenarioId, rulesVersion, seed }, scenario };
}

export function turnaroundChallengePath(input: TurnaroundChallenge) {
  return `/turnaround/?challenge=${encodeURIComponent(encodeTurnaroundChallenge(input))}`;
}

import { migrateProfile, freshProfile } from "@/lib/storage";
import type { DailyResult, Profile, SeasonState } from "@/lib/types";

const PREFIX = "RTRSAVE1";
const KIND = "run-the-roster-local-save";
const MAX_CODE_LENGTH = 4_000_000;

type PortableProfile = Omit<Profile, "email" | "pro">;

type LocalSaveEnvelope = {
  kind: typeof KIND;
  version: 1;
  exportedAt: string;
  profile: PortableProfile;
};

export type LocalSaveDecodeResult =
  | { ok: true; profile: Profile; exportedAt: string }
  | { ok: false; error: string };

function checksum(value: string): string {
  let hash = 0x811c9dc5;
  for (const byte of new TextEncoder().encode(value)) {
    hash ^= byte;
    hash = Math.imul(hash, 0x01000193) >>> 0;
  }
  return hash.toString(16).padStart(8, "0");
}

function encodeBase64Url(value: string): string {
  const bytes = new TextEncoder().encode(value);
  let binary = "";
  for (let index = 0; index < bytes.length; index += 0x8000) {
    binary += String.fromCharCode(...bytes.subarray(index, index + 0x8000));
  }
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function decodeBase64Url(value: string): string {
  const padded = value.replace(/-/g, "+").replace(/_/g, "/").padEnd(Math.ceil(value.length / 4) * 4, "=");
  const binary = atob(padded);
  return new TextDecoder().decode(Uint8Array.from(binary, (character) => character.charCodeAt(0)));
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function validDailyResult(value: unknown): value is DailyResult {
  if (!isRecord(value)) return false;
  return /^\d{4}-\d{2}-\d{2}$/.test(String(value.date ?? ""))
    && Number.isInteger(value.puzzle)
    && typeof value.challengeId === "string"
    && typeof value.optionId === "string"
    && ["green", "yellow", "orange", "red"].includes(String(value.grade))
    && typeof value.percentile === "number"
    && typeof value.echo === "string";
}

function validSeason(value: unknown): value is SeasonState {
  if (value === null) return true;
  if (!isRecord(value) || value.version !== 1) return false;
  const phases = ["intro", "staff", "cap", "fa", "trade", "draft", "camp", "regular", "playoffs", "recap", "fired"];
  return typeof value.id === "string"
    && Number.isInteger(value.seed)
    && Number.isInteger(value.year)
    && typeof value.teamId === "string"
    && phases.includes(String(value.phase))
    && Array.isArray(value.directory)
    && isRecord(value.teams)
    && Array.isArray(value.results)
    && Array.isArray(value.decisions)
    && Array.isArray(value.log)
    && isRecord(value.meters)
    && Object.values(value.teams).every((team) => isRecord(team) && Array.isArray(team.roster));
}

function validPortableProfile(value: unknown): value is PortableProfile {
  if (!isRecord(value) || value.version !== 1) return false;
  if ("email" in value || "pro" in value) return false;
  if (typeof value.name !== "string" || value.name.length > 64 || !isRecord(value.settings) || !isRecord(value.daily)) return false;
  const daily = value.daily;
  if (!Array.isArray(daily.results) || daily.results.length > 180 || !daily.results.every(validDailyResult)) return false;
  if (!Number.isFinite(daily.streak) || !Number.isFinite(daily.bestStreak)) return false;
  if (!["season", "career", null].includes(value.active as "season" | "career" | null)) return false;
  if (!validSeason(value.season)) return false;
  if (value.career !== null) {
    if (!isRecord(value.career) || value.career.id === undefined || !Array.isArray(value.career.history) || !validSeason(value.career.season)) return false;
  }
  if (!Array.isArray(value.leagues) || value.leagues.length > 100) return false;
  if (value.turnaroundBests !== undefined) {
    if (!Array.isArray(value.turnaroundBests) || value.turnaroundBests.length > 52) return false;
    if (!value.turnaroundBests.every((row) => isRecord(row)
      && /^\d{4}-\d{2}-\d{2}$/.test(String(row.challengeDate ?? ""))
      && typeof row.scenarioId === "string"
      && typeof row.rulesVersion === "string"
      && Number.isInteger(row.seed)
      && Number.isInteger(row.score)
      && (row.score as number) >= 0
      && (row.score as number) <= 1000
      && Number.isInteger(row.finalWins)
      && (row.finalWins as number) >= 0
      && Number.isInteger(row.finalLosses)
      && (row.finalLosses as number) >= 0
      && ["missed", "wildcard", "divisional", "conference", "superbowl", "champion"].includes(String(row.playoffRound))
      && typeof row.completedAt === "string"
      && Number.isFinite(Date.parse(row.completedAt)))) return false;
  }
  if (value.progression !== undefined) {
    if (!isRecord(value.progression) || !Array.isArray(value.progression.achievements) || !Array.isArray(value.progression.classicCompletions)) return false;
    if (value.progression.achievements.length > 5 || value.progression.classicCompletions.length > 100) return false;
    if (!value.progression.achievements.every((row) => isRecord(row)
      && ["season-complete", "winning-season", "playoff-builder", "champion", "turnaround-target"].includes(String(row.id))
      && typeof row.earnedAt === "string" && Number.isFinite(Date.parse(row.earnedAt))
      && typeof row.seasonId === "string" && typeof row.detail === "string")) return false;
    if (!value.progression.classicCompletions.every((row) => isRecord(row)
      && typeof row.seasonId === "string"
      && ["historical", "turnaround"].includes(String(row.kind))
      && typeof row.scenarioId === "string"
      && typeof row.completedAt === "string" && Number.isFinite(Date.parse(row.completedAt))
      && Number.isInteger(row.wins) && (row.wins as number) >= 0
      && Number.isInteger(row.losses) && (row.losses as number) >= 0)) return false;
  }
  return true;
}

export function exportLocalSave(profile: Profile, exportedAt = new Date().toISOString()): string {
  const portable = Object.fromEntries(
    Object.entries(structuredClone(profile)).filter(([key]) => key !== "email" && key !== "pro"),
  ) as PortableProfile;
  const envelope: LocalSaveEnvelope = { kind: KIND, version: 1, exportedAt, profile: portable };
  const json = JSON.stringify(envelope);
  return `${PREFIX}.${encodeBase64Url(json)}.${checksum(json)}`;
}

export function decodeLocalSave(code: string): LocalSaveDecodeResult {
  const trimmed = code.trim();
  if (!trimmed || trimmed.length > MAX_CODE_LENGTH) return { ok: false, error: "That save code is empty or too large." };
  const [prefix, payload, claimedChecksum, extra] = trimmed.split(".");
  if (prefix !== PREFIX || !payload || !claimedChecksum || extra !== undefined) return { ok: false, error: "This is not a supported RTRSAVE1 code." };
  try {
    const json = decodeBase64Url(payload);
    if (checksum(json) !== claimedChecksum) return { ok: false, error: "The save code is damaged or incomplete." };
    const envelope = JSON.parse(json) as unknown;
    if (!isRecord(envelope) || envelope.kind !== KIND || envelope.version !== 1 || typeof envelope.exportedAt !== "string" || !Number.isFinite(Date.parse(envelope.exportedAt)) || !validPortableProfile(envelope.profile)) {
      return { ok: false, error: "The save code has an incompatible or invalid profile." };
    }
    const restored = migrateProfile({
      ...freshProfile(envelope.profile.name),
      ...envelope.profile,
      email: "",
      pro: false,
    });
    if (!validSeason(restored.season) || (restored.career && !validSeason(restored.career.season))) {
      return { ok: false, error: "The save code could not be safely restored." };
    }
    return { ok: true, profile: restored, exportedAt: envelope.exportedAt };
  } catch {
    return { ok: false, error: "The save code is malformed or incompatible." };
  }
}

export function profileHasSaveCollision(profile: Profile): boolean {
  return Boolean(profile.season || profile.career || profile.daily.results.length || profile.leagues.length);
}

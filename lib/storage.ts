import type { Profile } from "@/lib/types";
import { ensureMinimumRoster, ensureProspectDetails, ensureStaffBudget, restoreWeeklyDecision } from "@/lib/engine/season";
import { recordCompletedSeason } from "@/lib/engine/career";
import { normalizeGmName } from "@/lib/gm-name";
import { recordedCorrectStreaks } from "@/lib/engine/daily";

export const STORAGE_KEY = "nfl-gm-career-v1";

export function freshProfile(name = "GM"): Profile {
  return {
    version: 1,
    name: normalizeGmName(name),
    pro: false,
    email: "",
    settings: { experimentalNarrative: false, testerMode: false, soundEnabled: true, soundVolume: 0.45 },
    daily: { streak: 0, bestStreak: 0, correctStreak: 0, bestCorrectStreak: 0, lastPlayed: null, freezeTokens: 0, frozenDates: [], completedCount: 0, results: [] },
    active: null,
    season: null,
    career: null,
    leagues: [],
    turnaroundBests: [],
    progression: { achievements: [], classicCompletions: [] },
  };
}

export function loadProfile(): Profile {
  if (typeof window === "undefined") return freshProfile();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return freshProfile();
    const parsed = JSON.parse(raw) as Profile;
    if (parsed.version !== 1) return freshProfile();
    const daily = { ...freshProfile().daily, ...parsed.daily };
    if (!Object.prototype.hasOwnProperty.call(parsed.daily ?? {}, "completedCount")) delete daily.completedCount;
    if (!Object.prototype.hasOwnProperty.call(parsed.daily ?? {}, "correctStreak")) delete daily.correctStreak;
    if (!Object.prototype.hasOwnProperty.call(parsed.daily ?? {}, "bestCorrectStreak")) delete daily.bestCorrectStreak;
    return migrateProfile({ ...freshProfile(), ...parsed, daily });
  } catch {
    return freshProfile();
  }
}

export function migrateProfile(profile: Profile): Profile {
  const next = structuredClone(profile);
  next.name = normalizeGmName(next.name);
  if (next.season) next.season.gmName = normalizeGmName(next.season.gmName || next.name);
  if (next.career) {
    next.career.gmName = normalizeGmName(next.career.gmName || next.name);
    next.career.season.gmName = normalizeGmName(next.career.season.gmName || next.career.gmName);
  }
  next.settings = { ...freshProfile().settings, ...next.settings };
  next.settings.soundEnabled ??= true;
  next.settings.soundVolume = Math.max(0, Math.min(1, Number(next.settings.soundVolume ?? 0.45)));
  const tutorial = next.settings.gameplayTutorial;
  if (tutorial && (!tutorial.seasonId || !["pending", "active", "completed", "dismissed"].includes(tutorial.status))) {
    delete next.settings.gameplayTutorial;
  }
  next.daily.freezeTokens ??= 0;
  next.daily.frozenDates ??= [];
  const recordedCorrect = recordedCorrectStreaks(next.daily.results);
  next.daily.correctStreak ??= recordedCorrect.current;
  next.daily.bestCorrectStreak ??= recordedCorrect.best;
  next.turnaroundBests ??= [];
  next.progression ??= { achievements: [], classicCompletions: [] };
  // Retained dates are a lower bound for legacy lifetime progress. Never infer
  // completions beyond the 180 rows we actually have and never backfill rewards.
  next.daily.completedCount ??= new Set(next.daily.results.map((row) => row.date)).size;
  const seasons = [next.season, next.career?.season].filter((season) => season !== null && season !== undefined);
  for (const season of seasons) {
    season.meterHistory ??= [{
      year: season.year,
      week: season.week,
      phase: season.phase,
      owner: season.meters.owner,
      fans: season.meters.fans,
      locker: season.meters.locker,
      label: "History begins from this saved value",
    }];
    ensureProspectDetails(season);
    ensureStaffBudget(season);
    season.restructuredIds ??= [];
    season.sentPicks ??= [];
    season.buyProposal ??= null;
    season.franchiseTagUsed ??= false;
    season.faPool ??= [];
    season.faNegotiation ??= null;
    season.faNegotiatedIds ??= [];
    season.teamCapLiabilities ??= {
      [season.teamId]: { deadMoney: season.deadMoney, futureDead: season.futureDead },
    };
    restoreWeeklyDecision(season);
    if (season.phase !== "camp") continue;
    ensureMinimumRoster(season, season.teamId);
    for (const teamId of Object.keys(season.teams)) {
      if (teamId !== season.teamId) ensureMinimumRoster(season, teamId);
    }
    // Camp picks are an uncommitted review batch, never replay them after a reload.
    season.campCutIds = [];
  }
  if (next.career) next.career = recordCompletedSeason(next.career);
  return next;
}

export function saveProfile(profile: Profile) {
  if (typeof window === "undefined") return false;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(profile));
    return true;
  } catch {
    // The in-memory session remains playable when storage is unavailable.
    return false;
  }
}

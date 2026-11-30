import type { Player, Pos, SeasonState, StaffMember } from "@/lib/types";
import { clamp } from "@/lib/engine/rng";

const OFF_POS: Pos[] = ["QB", "RB", "WR", "TE", "OL"];

export function effectiveOvr(p: Player): number {
  if (p.injured) return Math.round(p.ovr * 0.72);
  if (p.limited) return Math.round(p.ovr * 0.88);
  return p.ovr;
}

export const rotationSlots: Record<Pos, number> = { QB: 1, RB: 1, WR: 2, TE: 1, OL: 3, DL: 2, EDGE: 2, LB: 2, CB: 2, S: 1, K: 1 };

function best(roster: Player[], pos: Pos, promotedId?: string): number {
  const list = roster
    .filter((p) => p.pos === pos)
    .sort((a, b) => Number(b.id === promotedId) - Number(a.id === promotedId) || effectiveOvr(b) - effectiveOvr(a));
  if (!list.length) return 64;
  const take = list.slice(0, rotationSlots[pos]);
  return take.reduce((s, player) => s + effectiveOvr(player), 0) / take.length;
}

const SCHEME_POSITIONS: Record<string, Pos[]> = {
  "Outside zone": ["OL", "RB"],
  "Wide zone": ["OL", "RB"],
  "Shanahan tree": ["OL", "RB", "TE"],
  "Play-action": ["QB", "OL", "TE"],
  "Under center": ["OL", "TE", "RB"],
  Power: ["OL", "RB", "TE"],
  "Gap scheme": ["OL", "RB"],
  Spread: ["QB", "WR"],
  "Air raid": ["QB", "WR", "OL"],
  RPO: ["QB", "WR", "RB"],
  "Match quarters": ["CB", "S"],
  "Wide-9": ["EDGE", "DL"],
  "Two-high": ["S", "CB", "LB"],
  "Odd front": ["DL", "LB", "EDGE"],
  "Cover 3": ["CB", "S", "LB"],
  "Man heavy": ["CB", "EDGE"],
};

export function staffSchemeFit(roster: Player[], member: StaffMember): { score: number; label: string; detail: string; bonus: number } {
  const positions = SCHEME_POSITIONS[member.scheme];
  if (!positions) {
    const score = Math.max(1, Math.min(5, member.development));
    return { score, label: score >= 4 ? "Strong" : score === 3 ? "Mixed" : "Thin", detail: "Scouting reach and development", bonus: 0 };
  }
  const rating = positions.reduce((sum, pos) => sum + best(roster, pos), 0) / positions.length;
  const score = clamp(Math.round((rating - 64) / 4), 1, 5);
  return {
    score,
    label: score >= 5 ? "Excellent" : score === 4 ? "Good" : score === 3 ? "Mixed" : "Poor",
    detail: `${positions.join(" / ")} personnel`,
    bonus: (score - 3) * 0.25,
  };
}

export function offenseRating(roster: Player[], staff?: Partial<{ hc: StaffMember; oc: StaffMember }>, extras = 0, promotedId?: string): number {
  const qb = best(roster, "QB", promotedId);
  const skill =
    best(roster, "RB", promotedId) * 0.18 +
    best(roster, "WR", promotedId) * 0.42 +
    best(roster, "TE", promotedId) * 0.16 +
    best(roster, "OL", promotedId) * 0.24;
  let rating = qb * 0.42 + skill * 0.58;
  if (staff?.hc) rating += (staff.hc.leadership - 3) * 0.7;
  if (staff?.oc) rating += (staff.oc.aggression - 3) * 0.35 + (staff.oc.development - 3) * 0.25;
  return clamp(rating + extras, 50, 99);
}

export function defenseRating(roster: Player[], staff?: Partial<{ hc: StaffMember; dc: StaffMember }>, extras = 0, promotedId?: string): number {
  const front =
    best(roster, "DL", promotedId) * 0.34 +
    best(roster, "EDGE", promotedId) * 0.36 +
    best(roster, "LB", promotedId) * 0.3;
  const cover = best(roster, "CB", promotedId) * 0.62 + best(roster, "S", promotedId) * 0.38;
  let rating = front * 0.55 + cover * 0.45;
  if (staff?.hc) rating += (staff.hc.leadership - 3) * 0.55;
  if (staff?.dc) rating += (staff.dc.aggression - 3) * 0.4 + (staff.dc.leadership - 3) * 0.3;
  return clamp(rating + extras, 50, 99);
}

export function teamRatings(state: SeasonState, teamId: string): { off: number; def: number } {
  const team = state.teams[teamId];
  if (!team) return { off: 70, def: 70 };
  if (team.lockOff && team.lockDef && team.roster.length === 0) {
    return { off: team.lockOff, def: team.lockDef };
  }
  const mine = teamId === state.teamId;
  const staff = mine ? state.staff : undefined;
  const chem = mine ? (state.meters.locker - 65) * 0.045 : 0;
  const ident =
    mine && state.identity === "aggressive" ? 1.1 : mine && state.identity === "conservative" ? -0.4 : 0;
  const turnaroundAdjustment = mine && state.flags?.turnaroundDifficultyVersion === "turnaround-difficulty-v1"
    ? Number(state.flags?.turnaroundStrengthAdjustment ?? 0)
    : 0;
  const mod = mine ? state.teamMod + turnaroundAdjustment : 0;
  const focus = mine && state.phase === "regular";
  const promotedId = focus && typeof state.flags["weekly-promotion"] === "string" ? state.flags["weekly-promotion"] : undefined;
  const weeklyOff = focus ? Number(state.flags["weekly-off"] ?? 0) : 0;
  const weeklyDef = focus ? Number(state.flags["weekly-def"] ?? 0) : 0;
  const staffFitEnabled = mine && state.flags?.staffModelVersion === "staff-budget-fit-v1";
  const schemeOff = staffFitEnabled
    ? (staff?.hc && ["Outside zone", "Wide zone", "Play-action", "Gap scheme", "Spread"].includes(staff.hc.scheme) ? staffSchemeFit(team.roster, staff.hc).bonus : 0)
      + (staff?.oc ? staffSchemeFit(team.roster, staff.oc).bonus : 0)
    : 0;
  const schemeDef = staffFitEnabled
    ? (staff?.hc?.scheme === "Match quarters" ? staffSchemeFit(team.roster, staff.hc).bonus : 0)
      + (staff?.dc ? staffSchemeFit(team.roster, staff.dc).bonus : 0)
    : 0;
  const off = team.lockOff && !mine ? team.lockOff : offenseRating(team.roster, staff, chem + ident + mod + weeklyOff + schemeOff, promotedId);
  const def =
    team.lockDef && !mine
      ? team.lockDef
      : defenseRating(team.roster, staff, chem + mod + weeklyDef + schemeDef + (mine && state.identity === "conservative" ? 0.8 : 0), promotedId);
  return {
    off: team.lockOff && team.roster.length === 0 ? team.lockOff : off,
    def: team.lockDef && team.roster.length === 0 ? team.lockDef : def,
  };
}

export function rosterValue(roster: Player[]): number {
  return roster.reduce((s, p) => s + effectiveOvr(p), 0);
}

export function topByPos(roster: Player[], pos: Pos): Player | undefined {
  return roster
    .filter((p) => p.pos === pos)
    .sort((a, b) => effectiveOvr(b) - effectiveOvr(a))[0];
}

export function isSkill(pos: Pos): boolean {
  return pos === "QB" || pos === "RB" || pos === "WR" || pos === "TE";
}

export function sideOf(pos: Pos): "off" | "def" | "st" {
  if (OFF_POS.includes(pos)) return "off";
  if (pos === "K") return "st";
  return "def";
}

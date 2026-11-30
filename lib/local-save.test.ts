import { describe, expect, it } from "vitest";
import { createCareer } from "@/lib/engine/career";
import { createSeason } from "@/lib/engine/season";
import { decodeLocalSave, exportLocalSave, profileHasSaveCollision } from "@/lib/local-save";
import { freshProfile } from "@/lib/storage";

describe("versioned local save codes", () => {
  it("round-trips season, career, Daily and room state without telemetry or identity fields", () => {
    const profile = freshProfile("Save QA");
    profile.email = "private@example.com";
    profile.pro = true;
    profile.season = createSeason({ teamId: "CHI", gmName: profile.name, seed: 71 });
    profile.career = createCareer(profile.name, "SEA", 72);
    profile.career.history.push({ year: 2024, teamId: "SEA", teamName: "Seattle Seahawks", wins: 10, losses: 7, round: "divisional", champ: false, fired: false, grade: "B+", gradeScore: 82, legacy: 18, headline: "A recorded legacy season" });
    profile.active = "career";
    profile.daily.results.push({ date: "2026-11-29", puzzle: 263, challengeId: "walker-1989", optionId: "trade", grade: "green", percentile: 98, echo: "Recorded" });
    profile.leagues.push({ code: "LOCAL", name: "Local room", mode: "daily", entries: [] });
    profile.turnaroundBests = [{ challengeDate: "2026-11-30", scenarioId: "det-2008", rulesVersion: "rules-v1", seed: 77, score: 701, finalWins: 10, finalLosses: 7, playoffRound: "divisional", completedAt: "2026-11-30T10:00:00Z" }];
    profile.progression = { achievements: [{ id: "season-complete", earnedAt: "2026-11-30T10:00:00Z", seasonId: "season-1", detail: "Recorded completion." }], classicCompletions: [{ seasonId: "season-1", kind: "historical", scenarioId: "1985-bears", completedAt: "2026-11-30T10:00:00Z", wins: 12, losses: 4 }] };
    const code = exportLocalSave(profile, "2026-11-30T12:00:00.000Z");
    expect(code).toMatch(/^RTRSAVE1\./);
    expect(code).not.toContain("private@example.com");
    const decoded = decodeLocalSave(code);
    expect(decoded.ok).toBe(true);
    if (!decoded.ok) return;
    expect(decoded.profile.email).toBe("");
    expect(decoded.profile.pro).toBe(false);
    expect(decoded.profile.season?.teamId).toBe("CHI");
    expect(decoded.profile.career?.season.teamId).toBe("SEA");
    expect(decoded.profile.career?.history[0]?.headline).toBe("A recorded legacy season");
    expect(decoded.profile.daily.results).toHaveLength(1);
    expect(decoded.profile.leagues[0]?.code).toBe("LOCAL");
    expect(decoded.profile.turnaroundBests?.[0]?.score).toBe(701);
    expect(decoded.profile.progression?.achievements[0]?.id).toBe("season-complete");
    expect(decoded.profile.progression?.classicCompletions[0]?.scenarioId).toBe("1985-bears");
  });

  it("rejects malformed, damaged, oversized and incompatible codes", () => {
    expect(decodeLocalSave("")).toEqual(expect.objectContaining({ ok: false }));
    expect(decodeLocalSave("RTRSAVE2.abc.123")).toEqual(expect.objectContaining({ ok: false }));
    const valid = exportLocalSave(freshProfile(), "2026-11-30T12:00:00.000Z");
    expect(decodeLocalSave(`${valid.slice(0, -1)}0`)).toEqual(expect.objectContaining({ ok: false }));
    expect(decodeLocalSave(`RTRSAVE1.${"a".repeat(4_000_001)}.00000000`)).toEqual(expect.objectContaining({ ok: false }));
  });

  it("detects only material save collisions", () => {
    expect(profileHasSaveCollision(freshProfile())).toBe(false);
    const profile = freshProfile();
    profile.season = createSeason({ teamId: "CHI", gmName: "GM", seed: 73 });
    expect(profileHasSaveCollision(profile)).toBe(true);
  });
});

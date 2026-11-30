import { describe, expect, it } from "vitest";
import { tutorialActionCompleted, tutorialForNewRun } from "@/lib/gameplay-tutorial";
import { createSeason } from "@/lib/engine/season";
import { freshProfile, migrateProfile } from "@/lib/storage";

describe("first-run gameplay tutorial", () => {
  it("starts once, follows an abandoned first run, and respects completion or dismissal", () => {
    expect(tutorialForNewRun(undefined, "season-1")).toEqual({ status: "pending", seasonId: "season-1" });
    expect(tutorialForNewRun({ status: "active", seasonId: "season-1" }, "season-2")).toEqual({ status: "pending", seasonId: "season-2" });
    expect(tutorialForNewRun({ status: "completed", seasonId: "season-1" }, "season-2")).toEqual({ status: "completed", seasonId: "season-1" });
    expect(tutorialForNewRun({ status: "dismissed", seasonId: "season-1" }, "season-2")).toEqual({ status: "dismissed", seasonId: "season-1" });
  });

  it("completes only after an actual signing or cut changes the roster", () => {
    const before = createSeason({ teamId: "KC", gmName: "Tutorial", seed: 707 });
    const player = before.teams.KC.roster[0]!;
    const cut = structuredClone(before);
    cut.teams.KC.roster = cut.teams.KC.roster.filter((row) => row.id !== player.id);
    expect(tutorialActionCompleted(before, cut, { type: "cap", choice: "cut", playerId: player.id })).toBe(true);
    expect(tutorialActionCompleted(before, before, { type: "cap", choice: "cut", playerId: player.id })).toBe(false);

    const signing = { id: "tutorial-signing", name: "Tutorial Signing", pos: "OL" as const, ovr: 74, age: 27, cap: 3, years: 2, potential: 74, real: false };
    const signed = structuredClone(before);
    signed.teams.KC.roster.push(signing);
    expect(tutorialActionCompleted(before, signed, { type: "sign", playerId: signing.id })).toBe(true);
    expect(tutorialActionCompleted(before, before, { type: "sign", playerId: signing.id })).toBe(false);
  });

  it("does not invent tutorial state for legacy profiles and removes malformed state", () => {
    const legacy = migrateProfile(JSON.parse(JSON.stringify(freshProfile("Legacy"))));
    expect(legacy.settings.gameplayTutorial).toBeUndefined();
    const malformed = freshProfile("Malformed");
    malformed.settings.gameplayTutorial = { status: "active", seasonId: "" };
    expect(migrateProfile(malformed).settings.gameplayTutorial).toBeUndefined();
  });
});

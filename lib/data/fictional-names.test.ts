import { describe, expect, it } from "vitest";
import { FICTIONAL_FIRST_NAMES, FICTIONAL_LAST_NAMES } from "@/lib/data/fictional-names";
import { applyAction, createSeason, suggestAction } from "@/lib/engine/season";

function advanceToDraft(seed: number) {
  let season = createSeason({ teamId: "KC", gmName: "Name Audit", seed });
  for (let guard = 0; guard < 100 && season.phase !== "draft"; guard += 1) {
    const action = suggestAction(season);
    if (!action) throw new Error(`No action from ${season.phase}`);
    season = applyAction(season, action);
  }
  return season;
}

describe("fictional identity pool", () => {
  it("contains a broad unique pool while preserving the original leading entries", () => {
    expect(FICTIONAL_FIRST_NAMES.slice(0, 3)).toEqual(["Malik", "Jaxson", "Braylon"]);
    expect(FICTIONAL_LAST_NAMES.slice(0, 3)).toEqual(["Harlow", "Okoye", "Delgado"]);
    expect(FICTIONAL_FIRST_NAMES.length).toBeGreaterThanOrEqual(70);
    expect(FICTIONAL_LAST_NAMES.length).toBeGreaterThanOrEqual(250);
    expect(new Set(FICTIONAL_FIRST_NAMES).size).toBe(FICTIONAL_FIRST_NAMES.length);
    expect(new Set(FICTIONAL_LAST_NAMES).size).toBe(FICTIONAL_LAST_NAMES.length);
  });

  it("produces deterministic, collision-free draft boards without regenerating a saved board", () => {
    for (const seed of [43, 430, 4300]) {
      const first = advanceToDraft(seed);
      const replay = advanceToDraft(seed);
      expect(replay.prospects).toEqual(first.prospects);
      expect(new Set(first.prospects.map((prospect) => prospect.name)).size).toBe(first.prospects.length);
      const saved = JSON.parse(JSON.stringify(first)) as typeof first;
      expect(saved.prospects).toEqual(first.prospects);
      expect(saved.draftPicks).toEqual(first.draftPicks);
    }
  });
});

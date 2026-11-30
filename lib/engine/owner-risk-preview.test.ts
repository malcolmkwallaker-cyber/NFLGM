import { describe, expect, it } from "vitest";
import { applyAction, createSeason, introChoicePreview, ownerPriorityProgress, staffImpactPreview, weeklyRiskPreview, yourRoster } from "@/lib/engine/season";
import type { Choice } from "@/lib/types";

describe("owner paths, notes, and action previews", () => {
  it("gives all five owner priorities a concrete positive progress route", () => {
    const fixtures = {
      win: { aggression: 5 },
      youth: { development: 5 },
      stars: { cost: 3 as const },
      fiscal: { cost: 1 as const },
      culture: { culture: 5 },
    };
    for (const [priority, change] of Object.entries(fixtures)) {
      const state = createSeason({ teamId: "SEA", gmName: "Owner Path QA", seed: 3201 });
      state.owner.priority = priority;
      state.flags.plan = priority;
      const candidate = { ...state.market.hc[0], ...change };
      expect(ownerPriorityProgress(priority).length).toBeGreaterThan(40);
      expect(staffImpactPreview(state, candidate).owner.requested).toBeGreaterThan(0);
    }
  });

  it("preserves the optional note and makes the owner's reply visible", () => {
    const state = createSeason({ teamId: "SEA", gmName: "Owner Note QA", seed: 3202 });
    const note = "I want to build young and give our draft class real snaps.";
    const next = applyAction(state, { type: "intro", choice: "balance", text: note });
    expect(next.flags.freeText).toBe(note);
    expect(next.flags["owner-note-reply"]).toContain(note);
    expect(next.flags["owner-note-reply"]).toContain("Owner reply");
    expect(next.headlines.find((headline) => headline.outlet === "beat")?.text).toContain(note);
  });

  it("previews the exact applied owner-meeting meters, including limits and note overrides", () => {
    for (const choice of ["embrace", "balance", "defy"]) {
      const state = createSeason({ teamId: "SEA", gmName: "Owner Preview QA", seed: 3203 });
      state.meters = { owner: 95, fans: 99, locker: 96 };
      const before = { ...state.meters };
      const preview = introChoicePreview(state, choice);
      const next = applyAction(state, { type: "intro", choice });
      expect(next.meters.owner - before.owner).toBe(preview.owner.applied);
      expect(next.meters.fans - before.fans).toBe(preview.fans.applied);
      expect(next.meters.locker - before.locker).toBe(preview.locker.applied);
    }
  });

  it("keeps each explicit owner choice authoritative after an opposing note", () => {
    const note = "Build young through this draft class even though the owner wants to win now.";
    for (const [choice, expectedOwner, expectedChoice] of [
      ["embrace", 8, "Embrace the brief"],
      ["balance", 2, "Split the difference"],
      ["defy", -6, "Pushed back"],
    ] as const) {
      const state = createSeason({ teamId: "SEA", gmName: `Owner ${choice} QA`, seed: 3204 });
      state.owner.priority = "win";
      state.meters = { owner: 68, fans: 67.2, locker: 68 };
      const preview = introChoicePreview(state, choice, note);
      expect(preview.path).toBe(choice);
      expect(preview.owner.applied).toBe(expectedOwner);
      const next = applyAction(state, { type: "intro", choice, text: note });
      expect(next.meters.owner).toBe(68 + expectedOwner);
      expect(next.decisions.at(-1)?.choice).toBe(expectedChoice);
      expect(next.flags["owner-note-reply"]).toContain(note);
    }
  });

  it("quantifies the actual injury bounds without exposing the deterministic draw", () => {
    const state = createSeason({ teamId: "SEA", gmName: "Risk QA", seed: 3205 });
    state.phase = "regular";
    state.week = 4;
    const player = yourRoster(state).find((candidate) => candidate.pos !== "K")!;
    const play: Choice = { id: "play", label: "Play", detail: "", log: "Played hurt.", tag: `playhurt:${player.id}` };
    const sit: Choice = { id: "sit", label: "Sit", detail: "", log: "Sat.", tag: `sitweek:${player.id}` };
    expect(weeklyRiskPreview(state, play)).toContain("35% chance");
    expect(weeklyRiskPreview(state, play)).toContain("back Week 7");
    expect(weeklyRiskPreview(state, play)).toContain("draw stays hidden");
    expect(weeklyRiskPreview(state, sit)).toContain("back Week 5");
    state.activeDecision = { id: "injury", kicker: "Injury call", title: "Questionable", body: "", options: [play, sit] };
    expect(state.flags[`aggravate-${player.id}`]).toBeUndefined();
    const next = applyAction(state, { type: "decide", choiceId: "play" });
    expect(typeof next.flags[`aggravate-${player.id}`]).toBe("boolean");
    expect(weeklyRiskPreview(next, play)).not.toContain(String(next.flags[`aggravate-${player.id}`]));
  });
});

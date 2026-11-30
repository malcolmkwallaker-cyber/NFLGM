import { describe, expect, it } from "vitest";
import { DAILY_CHALLENGES } from "@/lib/data/daily-challenges";
import { challengeForDate, challengeIdForDate } from "@/lib/engine/daily";

const AUTHORED_IDS = Array.from({ length: 20 }, (_, index) => `fictional-${String(index + 39).padStart(3, "0")}`);
const NEXT_AUTHORED_IDS = ["fictional-059", "fictional-060", "fictional-061", "fictional-062", "fictional-063", "fictional-064", "fictional-065", "fictional-067", "fictional-068"];

describe("reviewed future Daily content", () => {
  it("keeps the authored batch on unserved December dates without moving IDs", () => {
    expect(challengeIdForDate(new Date("2026-11-30T23:59:59.999Z"))).toBe("fictional-038");
    AUTHORED_IDS.forEach((id, index) => {
      expect(challengeIdForDate(new Date(`2026-12-${String(index + 1).padStart(2, "0")}T12:00:00Z`))).toBe(id);
    });
    expect(challengeIdForDate(new Date("2026-12-21T00:00:00Z"))).toBe("fictional-059");
  });

  it("uses scenario-specific options and deterministic football consequences", () => {
    for (const id of [...AUTHORED_IDS, ...NEXT_AUTHORED_IDS]) {
      const board = DAILY_CHALLENGES.find((challenge) => challenge.id === id)!;
      expect(board).toBeDefined();
      expect(board.fictional).toBe(true);
      expect(board.situation).toMatch(/\$|pick|Week|year|starter|roster|record|offense|defense/i);
      expect(board.options).toHaveLength(4);
      expect(new Set(board.options.map((option) => option.id)).size).toBe(4);
      expect(new Set(board.options.map((option) => option.label)).size).toBe(4);
      expect(board.options.every((option) => Boolean(option.simulation))).toBe(true);
      expect(new Set(board.options.map((option) => option.simulation!.conditionsId)).size).toBe(1);
      expect(new Set(board.options.map((option) => option.simulation!.opponent)).size).toBe(1);
      expect(new Set(board.options.map((option) => `${option.simulation!.gameResult}|${option.simulation!.summary}`)).size).toBe(4);
      expect(board.options.every((option) => option.simulation!.summary.length >= 70)).toBe(true);
      expect(board.options.every((option) => Number.isFinite(option.simulation!.capDeltaMillions) && Number.isFinite(option.simulation!.capAfterMillions))).toBe(true);
      expect(board.whatHappened).toMatch(/Deterministic simulation/i);
    }
  });

  it("adds the next reviewed boards without exposing later dates early", () => {
    expect(challengeIdForDate(new Date("2026-12-21T12:00:00Z"))).toBe("fictional-059");
    expect(challengeIdForDate(new Date("2026-12-22T12:00:00Z"))).toBe("fictional-060");
    expect(challengeIdForDate(new Date("2026-12-23T12:00:00Z"))).toBe("fictional-061");
    expect(challengeIdForDate(new Date("2026-12-24T00:00:00Z"))).toBe("fictional-062");
    expect(challengeIdForDate(new Date("2026-12-27T12:00:00Z"))).toBe("fictional-065");
    expect(challengeIdForDate(new Date("2026-12-28T12:00:00Z"))).toBe("fictional-066");
    expect(challengeIdForDate(new Date("2026-12-29T12:00:00Z"))).toBe("fictional-067");
    expect(challengeIdForDate(new Date("2026-12-30T12:00:00Z"))).toBe("fictional-068");
  });

  it("does not rewrite already-served fictional boards or the existing pilot", () => {
    const served = challengeForDate(new Date("2026-11-30T12:00:00Z")).challenge;
    expect(served.id).toBe("fictional-038");
    expect(served.options.map((option) => option.id)).toEqual(["best", "bridge", "market", "guarantee"]);
    expect(served.options.every((option) => option.simulation === undefined)).toBe(true);
    const pilot = DAILY_CHALLENGES.find((challenge) => challenge.id === "fictional-066")!;
    expect(pilot.options.map((option) => option.id)).toEqual(["promote-ps", "sign-veteran", "move-guard", "trade-backup"]);
    expect(pilot.options.every((option) => option.simulation?.conditionsId === "mercer-week-14-v1")).toBe(true);
  });
});

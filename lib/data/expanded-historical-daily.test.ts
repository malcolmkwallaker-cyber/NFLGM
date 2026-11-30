import { describe, expect, it } from "vitest";
import { DAILY_SOURCE_LEDGER } from "@/lib/data/daily-source-ledger";
import { EXPANDED_HISTORICAL_DAILY_CHALLENGES } from "@/lib/data/expanded-historical-daily";

describe("expanded historical Daily boards", () => {
  it("keeps stable unique identities and genuinely distinct option copy", () => {
    expect(EXPANDED_HISTORICAL_DAILY_CHALLENGES).toHaveLength(13);
    expect(new Set(EXPANDED_HISTORICAL_DAILY_CHALLENGES.map(({ id }) => id)).size).toBe(13);
    for (const challenge of EXPANDED_HISTORICAL_DAILY_CHALLENGES) {
      expect(challenge.fictional).not.toBe(true);
      expect(challenge.options).toHaveLength(4);
      expect(new Set(challenge.options.map(({ id }) => id)).size).toBe(4);
      expect(new Set(challenge.options.map(({ label }) => label)).size).toBe(4);
      expect(challenge.options.some(({ id }) => id === challenge.actualOptionId)).toBe(true);
      expect(challenge.whatHappened.length).toBeGreaterThan(80);
    }
  });

  it("has a reviewed official first-party source ledger for every factual board", () => {
    expect(Object.keys(DAILY_SOURCE_LEDGER).sort()).toEqual(EXPANDED_HISTORICAL_DAILY_CHALLENGES.map(({ id }) => id).sort());
    for (const challenge of EXPANDED_HISTORICAL_DAILY_CHALLENGES) {
      const review = DAILY_SOURCE_LEDGER[challenge.id];
      expect(review.reviewedAt).toBe("2026-11-30");
      expect(review.sources.length).toBeGreaterThanOrEqual(2);
      for (const source of review.sources) {
        expect(source.url).toMatch(/^https:\/\/(www\.)?(nfl|chiefs|panthers|raiders|seahawks|49ers)\.com\//);
        expect(source.supports.length).toBeGreaterThan(0);
      }
    }
  });
});

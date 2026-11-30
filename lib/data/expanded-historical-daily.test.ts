import { describe, expect, it } from "vitest";
import { DAILY_SOURCE_LEDGER } from "@/lib/data/daily-source-ledger";
import { EXPANDED_HISTORICAL_DAILY_CHALLENGES, EXPANDED_HISTORICAL_DAILY_IDS, FINAL_HISTORICAL_DAILY_IDS, FUTURE_HISTORICAL_DAILY_IDS, NEXT_HISTORICAL_DAILY_IDS } from "@/lib/data/expanded-historical-daily";

describe("expanded historical Daily boards", () => {
  it("keeps stable unique identities and genuinely distinct option copy", () => {
    expect(EXPANDED_HISTORICAL_DAILY_CHALLENGES).toHaveLength(35);
    expect(new Set(EXPANDED_HISTORICAL_DAILY_CHALLENGES.map(({ id }) => id)).size).toBe(35);
    for (const challenge of EXPANDED_HISTORICAL_DAILY_CHALLENGES) {
      expect(challenge.fictional).not.toBe(true);
      expect(challenge.options).toHaveLength(4);
      expect(new Set(challenge.options.map(({ id }) => id)).size).toBe(4);
      expect(new Set(challenge.options.map(({ label }) => label)).size).toBe(4);
      expect(challenge.options.some(({ id }) => id === challenge.actualOptionId)).toBe(true);
      expect(challenge.whatHappened.length).toBeGreaterThan(80);
    }
  });

  it("pins the released ID order independently of candidate catalog order", () => {
    expect([...EXPANDED_HISTORICAL_DAILY_IDS, ...FUTURE_HISTORICAL_DAILY_IDS, ...NEXT_HISTORICAL_DAILY_IDS, ...FINAL_HISTORICAL_DAILY_IDS]).toEqual(EXPANDED_HISTORICAL_DAILY_CHALLENGES.map(({ id }) => id));
    expect(EXPANDED_HISTORICAL_DAILY_IDS[0]).toBe("kuechly-2012-pick9");
    expect(EXPANDED_HISTORICAL_DAILY_IDS[12]).toBe("rice-1985-pick16");
    expect(EXPANDED_HISTORICAL_DAILY_IDS.at(-1)).toBe("watt-2017-pick30");
    expect(FUTURE_HISTORICAL_DAILY_IDS[0]).toBe("donald-2014-pick13");
    expect(FUTURE_HISTORICAL_DAILY_IDS.at(-1)).toBe("purdy-2022-pick262");
    expect(NEXT_HISTORICAL_DAILY_IDS[0]).toBe("prescott-2016-pick135");
    expect(NEXT_HISTORICAL_DAILY_IDS.at(-1)).toBe("nalen-1994-pick218");
    expect(FINAL_HISTORICAL_DAILY_IDS[0]).toBe("colston-2006-pick252");
    expect(FINAL_HISTORICAL_DAILY_IDS.at(-1)).toBe("atkins-2010-pick120");
  });

  it("has a reviewed official first-party source ledger for every factual board", () => {
    expect(Object.keys(DAILY_SOURCE_LEDGER).sort()).toEqual(EXPANDED_HISTORICAL_DAILY_CHALLENGES.map(({ id }) => id).sort());
    for (const challenge of EXPANDED_HISTORICAL_DAILY_CHALLENGES) {
      const review = DAILY_SOURCE_LEDGER[challenge.id];
      expect(review.reviewedAt).toBe("2026-11-30");
      expect(review.sources.length).toBeGreaterThanOrEqual(2);
      for (const source of review.sources) {
        expect(source.url).toMatch(/^https:\/\/(www\.|50\.)?(nfl|chiefs|panthers|patriots|raiders|seahawks|steelers|49ers|therams|dallascowboys|vikings|philadelphiaeagles|denverbroncos|neworleanssaints|miamidolphins|colts|packers|bengals)\.com\//);
        expect(source.supports.length).toBeGreaterThan(0);
      }
    }
  });
});

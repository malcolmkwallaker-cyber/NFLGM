import { describe, expect, it } from "vitest";
import { dailyPublicSharePath, dailyShareMetadata, publicDailyShareDates } from "@/lib/daily-share-metadata";

describe("static Daily share metadata", () => {
  it("allowlists public dates and falls back safely outside the export boundary", () => {
    const dates = publicDailyShareDates();
    expect(dates.at(0)).toBe("2026-10-24");
    expect(dates.at(-1)).toBe("2026-11-30");
    expect(dates).not.toContain("2026-12-01");
    expect(dailyPublicSharePath("2026-11-30")).toBe("/daily/share/2026-11-30/");
    expect(dailyPublicSharePath("2026-12-01")).toBe("/daily/");
    expect(dailyPublicSharePath("not-a-date")).toBe("/daily/");
  });

  it("contains setup metadata but no outcome, answer, or option grade", () => {
    const item = dailyShareMetadata("2026-11-30");
    expect(item).not.toBeNull();
    if (!item) return;
    expect(item.description).toContain(item.challenge.title);
    expect(item.description).not.toContain("0 Fictional");
    expect(item.description).not.toContain(item.challenge.whatHappened);
    expect(item.description).not.toContain(item.challenge.actualOptionId);
    for (const option of item.challenge.options) {
      expect(item.description).not.toContain(option.why);
      expect(item.description).not.toContain(option.grade);
    }
    expect(dailyShareMetadata("2026-12-01")).toBeNull();
  });
});

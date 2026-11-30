import { describe, expect, it } from "vitest";
import { installHelpEligible } from "@/components/game/install-help";

describe("install help eligibility", () => {
  it("waits for three completed Daily boards and a supported path", () => {
    expect(installHelpEligible(2, false, "ios-safari", false)).toBe(false);
    expect(installHelpEligible(3, false, "ios-safari", false)).toBe(true);
    expect(installHelpEligible(3, false, "other", true)).toBe(true);
    expect(installHelpEligible(3, false, "other", false)).toBe(false);
    expect(installHelpEligible(3, true, "ios-safari", false)).toBe(false);
    expect(installHelpEligible(3, false, "standalone", true)).toBe(false);
  });
});

import { describe, expect, it } from "vitest";
import { HISTORIC_TURNAROUNDS } from "@/lib/data/historic-turnarounds";
import { HISTORIC_TURNAROUND_RULES_VERSION, historicScenarioForDate } from "@/lib/engine/historic-turnaround";
import { decodeTurnaroundChallenge, encodeTurnaroundChallenge, turnaroundChallengePath } from "@/lib/turnaround-share";

function approved(date: string) {
  const board = historicScenarioForDate(new Date(`${date}T12:00:00Z`), HISTORIC_TURNAROUNDS);
  return { date, scenarioId: board.scenario.id, rulesVersion: HISTORIC_TURNAROUND_RULES_VERSION, seed: board.seed };
}

describe("Turnaround challenge links", () => {
  it("round-trips only the exact approved board without a result or personal data", () => {
    const challenge = approved("2026-11-30");
    const code = encodeTurnaroundChallenge(challenge);
    expect(decodeTurnaroundChallenge(code, "2026-11-30")).toMatchObject({ status: "accepted", challenge });
    expect(code).not.toMatch(/score|wins|grade|name|email/i);
    expect(turnaroundChallengePath(challenge)).toContain("/turnaround/?challenge=RTRT1%7C");
  });

  it("rejects damage, mismatched fields, incompatible rules, and future boards", () => {
    const challenge = approved("2026-11-30");
    const code = encodeTurnaroundChallenge(challenge);
    expect(decodeTurnaroundChallenge(`${code}x`, "2026-11-30").status).toBe("invalid");
    expect(decodeTurnaroundChallenge(encodeTurnaroundChallenge({ ...challenge, seed: challenge.seed + 1 }), "2026-11-30").status).toBe("invalid");
    expect(decodeTurnaroundChallenge(encodeTurnaroundChallenge({ ...challenge, scenarioId: challenge.scenarioId === "det-2008" ? "cle-2017" : "det-2008" }), "2026-11-30").status).toBe("invalid");
    expect(decodeTurnaroundChallenge(encodeTurnaroundChallenge({ ...challenge, rulesVersion: "old-rules" }), "2026-11-30").status).toBe("invalid");
    expect(decodeTurnaroundChallenge(encodeTurnaroundChallenge({ ...challenge, date: "2026-99-99" }), "2026-11-30").status).toBe("invalid");
    const future = approved("2026-12-01");
    expect(decodeTurnaroundChallenge(encodeTurnaroundChallenge(future), "2026-11-30").status).toBe("invalid");
  });
});

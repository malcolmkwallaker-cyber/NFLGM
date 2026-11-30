import { describe, expect, it } from "vitest";
import { HISTORIC_TURNAROUNDS } from "@/lib/data/historic-turnarounds";
import { CALIBRATED_HISTORIC_TURNAROUND_RULES_VERSION, HISTORIC_TURNAROUND_RULES_VERSION, LEGACY_HISTORIC_TURNAROUND_RULES_VERSION, NEED_AWARE_HISTORIC_TURNAROUND_RULES_VERSION, STAFF_BUDGET_HISTORIC_TURNAROUND_RULES_VERSION, historicScenarioForDate, type HistoricTurnaroundRulesVersion } from "@/lib/engine/historic-turnaround";
import { decodeTurnaroundChallenge, encodeTurnaroundChallenge, turnaroundChallengePath } from "@/lib/turnaround-share";

function approved(date: string, rulesVersion: HistoricTurnaroundRulesVersion = HISTORIC_TURNAROUND_RULES_VERSION) {
  const board = historicScenarioForDate(new Date(`${date}T12:00:00Z`), HISTORIC_TURNAROUNDS, rulesVersion);
  return { date, scenarioId: board.scenario.id, rulesVersion, seed: board.seed };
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
    expect(decodeTurnaroundChallenge(encodeTurnaroundChallenge({ ...challenge, rulesVersion: "old-rules" as never }), "2026-11-30").status).toBe("invalid");
    expect(decodeTurnaroundChallenge(encodeTurnaroundChallenge({ ...challenge, date: "2026-99-99" }), "2026-11-30").status).toBe("invalid");
    const future = approved("2026-12-01");
    expect(decodeTurnaroundChallenge(encodeTurnaroundChallenge(future), "2026-11-30").status).toBe("invalid");
  });

  it("continues to resolve the exact published v2 through v5 boards without mixing them into v6", () => {
    const legacy = approved("2026-11-30", LEGACY_HISTORIC_TURNAROUND_RULES_VERSION);
    const calibrated = approved("2026-11-30", CALIBRATED_HISTORIC_TURNAROUND_RULES_VERSION);
    const needAware = approved("2026-11-30", NEED_AWARE_HISTORIC_TURNAROUND_RULES_VERSION);
    const staffBudget = approved("2026-11-30", STAFF_BUDGET_HISTORIC_TURNAROUND_RULES_VERSION);
    const current = approved("2026-11-30");
    expect(legacy).toEqual({
      date: "2026-11-30",
      scenarioId: "den-2022",
      rulesVersion: LEGACY_HISTORIC_TURNAROUND_RULES_VERSION,
      seed: 2469574695,
    });
    expect(calibrated).toEqual({
      date: "2026-11-30",
      scenarioId: "den-2022",
      rulesVersion: CALIBRATED_HISTORIC_TURNAROUND_RULES_VERSION,
      seed: 2112542067,
    });
    expect(current).toEqual({
      date: "2026-11-30",
      scenarioId: "den-2022",
      rulesVersion: HISTORIC_TURNAROUND_RULES_VERSION,
      seed: 3130461996,
    });
    expect(needAware).toEqual({
      date: "2026-11-30",
      scenarioId: "den-2022",
      rulesVersion: NEED_AWARE_HISTORIC_TURNAROUND_RULES_VERSION,
      seed: 1540061627,
    });
    expect(staffBudget).toEqual({
      date: "2026-11-30",
      scenarioId: "den-2022",
      rulesVersion: STAFF_BUDGET_HISTORIC_TURNAROUND_RULES_VERSION,
      seed: 2271723170,
    });
    expect(decodeTurnaroundChallenge(encodeTurnaroundChallenge(legacy), "2026-11-30"))
      .toMatchObject({ status: "accepted", challenge: legacy });
    expect(decodeTurnaroundChallenge(encodeTurnaroundChallenge(calibrated), "2026-11-30"))
      .toMatchObject({ status: "accepted", challenge: calibrated });
    expect(decodeTurnaroundChallenge(encodeTurnaroundChallenge(needAware), "2026-11-30"))
      .toMatchObject({ status: "accepted", challenge: needAware });
    expect(decodeTurnaroundChallenge(encodeTurnaroundChallenge(staffBudget), "2026-11-30"))
      .toMatchObject({ status: "accepted", challenge: staffBudget });
    expect(turnaroundChallengePath(legacy)).not.toBe(turnaroundChallengePath(calibrated));
    expect(turnaroundChallengePath(calibrated)).not.toBe(turnaroundChallengePath(needAware));
    expect(turnaroundChallengePath(needAware)).not.toBe(turnaroundChallengePath(staffBudget));
    expect(turnaroundChallengePath(staffBudget)).not.toBe(turnaroundChallengePath(current));
  });
});

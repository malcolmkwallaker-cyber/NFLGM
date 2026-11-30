import { describe, expect, it } from "vitest";
import { createSeason } from "@/lib/engine/season";
import { phaseMarkerFromSearch, phaseMarkerUrl, phaseNavigationMarker, samePhaseMarker } from "@/lib/phase-navigation";

describe("phase-aware navigation markers", () => {
  it("uses safe phase and step identity without encoding save data", () => {
    const season = createSeason({ teamId: "CHI", gmName: "Private Name", seed: 93 });
    const marker = phaseNavigationMarker(season);
    expect(marker).toEqual({ phase: "intro", step: "main" });
    const url = phaseMarkerUrl(marker);
    expect(url).toBe("/play/?phase=intro&step=main#game");
    expect(url).not.toContain("Private");
    expect(url).not.toContain("93");
    expect(phaseMarkerFromSearch("?phase=intro&step=main")).toEqual(marker);
    expect(samePhaseMarker(phaseMarkerFromSearch("?phase=intro&step=main"), marker)).toBe(true);
  });

  it("rejects invalid or injected markers", () => {
    expect(phaseMarkerFromSearch("?phase=unknown&step=main")).toBeNull();
    expect(phaseMarkerFromSearch("?phase=cap&step=%3Cscript%3E")).toBeNull();
    expect(phaseMarkerFromSearch("?phase=cap")).toBeNull();
  });
});

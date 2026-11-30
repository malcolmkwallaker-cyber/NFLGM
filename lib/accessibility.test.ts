import { describe, expect, it } from "vitest";

function relativeLuminance(hex: string) {
  const channels = hex.match(/[a-f\d]{2}/gi)?.map((value) => Number.parseInt(value, 16) / 255) ?? [];
  const linear = channels.map((value) => value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4);
  return 0.2126 * linear[0] + 0.7152 * linear[1] + 0.0722 * linear[2];
}

function contrast(first: string, second: string) {
  const a = relativeLuminance(first);
  const b = relativeLuminance(second);
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
}

describe("dark-theme text contrast", () => {
  it("keeps small secondary and status text above WCAG AA on common surfaces", () => {
    const surfaces = ["#080d15", "#0b1018", "#141c2b"];
    const smallText = ["#93a0b8", "#ff8a2a", "#e7eef8", "#fca5a5", "#fef3c7", "#6ee7b7"];
    for (const surface of surfaces) {
      for (const text of smallText) expect(contrast(text, surface), `${text} on ${surface}`).toBeGreaterThanOrEqual(4.5);
    }
    expect(contrast("#180b02", "#ff8a2a")).toBeGreaterThanOrEqual(4.5);
  });
});

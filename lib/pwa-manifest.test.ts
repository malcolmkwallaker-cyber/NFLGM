import { describe, expect, it } from "vitest";
import manifest from "@/app/manifest";

describe("installable web app manifest", () => {
  it("uses a stable identity and required install icons without puzzle caching", () => {
    const value = manifest();
    expect(value).toMatchObject({
      id: "/",
      name: "Run The Roster",
      short_name: "Roster",
      start_url: "/daily/",
      scope: "/",
      display: "standalone",
      prefer_related_applications: false,
    });
    expect(value.icons).toEqual(expect.arrayContaining([
      expect.objectContaining({ sizes: "192x192", type: "image/png" }),
      expect.objectContaining({ sizes: "512x512", type: "image/png", purpose: "any" }),
      expect.objectContaining({ sizes: "512x512", type: "image/png", purpose: "maskable" }),
    ]));
    expect(JSON.stringify(value)).not.toMatch(/service.?worker|cache|notification/i);
  });
});

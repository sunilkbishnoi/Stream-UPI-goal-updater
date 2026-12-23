import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { DONATION_SOUND_ASSETS } from "./sounds.ts";

describe("donation sound assets", () => {
  it("loads only same-origin self-hosted files", () => {
    const urls = Object.values(DONATION_SOUND_ASSETS);
    expect(urls.length).toBeGreaterThan(0);
    for (const url of urls) {
      expect(url.startsWith("/sounds/")).toBe(true);
      expect(/^https?:/i.test(url)).toBe(false);
      expect(url.toLowerCase().includes("mixkit")).toBe(false);
    }
  });

  it("does not reference third-party sound hosts in the loader", () => {
    const source = readFileSync(resolve(import.meta.dirname, "sounds.ts"), "utf8");
    expect(source.includes("assets.mixkit.co")).toBe(false);
    expect(source.includes("fonts.googleapis.com")).toBe(false);
  });
});

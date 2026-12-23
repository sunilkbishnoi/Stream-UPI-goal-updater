import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

const source = readFileSync(resolve(import.meta.dirname, "VolumeControl.tsx"), "utf8");

describe("VolumeControl accessibility and sound setup", () => {
  it("gives the mute button and volume slider accessible names", () => {
    expect(source).toMatch(
      /aria-label=\{muted \? ["']Unmute donation sounds["'] : ["']Mute donation sounds["']\}/,
    );
    expect(source).toMatch(/aria-label=["']Donation sound volume["']/);
  });

  it("initializes sounds from the visible volume control and shows load failures", () => {
    expect(source.includes("initDonationSounds")).toBe(true);
    expect(source).toMatch(/could not be loaded|failed to load|sounds unavailable/i);
  });
});

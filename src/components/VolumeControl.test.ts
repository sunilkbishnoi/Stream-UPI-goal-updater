import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, it } from "node:test";

const source = readFileSync(resolve(import.meta.dirname, "VolumeControl.tsx"), "utf8");

describe("VolumeControl accessibility and sound setup", () => {
  it("gives the mute button and volume slider accessible names", () => {
    assert.match(
      source,
      /aria-label=\{muted \? ["']Unmute donation sounds["'] : ["']Mute donation sounds["']\}/,
    );
    assert.match(source, /aria-label=["']Donation sound volume["']/);
  });

  it("initializes sounds from the visible volume control and shows load failures", () => {
    assert.equal(source.includes("initDonationSounds"), true);
    assert.match(source, /could not be loaded|failed to load|sounds unavailable/i);
  });
});

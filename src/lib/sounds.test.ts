import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, it } from "node:test";
import { DONATION_SOUND_ASSETS } from "./sounds.ts";

describe("donation sound assets", () => {
  it("loads only same-origin self-hosted files", () => {
    const urls = Object.values(DONATION_SOUND_ASSETS);
    assert.ok(urls.length > 0);
    for (const url of urls) {
      assert.equal(url.startsWith("/sounds/"), true);
      assert.equal(/^https?:/i.test(url), false);
      assert.equal(url.toLowerCase().includes("mixkit"), false);
    }
  });

  it("does not reference third-party sound hosts in the loader", () => {
    const source = readFileSync(resolve(import.meta.dirname, "sounds.ts"), "utf8");
    assert.equal(source.includes("assets.mixkit.co"), false);
    assert.equal(source.includes("fonts.googleapis.com"), false);
  });
});

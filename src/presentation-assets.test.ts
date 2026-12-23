import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, it } from "node:test";

const root = resolve(import.meta.dirname, "..");

describe("self-hosted presentation assets", () => {
  it("does not import Google Fonts and declares a local Inter face", () => {
    const css = readFileSync(resolve(root, "src/index.css"), "utf8");
    assert.equal(css.includes("fonts.googleapis.com"), false);
    assert.equal(css.includes("@import"), false);
    assert.equal(css.includes("@font-face"), true);
    assert.equal(css.includes("/fonts/"), true);
    assert.equal(css.includes("Inter"), true);
  });

  it("ships the Inter font and its OFL license", () => {
    assert.equal(existsSync(resolve(root, "public/fonts/InterVariable.woff2")), true);
    const license = readFileSync(resolve(root, "public/fonts/LICENSE.txt"), "utf8");
    assert.equal(license.includes("SIL OPEN FONT LICENSE"), true);
  });

  it("ships locally generated donation sounds and documents Mixkit replacement", () => {
    const names = [
      "coin.wav",
      "coins.wav",
      "cash-register.wav",
      "success.wav",
      "level-up.wav",
      "jackpot.wav",
      "fanfare.wav",
      "celebration.wav",
    ];
    for (const name of names) {
      assert.equal(existsSync(resolve(root, "public/sounds", name)), true);
    }
    const notice = readFileSync(resolve(root, "public/sounds/NOTICE.txt"), "utf8");
    assert.equal(notice.toLowerCase().includes("mixkit"), true);
    assert.equal(notice.toLowerCase().includes("generated"), true);
  });

  it("removes the unused chart helper that wrote CSS through innerHTML", () => {
    assert.equal(existsSync(resolve(root, "src/components/ui/chart.tsx")), false);
  });
});

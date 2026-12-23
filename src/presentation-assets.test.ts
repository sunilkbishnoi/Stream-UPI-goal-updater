import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

const root = resolve(import.meta.dirname, "..");

describe("self-hosted presentation assets", () => {
  it("does not import Google Fonts and declares a local Inter face", () => {
    const css = readFileSync(resolve(root, "src/index.css"), "utf8");
    expect(css.includes("fonts.googleapis.com")).toBe(false);
    expect(css.includes("@import")).toBe(false);
    expect(css.includes("@font-face")).toBe(true);
    expect(css.includes("/fonts/")).toBe(true);
    expect(css.includes("Inter")).toBe(true);
  });

  it("ships the Inter font and its OFL license", () => {
    expect(existsSync(resolve(root, "public/fonts/InterVariable.woff2"))).toBe(true);
    const license = readFileSync(resolve(root, "public/fonts/LICENSE.txt"), "utf8");
    expect(license.includes("SIL OPEN FONT LICENSE")).toBe(true);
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
      expect(existsSync(resolve(root, "public/sounds", name))).toBe(true);
    }
    const notice = readFileSync(resolve(root, "public/sounds/NOTICE.txt"), "utf8");
    expect(notice.toLowerCase().includes("mixkit")).toBe(true);
    expect(notice.toLowerCase().includes("generated")).toBe(true);
  });

  it("removes the unused chart helper that wrote CSS through innerHTML", () => {
    expect(existsSync(resolve(root, "src/components/ui/chart.tsx"))).toBe(false);
  });
});

import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

describe("PrivacyPage", () => {
  it("exists and describes the actual data flow without invented legal claims", () => {
    const source = readFileSync(resolve(import.meta.dirname, "PrivacyPage.tsx"), "utf8");
    expect(source.includes("localStorage")).toBe(true);
    expect(source.includes("Supabase")).toBe(true);
    expect(source.includes("Freecharge")).toBe(true);
    expect(source).toMatch(/overlay/i);
    expect(/GDPR compliant|we guarantee|certified/i.test(source)).toBe(false);
    expect(/@gmail\.com|phone|street address/i.test(source)).toBe(false);
  });
});

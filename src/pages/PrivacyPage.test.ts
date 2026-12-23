import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, it } from "node:test";

describe("PrivacyPage", () => {
  it("exists and describes the actual data flow without invented legal claims", () => {
    const source = readFileSync(resolve(import.meta.dirname, "PrivacyPage.tsx"), "utf8");
    assert.equal(source.includes("localStorage"), true);
    assert.equal(source.includes("Supabase"), true);
    assert.equal(source.includes("Freecharge"), true);
    assert.match(source, /overlay/i);
    assert.equal(/GDPR compliant|we guarantee|certified/i.test(source), false);
    assert.equal(/@gmail\.com|phone|street address/i.test(source), false);
  });
});

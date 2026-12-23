import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, it } from "node:test";

const source = readFileSync(resolve(import.meta.dirname, "AmountButtons.tsx"), "utf8");

describe("AmountButtons layout", () => {
  it("does not force five cramped columns on small screens", () => {
    assert.match(source, /grid-cols-2|flex-wrap/);
    assert.equal(/className="[^"]*(?<![:\w-])grid-cols-5/.test(source), false);
  });

  it("keeps an accessible name on each amount button", () => {
    assert.match(source, /aria-label=\{`Add ₹\$\{amount\}/);
  });
});

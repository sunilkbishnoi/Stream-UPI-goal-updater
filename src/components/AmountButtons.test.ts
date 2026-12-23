import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

const source = readFileSync(resolve(import.meta.dirname, "AmountButtons.tsx"), "utf8");

describe("AmountButtons layout", () => {
  it("does not force five cramped columns on small screens", () => {
    expect(source).toMatch(/grid-cols-2|flex-wrap/);
    expect(/className="[^"]*(?<![:\w-])grid-cols-5/.test(source)).toBe(false);
  });

  it("keeps an accessible name on each amount button", () => {
    expect(source).toMatch(/aria-label=\{`Add ₹\$\{amount\}/);
  });
});

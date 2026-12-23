import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

const root = resolve(__dirname, "..");

function read(relativePath: string): string {
  return readFileSync(resolve(root, relativePath), "utf8");
}

describe("package metadata and scripts", () => {
  const pkg = JSON.parse(read("package.json")) as {
    name: string;
    scripts: Record<string, string>;
  };

  it("uses the project name and exposes test, typecheck, lint, and build scripts", () => {
    expect(pkg.name).toBe("stream-upi-goal-updater");
    expect(pkg.scripts.test).toMatch(/vitest/);
    expect(pkg.scripts.typecheck).toBeTruthy();
    expect(pkg.scripts.lint).toBeTruthy();
    expect(pkg.scripts.build).toBeTruthy();
  });

  it("keeps npm as the authoritative lockfile", () => {
    expect(existsSync(resolve(root, "package-lock.json"))).toBe(true);
  });
});

describe("repository documentation", () => {
  it("ships the Apache License 2.0", () => {
    const license = read("LICENSE");
    expect(license).toContain("Apache License");
    expect(license).toContain("Version 2.0, January 2004");
  });

  it("says the public alias is serving the remediated app on the current Supabase project", () => {
    const readme = read("README.md");
    expect(readme).toContain("https://upigoalupdate.vercel.app");
    expect(readme).toMatch(/serving the remediated app/i);
    expect(readme).toContain("xwkkfzjxhsyotabzbeow");
    expect(readme).toContain("https://xwkkfzjxhsyotabzbeow.supabase.co");
    expect(readme).toContain("ap-south-1");
    expect(readme).toContain("tbgqyxhgkhtirxuccipd");
    expect(readme).toContain("ukztixhjtgewjmkpulgp");
    expect(readme).toMatch(/unused|Do not switch/i);
    expect(readme).not.toMatch(/VITE_SUPABASE_PUBLISHABLE_KEY` is still unset|publishable key is still unset/i);
    expect(readme).not.toMatch(/tbgqyxhgkhtirxuccipd` currently does not resolve/);
  });

  it("documents required public environment variable names without values", () => {
    const readme = read("README.md");
    const example = read(".env.example");
    expect(readme).toContain("VITE_SUPABASE_URL");
    expect(readme).toContain("VITE_SUPABASE_PUBLISHABLE_KEY");
    expect(example).toMatch(/^VITE_SUPABASE_URL=\s*$/m);
    expect(example).toMatch(/^VITE_SUPABASE_PUBLISHABLE_KEY=\s*$/m);
    expect(example).not.toMatch(/sb_pub|eyJ[A-Za-z0-9_-]+\./i);
  });
});

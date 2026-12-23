import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

const root = resolve(__dirname, "..");

function readJson(relativePath: string): unknown {
  return JSON.parse(readFileSync(resolve(root, relativePath), "utf8"));
}

describe("Vercel hosting configuration", () => {
  const config = readJson("vercel.json") as {
    rewrites?: Array<{ source: string; destination: string }>;
    headers?: Array<{ source: string; headers: Array<{ key: string; value: string }> }>;
    routes?: Array<{
      src: string;
      continue?: boolean;
      transforms?: Array<{
        type: string;
        op: string;
        target?: { key: string };
      }>;
    }>;
  };

  it("rewrites client routes to the SPA shell", () => {
    expect(config.rewrites).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          source: "/(.*)",
          destination: "/index.html",
        }),
      ]),
    );
  });

  it("sets the required security headers", () => {
    const headerSet = config.headers?.[0]?.headers ?? [];
    const headers = Object.fromEntries(headerSet.map((header) => [header.key, header.value]));

    expect(headers["Strict-Transport-Security"]).toBe("max-age=63072000");
    expect(headers["Strict-Transport-Security"]).not.toMatch(/preload|includeSubDomains/i);
    expect(headers["X-Content-Type-Options"]).toBe("nosniff");
    expect(headers["X-Frame-Options"]).toBe("DENY");
    expect(headers["Referrer-Policy"]).toBe("strict-origin-when-cross-origin");
    expect(headers["Permissions-Policy"]).toBeTruthy();

    const csp = headers["Content-Security-Policy"] ?? "";
    expect(csp).toContain("https://*.supabase.co");
    expect(csp).toContain("wss://*.supabase.co");
    expect(csp).toContain("frame-ancestors 'none'");
    expect(csp).toContain("object-src 'none'");
    expect(csp).toContain("script-src 'self'");
    expect(csp).not.toContain("vercel.live");
  });

  it("removes Vercel's wildcard CORS header so responses stay same-origin", () => {
    const headerSet = config.headers?.[0]?.headers ?? [];
    expect(headerSet.some((header) => header.key === "Access-Control-Allow-Origin" && header.value === "*")).toBe(false);

    expect(config.routes).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          continue: true,
          transforms: expect.arrayContaining([
            expect.objectContaining({
              type: "response.headers",
              op: "delete",
              target: { key: "Access-Control-Allow-Origin" },
            }),
          ]),
        }),
      ]),
    );
  });
});

describe("crawler rules", () => {
  it("keeps overlay and donor routes out of search indexes", () => {
    const robots = readFileSync(resolve(root, "public/robots.txt"), "utf8");
    expect(robots).toMatch(/Disallow:\s*\/qr/);
    expect(robots).toMatch(/Disallow:\s*\/top-donors/);
  });
});

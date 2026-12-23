import { describe, expect, it, vi } from "vitest";
import { probeSupabaseReachable, readSupabasePublicConfig, supabaseHealthUrl } from "./supabaseConfig";

describe("readSupabasePublicConfig", () => {
  it("treats a missing publishable key as unconfigured", () => {
    expect(
      readSupabasePublicConfig({
        VITE_SUPABASE_URL: "https://xwkkfzjxhsyotabzbeow.supabase.co",
        VITE_SUPABASE_PUBLISHABLE_KEY: "",
      }),
    ).toMatchObject({ status: "missing" });
  });

  it("treats a missing URL as unconfigured", () => {
    expect(
      readSupabasePublicConfig({
        VITE_SUPABASE_URL: "  ",
        VITE_SUPABASE_PUBLISHABLE_KEY: "public-placeholder",
      }),
    ).toMatchObject({ status: "missing" });
  });

  it("accepts both public values when they are present", () => {
    expect(
      readSupabasePublicConfig({
        VITE_SUPABASE_URL: " https://example.supabase.co ",
        VITE_SUPABASE_PUBLISHABLE_KEY: " public-placeholder ",
      }),
    ).toEqual({
      url: "https://example.supabase.co",
      publishableKey: "public-placeholder",
      status: "configured",
    });
  });
});

describe("probeSupabaseReachable", () => {
  it("builds the Auth health URL instead of the bare project root", () => {
    expect(supabaseHealthUrl("https://xwkkfzjxhsyotabzbeow.supabase.co/")).toBe(
      "https://xwkkfzjxhsyotabzbeow.supabase.co/auth/v1/health",
    );
  });

  it("returns false when the host cannot be reached", async () => {
    const fetchImpl = vi.fn().mockRejectedValue(new TypeError("Failed to fetch"));
    await expect(probeSupabaseReachable("https://missing.example", 50, fetchImpl)).resolves.toBe(false);
    expect(fetchImpl).toHaveBeenCalledWith(
      "https://missing.example/auth/v1/health",
      expect.objectContaining({ method: "GET" }),
    );
  });

  it("returns true when the health endpoint answers, including 401 without an API key", async () => {
    const fetchImpl = vi.fn().mockResolvedValue(new Response(null, { status: 401 }));
    await expect(probeSupabaseReachable("https://example.supabase.co", 50, fetchImpl)).resolves.toBe(true);
    expect(fetchImpl).toHaveBeenCalledWith(
      "https://example.supabase.co/auth/v1/health",
      expect.objectContaining({ method: "GET" }),
    );
  });
});

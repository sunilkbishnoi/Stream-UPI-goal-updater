import { describe, expect, it, vi } from "vitest";
import { probeSupabaseReachable, readSupabasePublicConfig } from "./supabaseConfig";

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
  it("returns false when the host cannot be reached", async () => {
    const fetchImpl = vi.fn().mockRejectedValue(new TypeError("Failed to fetch"));
    await expect(probeSupabaseReachable("https://missing.example", 50, fetchImpl)).resolves.toBe(false);
  });

  it("returns true when the host answers", async () => {
    const fetchImpl = vi.fn().mockResolvedValue(new Response(null, { status: 401 }));
    await expect(probeSupabaseReachable("https://example.supabase.co", 50, fetchImpl)).resolves.toBe(true);
  });
});

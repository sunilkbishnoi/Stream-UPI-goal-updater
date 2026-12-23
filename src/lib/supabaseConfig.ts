export type SupabaseConfigStatus = "missing" | "configured";

export interface SupabasePublicConfig {
  url: string;
  publishableKey: string;
  status: SupabaseConfigStatus;
}

function readEnvValue(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

export function readSupabasePublicConfig(
  env: Record<string, unknown> = import.meta.env as Record<string, unknown>,
): SupabasePublicConfig {
  const url = readEnvValue(env.VITE_SUPABASE_URL);
  const publishableKey = readEnvValue(env.VITE_SUPABASE_PUBLISHABLE_KEY);

  if (!url || !publishableKey) {
    return { url, publishableKey, status: "missing" };
  }

  return { url, publishableKey, status: "configured" };
}

export function supabaseHealthUrl(url: string): string {
  return `${url.replace(/\/+$/, "")}/auth/v1/health`;
}

export async function probeSupabaseReachable(
  url: string,
  timeoutMs = 5000,
  fetchImpl: typeof fetch = fetch,
): Promise<boolean> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    // Probe the Auth health endpoint, not the project root. The root returns
    // 404 without Access-Control-Allow-Origin, so a browser fetch fails even
    // when the project is healthy. Health responses include CORS headers.
    // A 401 without an API key still means the project answered.
    await fetchImpl(supabaseHealthUrl(url), {
      method: "GET",
      cache: "no-store",
      signal: controller.signal,
    });
    return true;
  } catch {
    return false;
  } finally {
    clearTimeout(timer);
  }
}

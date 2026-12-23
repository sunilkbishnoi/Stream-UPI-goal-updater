export const DEFAULT_PROJECT_REF = 'xwkkfzjxhsyotabzbeow';
export const DEFAULT_SUPABASE_URL = `https://${DEFAULT_PROJECT_REF}.supabase.co`;

export function normalizeSupabaseUrl(url) {
  const value = String(url || DEFAULT_SUPABASE_URL).trim().replace(/\/+$/, '');
  return value || DEFAULT_SUPABASE_URL;
}

export function syncEndpoint(supabaseUrl) {
  return `${normalizeSupabaseUrl(supabaseUrl)}/functions/v1/sync-freecharge`;
}

export function isAllowedSupabaseUrl(url) {
  try {
    const parsed = new URL(normalizeSupabaseUrl(url));
    return parsed.protocol === 'https:' && parsed.hostname.endsWith('.supabase.co');
  } catch {
    return false;
  }
}

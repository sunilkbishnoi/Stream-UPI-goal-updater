import { normalizeSupabaseUrl } from './config.js';

function authHeaders(publishableKey) {
  return {
    apikey: publishableKey,
    Authorization: `Bearer ${publishableKey}`,
    'Content-Type': 'application/json',
  };
}

async function readJson(response) {
  try {
    return await response.json();
  } catch {
    return {};
  }
}

function toSession(payload, now) {
  if (!payload?.access_token || !payload?.refresh_token) {
    throw new Error('Supabase Auth did not return a session');
  }

  const expiresInMs = Number(payload.expires_in || 3600) * 1000;
  return {
    accessToken: payload.access_token,
    refreshToken: payload.refresh_token,
    expiresAt: now() + expiresInMs,
    email: payload.user?.email || '',
  };
}

export function sessionNeedsRefresh(session, now = Date.now()) {
  if (!session?.expiresAt) return true;
  return now >= session.expiresAt;
}

export async function signInWithPassword({
  supabaseUrl,
  publishableKey,
  email,
  password,
  fetchImpl = fetch,
  now = () => Date.now(),
}) {
  if (!publishableKey) {
    throw new Error('Publishable key is required');
  }

  const response = await fetchImpl(
    `${normalizeSupabaseUrl(supabaseUrl)}/auth/v1/token?grant_type=password`,
    {
      method: 'POST',
      headers: authHeaders(publishableKey),
      body: JSON.stringify({ email, password }),
    },
  );

  const payload = await readJson(response);
  if (!response.ok) {
    throw new Error(payload.error_description || payload.msg || payload.error || `Sign-in failed (${response.status})`);
  }

  return toSession(payload, now);
}

export async function refreshSession({
  supabaseUrl,
  publishableKey,
  refreshToken,
  fetchImpl = fetch,
  now = () => Date.now(),
}) {
  const response = await fetchImpl(
    `${normalizeSupabaseUrl(supabaseUrl)}/auth/v1/token?grant_type=refresh_token`,
    {
      method: 'POST',
      headers: authHeaders(publishableKey),
      body: JSON.stringify({ refresh_token: refreshToken }),
    },
  );

  const payload = await readJson(response);
  if (!response.ok) {
    throw new Error(payload.error_description || payload.msg || `Session refresh failed (${response.status})`);
  }

  return toSession(payload, now);
}

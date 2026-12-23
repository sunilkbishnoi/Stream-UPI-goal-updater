import { describe, expect, test, vi } from 'vitest';
import { signInWithPassword, sessionNeedsRefresh } from '../auth.js';

describe('signInWithPassword', () => {
  test('posts email and password to Supabase Auth with the publishable key', async () => {
    const fetchImpl = vi.fn(async () => ({
      ok: true,
      status: 200,
      json: async () => ({
        access_token: 'access',
        refresh_token: 'refresh',
        expires_in: 3600,
        user: { email: 'streamer@example.com' },
      }),
    }));

    const session = await signInWithPassword({
      supabaseUrl: 'https://xwkkfzjxhsyotabzbeow.supabase.co',
      publishableKey: 'sb_publishable_test',
      email: 'streamer@example.com',
      password: 'correct-horse',
      fetchImpl,
      now: () => 1_000_000,
    });

    expect(session.accessToken).toBe('access');
    expect(session.refreshToken).toBe('refresh');
    expect(session.email).toBe('streamer@example.com');
    expect(session.expiresAt).toBe(1_000_000 + 3600 * 1000);

    const [url, options] = fetchImpl.mock.calls[0];
    expect(url).toBe(
      'https://xwkkfzjxhsyotabzbeow.supabase.co/auth/v1/token?grant_type=password',
    );
    expect(options.headers.apikey).toBe('sb_publishable_test');
    expect(JSON.parse(options.body)).toEqual({
      email: 'streamer@example.com',
      password: 'correct-horse',
    });
  });

  test('does not treat a failed login as a session', async () => {
    const fetchImpl = vi.fn(async () => ({
      ok: false,
      status: 400,
      json: async () => ({ error_description: 'Invalid login credentials' }),
    }));

    await expect(
      signInWithPassword({
        supabaseUrl: 'https://xwkkfzjxhsyotabzbeow.supabase.co',
        publishableKey: 'sb_publishable_test',
        email: 'streamer@example.com',
        password: 'wrong',
        fetchImpl,
      }),
    ).rejects.toThrow(/Invalid login credentials|400/);
  });
});

describe('sessionNeedsRefresh', () => {
  test('refreshes when the access token is expired', () => {
    expect(sessionNeedsRefresh({ expiresAt: 1000 }, 2000)).toBe(true);
    expect(sessionNeedsRefresh({ expiresAt: 10_000 }, 2000)).toBe(false);
  });
});

import { describe, expect, test, vi } from 'vitest';
import {
  buildSyncHeaders,
  filterUnsyncedTransactions,
  markTransactionsSeen,
  normalizeTransactionForSync,
  postTransactions,
} from '../sync.js';
import { DEFAULT_PROJECT_REF, DEFAULT_SUPABASE_URL, syncEndpoint } from '../config.js';

function memoryStorage(initial = {}) {
  const data = { ...initial };
  return {
    async get(keys) {
      const result = {};
      for (const key of keys) result[key] = data[key];
      return result;
    },
    async set(values) {
      Object.assign(data, values);
    },
    snapshot() {
      return { ...data };
    },
  };
}

describe('project defaults', () => {
  test('targets the current project and not the stale ZIP project', () => {
    expect(DEFAULT_PROJECT_REF).toBe('xwkkfzjxhsyotabzbeow');
    expect(DEFAULT_SUPABASE_URL).toBe('https://xwkkfzjxhsyotabzbeow.supabase.co');
    expect(syncEndpoint(DEFAULT_SUPABASE_URL)).toBe(
      'https://xwkkfzjxhsyotabzbeow.supabase.co/functions/v1/sync-freecharge',
    );
    expect(DEFAULT_SUPABASE_URL).not.toContain('ukztixhjtgewjmkpulgp');
    expect(DEFAULT_SUPABASE_URL).not.toContain('tbgqyxhgkhtirxuccipd');
  });
});

describe('buildSyncHeaders', () => {
  test('sends the streamer bearer token and publishable apikey', () => {
    expect(
      buildSyncHeaders({
        accessToken: 'streamer-access-token',
        publishableKey: 'sb_publishable_test',
      }),
    ).toEqual({
      Authorization: 'Bearer streamer-access-token',
      apikey: 'sb_publishable_test',
      'Content-Type': 'application/json',
    });
  });
});

describe('filterUnsyncedTransactions', () => {
  test('does not mark IDs seen before a successful sync', async () => {
    const storage = memoryStorage({ seenTransactionIds: [] });
    const transactions = [
      { transactionId: 'TXN1', amount: 20, status: 'Success' },
      { transactionId: 'TXN2', amount: 30, status: 'Failed' },
    ];

    const fresh = await filterUnsyncedTransactions(transactions, storage);
    expect(fresh.map((tx) => tx.transactionId)).toEqual(['TXN1', 'TXN2']);
    expect(storage.snapshot().seenTransactionIds).toEqual([]);
  });

  test('retries an ID after a failed sync', async () => {
    const storage = memoryStorage({ seenTransactionIds: [] });
    const transactions = [{ transactionId: 'TXNRETRY', amount: 20, status: 'Success' }];

    const first = await filterUnsyncedTransactions(transactions, storage);
    expect(first).toHaveLength(1);

    const second = await filterUnsyncedTransactions(transactions, storage);
    expect(second.map((tx) => tx.transactionId)).toEqual(['TXNRETRY']);
  });

  test('skips IDs only after they are marked seen', async () => {
    const storage = memoryStorage({ seenTransactionIds: [] });
    await markTransactionsSeen(['TXN1'], storage);
    const fresh = await filterUnsyncedTransactions(
      [{ transactionId: 'TXN1', amount: 20, status: 'Success' }],
      storage,
    );
    expect(fresh).toEqual([]);
  });
});

describe('postTransactions', () => {
  test('rejects a non-OK HTTP response even if the body is JSON', async () => {
    const fetchImpl = vi.fn(async () => ({
      ok: false,
      status: 401,
      json: async () => ({ success: false, error: 'unauthorized' }),
    }));

    const result = await postTransactions({
      endpoint: syncEndpoint(DEFAULT_SUPABASE_URL),
      transactions: [{ transactionId: 'TXN1', amount: 20, status: 'Success' }],
      accessToken: 'token',
      publishableKey: 'sb_publishable_test',
      fetchImpl,
    });

    expect(result.success).toBe(false);
    expect(result.error).toMatch(/401/);
    expect(fetchImpl).toHaveBeenCalledTimes(1);
    const [, options] = fetchImpl.mock.calls[0];
    expect(options.method).toBe('POST');
    expect(options.headers.Authorization).toBe('Bearer token');
    expect(options.headers.apikey).toBe('sb_publishable_test');
  });

  test('returns success only when the HTTP response is OK', async () => {
    const fetchImpl = vi.fn(async () => ({
      ok: true,
      status: 200,
      json: async () => ({ success: true, inserted: 1, skipped: 0 }),
    }));

    const result = await postTransactions({
      endpoint: syncEndpoint(DEFAULT_SUPABASE_URL),
      transactions: [{ transactionId: 'TXN1', amount: 20, status: 'Success' }],
      accessToken: 'token',
      publishableKey: 'sb_publishable_test',
      fetchImpl,
    });

    expect(result.success).toBe(true);
    expect(result.inserted).toBe(1);
  });
});

describe('normalizeTransactionForSync', () => {
  test('fills backend-required fields without inventing a successful status', () => {
    expect(
      normalizeTransactionForSync({
        transactionId: ' TXN2 ',
        name: '',
        date: '',
        status: 'Unknown',
        amount: 40,
      }),
    ).toEqual({
      transactionId: 'TXN2',
      name: 'Freecharge Transaction',
      date: 'unknown',
      status: 'Pending',
      amount: 40,
    });
  });
});

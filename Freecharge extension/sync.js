const ALLOWED_STATUSES = new Set(['Success', 'Completed', 'Pending', 'Failed', 'Failure']);

export function normalizeTransactionForSync(tx) {
  const statusText = String(tx?.status || '').trim();
  const lowered = statusText.toLowerCase();
  let status = 'Pending';
  if (ALLOWED_STATUSES.has(statusText)) {
    status = statusText;
  } else if (lowered.includes('completed')) {
    status = 'Completed';
  } else if (lowered.includes('success')) {
    status = 'Success';
  } else if (lowered.includes('fail')) {
    status = 'Failed';
  } else if (lowered.includes('pending')) {
    status = 'Pending';
  }

  const date = String(tx?.date || '').trim() || 'unknown';
  return {
    ...tx,
    transactionId: String(tx?.transactionId || '').trim(),
    name: String(tx?.name || '').trim() || 'Freecharge Transaction',
    date: date.slice(0, 64),
    status,
    amount: Number(tx?.amount),
  };
}

export function buildSyncHeaders({ accessToken, publishableKey }) {
  return {
    Authorization: `Bearer ${accessToken}`,
    apikey: publishableKey,
    'Content-Type': 'application/json',
  };
}

export async function filterUnsyncedTransactions(transactions, storage) {
  const data = await storage.get(['seenTransactionIds']);
  const seenIds = new Set(data.seenTransactionIds || []);
  return transactions.filter((tx) => tx.transactionId && !seenIds.has(tx.transactionId));
}

export async function markTransactionsSeen(transactionIds, storage) {
  const data = await storage.get(['seenTransactionIds']);
  const seenIds = new Set(data.seenTransactionIds || []);
  for (const id of transactionIds) {
    if (id) seenIds.add(id);
  }
  await storage.set({ seenTransactionIds: Array.from(seenIds) });
}

export async function postTransactions({
  endpoint,
  transactions,
  accessToken,
  publishableKey,
  fetchImpl = fetch,
}) {
  if (!accessToken) {
    return { success: false, error: 'Sign in before syncing' };
  }
  if (!publishableKey) {
    return { success: false, error: 'Publishable key is required' };
  }

  try {
    const response = await fetchImpl(endpoint, {
      method: 'POST',
      headers: buildSyncHeaders({ accessToken, publishableKey }),
      body: JSON.stringify({ transactions }),
    });

    let payload = {};
    try {
      payload = await response.json();
    } catch {
      payload = {};
    }

    if (!response.ok) {
      return {
        success: false,
        error: payload.error
          ? `${payload.error} (${response.status})`
          : `Sync failed (${response.status})`,
        status: response.status,
      };
    }

    if (payload.success === false) {
      return {
        success: false,
        error: payload.error || 'Sync failed',
      };
    }

    return {
      success: true,
      inserted: payload.inserted ?? transactions.length,
      skipped: payload.skipped ?? 0,
    };
  } catch (error) {
    return { success: false, error: error.message };
  }
}

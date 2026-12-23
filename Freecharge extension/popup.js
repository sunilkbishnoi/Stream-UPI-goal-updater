import { refreshSession, sessionNeedsRefresh, signInWithPassword } from './auth.js';
import {
  DEFAULT_SUPABASE_URL,
  isAllowedSupabaseUrl,
  normalizeSupabaseUrl,
  syncEndpoint,
} from './config.js';
import { filterUnsyncedTransactions, markTransactionsSeen, normalizeTransactionForSync, postTransactions } from './sync.js';

const storage = {
  get(keys) {
    return chrome.storage.local.get(keys);
  },
  set(values) {
    return chrome.storage.local.set(values);
  },
};

function $(id) {
  return document.getElementById(id);
}

function setMessage(text, isError = false) {
  const el = $('statusMessage');
  el.textContent = text || '';
  el.style.color = isError ? '#fca5a5' : '#fbbf24';
}

function formatSyncTime(timestamp) {
  return new Date(timestamp).toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function renderSession(session) {
  const signedIn = Boolean(session?.accessToken);
  $('authPanel').classList.toggle('hidden', signedIn);
  $('sessionPanel').classList.toggle('hidden', !signedIn);
  $('sessionEmail').textContent = session?.email || '—';
}

function renderSyncInfo(data) {
  if (data.lastSync) {
    $('lastSync').textContent = formatSyncTime(data.lastSync);
  }
  if (typeof data.lastCount === 'number') {
    $('lastCount').textContent = String(data.lastCount);
  }
}

async function loadState() {
  const data = await storage.get([
    'session',
    'supabaseUrl',
    'publishableKey',
    'lastSync',
    'lastCount',
  ]);
  $('supabaseUrl').value = data.supabaseUrl || DEFAULT_SUPABASE_URL;
  $('publishableKey').value = data.publishableKey || '';
  renderSession(data.session);
  renderSyncInfo(data);
  return data;
}

async function saveSettings() {
  const supabaseUrl = normalizeSupabaseUrl($('supabaseUrl').value);
  const publishableKey = $('publishableKey').value.trim();

  if (!isAllowedSupabaseUrl(supabaseUrl)) {
    setMessage('Use an https://*.supabase.co project URL.', true);
    return null;
  }
  if (!publishableKey) {
    setMessage('Enter the project publishable key.', true);
    return null;
  }

  await storage.set({ supabaseUrl, publishableKey });
  setMessage('Project settings saved.');
  return { supabaseUrl, publishableKey };
}

async function ensureSession(state) {
  if (!state.session?.accessToken) {
    throw new Error('Sign in with your streamer account first.');
  }
  if (!sessionNeedsRefresh(state.session, Date.now() + 60_000)) {
    return state.session;
  }

  const session = await refreshSession({
    supabaseUrl: state.supabaseUrl,
    publishableKey: state.publishableKey,
    refreshToken: state.session.refreshToken,
  });
  await storage.set({ session });
  renderSession(session);
  return session;
}

function sendTabMessage(tabId, message) {
  return new Promise((resolve, reject) => {
    chrome.tabs.sendMessage(tabId, message, (response) => {
      const error = chrome.runtime.lastError;
      if (error) {
        reject(new Error(error.message));
        return;
      }
      resolve(response);
    });
  });
}

document.addEventListener('DOMContentLoaded', () => {
  const signInBtn = $('signInBtn');
  const signOutBtn = $('signOutBtn');
  const saveSettingsBtn = $('saveSettingsBtn');
  const syncBtn = $('syncBtn');
  const manualSyncBtn = $('manualSync');

  loadState().catch((error) => setMessage(error.message, true));

  saveSettingsBtn.addEventListener('click', () => {
    saveSettings().catch((error) => setMessage(error.message, true));
  });

  signInBtn.addEventListener('click', async () => {
    signInBtn.disabled = true;
    try {
      const settings = (await saveSettings()) || (await loadState());
      if (!settings.publishableKey) return;

      const session = await signInWithPassword({
        supabaseUrl: settings.supabaseUrl,
        publishableKey: settings.publishableKey,
        email: $('email').value.trim(),
        password: $('password').value,
      });
      $('password').value = '';
      await storage.set({ session });
      renderSession(session);
      setMessage('Signed in.');
    } catch (error) {
      setMessage(error.message, true);
    } finally {
      signInBtn.disabled = false;
    }
  });

  signOutBtn.addEventListener('click', async () => {
    await chrome.storage.local.remove('session');
    renderSession(null);
    setMessage('Signed out.');
  });

  syncBtn.addEventListener('click', () => {
    chrome.tabs.create({ url: 'https://www.freecharge.in/transactions-history' });
    window.close();
  });

  manualSyncBtn.addEventListener('click', async () => {
    manualSyncBtn.disabled = true;
    manualSyncBtn.textContent = 'Syncing...';

    try {
      const state = await loadState();
      if (!state.publishableKey) {
        setMessage('Save the project publishable key first.', true);
        return;
      }

      const session = await ensureSession(state);
      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });

      if (!tab?.url?.includes('freecharge.in/transactions-history')) {
        setMessage('Open the Freecharge transactions page first.', true);
        return;
      }

      const scrapeResult = await sendTabMessage(tab.id, { type: 'MANUAL_SYNC' });
      const scraped = scrapeResult?.transactions || [];
      if (scraped.length === 0) {
        setMessage('No transactions found on this page.', true);
        return;
      }

      const fresh = (await filterUnsyncedTransactions(scraped, storage)).map(normalizeTransactionForSync);
      if (fresh.length === 0) {
        setMessage('No new transactions to sync.');
        return;
      }

      const result = await postTransactions({
        endpoint: syncEndpoint(state.supabaseUrl),
        transactions: fresh,
        accessToken: session.accessToken,
        publishableKey: state.publishableKey,
      });

      chrome.runtime.sendMessage({ type: 'SYNC_COMPLETE', result });

      if (!result.success) {
        setMessage(result.error || 'Sync failed.', true);
        return;
      }

      await markTransactionsSeen(
        fresh.map((tx) => tx.transactionId),
        storage,
      );
      const lastSync = Date.now();
      const lastCount = result.inserted ?? fresh.length;
      await storage.set({ lastSync, lastCount });
      renderSyncInfo({ lastSync, lastCount });
      setMessage(`Synced ${lastCount} transaction(s).`);
    } catch (error) {
      setMessage(error.message, true);
    } finally {
      manualSyncBtn.disabled = false;
      manualSyncBtn.textContent = 'Sync Current Page';
    }
  });
});

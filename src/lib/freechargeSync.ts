// Freecharge donations reach this app through the signed-in Chrome extension
// and the authenticated sync-freecharge function. The earlier bookmarklet wrote
// to Freecharge-origin localStorage, which this site cannot read.

export const FREECHARGE_SYNC_METHOD = 'extension' as const;

export const FREECHARGE_SYNC_SUMMARY =
  'Sign in on this dashboard, install the Freecharge extension, sign in there with the same account, then sync from the Freecharge transactions page.';

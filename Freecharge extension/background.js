chrome.runtime.onMessage.addListener((message) => {
  if (message?.type !== 'SYNC_COMPLETE') return;

  if (message.result?.success) {
    chrome.action.setBadgeText({ text: '✓' });
    chrome.action.setBadgeBackgroundColor({ color: '#10b981' });
  } else {
    chrome.action.setBadgeText({ text: '!' });
    chrome.action.setBadgeBackgroundColor({ color: '#ef4444' });
  }

  setTimeout(() => {
    chrome.action.setBadgeText({ text: '' });
  }, 5000);
});

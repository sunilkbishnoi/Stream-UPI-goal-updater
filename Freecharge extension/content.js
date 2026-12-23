function showNotification(message, ok = true) {
  const div = document.createElement('div');
  div.style.cssText = `
    position:fixed;top:20px;right:20px;padding:12px 20px;
    background:${ok ? '#10b981' : '#ef4444'};color:white;font-size:14px;
    border-radius:8px;z-index:9999;
  `;
  div.textContent = message;
  document.body.appendChild(div);
  setTimeout(() => div.remove(), 3500);
}

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (message?.type !== 'MANUAL_SYNC') return undefined;

  const scrapeTransactions = globalThis.FreechargeParser?.scrapeTransactions;
  const transactions = typeof scrapeTransactions === 'function' ? scrapeTransactions(document) : [];
  if (transactions.length === 0) {
    showNotification('No transactions found', false);
  }
  sendResponse({ transactions });
  return true;
});

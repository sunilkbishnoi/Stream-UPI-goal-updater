(function (root) {
  const ROW_SELECTOR = [
    '[data-transaction-id]',
    '[class*="transaction"]',
    '[class*="history-item"]',
    '.txn-row',
    '.transaction-card',
    'table tbody tr',
    '.list-item',
  ].join(', ');

  function parseAmount(amountStr) {
    if (!amountStr) return 0;
    const cleaned = String(amountStr).replace(/[₹,\s]/g, '');
    const value = Number.parseFloat(cleaned);
    return Number.isFinite(value) ? value : 0;
  }

  function readStatus(element) {
    const statusEl = element.querySelector('[class*="status"], .badge, td:nth-child(4)');
    const statusText = statusEl?.textContent?.trim();
    return statusText || 'Unknown';
  }

  function readTransactionId(element) {
    const fromAttr = element.getAttribute('data-transaction-id')?.trim();
    if (fromAttr) return fromAttr;

    const fromNode = element
      .querySelector('[class*="txn-id"], [class*="transaction-id"]')
      ?.textContent?.trim();
    if (fromNode) return fromNode;

    const fromCell = element.querySelector('td:nth-child(1), .id')?.textContent?.trim();
    return fromCell || '';
  }

  function innermostRows(scope) {
    const matches = Array.from(scope.querySelectorAll(ROW_SELECTOR));
    return matches.filter(
      (element) => !matches.some((other) => other !== element && element.contains(other)),
    );
  }

  function scrapeTransactions(scope = document) {
    const transactions = [];
    const seen = new Set();

    for (const element of innermostRows(scope)) {
      try {
        const transactionId = readTransactionId(element);
        if (!transactionId || seen.has(transactionId)) continue;

        const amountEl = element.querySelector('[class*="amount"], [class*="price"], td:last-child');
        const amount = parseAmount(amountEl?.textContent);
        if (!(amount > 0)) continue;

        const name =
          element
            .querySelector('[class*="name"], [class*="description"], [class*="merchant"], td:nth-child(2)')
            ?.textContent?.trim() || 'Freecharge Transaction';

        const date =
          element.querySelector('[class*="date"], [class*="time"], td:nth-child(3)')?.textContent?.trim() ||
          '';

        seen.add(transactionId);
        transactions.push({
          transactionId,
          name,
          date,
          status: readStatus(element),
          amount,
        });
      } catch (err) {
        console.error('Error parsing row:', err);
      }
    }

    return transactions;
  }

  root.FreechargeParser = {
    parseAmount,
    readStatus,
    scrapeTransactions,
  };
})(globalThis);

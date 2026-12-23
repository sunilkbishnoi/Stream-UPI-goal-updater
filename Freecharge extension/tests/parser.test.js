import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, test } from 'vitest';
import '../parser.js';

const { parseAmount, scrapeTransactions } = globalThis.FreechargeParser;

const fixtureDir = dirname(fileURLToPath(import.meta.url));

function loadFixture(name) {
  document.body.innerHTML = readFileSync(join(fixtureDir, 'fixtures', name), 'utf8');
}

describe('parseAmount', () => {
  test('parses rupee amounts with commas', () => {
    expect(parseAmount('₹1,250.50')).toBe(1250.5);
  });
});

describe('scrapeTransactions', () => {
  test('preserves a failed status instead of forcing Success', () => {
    loadFixture('failed-row.html');
    const rows = scrapeTransactions(document);
    expect(rows).toHaveLength(1);
    expect(rows[0].transactionId).toBe('TXNFAIL001');
    expect(rows[0].status).toBe('Failed');
    expect(rows[0].amount).toBe(50);
  });

  test('preserves a pending status', () => {
    loadFixture('pending-row.html');
    const rows = scrapeTransactions(document);
    expect(rows).toHaveLength(1);
    expect(rows[0].status).toBe('Pending');
  });

  test('keeps a successful status as Success', () => {
    loadFixture('success-row.html');
    const rows = scrapeTransactions(document);
    expect(rows).toHaveLength(1);
    expect(rows[0].status).toBe('Success');
  });

  test('returns one row per nested payment and requires a stable transaction ID', () => {
    loadFixture('nested-amount.html');
    const rows = scrapeTransactions(document);
    expect(rows).toHaveLength(1);
    expect(rows[0].transactionId).toBe('TXNNEST001');
    expect(rows[0].transactionId).not.toMatch(/^FC_/);
  });

  test('skips rows that have no stable transaction ID', () => {
    loadFixture('missing-id.html');
    expect(scrapeTransactions(document)).toEqual([]);
  });
});

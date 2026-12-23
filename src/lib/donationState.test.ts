import { describe, expect, it } from 'vitest';
import {
  DEFAULT_DONATION_STATE,
  aggregateTopDonors,
  applyAddAmount,
  applyDeleteTransaction,
  applyImportFreechargeTransactions,
  applyReset,
  applyResetFreecharge,
  parseSavedDonationState,
  visibleFreechargeTransactions,
  type DonationState,
  type FreechargeTransaction,
} from './donationState';

const successTx = (overrides: Partial<FreechargeTransaction> = {}): FreechargeTransaction => ({
  id: 'row-1',
  name: 'Asha',
  date: '2026-12-01T10:00:00.000Z',
  transactionId: 'TX1',
  status: 'Success',
  amount: 100,
  ...overrides,
});

describe('parseSavedDonationState', () => {
  it('keeps valid fields when transactions is missing', () => {
    const parsed = parseSavedDonationState(JSON.stringify({
      goal: 5000,
      current: 200,
      upiId: 'streamer@upi',
    }));

    expect(parsed.goal).toBe(5000);
    expect(parsed.current).toBe(200);
    expect(parsed.upiId).toBe('streamer@upi');
    expect(parsed.transactions).toEqual([]);
  });
});

describe('goal accounting', () => {
  it('baselines the first fetch without adding historical amounts', () => {
    const result = applyImportFreechargeTransactions(DEFAULT_DONATION_STATE, [successTx()]);
    expect(result.state.current).toBe(0);
    expect(result.state.hasCompletedInitialSync).toBe(true);
    expect(result.state.processedTxIds).toEqual(['TX1']);
    expect(result.credited).toEqual([]);
  });

  it('credits a later successful donation once', () => {
    const baselined = applyImportFreechargeTransactions(DEFAULT_DONATION_STATE, [successTx()]).state;
    const next = applyImportFreechargeTransactions(baselined, [
      successTx(),
      successTx({ id: 'row-2', transactionId: 'TX2', amount: 40, name: 'Ravi' }),
    ]);

    expect(next.state.current).toBe(40);
    expect(next.credited).toHaveLength(1);
    expect(next.state.transactions[0].timestamp.toISOString()).toBe('2026-12-01T10:00:00.000Z');
  });

  it('does not re-credit history after the donation list is cleared', () => {
    const baselined = applyImportFreechargeTransactions(DEFAULT_DONATION_STATE, [successTx()]).state;
    const credited = applyImportFreechargeTransactions(baselined, [
      successTx(),
      successTx({ id: 'row-2', transactionId: 'TX2', amount: 25 }),
    ]).state;
    const cleared = applyResetFreecharge(credited);
    const refetched = applyImportFreechargeTransactions(cleared, [
      successTx(),
      successTx({ id: 'row-2', transactionId: 'TX2', amount: 25 }),
    ]);

    expect(cleared.current).toBe(25);
    expect(refetched.state.current).toBe(25);
    expect(visibleFreechargeTransactions(refetched.state)).toEqual([]);
  });

  it('clears local history on reset without re-crediting later fetches', () => {
    const baselined = applyImportFreechargeTransactions(DEFAULT_DONATION_STATE, [successTx()]).state;
    const credited = applyImportFreechargeTransactions(baselined, [
      successTx(),
      successTx({ id: 'row-2', transactionId: 'TX2', amount: 80 }),
    ]).state;
    const reset = applyReset(credited);
    const refetched = applyImportFreechargeTransactions(reset, [
      successTx(),
      successTx({ id: 'row-2', transactionId: 'TX2', amount: 80 }),
    ]);

    expect(reset.current).toBe(0);
    expect(reset.transactions).toEqual([]);
    expect(refetched.state.current).toBe(0);
  });

  it('does not credit failed or tiny rows and excludes them from top donors', () => {
    const baselined: DonationState = {
      ...DEFAULT_DONATION_STATE,
      hasCompletedInitialSync: true,
    };
    const imported = applyImportFreechargeTransactions(baselined, [
      successTx({ transactionId: 'FAIL', status: 'Failed', amount: 500 }),
      successTx({ transactionId: 'TINY', amount: 5 }),
      successTx({ transactionId: 'OK', amount: 75, name: 'Asha' }),
      successTx({ transactionId: 'OK2', amount: 25, name: 'Asha' }),
    ]);

    expect(imported.state.current).toBe(100);
    expect(aggregateTopDonors(imported.state.freechargeTransactions)).toEqual([
      { name: 'Asha', totalAmount: 100, donationCount: 2 },
    ]);
  });
});

describe('manual transactions', () => {
  it('rejects invalid amounts and assigns unique ids', () => {
    const first = applyAddAmount(DEFAULT_DONATION_STATE, 20);
    const second = applyAddAmount(first, 20);
    expect(applyAddAmount(DEFAULT_DONATION_STATE, Number.NaN).current).toBe(0);
    expect(first.transactions[0].id).not.toBe(second.transactions[0].id);

    const afterDelete = applyDeleteTransaction(second, first.transactions[0].id);
    expect(afterDelete.transactions).toHaveLength(1);
    expect(afterDelete.current).toBe(20);
  });
});

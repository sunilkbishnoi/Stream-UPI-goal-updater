import { describe, expect, it } from 'vitest';
import {
  isCreditableDonation,
  isValidDonationAmount,
  isValidGoalAmount,
  parseWholeRupeeAmount,
} from './amounts';

describe('parseWholeRupeeAmount', () => {
  it('accepts whole rupee strings', () => {
    expect(parseWholeRupeeAmount('10')).toBe(10);
    expect(parseWholeRupeeAmount(' 250 ')).toBe(250);
  });

  it('rejects decimals, signs, and non-numeric values', () => {
    expect(parseWholeRupeeAmount('10.9')).toBeNull();
    expect(parseWholeRupeeAmount('-10')).toBeNull();
    expect(parseWholeRupeeAmount('abc')).toBeNull();
    expect(parseWholeRupeeAmount('')).toBeNull();
  });
});

describe('amount rules', () => {
  it('requires donations of at least 10 whole rupees', () => {
    expect(isValidDonationAmount(10)).toBe(true);
    expect(isValidDonationAmount(9)).toBe(false);
    expect(isValidDonationAmount(10.5)).toBe(false);
  });

  it('requires a positive whole-rupee goal', () => {
    expect(isValidGoalAmount(1)).toBe(true);
    expect(isValidGoalAmount(0)).toBe(false);
  });

  it('credits only successful donations at or above the minimum', () => {
    expect(isCreditableDonation(50, 'Success')).toBe(true);
    expect(isCreditableDonation(50, 'Failed')).toBe(false);
    expect(isCreditableDonation(5, 'Success')).toBe(false);
  });
});

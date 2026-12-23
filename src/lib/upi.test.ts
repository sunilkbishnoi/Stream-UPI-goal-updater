import { describe, expect, it } from 'vitest';
import { buildUpiPayUrl, isValidUpiId } from './upi';

describe('UPI helpers', () => {
  it('accepts a standard UPI ID and rejects reserved characters', () => {
    expect(isValidUpiId('streamer@upi')).toBe(true);
    expect(isValidUpiId('bad id@upi')).toBe(false);
    expect(isValidUpiId('missing-at')).toBe(false);
  });

  it('encodes every query value in the shared pay URL', () => {
    const url = buildUpiPayUrl('streamer@upi');
    expect(url).toBe('upi://pay?pa=streamer%40upi&pn=Donation&cu=INR');
  });

  it('returns null for an invalid UPI ID', () => {
    expect(buildUpiPayUrl('')).toBeNull();
    expect(buildUpiPayUrl('not-a-upi')).toBeNull();
  });
});

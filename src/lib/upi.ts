const UPI_ID_PATTERN = /^[a-zA-Z0-9._-]{2,256}@[a-zA-Z][a-zA-Z0-9.-]{1,63}$/;

export function normalizeUpiId(value: string): string {
  return value.trim();
}

export function isValidUpiId(value: string): boolean {
  return UPI_ID_PATTERN.test(normalizeUpiId(value));
}

export function buildUpiPayUrl(
  upiId: string,
  options: { payeeName?: string; currency?: string } = {},
): string | null {
  const normalized = normalizeUpiId(upiId);
  if (!isValidUpiId(normalized)) {
    return null;
  }

  const params = new URLSearchParams();
  params.set('pa', normalized);
  params.set('pn', options.payeeName ?? 'Donation');
  params.set('cu', options.currency ?? 'INR');
  return `upi://pay?${params.toString()}`;
}

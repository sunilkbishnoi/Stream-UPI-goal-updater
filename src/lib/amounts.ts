export const MIN_DONATION_RUPEES = 10;
export const MAX_RUPEE_AMOUNT = 100_000_000;

export function parseWholeRupeeAmount(raw: string): number | null {
  const trimmed = raw.trim();
  if (!/^\d+$/.test(trimmed)) {
    return null;
  }

  const value = Number(trimmed);
  if (!Number.isSafeInteger(value) || value > MAX_RUPEE_AMOUNT) {
    return null;
  }

  return value;
}

export function isValidDonationAmount(amount: number): boolean {
  return Number.isSafeInteger(amount) && amount >= MIN_DONATION_RUPEES && amount <= MAX_RUPEE_AMOUNT;
}

export function isValidGoalAmount(amount: number): boolean {
  return Number.isSafeInteger(amount) && amount > 0 && amount <= MAX_RUPEE_AMOUNT;
}

export function isSuccessStatus(status: string): boolean {
  return status.trim().toLowerCase() === 'success';
}

export function isCreditableDonation(amount: number, status: string): boolean {
  return isValidDonationAmount(amount) && isSuccessStatus(status);
}

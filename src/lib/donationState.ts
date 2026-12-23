import { isCreditableDonation, isValidDonationAmount, isValidGoalAmount } from '@/lib/amounts';
import { isValidUpiId, normalizeUpiId } from '@/lib/upi';

export interface Transaction {
  id: string;
  amount: number;
  timestamp: Date;
}

export interface FreechargeTransaction {
  id: string;
  name: string;
  date: string;
  transactionId: string;
  status: string;
  amount: number;
}

export interface DonationState {
  goal: number;
  current: number;
  transactions: Transaction[];
  freechargeTransactions: FreechargeTransaction[];
  processedTxIds: string[];
  hiddenTxIds: string[];
  upiId: string;
  lastFreechargeRefresh: Date | null;
  hasCompletedInitialSync: boolean;
}

export const STORAGE_KEY = 'donation-tracker-state';

export const DEFAULT_DONATION_STATE: DonationState = {
  goal: 12000,
  current: 0,
  transactions: [],
  freechargeTransactions: [],
  processedTxIds: [],
  hiddenTxIds: [],
  upiId: '',
  lastFreechargeRefresh: null,
  hasCompletedInitialSync: false,
};

export function createUniqueId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `tx-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

export function parsePaymentTimestamp(dateValue: string, fallback: Date): Date {
  const parsed = new Date(dateValue);
  if (!Number.isNaN(parsed.getTime())) {
    return parsed;
  }
  return fallback;
}

function asFiniteNumber(value: unknown, fallback: number): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback;
}

function asString(value: unknown, fallback = ''): string {
  return typeof value === 'string' ? value : fallback;
}

function parseTransactions(value: unknown): Transaction[] {
  if (!Array.isArray(value)) {
    return [];
  }

  return value.flatMap((entry) => {
    if (!entry || typeof entry !== 'object') {
      return [];
    }
    const row = entry as Record<string, unknown>;
    const amount = asFiniteNumber(row.amount, NaN);
    if (!Number.isFinite(amount)) {
      return [];
    }
    const timestamp = row.timestamp ? new Date(String(row.timestamp)) : new Date();
    return [{
      id: asString(row.id, createUniqueId()),
      amount,
      timestamp: Number.isNaN(timestamp.getTime()) ? new Date() : timestamp,
    }];
  });
}

function parseFreechargeTransactions(value: unknown): FreechargeTransaction[] {
  if (!Array.isArray(value)) {
    return [];
  }

  return value.flatMap((entry) => {
    if (!entry || typeof entry !== 'object') {
      return [];
    }
    const row = entry as Record<string, unknown>;
    const amount = asFiniteNumber(row.amount, NaN);
    if (!Number.isFinite(amount)) {
      return [];
    }
    return [{
      id: asString(row.id),
      name: asString(row.name),
      date: asString(row.date),
      transactionId: asString(row.transactionId),
      status: asString(row.status),
      amount,
    }];
  });
}

function parseProcessedIds(value: unknown): string[] {
  if (!Array.isArray(value)) {
    return [];
  }
  return value.filter((entry): entry is string => typeof entry === 'string' && entry.length > 0);
}

export function parseSavedDonationState(raw: string | null): DonationState {
  if (!raw) {
    return { ...DEFAULT_DONATION_STATE };
  }

  try {
    const parsed = JSON.parse(raw) as unknown;
    if (!parsed || typeof parsed !== 'object') {
      return { ...DEFAULT_DONATION_STATE };
    }

    const record = parsed as Record<string, unknown>;
    const processedTxIds = parseProcessedIds(record.processedTxIds);
    const lastRefresh = record.lastFreechargeRefresh
      ? new Date(String(record.lastFreechargeRefresh))
      : null;

    return {
      goal: isValidGoalAmount(asFiniteNumber(record.goal, DEFAULT_DONATION_STATE.goal))
        ? asFiniteNumber(record.goal, DEFAULT_DONATION_STATE.goal)
        : DEFAULT_DONATION_STATE.goal,
      current: Math.max(0, asFiniteNumber(record.current, 0)),
      transactions: parseTransactions(record.transactions),
      freechargeTransactions: parseFreechargeTransactions(record.freechargeTransactions),
      processedTxIds,
      hiddenTxIds: parseProcessedIds(record.hiddenTxIds),
      upiId: asString(record.upiId),
      lastFreechargeRefresh: lastRefresh && !Number.isNaN(lastRefresh.getTime()) ? lastRefresh : null,
      hasCompletedInitialSync:
        record.hasCompletedInitialSync === true || processedTxIds.length > 0,
    };
  } catch {
    return { ...DEFAULT_DONATION_STATE };
  }
}

export function loadDonationState(storage: Pick<Storage, 'getItem'> = localStorage): DonationState {
  try {
    return parseSavedDonationState(storage.getItem(STORAGE_KEY));
  } catch {
    return { ...DEFAULT_DONATION_STATE };
  }
}

export function saveDonationState(
  state: DonationState,
  storage: Pick<Storage, 'setItem'> = localStorage,
): void {
  storage.setItem(STORAGE_KEY, JSON.stringify(state));
}

export function applyAddAmount(state: DonationState, amount: number, now = new Date()): DonationState {
  if (!isValidDonationAmount(amount)) {
    return state;
  }

  return {
    ...state,
    current: state.current + amount,
    transactions: [
      {
        id: createUniqueId(),
        amount,
        timestamp: now,
      },
      ...state.transactions,
    ],
  };
}

export function applyDeleteTransaction(state: DonationState, id: string): DonationState {
  const transaction = state.transactions.find((entry) => entry.id === id);
  if (!transaction) {
    return state;
  }

  return {
    ...state,
    current: Math.max(0, state.current - transaction.amount),
    transactions: state.transactions.filter((entry) => entry.id !== id),
  };
}

function transactionKey(tx: FreechargeTransaction): string {
  return tx.transactionId || tx.id;
}

export interface ImportResult {
  state: DonationState;
  credited: FreechargeTransaction[];
  reachedGoal: boolean;
}

export function applyImportFreechargeTransactions(
  state: DonationState,
  incoming: FreechargeTransaction[],
  now = new Date(),
): ImportResult {
  const snapshot = incoming.filter((tx) => transactionKey(tx).length > 0);

  if (!state.hasCompletedInitialSync) {
    return {
      state: {
        ...state,
        freechargeTransactions: snapshot,
        processedTxIds: Array.from(new Set(snapshot.map(transactionKey))),
        hasCompletedInitialSync: true,
        lastFreechargeRefresh: now,
      },
      credited: [],
      reachedGoal: false,
    };
  }

  const processed = new Set(state.processedTxIds);
  const unprocessed = snapshot.filter((tx) => !processed.has(transactionKey(tx)));
  const credited: FreechargeTransaction[] = [];
  let current = state.current;
  const transactions = [...state.transactions];

  for (const tx of unprocessed) {
    processed.add(transactionKey(tx));
    if (!isCreditableDonation(tx.amount, tx.status)) {
      continue;
    }
    current += tx.amount;
    credited.push(tx);
    transactions.unshift({
      id: transactionKey(tx),
      amount: tx.amount,
      timestamp: parsePaymentTimestamp(tx.date, now),
    });
  }

  return {
    state: {
      ...state,
      current,
      transactions,
      freechargeTransactions: snapshot,
      processedTxIds: Array.from(processed),
      lastFreechargeRefresh: now,
    },
    credited,
    reachedGoal: current >= state.goal && state.current < state.goal,
  };
}

export function applySetGoal(state: DonationState, goal: number): DonationState {
  if (!isValidGoalAmount(goal)) {
    return state;
  }
  return { ...state, goal };
}

function hideKnownTransactions(state: DonationState): string[] {
  const keys = state.freechargeTransactions
    .map(transactionKey)
    .filter((key) => key.length > 0);
  return Array.from(new Set([...state.hiddenTxIds, ...keys, ...state.processedTxIds]));
}

export function visibleFreechargeTransactions(state: DonationState): FreechargeTransaction[] {
  const hidden = new Set(state.hiddenTxIds);
  return state.freechargeTransactions.filter((tx) => !hidden.has(transactionKey(tx)));
}

export function applyReset(state: DonationState): DonationState {
  return {
    ...state,
    current: 0,
    transactions: [],
    freechargeTransactions: [],
    hiddenTxIds: hideKnownTransactions(state),
  };
}

export function applyResetFreecharge(state: DonationState): DonationState {
  return {
    ...state,
    freechargeTransactions: [],
    hiddenTxIds: hideKnownTransactions(state),
    lastFreechargeRefresh: null,
  };
}

export function applySetUpiId(state: DonationState, upiId: string): DonationState {
  const normalized = normalizeUpiId(upiId);
  if (normalized !== '' && !isValidUpiId(normalized)) {
    return state;
  }
  return { ...state, upiId: normalized };
}

export function aggregateTopDonors(transactions: FreechargeTransaction[]) {
  const aggregated = transactions.reduce((acc, tx) => {
    if (!isCreditableDonation(tx.amount, tx.status)) {
      return acc;
    }
    if (!acc[tx.name]) {
      acc[tx.name] = { name: tx.name, totalAmount: 0, donationCount: 0 };
    }
    acc[tx.name].totalAmount += tx.amount;
    acc[tx.name].donationCount += 1;
    return acc;
  }, {} as Record<string, { name: string; totalAmount: number; donationCount: number }>);

  return Object.values(aggregated).sort((a, b) => b.totalAmount - a.totalAmount);
}

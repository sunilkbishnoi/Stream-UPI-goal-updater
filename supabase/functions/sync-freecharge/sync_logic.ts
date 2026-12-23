export const MAX_BODY_BYTES = 64 * 1024
export const MAX_TRANSACTIONS = 100
export const MAX_AMOUNT = 1_000_000

export const ALLOWED_STATUSES = new Set([
  'Success',
  'Completed',
  'Pending',
  'Failed',
  'Failure',
])

const DEFAULT_SITE_ORIGINS = [
  'http://localhost:8080',
  'http://127.0.0.1:8080',
  'https://upigoalupdate.vercel.app',
]

const CHROME_EXTENSION_ORIGIN = /^chrome-extension:\/\/[a-p]{32}$/

export interface SyncTransaction {
  transactionId: string
  name: string
  date: string
  status: string
  amount: number
}

export interface SyncCounts {
  inserted: number
  updated: number
  skipped: number
}

export function parseAllowedOrigins(envValue: string | undefined): string[] {
  const extra = (envValue ?? '')
    .split(',')
    .map((value) => value.trim())
    .filter((value) => value.length > 0 && value !== '*')

  return [...new Set([...DEFAULT_SITE_ORIGINS, ...extra])]
}

export function isAllowedOrigin(origin: string | null, allowedOrigins: string[]): boolean {
  if (!origin) return false
  if (allowedOrigins.includes(origin)) return true
  return CHROME_EXTENSION_ORIGIN.test(origin)
}

export function corsHeadersForOrigin(origin: string | null, allowedOrigins: string[]): Record<string, string> {
  const headers: Record<string, string> = {
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Vary': 'Origin',
  }

  if (origin && isAllowedOrigin(origin, allowedOrigins)) {
    headers['Access-Control-Allow-Origin'] = origin
  }

  return headers
}

function isBoundedString(value: unknown, max: number): value is string {
  return typeof value === 'string' && value.trim().length > 0 && value.trim().length <= max
}

export function validateTransactionsPayload(payload: unknown):
  | { ok: true; transactions: SyncTransaction[] }
  | { ok: false; error: string } {
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
    return { ok: false, error: 'Invalid transactions data' }
  }

  const transactions = (payload as { transactions?: unknown }).transactions
  if (!Array.isArray(transactions)) {
    return { ok: false, error: 'Invalid transactions data' }
  }

  if (transactions.length > MAX_TRANSACTIONS) {
    return { ok: false, error: 'Too many transactions' }
  }

  const normalized: SyncTransaction[] = []

  for (const item of transactions) {
    if (!item || typeof item !== 'object' || Array.isArray(item)) {
      return { ok: false, error: 'Invalid transactions data' }
    }

    const row = item as Record<string, unknown>
    if (!isBoundedString(row.transactionId, 128)) {
      return { ok: false, error: 'Invalid transactions data' }
    }
    if (!isBoundedString(row.name, 200)) {
      return { ok: false, error: 'Invalid transactions data' }
    }
    if (!isBoundedString(row.date, 64)) {
      return { ok: false, error: 'Invalid transactions data' }
    }
    if (!isBoundedString(row.status, 32) || !ALLOWED_STATUSES.has(row.status.trim())) {
      return { ok: false, error: 'Invalid transactions data' }
    }
    if (typeof row.amount !== 'number' || !Number.isFinite(row.amount) || row.amount <= 0 || row.amount > MAX_AMOUNT) {
      return { ok: false, error: 'Invalid transactions data' }
    }

    normalized.push({
      transactionId: row.transactionId.trim(),
      name: row.name.trim(),
      date: row.date.trim(),
      status: row.status.trim(),
      amount: row.amount,
    })
  }

  return { ok: true, transactions: normalized }
}

export function classifyInsertResult(errorCode: string | undefined): 'inserted' | 'skipped' | 'failed' {
  if (!errorCode) return 'inserted'
  // Unique violation: the owner already has this transaction_id. Do not update.
  if (errorCode === '23505') return 'skipped'
  return 'failed'
}

export function emptyCounts(): SyncCounts {
  return { inserted: 0, updated: 0, skipped: 0 }
}

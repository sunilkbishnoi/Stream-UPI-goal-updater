import { describe, expect, it } from 'vitest'
import {
  classifyInsertResult,
  corsHeadersForOrigin,
  isAllowedOrigin,
  parseAllowedOrigins,
  validateTransactionsPayload,
} from '../functions/sync-freecharge/sync_logic.ts'

const allowed = parseAllowedOrigins('https://overlay.example')

describe('CORS allowlist', () => {
  it('allows the configured site origin and a chrome extension origin', () => {
    expect(isAllowedOrigin('https://upigoalupdate.vercel.app', allowed)).toBe(true)
    expect(isAllowedOrigin('https://overlay.example', allowed)).toBe(true)
    expect(isAllowedOrigin('chrome-extension://abcdefghijklmnopabcdefghijklmnop', allowed)).toBe(true)
  })

  it('rejects wildcard and unrelated origins', () => {
    expect(isAllowedOrigin('https://evil.example', allowed)).toBe(false)
    expect(isAllowedOrigin('https://www.freecharge.in', allowed)).toBe(false)
    expect(parseAllowedOrigins('*')).not.toContain('*')
  })

  it('sets POST and OPTIONS on allowed preflight responses', () => {
    const headers = corsHeadersForOrigin('https://upigoalupdate.vercel.app', allowed)
    expect(headers['Access-Control-Allow-Origin']).toBe('https://upigoalupdate.vercel.app')
    expect(headers['Access-Control-Allow-Methods']).toBe('POST, OPTIONS')
    expect(headers['Access-Control-Allow-Origin']).not.toBe('*')
  })

  it('does not reflect a disallowed origin', () => {
    const headers = corsHeadersForOrigin('https://evil.example', allowed)
    expect(headers['Access-Control-Allow-Origin']).toBeUndefined()
    expect(headers['Access-Control-Allow-Methods']).toBe('POST, OPTIONS')
  })
})

describe('payload validation', () => {
  const valid = {
    transactions: [{
      transactionId: 'TXN12345678',
      name: 'Donor',
      date: '23 Dec 2026',
      status: 'Success',
      amount: 100,
    }],
  }

  it('accepts a bounded valid payload', () => {
    const result = validateTransactionsPayload(valid)
    expect(result.ok).toBe(true)
  })

  it('rejects missing arrays, oversized batches, and bad amounts', () => {
    expect(validateTransactionsPayload({}).ok).toBe(false)
    expect(validateTransactionsPayload({ transactions: Array.from({ length: 101 }, () => valid.transactions[0]) }).ok).toBe(false)
    expect(validateTransactionsPayload({
      transactions: [{ ...valid.transactions[0], amount: -5 }],
    }).ok).toBe(false)
    expect(validateTransactionsPayload({
      transactions: [{ ...valid.transactions[0], amount: '100' }],
    }).ok).toBe(false)
    expect(validateTransactionsPayload({
      transactions: [{ ...valid.transactions[0], status: 'Success; drop' }],
    }).ok).toBe(false)
  })
})

describe('insert counting', () => {
  it('counts a unique violation as skipped, not inserted or updated', () => {
    expect(classifyInsertResult(undefined)).toBe('inserted')
    expect(classifyInsertResult('23505')).toBe('skipped')
    expect(classifyInsertResult('42501')).toBe('failed')
  })
})

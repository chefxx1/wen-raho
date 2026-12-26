import { describe, expect, it } from 'vitest'
import { emptyState } from '@/domain/emptyState'
import { cash } from '@/domain/money'
import { fromBackup, toBackup } from '@/storage/backup'
import { parseState } from '@/storage/schema'
import { expense, holding, stateWith } from '../helpers'

/** Saved data as it could look after someone edits the file by hand. */
type LooseState = { transactions: Record<string, unknown>[]; holdings: Record<string, unknown>[] }

describe('starting state', () => {
  it('is empty, with the default rate', () => {
    const s = emptyState()
    expect(s.transactions).toEqual([])
    expect(s.opening).toEqual(cash(0, 0))
    expect(s.settings.rate).toBe(89_500)
  })
})

describe('backup', () => {
  const state = stateWith([expense(20, 0, 0, 447_500, { note: 'قهوة "x", y' })], {
    holdings: [holding({ manual: { price: 3, at: 1 }, costCents: 500 })],
    budget: {
      total: { amount: 50_000, currency: 'USD' },
      categories: { fuel: { amount: 9_000_000, currency: 'LBP' } },
    },
  })
  it('round trips everything', () => {
    expect(fromBackup(toBackup(state))).toEqual(state)
  })
  it('refuses damaged or foreign files', () => {
    expect(() => fromBackup('nope')).toThrow(/not a Wen Raho/)
    expect(() => fromBackup('{"app":"other"}')).toThrow(/not a Wen Raho/)
    const bad = (change: (saved: LooseState) => void) => {
      const copy = JSON.parse(JSON.stringify(state))
      change(copy)
      return () => parseState(copy)
    }
    expect(bad((s) => (s.transactions[0].paid = { usd: '20', lbp: 0 }))).toThrow()
    expect(bad((s) => (s.transactions[0].rate = 0))).toThrow()
    expect(bad((s) => (s.transactions[0].date = '2026-02-31'))).toThrow()
    expect(bad((s) => s.transactions.push(s.transactions[0]))).toThrow(/duplicates/)
    expect(bad((s) => (s.holdings[0].quantity = -1))).toThrow()
    expect(bad((s) => (s.holdings[0].kind = 'constructor'))).toThrow()
  })
})

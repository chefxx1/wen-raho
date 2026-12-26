import { describe, expect, it } from 'vitest'
import { byCategory, dailySpending, monthTotals, recentMonths } from '@/domain/insights'
import { cash } from '@/domain/money'
import { base, expense, stateWith } from '../helpers'

describe('insights', () => {
  const txs = [
    expense(10, 0, 0, 0, { date: '2026-12-01' }),
    expense(0, 895_000, 0, 0, { date: '2026-12-01', category: 'fuel' }),
    expense(5, 0, 0, 0, { date: '2026-11-30' }),
    { ...base({ date: '2026-12-02' }), type: 'income' as const, category: 'salary', amount: cash(100_000, 0) },
    { ...base({ date: '2026-12-03' }), type: 'adjustment' as const, delta: cash(-5000, 0) },
  ]
  it('totals the month without adjustments', () => {
    expect(monthTotals(txs, '2026-12', 'USD')).toEqual({ month: '2026-12', spending: 2000, income: 100_000 })
    expect(
      byCategory(txs, '2026-12', 'USD')
        .map((c) => c.id)
        .sort(),
    ).toEqual(['fuel', 'groceries'])
    expect(dailySpending(txs, '2026-12', 'USD')).toHaveLength(31)
    expect(dailySpending(txs, '2026-12', 'USD')[0]).toEqual({ usd: 1000, lbp: 1000 })
  })
  it('compares months across a new year', () => {
    expect(recentMonths(txs, '2027-01', 'USD', 3).map((m) => [m.month, m.spending])).toEqual([
      ['2026-11', 500],
      ['2026-12', 2000],
      ['2027-01', 0],
    ])
  })
})

describe('saved exchange rates', () => {
  it('keeps old expenses unchanged when the default rate moves', () => {
    const tx = expense(0, 895_000)
    const state = stateWith([tx])
    const before = monthTotals(state.transactions, '2026-12', 'USD').spending
    state.settings = { ...state.settings, rate: 120_000 }
    expect(monthTotals(state.transactions, '2026-12', 'USD').spending).toBe(before)
    expect(before).toBe(1000)
  })
})

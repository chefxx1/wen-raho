import { describe, expect, it } from 'vitest'
import { filterTx, NO_FILTER } from '@/domain/filters'
import { cash } from '@/domain/money'
import type { IncomeTx } from '@/domain/types'
import { base, expense, stateWith } from '../helpers'

describe('filters', () => {
  const list = [
    expense(20, 0, 0, 447_500, { id: 'mix', note: 'Spinneys', date: '2026-12-01' }),
    expense(0, 100_000, 0, 0, { id: 'lbp', category: 'coffee', date: '2026-12-10' }),
    {
      ...base({ id: 'inc', date: '2026-11-30' }),
      type: 'income',
      category: 'salary',
      amount: cash(1000, 0),
    } as IncomeTx,
  ]
  const state = stateWith(list)
  const ids = (f: Partial<typeof NO_FILTER>) => filterTx(state, { ...NO_FILTER, ...f }).map((t) => t.id)
  it('filters by text, type, category, currency and date', () => {
    expect(ids({})).toEqual(['lbp', 'mix', 'inc'])
    expect(ids({ text: 'spin' })).toEqual(['mix'])
    expect(ids({ type: 'income' })).toEqual(['inc'])
    expect(ids({ category: 'coffee' })).toEqual(['lbp'])
    expect(ids({ currency: 'LBP' })).toEqual(['lbp', 'mix'])
    expect(ids({ from: '2026-12-01', to: '2026-12-05' })).toEqual(['mix'])
  })
})

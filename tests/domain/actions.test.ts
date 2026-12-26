import { describe, expect, it } from 'vitest'
import { putHolding, putTransaction, removeCategory, removeHolding } from '@/domain/actions'
import { cash } from '@/domain/money'
import { walletOf } from '@/domain/transactions'
import type { InvestTx } from '@/domain/types'
import { base, expense, holding, stateWith } from '../helpers'

const opening = cash(100_000, 0)
const gold = holding({ id: 'g', name: 'Gold', quantity: 10 })
const buy: InvestTx = {
  ...base({ id: 'buy' }),
  type: 'invest',
  side: 'buy',
  holdingId: 'g',
  holdingName: 'Gold',
  amount: cash(40_000, 0),
  quantity: 0,
}

describe('transactions', () => {
  it('saves the same transaction twice without adding it twice', () => {
    const tx = expense(20, 0)
    const once = putTransaction(stateWith([], { opening }), tx)
    expect(putTransaction(once, tx).transactions).toHaveLength(1)
  })
})

describe('holdings', () => {
  const bought = putHolding(stateWith([], { opening }), gold, buy)

  it('takes the cost from cash', () => {
    expect(walletOf(bought).usd).toBe(60_000)
  })
  it('gives the cash back when the holding turns out to be owned already', () => {
    const changed = putHolding(bought, gold, null)
    expect(walletOf(changed).usd).toBe(100_000)
    expect(changed.holdings).toHaveLength(1)
  })
  it('renames past sales with the holding', () => {
    const sold = putTransaction(bought, { ...buy, id: 'sell', side: 'sell', quantity: 1 })
    const renamed = putHolding(sold, { ...gold, name: 'Bracelet' }, { ...buy, holdingName: 'Bracelet' })
    expect(renamed.transactions.map((t) => t.type === 'invest' && t.holdingName)).toEqual(['Bracelet', 'Bracelet'])
  })
  it('restores the wallet when a holding is deleted', () => {
    const removed = removeHolding(bought, 'g')
    expect(walletOf(removed)).toEqual(opening)
    expect(removed.holdings).toEqual([])
  })
})

describe('categories', () => {
  const state = stateWith([expense(5, 0, 0, 0, { category: 'used' })], {
    customCategories: [
      { id: 'used', name: 'Argileh', icon: 'dots', kind: 'expense' },
      { id: 'unused', name: 'Pets', icon: 'paw', kind: 'expense' },
    ],
    budget: { total: null, categories: { used: { amount: 100, currency: 'USD' } } },
  })
  it('hides a category in use and deletes an unused one', () => {
    expect(removeCategory(state, 'used').customCategories[0].archived).toBe(true)
    expect(removeCategory(state, 'used').budget.categories).toEqual({})
    expect(removeCategory(state, 'unused').customCategories.map((c) => c.id)).toEqual(['used'])
  })
})

import { describe, expect, it } from 'vitest'
import { GRAMS_PER_OZT, grossGrams, metalValue } from '@/domain/metals'
import { cash } from '@/domain/money'
import { portfolioOf, quoteStatus, viewHolding, withSnapshot } from '@/domain/portfolio'
import { incomeOf, spendingOf, walletOf } from '@/domain/transactions'
import type { Holding, InvestTx, MetalSpec } from '@/domain/types'
import { base, holding, stateWith } from '../helpers'

const NOW = Date.UTC(2026, 11, 26, 12)
const quote = (price: number, at = NOW) => ({ price, at, fetchedAt: NOW })
const metal = (over: Partial<MetalSpec>): MetalSpec => ({
  form: 'weight',
  purity: 1,
  unit: 'g',
  weight: 1,
  count: 1,
  preset: '',
  ...over,
})
const gold = (spec: Partial<MetalSpec>, over: Partial<Holding> = {}) => {
  const m = metal(spec)
  return holding({ kind: 'gold', name: 'Gold', metal: m, quantity: grossGrams(m), ...over })
}

describe('precious metals', () => {
  it('uses weight, purity and spot', () => {
    expect(metalValue(GRAMS_PER_OZT, 1, 4000)).toBeCloseTo(4000, 8)
    expect(metalValue(10, 21 / 24, 4000)).toBeCloseTo((10 * 0.875 * 4000) / 31.1034768, 8)
    expect(metalValue(100, 0.925, 60)).toBeCloseTo(178.4366, 3)
  })
  it('finds one fine ounce in a 22K Krugerrand and 7.32 g in an English lira', () => {
    expect((33.9305 * 22) / 24 / GRAMS_PER_OZT).toBeCloseTo(1, 4)
    expect((7.98805 * 22) / 24).toBeCloseTo(7.3224, 3)
  })
  it('values bars by the piece', () => {
    const h = gold({ form: 'bar', unit: 'ozt', weight: 1, count: 3 })
    const v = viewHolding(h, { transactions: [], quotes: { 'metal:XAU': quote(4000) } }, NOW)
    expect(v.valueCents).toBeCloseTo(1_200_000, 4)
    expect(v.status).toBe('live')
  })
})

describe('missing and old prices', () => {
  const h = holding({ kind: 'crypto', coinId: 'bitcoin', quantity: 0.5, costCents: 2_000_000 })
  it('never treats a missing price as zero', () => {
    const v = viewHolding(h, { transactions: [], quotes: {} }, NOW)
    expect(v.valueCents).toBeNull()
    expect(v.gainCents).toBeNull()
    expect(v.status).toBe('none')
    expect(portfolioOf(stateWith([], { holdings: [h] }), NOW)).toMatchObject({
      unpriced: 1,
      gainCents: null,
      gainPercent: null,
    })
  })
  it('labels age honestly', () => {
    const hours = (n: number) => quote(1, NOW - n * 3_600_000)
    expect(quoteStatus('crypto', hours(0.1), NOW)).toBe('live')
    expect(quoteStatus('crypto', hours(3), NOW)).toBe('delayed')
    expect(quoteStatus('crypto', hours(30), NOW)).toBe('stale')
    expect(quoteStatus('stock', hours(60), NOW)).toBe('delayed')
    expect(quoteStatus('stock', hours(120), NOW)).toBe('stale')
  })
  it('lets a manual price win', () => {
    const v = viewHolding(
      { ...h, manual: { price: 10, at: NOW } },
      { transactions: [], quotes: { 'crypto:bitcoin': quote(9) } },
      NOW,
    )
    expect(v).toMatchObject({ status: 'manual', price: 10, valueCents: 500 })
  })
  it('leaves holdings without a known cost out of the return', () => {
    const known = holding({ costCents: 10_000, manual: { price: 150, at: NOW } })
    const unknown = holding({ costCents: null, manual: { price: 900, at: NOW } })
    const p = portfolioOf(stateWith([], { holdings: [known, unknown] }), NOW)
    expect(p).toMatchObject({
      valueCents: 105_000,
      investedCents: 10_000,
      gainCents: 5_000,
      gainPercent: 50,
      uncosted: 1,
    })
  })
})

describe('funding from cash', () => {
  const h = holding({ id: 'gold1', quantity: 10, manual: { price: 60, at: NOW } })
  const buy: InvestTx = {
    ...base(),
    type: 'invest',
    side: 'buy',
    holdingId: 'gold1',
    holdingName: 'Thing',
    amount: cash(40_000, 8_950_000),
    quantity: 0,
  }
  const sell: InvestTx = { ...buy, id: 's', side: 'sell', amount: cash(30_000, 0), quantity: 4 }
  const opening = cash(100_000, 10_000_000)

  it('moves money from cash to the portfolio without spending it', () => {
    const state = stateWith([buy], { holdings: [h], opening })
    expect(walletOf(state)).toEqual(cash(60_000, 1_050_000))
    expect(spendingOf(buy)).toBeNull()
    expect(portfolioOf(state, NOW)).toMatchObject({ investedCents: 50_000, valueCents: 60_000, gainCents: 10_000 })
  })
  it('does not touch cash for a holding owned already', () => {
    expect(walletOf(stateWith([], { holdings: [h], opening }))).toEqual(opening)
  })
  it('sells part, scales the cost and is not counted as income', () => {
    const state = stateWith([buy, sell], { holdings: [h], opening })
    const v = viewHolding(h, state, NOW)
    expect(v.quantity).toBe(6)
    expect(v.costCents).toBeCloseTo(30_000, 6)
    expect(walletOf(state).usd).toBe(90_000)
    expect(incomeOf(sell)).toBeNull()
  })
  it('drops a holding from the portfolio once it is all sold', () => {
    const state = stateWith([buy, { ...sell, quantity: 10 }], { holdings: [h] })
    expect(portfolioOf(state, NOW).holdings).toHaveLength(0)
  })
})

describe('portfolio history', () => {
  const h = holding({ costCents: 100, manual: { price: 2, at: NOW } })
  it('keeps one point per day and skips days with a missing price', () => {
    let s = withSnapshot(stateWith([], { holdings: [h] }), '2026-12-25', NOW)
    s = withSnapshot(s, '2026-12-26', NOW)
    s = withSnapshot(s, '2026-12-26', NOW)
    expect(s.snapshots.map((x) => x.date)).toEqual(['2026-12-25', '2026-12-26'])
    const missing = { ...s, holdings: [...s.holdings, holding({ kind: 'crypto', coinId: 'x' })] }
    expect(withSnapshot(missing, '2026-12-27', NOW)).toBe(missing)
  })
})

import { describe, expect, it } from 'vitest'
import { addCash, cash, valueIn } from '@/domain/money'
import {
  impliedRate,
  incomeOf,
  spendingOf,
  splitValue,
  txValue,
  validateTx,
  walletEffect,
  walletOf,
} from '@/domain/transactions'
import type { ExchangeTx, IncomeTx, Transaction } from '@/domain/types'
import { base, expense } from '../helpers'

const spentCash = (tx: Transaction) => spendingOf(tx)?.amount ?? cash()
const spent = (tx: Transaction, c: 'USD' | 'LBP' = 'USD') => Math.round(txValue(tx, spentCash(tx), c))

describe('mixed-currency expenses', () => {
  it('pays $20 and gets 447,500 LBP back: a $15 expense', () => {
    const tx = expense(20, 0, 0, 447_500)
    expect(walletEffect(tx)).toEqual(cash(-2000, 447_500))
    expect(spent(tx)).toBe(1500)
    expect(spent(tx, 'LBP')).toBe(1_342_500)
  })

  // [paid USD, paid LBP, change USD, change LBP] -> expense in cents
  const cases: [number, number, number, number, number][] = [
    [12.5, 0, 0, 0, 1250],
    [0, 895_000, 0, 0, 1000],
    [10, 895_000, 0, 0, 2000],
    [50, 0, 20, 0, 3000],
    [0, 1_790_000, 0, 895_000, 1000],
    [0, 1_790_000, 5, 0, 1500],
    [20, 0, 10, 447_500, 500],
    [10, 895_000, 5, 0, 1500],
    [10, 895_000, 0, 447_500, 1500],
    [10, 895_000, 1, 89_500, 1800],
    [0, 895_000, 5, 89_500, 400],
  ]
  it.each(cases)('$%d + %d LBP, change $%d + %d LBP', (pu, pl, cu, cl, cents) => {
    const tx = expense(pu, pl, cu, cl)
    expect(validateTx(tx)).toBeNull()
    expect(spent(tx)).toBe(cents)
    expect(walletEffect(tx)).toEqual(cash(Math.round((cu - pu) * 100), cl - pl))
  })

  it('always takes from the wallet exactly what it records as spent', () => {
    let seed = 7
    const next = (max: number) => {
      seed = (seed * 48271) % 2147483647
      return seed % max
    }
    for (let i = 0; i < 2000; i++) {
      const tx = expense(next(100_000) / 100, next(90_000_000), next(5000) / 100, next(4_000_000), {
        rate: 80_000 + next(20_000),
      })
      const effect = walletEffect(tx)
      expect(valueIn(effect, 'USD', tx.rate)).toBeCloseTo(-txValue(tx, spentCash(tx), 'USD'), 6)
    }
  })

  it('rejects empty payments, change worth more than the payment, and bad rates', () => {
    expect(validateTx(expense(0, 0))).toMatch(/what you paid/)
    expect(validateTx(expense(5, 0, 0, 900_000))).toMatch(/change/)
    expect(validateTx(expense(5, 0, 5, 0))).toMatch(/change/)
    expect(validateTx(expense(5, 0, 0, 0, { rate: 0 }))).toMatch(/rate/)
  })
})

describe('splitting spending by currency', () => {
  const split = (tx: Transaction, c: 'USD' | 'LBP' = 'USD') => splitValue(tx, spentCash(tx), c)
  it('separates the dollar part from the lira part', () => {
    expect(split(expense(10, 895_000))).toEqual({ usd: 1000, lbp: 1000 })
    expect(split(expense(10, 895_000), 'LBP')).toEqual({ usd: 895_000, lbp: 895_000 })
  })
  it('counts change in the other currency against the one that was paid', () => {
    expect(split(expense(20, 0, 0, 447_500))).toEqual({ usd: 1500, lbp: 0 })
    expect(split(expense(0, 1_790_000, 5, 0))).toEqual({ usd: 0, lbp: 1500 })
  })
  it('always adds up to the whole expense', () => {
    for (const tx of [expense(7.35, 123_456), expense(50, 200_000, 3, 0), expense(12, 0, 0, 300_000)]) {
      const parts = split(tx)
      expect(parts.usd + parts.lbp).toBeCloseTo(txValue(tx, spentCash(tx), 'USD'), 8)
    }
  })
})

describe('wallet', () => {
  const opening = cash(10_000, 1_000_000)
  const a = expense(20, 0, 0, 447_500, { id: 'a' })
  const b: IncomeTx = { ...base({ id: 'b' }), type: 'income', category: 'salary', amount: cash(50_000, 0) }

  it('adds everything to the opening balance', () => {
    expect(walletOf({ opening, transactions: [a, b] })).toEqual(cash(58_000, 1_447_500))
  })
  it('fully reverses a deleted transaction', () => {
    expect(walletOf({ opening, transactions: [b] })).toEqual(cash(60_000, 1_000_000))
    expect(walletOf({ opening, transactions: [] })).toEqual(opening)
  })
  it('recalculates an edited transaction', () => {
    const edited = { ...a, paid: cash(0, 895_000), change: cash() }
    expect(walletOf({ opening, transactions: [edited, b] })).toEqual(cash(60_000, 105_000))
  })
  it('leaves out one transaction while it is being edited', () => {
    expect(walletOf({ opening, transactions: [a, b] }, 'a')).toEqual(cash(60_000, 1_000_000))
  })
})

describe('currency exchange', () => {
  const exchange: ExchangeTx = {
    ...base(),
    type: 'exchange',
    from: 'USD',
    given: 10_000,
    received: 8_900_000,
    fee: cash(100, 0),
    rate: 89_000,
  }
  it('moves both wallets and takes the fee separately', () => {
    expect(walletEffect(exchange)).toEqual(cash(-10_100, 8_900_000))
  })
  it('counts only the fee as spending and nothing as income', () => {
    expect(spendingOf(exchange)).toEqual({ category: 'fees', amount: cash(100, 0) })
    expect(incomeOf(exchange)).toBeNull()
    expect(spendingOf({ ...exchange, fee: cash() })).toBeNull()
  })
  it('works from LBP to USD with an LBP fee', () => {
    const tx: ExchangeTx = { ...exchange, from: 'LBP', given: 9_000_000, received: 10_000, fee: cash(0, 50_000) }
    expect(walletEffect(tx)).toEqual(cash(10_000, -9_050_000))
    expect(impliedRate('LBP', 9_000_000, 10_000)).toBe(90_000)
  })
})

it('adds cash without mixing currencies', () => {
  expect(addCash(cash(1, 2), cash(3, 4))).toEqual(cash(4, 6))
})

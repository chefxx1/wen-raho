import { addMonths, daysInMonth, monthOf } from '@/domain/dates'
import { convertMinor } from '@/domain/money'
import { incomeOf, type Split, spendingOf, splitValue, txValue } from '@/domain/transactions'
import type { AppState, Currency, Money, Transaction } from '@/domain/types'

export interface MonthTotals {
  month: string
  spending: number
  income: number
}

/** Every past amount uses the rate saved on its own transaction. */
export function monthTotals(txs: Transaction[], month: string, currency: Currency): MonthTotals {
  const totals = { month, spending: 0, income: 0 }
  for (const tx of txs) {
    if (monthOf(tx.date) !== month) continue
    const spent = spendingOf(tx)
    const earned = incomeOf(tx)
    if (spent) totals.spending += txValue(tx, spent.amount, currency)
    if (earned) totals.income += txValue(tx, earned.amount, currency)
  }
  return totals
}

const add = (a: Split, b: Split): Split => ({ usd: a.usd + b.usd, lbp: a.lbp + b.lbp })
const NOTHING: Split = { usd: 0, lbp: 0 }

export interface CategoryTotal extends Split {
  id: string
  amount: number
}

export function byCategory(txs: Transaction[], month: string, currency: Currency): CategoryTotal[] {
  const sums = new Map<string, Split>()
  for (const tx of txs) {
    const spent = monthOf(tx.date) === month ? spendingOf(tx) : null
    if (spent)
      sums.set(spent.category, add(sums.get(spent.category) ?? NOTHING, splitValue(tx, spent.amount, currency)))
  }
  return [...sums]
    .map(([id, split]) => ({ id, ...split, amount: split.usd + split.lbp }))
    .sort((a, b) => b.amount - a.amount)
}

export function dailySpending(txs: Transaction[], month: string, currency: Currency): Split[] {
  const days = new Array<Split>(daysInMonth(month)).fill(NOTHING)
  for (const tx of txs) {
    const spent = monthOf(tx.date) === month ? spendingOf(tx) : null
    if (!spent) continue
    const index = Number(tx.date.slice(8)) - 1
    days[index] = add(days[index], splitValue(tx, spent.amount, currency))
  }
  return days
}

export const recentMonths = (txs: Transaction[], month: string, currency: Currency, count = 6): MonthTotals[] =>
  Array.from({ length: count }, (_, i) => monthTotals(txs, addMonths(month, i - count + 1), currency))

export const budgetIn = (budget: Money, currency: Currency, state: Pick<AppState, 'settings'>) =>
  convertMinor(budget.amount, budget.currency, currency, state.settings.rate)

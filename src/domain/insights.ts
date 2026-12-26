import { addMonths, daysInMonth, monthOf } from '@/domain/dates'
import { convertMinor } from '@/domain/money'
import { incomeOf, spendingOf, txValue } from '@/domain/transactions'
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

export function byCategory(txs: Transaction[], month: string, currency: Currency): { id: string; amount: number }[] {
  const sums = new Map<string, number>()
  for (const tx of txs) {
    const spent = monthOf(tx.date) === month ? spendingOf(tx) : null
    if (spent) sums.set(spent.category, (sums.get(spent.category) ?? 0) + txValue(tx, spent.amount, currency))
  }
  return [...sums].map(([id, amount]) => ({ id, amount })).sort((a, b) => b.amount - a.amount)
}

export function dailySpending(txs: Transaction[], month: string, currency: Currency): number[] {
  const days = new Array<number>(daysInMonth(month)).fill(0)
  for (const tx of txs) {
    const spent = monthOf(tx.date) === month ? spendingOf(tx) : null
    if (spent) days[Number(tx.date.slice(8)) - 1] += txValue(tx, spent.amount, currency)
  }
  return days
}

export const recentMonths = (txs: Transaction[], month: string, currency: Currency, count = 6): MonthTotals[] =>
  Array.from({ length: count }, (_, i) => monthTotals(txs, addMonths(month, i - count + 1), currency))

export const budgetIn = (budget: Money, currency: Currency, state: Pick<AppState, 'settings'>) =>
  convertMinor(budget.amount, budget.currency, currency, state.settings.rate)

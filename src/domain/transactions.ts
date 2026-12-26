import { categoryOf, FEES_CATEGORY } from '@/domain/categories'
import { addCash, cash, isValidRate, isZero, only, otherCurrency, subCash, valueIn } from '@/domain/money'
import type { AppState, Cash, Currency, Transaction } from '@/domain/types'

/** What a transaction does to the physical USD and LBP in the wallet. */
export function walletEffect(tx: Transaction): Cash {
  switch (tx.type) {
    case 'expense':
      return subCash(tx.change, tx.paid)
    case 'income':
      return tx.amount
    case 'adjustment':
      return tx.delta
    case 'exchange': {
      const moved = subCash(only(otherCurrency(tx.from), tx.received), only(tx.from, tx.given))
      return subCash(moved, tx.fee)
    }
    case 'invest':
      return tx.side === 'buy' ? subCash(cash(), tx.amount) : tx.amount
  }
}

/**
 * The wallet is always derived from the opening balance and the full list, so
 * editing or deleting a transaction can never leave a stale balance behind.
 */
export function walletOf(state: Pick<AppState, 'opening' | 'transactions'>, exceptId?: string): Cash {
  return state.transactions.reduce(
    (sum, tx) => (tx.id === exceptId ? sum : addCash(sum, walletEffect(tx))),
    state.opening,
  )
}

/** Money truly spent. Exchanged principal, investments and adjustments are not spending. */
export function spendingOf(tx: Transaction): { category: string; amount: Cash } | null {
  if (tx.type === 'expense') return { category: tx.category, amount: subCash(tx.paid, tx.change) }
  if (tx.type === 'exchange' && !isZero(tx.fee)) return { category: FEES_CATEGORY, amount: tx.fee }
  return null
}

export function incomeOf(tx: Transaction): { category: string; amount: Cash } | null {
  return tx.type === 'income' ? { category: tx.category, amount: tx.amount } : null
}

/** Valued at the rate stored on the transaction. */
export const txValue = (tx: Transaction, amount: Cash, currency: Currency) => valueIn(amount, currency, tx.rate)

export interface Split {
  usd: number
  lbp: number
}

/**
 * How much of an amount came out of each currency, in minor units of `currency`. The parts add up to its value.
 * When change came back in the other currency, all of it counts for the one that was handed over.
 */
export function splitValue(tx: Transaction, amount: Cash, currency: Currency): Split {
  const total = txValue(tx, amount, currency)
  if (amount.usd <= 0) return { usd: 0, lbp: total }
  if (amount.lbp <= 0) return { usd: total, lbp: 0 }
  const usd = txValue(tx, cash(amount.usd, 0), currency)
  return { usd, lbp: total - usd }
}

/** LBP per USD implied by an exchange, or null if either side is empty. */
export function impliedRate(from: Currency, given: number, received: number): number | null {
  const usd = from === 'USD' ? given : received
  const lbp = from === 'USD' ? received : given
  return usd > 0 && lbp > 0 ? (lbp * 100) / usd : null
}

const isAmount = (n: number) => Number.isSafeInteger(n) && n >= 0
const isCash = (c: Cash) => isAmount(c.usd) && isAmount(c.lbp)

/** A message for the user, or null when the transaction can be saved. */
export function validateTx(tx: Transaction): string | null {
  if (!isValidRate(tx.rate)) return 'Enter an exchange rate above zero.'
  switch (tx.type) {
    case 'expense':
      if (!isCash(tx.paid) || !isCash(tx.change)) return 'Check the amounts.'
      if (isZero(tx.paid)) return 'Enter what you paid.'
      if (valueIn(subCash(tx.paid, tx.change), 'LBP', tx.rate) < 0.5)
        return 'The change is worth as much as what you paid. Check the amounts or the rate.'
      return tx.category ? null : 'Pick a category.'
    case 'income':
      if (!isCash(tx.amount)) return 'Check the amounts.'
      if (isZero(tx.amount)) return 'Enter an amount.'
      return tx.category ? null : 'Pick a type of income.'
    case 'adjustment':
      if (!Number.isSafeInteger(tx.delta.usd) || !Number.isSafeInteger(tx.delta.lbp)) return 'Check the amounts.'
      return isZero(tx.delta) ? 'Nothing to change.' : null
    case 'exchange':
      if (!isAmount(tx.given) || !isAmount(tx.received) || !isCash(tx.fee)) return 'Check the amounts.'
      if (!tx.given) return 'Enter the amount you gave.'
      return tx.received ? null : 'Enter the amount you received.'
    case 'invest':
      if (!isCash(tx.amount)) return 'Check the amounts.'
      return isZero(tx.amount) ? 'Enter an amount.' : null
  }
}

export function txTitle(state: AppState, tx: Transaction): string {
  switch (tx.type) {
    case 'expense':
    case 'income':
      return categoryOf(state, tx.category).name
    case 'adjustment':
      return 'Balance adjustment'
    case 'exchange':
      return `${tx.from} to ${otherCurrency(tx.from)}`
    case 'invest':
      return `${tx.side === 'buy' ? 'Bought' : 'Sold'} ${tx.holdingName}`
  }
}

export function txIcon(state: AppState, tx: Transaction): string {
  switch (tx.type) {
    case 'expense':
    case 'income':
      return categoryOf(state, tx.category).icon
    case 'adjustment':
      return 'sliders'
    case 'exchange':
      return 'swap'
    case 'invest':
      return 'invest'
  }
}

export const newestFirst = (a: Transaction, b: Transaction) =>
  b.date.localeCompare(a.date) || b.createdAt - a.createdAt || b.id.localeCompare(a.id)

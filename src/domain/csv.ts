import { cash } from '@/domain/money'
import { incomeOf, newestFirst, spendingOf, txTitle, txValue, walletEffect } from '@/domain/transactions'
import type { AppState, Transaction } from '@/domain/types'

const HEADER = [
  'Date',
  'Type',
  'Category',
  'Description',
  'Paid USD',
  'Paid LBP',
  'Change USD',
  'Change LBP',
  'Fee USD',
  'Fee LBP',
  'Wallet USD',
  'Wallet LBP',
  'Rate LBP per USD',
  'Expense USD',
  'Income USD',
]

/** Quotes text, and defuses values a spreadsheet would run as a formula. */
export function csvText(value: string): string {
  const safe = /^[=+\-@\t\r]/.test(value) ? `'${value}` : value
  return /[",\r\n]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe
}

const usd = (cents: number) => (Math.round(cents) / 100).toFixed(2)

export function toCsv(state: AppState, txs: Transaction[]): string {
  const rows = [...txs].sort(newestFirst).map((tx) => {
    const paid = tx.type === 'expense' ? tx.paid : cash()
    const change = tx.type === 'expense' ? tx.change : cash()
    const fee = tx.type === 'exchange' ? tx.fee : cash()
    const effect = walletEffect(tx)
    const spent = spendingOf(tx)
    const earned = incomeOf(tx)
    return [
      tx.date,
      tx.type,
      csvText(txTitle(state, tx)),
      csvText(tx.note),
      usd(paid.usd),
      paid.lbp,
      usd(change.usd),
      change.lbp,
      usd(fee.usd),
      fee.lbp,
      usd(effect.usd),
      effect.lbp,
      Math.round(tx.rate * 100) / 100,
      spent ? usd(txValue(tx, spent.amount, 'USD')) : '',
      earned ? usd(txValue(tx, earned.amount, 'USD')) : '',
    ].join(',')
  })
  return `\uFEFF${[HEADER.join(','), ...rows].join('\r\n')}\r\n`
}

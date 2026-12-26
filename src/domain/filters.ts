import { incomeOf, newestFirst, spendingOf, txTitle, walletEffect } from '@/domain/transactions'
import type { AppState, Currency, ExchangeTx, Transaction } from '@/domain/types'

export interface TxFilter {
  text: string
  type: 'all' | 'expense' | 'income' | 'exchange' | 'other'
  category: string
  currency: 'any' | Currency
  from: string
  to: string
}

export const NO_FILTER: TxFilter = { text: '', type: 'all', category: '', currency: 'any', from: '', to: '' }

const exchangeSide = (tx: ExchangeTx, c: Currency) => (tx.from === c ? tx.given : tx.received)

function touches(tx: Transaction, currency: Currency): boolean {
  const key = currency === 'USD' ? 'usd' : 'lbp'
  if (tx.type === 'expense') return tx.paid[key] > 0 || tx.change[key] > 0
  if (tx.type === 'exchange') return exchangeSide(tx, currency) > 0
  return walletEffect(tx)[key] !== 0
}

export function filterTx(state: AppState, f: TxFilter): Transaction[] {
  const words = f.text.trim().toLowerCase().split(/\s+/).filter(Boolean)
  return state.transactions
    .filter((tx) => {
      if (f.type === 'other' ? !['adjustment', 'invest'].includes(tx.type) : f.type !== 'all' && tx.type !== f.type)
        return false
      if (f.category && (spendingOf(tx) ?? incomeOf(tx))?.category !== f.category) return false
      if (f.currency !== 'any' && !touches(tx, f.currency)) return false
      if (f.from && tx.date < f.from) return false
      if (f.to && tx.date > f.to) return false
      if (!words.length) return true
      const effect = walletEffect(tx)
      const text = [txTitle(state, tx), tx.note, String(Math.abs(effect.usd) / 100), String(Math.abs(effect.lbp))]
        .join(' ')
        .toLowerCase()
      return words.every((w) => text.includes(w) || text.includes(w.replace(/[,$]/g, '') || w))
    })
    .sort(newestFirst)
}

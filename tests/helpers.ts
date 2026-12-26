import { emptyState } from '@/domain/emptyState'
import { cash } from '@/domain/money'
import type { AppState, ExpenseTx, Holding, Transaction } from '@/domain/types'

let n = 0
export const base = (over: { id?: string; date?: string; rate?: number; note?: string } = {}) => ({
  id: over.id ?? `t${++n}`,
  date: over.date ?? '2026-12-20',
  createdAt: ++n,
  rate: over.rate ?? 89_500,
  note: over.note ?? '',
})

/** USD in dollars, LBP in pounds. */
export const expense = (
  paidUsd: number,
  paidLbp: number,
  changeUsd = 0,
  changeLbp = 0,
  over: Parameters<typeof base>[0] & { category?: string } = {},
): ExpenseTx => ({
  ...base(over),
  type: 'expense',
  category: over.category ?? 'groceries',
  paid: cash(Math.round(paidUsd * 100), paidLbp),
  change: cash(Math.round(changeUsd * 100), changeLbp),
})

export const stateWith = (transactions: Transaction[], over: Partial<AppState> = {}): AppState => ({
  ...emptyState(),
  transactions,
  ...over,
})

export const holding = (over: Partial<Holding>): Holding => ({
  id: `h${++n}`,
  kind: 'custom',
  name: 'Thing',
  symbol: '',
  coinId: '',
  quantity: 1,
  metal: null,
  date: '2026-01-01',
  costCents: null,
  manual: null,
  createdAt: ++n,
  ...over,
})

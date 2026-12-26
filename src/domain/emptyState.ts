import { DEFAULT_RATE } from '@/config'
import { cash } from '@/domain/money'
import type { AppState } from '@/domain/types'

/** The version of the AppState shape. See src/storage/migrations.ts before changing it. */
export const DATA_VERSION = 1

/** A new user: zero balances and no sample data. */
export const emptyState = (): AppState => ({
  version: DATA_VERSION,
  opening: cash(),
  openingSet: false,
  transactions: [],
  holdings: [],
  quotes: {},
  snapshots: [],
  customCategories: [],
  budget: { total: null, categories: {} },
  settings: { currency: 'USD', rate: DEFAULT_RATE, theme: 'light', includeInvestments: false },
})

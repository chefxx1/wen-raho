export type Currency = 'USD' | 'LBP'

/** An amount of physical cash. USD is held in cents, LBP in whole pounds, so both are integers. */
export interface Cash {
  usd: number
  lbp: number
}

interface TxBase {
  id: string
  /** Local calendar day, YYYY-MM-DD. */
  date: string
  createdAt: number
  /** LBP per USD at the time of the transaction. Never changes when the default rate does. */
  rate: number
  note: string
}

export interface ExpenseTx extends TxBase {
  type: 'expense'
  category: string
  paid: Cash
  change: Cash
}

export interface IncomeTx extends TxBase {
  type: 'income'
  category: string
  amount: Cash
}

export interface AdjustmentTx extends TxBase {
  type: 'adjustment'
  delta: Cash
}

export interface ExchangeTx extends TxBase {
  type: 'exchange'
  from: Currency
  /** Minor units of `from`. */
  given: number
  /** Minor units of the other currency. */
  received: number
  fee: Cash
}

export interface InvestTx extends TxBase {
  type: 'invest'
  side: 'buy' | 'sell'
  holdingId: string
  holdingName: string
  amount: Cash
  /** Units sold. Grams for metals. Zero for purchases. */
  quantity: number
}

export type Transaction = ExpenseTx | IncomeTx | AdjustmentTx | ExchangeTx | InvestTx

export type Metal = 'gold' | 'silver' | 'platinum' | 'palladium'
export type HoldingKind = Metal | 'stock' | 'etf' | 'crypto' | 'realestate' | 'custom'

export interface MetalSpec {
  form: 'weight' | 'bar' | 'coin'
  /** Fraction of pure metal, 0 to 1. */
  purity: number
  unit: 'g' | 'ozt'
  /** Gross weight of one piece in `unit`. */
  weight: number
  count: number
  /** Id of a bar or coin preset, or empty for a custom piece. */
  preset: string
}

export interface Holding {
  id: string
  kind: HoldingKind
  name: string
  symbol: string
  /** Provider id for crypto, e.g. "bitcoin". */
  coinId: string
  /** Units bought or owned before any sale. Gross grams for metals. */
  quantity: number
  metal: MetalSpec | null
  date: string
  /** Total paid in cents for a holding owned already. Null when unknown. */
  costCents: number | null
  /** User supplied price in USD: per troy ounce of pure metal, or per unit. */
  manual: { price: number; at: number } | null
  createdAt: number
}

export interface Quote {
  price: number
  /** When the provider says the price was set. */
  at: number
  fetchedAt: number
}

export interface Snapshot {
  date: string
  valueCents: number
  costCents: number | null
}

export interface Category {
  id: string
  name: string
  icon: string
  kind: 'expense' | 'income'
  archived?: boolean
}

export interface Money {
  amount: number
  currency: Currency
}

export interface Settings {
  currency: Currency
  rate: number
  theme: 'light' | 'dark' | 'auto'
  includeInvestments: boolean
}

export interface AppState {
  version: number
  opening: Cash
  openingSet: boolean
  transactions: Transaction[]
  holdings: Holding[]
  quotes: Record<string, Quote>
  snapshots: Snapshot[]
  customCategories: Category[]
  budget: { total: Money | null; categories: Record<string, Money> }
  settings: Settings
}

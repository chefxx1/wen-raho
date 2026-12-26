import { isDay } from '@/domain/dates'
import { emptyState } from '@/domain/emptyState'
import { isMetal } from '@/domain/metals'
import { cash, isValidRate } from '@/domain/money'
import { KINDS } from '@/domain/portfolio'
import { validateTx } from '@/domain/transactions'
import type {
  AppState,
  Cash,
  Category,
  Holding,
  HoldingKind,
  MetalSpec,
  Money,
  Quote,
  Snapshot,
  Transaction,
} from '@/domain/types'
import { CURRENT_VERSION, migrate } from '@/storage/migrations'

export class StateError extends Error {}

type Obj = Record<string, unknown>
const obj = (v: unknown, what: string): Obj => {
  if (!v || typeof v !== 'object' || Array.isArray(v)) throw new StateError(`${what} is missing or damaged.`)
  return v as Obj
}
const list = (v: unknown, what: string): unknown[] => {
  if (!Array.isArray(v)) throw new StateError(`${what} is missing or damaged.`)
  return v
}
const num = (v: unknown, what: string): number => {
  if (typeof v !== 'number' || !Number.isFinite(v)) throw new StateError(`${what} is not a number.`)
  return v
}
const int = (v: unknown, what: string): number => {
  if (!Number.isSafeInteger(v)) throw new StateError(`${what} is not a whole amount.`)
  return v as number
}
const positive = (v: unknown, what: string): number => {
  const n = num(v, what)
  if (n <= 0) throw new StateError(`${what} must be above zero.`)
  return n
}
const str = (v: unknown, max = 200): string => (typeof v === 'string' ? v.slice(0, max) : '')
const id = (v: unknown): string => {
  if (typeof v !== 'string' || !v || v.length > 80) throw new StateError('An entry has no id.')
  return v
}
const day = (v: unknown): string => {
  if (!isDay(v)) throw new StateError('An entry has a wrong date.')
  return v
}
const money = (v: unknown, what: string): Cash => {
  const o = obj(v, what)
  return cash(int(o.usd, what), int(o.lbp, what))
}

function readTx(v: unknown): Transaction {
  const o = obj(v, 'A transaction')
  const base = {
    id: id(o.id),
    date: day(o.date),
    createdAt: num(o.createdAt, 'A timestamp'),
    rate: num(o.rate, 'A rate'),
    note: str(o.note),
  }
  let tx: Transaction
  switch (o.type) {
    case 'expense':
      tx = {
        ...base,
        type: 'expense',
        category: str(o.category, 80),
        paid: money(o.paid, 'A payment'),
        change: money(o.change, 'Change'),
      }
      break
    case 'income':
      tx = { ...base, type: 'income', category: str(o.category, 80), amount: money(o.amount, 'An income') }
      break
    case 'adjustment':
      tx = { ...base, type: 'adjustment', delta: money(o.delta, 'An adjustment') }
      break
    case 'exchange':
      if (o.from !== 'USD' && o.from !== 'LBP') throw new StateError('An exchange has no currency.')
      tx = {
        ...base,
        type: 'exchange',
        from: o.from,
        given: int(o.given, 'An exchange'),
        received: int(o.received, 'An exchange'),
        fee: money(o.fee, 'A fee'),
      }
      break
    case 'invest':
      if (o.side !== 'buy' && o.side !== 'sell') throw new StateError('An investment entry is damaged.')
      tx = {
        ...base,
        type: 'invest',
        side: o.side,
        holdingId: id(o.holdingId),
        holdingName: str(o.holdingName),
        amount: money(o.amount, 'An investment'),
        quantity: num(o.quantity, 'A quantity'),
      }
      break
    default:
      throw new StateError('A transaction has an unknown type.')
  }
  const problem = validateTx(tx)
  if (problem) throw new StateError(`A transaction on ${tx.date} is not valid. ${problem}`)
  return tx
}

function readMetal(v: unknown): MetalSpec {
  const o = obj(v, 'A metal holding')
  const purity = positive(o.purity, 'A purity')
  if (purity > 1) throw new StateError('A purity is above 100%.')
  return {
    form: o.form === 'bar' || o.form === 'coin' ? o.form : 'weight',
    purity,
    unit: o.unit === 'ozt' ? 'ozt' : 'g',
    weight: positive(o.weight, 'A weight'),
    count: positive(o.count, 'A count'),
    preset: str(o.preset, 40),
  }
}

function readHolding(v: unknown): Holding {
  const o = obj(v, 'A holding')
  if (typeof o.kind !== 'string' || !Object.hasOwn(KINDS, o.kind))
    throw new StateError('A holding has an unknown type.')
  const kind = o.kind as HoldingKind
  const manual = o.manual ? obj(o.manual, 'A manual price') : null
  const cost = o.costCents === null || o.costCents === undefined ? null : int(o.costCents, 'A purchase price')
  if (cost !== null && cost < 0) throw new StateError('A purchase price is negative.')
  return {
    id: id(o.id),
    kind,
    name: str(o.name) || KINDS[kind].name,
    symbol: str(o.symbol, 20),
    coinId: str(o.coinId, 100),
    quantity: positive(o.quantity, 'A quantity'),
    metal: isMetal(kind) ? readMetal(o.metal) : null,
    date: day(o.date),
    costCents: cost,
    manual: manual ? { price: positive(manual.price, 'A manual price'), at: num(manual.at, 'A timestamp') } : null,
    createdAt: num(o.createdAt, 'A timestamp'),
  }
}

function readBudget(v: unknown): Money | null {
  if (!v) return null
  const o = obj(v, 'A budget')
  const amount = int(o.amount, 'A budget')
  return amount > 0 ? { amount, currency: o.currency === 'LBP' ? 'LBP' : 'USD' } : null
}

const unique = <T extends { id: string }>(items: T[], what: string): T[] => {
  if (new Set(items.map((i) => i.id)).size !== items.length) throw new StateError(`${what} contains duplicates.`)
  return items
}

/** Upgrades old data, then checks every value. Used for saved data and backups. Throws StateError rather than loading something half right. */
export function parseState(input: unknown): AppState {
  const o = migrate(obj(input, 'The data'))
  const base = emptyState()
  const settings = obj(o.settings, 'Settings')
  const budget = obj(o.budget ?? {}, 'The budget')

  const quotes: Record<string, Quote> = {}
  for (const [key, v] of Object.entries(obj(o.quotes ?? {}, 'Prices'))) {
    const q = obj(v, 'A price')
    quotes[key] = {
      price: positive(q.price, 'A price'),
      at: num(q.at, 'A timestamp'),
      fetchedAt: num(q.fetchedAt, 'A timestamp'),
    }
  }
  const categories: Record<string, Money> = {}
  for (const [key, v] of Object.entries(obj(budget.categories ?? {}, 'Category budgets'))) {
    const b = readBudget(v)
    if (b) categories[key] = b
  }
  const rate = num(settings.rate, 'The exchange rate')
  if (!isValidRate(rate)) throw new StateError('The exchange rate is not valid.')

  return {
    version: CURRENT_VERSION,
    opening: money(o.opening, 'The starting balance'),
    openingSet: o.openingSet === true,
    transactions: unique(list(o.transactions, 'The transaction list').map(readTx), 'The transaction list'),
    holdings: unique(list(o.holdings, 'The investment list').map(readHolding), 'The investment list'),
    quotes,
    snapshots: list(o.snapshots ?? [], 'Portfolio history').map((v): Snapshot => {
      const s = obj(v, 'Portfolio history')
      return {
        date: day(s.date),
        valueCents: int(s.valueCents, 'A value'),
        costCents: s.costCents === null ? null : int(s.costCents, 'A value'),
      }
    }),
    customCategories: unique(
      list(o.customCategories ?? [], 'The category list').map((v): Category => {
        const c = obj(v, 'A category')
        return {
          id: id(c.id),
          name: str(c.name, 40) || 'Category',
          icon: str(c.icon, 30) || 'dots',
          kind: c.kind === 'income' ? 'income' : 'expense',
          ...(c.archived === true ? { archived: true } : {}),
        }
      }),
      'The category list',
    ),
    budget: { total: readBudget(budget.total), categories },
    settings: {
      currency: settings.currency === 'LBP' ? 'LBP' : 'USD',
      rate,
      theme: settings.theme === 'dark' || settings.theme === 'auto' ? settings.theme : base.settings.theme,
      includeInvestments: settings.includeInvestments === true,
    },
  }
}

import { MAX_SNAPSHOTS, PRICES } from '@/config'
import { isMetal, METALS, metalValue } from '@/domain/metals'
import { valueIn } from '@/domain/money'
import type { AppState, Holding, HoldingKind, InvestTx, Quote, Transaction } from '@/domain/types'

/** Where automatic prices come from. Each market has one provider, listed in src/prices. */
export type Market = 'metal' | 'stock' | 'crypto'

interface Kind {
  name: string
  plural: string
  icon: string
  /** Null for assets the user prices by hand. */
  market: Market | null
  /** Things owned one at a time, such as a house, have a value instead of a quantity and a unit price. */
  single?: true
}

/** To support a new kind of asset, add it to HoldingKind and describe it here. */
export const KINDS: Record<HoldingKind, Kind> = {
  gold: { name: 'Gold', plural: 'Gold', icon: 'gem', market: 'metal' },
  silver: { name: 'Silver', plural: 'Silver', icon: 'gem', market: 'metal' },
  platinum: { name: 'Platinum', plural: 'Platinum', icon: 'gem', market: 'metal' },
  palladium: { name: 'Palladium', plural: 'Palladium', icon: 'gem', market: 'metal' },
  stock: { name: 'Stock', plural: 'Stocks', icon: 'chart', market: 'stock' },
  etf: { name: 'ETF', plural: 'ETFs', icon: 'layers', market: 'stock' },
  crypto: { name: 'Crypto', plural: 'Crypto', icon: 'coin', market: 'crypto' },
  realestate: { name: 'Real estate', plural: 'Real estate', icon: 'building', market: null, single: true },
  custom: { name: 'Custom', plural: 'Custom', icon: 'box', market: null },
}

export type PriceStatus = 'live' | 'delayed' | 'stale' | 'manual' | 'none'

export function quoteStatus(kind: HoldingKind, quote: Quote | undefined, now = Date.now()): PriceStatus {
  if (!quote) return 'none'
  const age = now - quote.at
  if (age <= PRICES.liveFor) return 'live'
  return age <= (KINDS[kind].market === 'stock' ? PRICES.delayedForStocks : PRICES.delayedFor) ? 'delayed' : 'stale'
}

/** What to ask a price provider for, or null if this holding has no automatic price. */
export function quoteKey(h: Pick<Holding, 'kind' | 'symbol' | 'coinId'>): { market: Market; id: string } | null {
  const { market } = KINDS[h.kind]
  const id = isMetal(h.kind) ? METALS[h.kind].code : market === 'crypto' ? h.coinId : h.symbol
  return market && id ? { market, id } : null
}

/** The same key as text, used to store prices. */
export function quoteId(h: Pick<Holding, 'kind' | 'symbol' | 'coinId'>): string | null {
  const key = quoteKey(h)
  return key && `${key.market}:${key.id}`
}

export interface HoldingView {
  holding: Holding
  /** Units left after sales. Grams for metals. */
  quantity: number
  price: number | null
  status: PriceStatus
  priceAt: number | null
  /** Null when no price is known. Never zero as a stand-in. */
  valueCents: number | null
  /** Cost of the units still held. Null when the purchase price is unknown. */
  costCents: number | null
  gainCents: number | null
  buy: InvestTx | null
}

const investTx = (txs: Transaction[], id: string) =>
  txs.filter((t): t is InvestTx => t.type === 'invest' && t.holdingId === id)

export function viewHolding(
  h: Holding,
  state: Pick<AppState, 'transactions' | 'quotes'>,
  now = Date.now(),
): HoldingView {
  const txs = investTx(state.transactions, h.id)
  const buy = txs.find((t) => t.side === 'buy') ?? null
  const sold = txs.reduce((sum, t) => (t.side === 'sell' ? sum + t.quantity : sum), 0)
  const left = h.quantity - sold
  const quantity = left < h.quantity * 1e-9 ? 0 : left

  const key = quoteId(h)
  const quote = key ? state.quotes[key] : undefined
  const price = h.manual ? h.manual.price : (quote?.price ?? null)
  const status: PriceStatus = h.manual ? 'manual' : quoteStatus(h.kind, quote, now)

  let valueCents: number | null = null
  if (quantity === 0) valueCents = 0
  else if (price !== null) valueCents = 100 * (h.metal ? metalValue(quantity, h.metal.purity, price) : quantity * price)

  const fullCost = buy ? valueIn(buy.amount, 'USD', buy.rate) : h.costCents
  const costCents = fullCost === null || h.quantity <= 0 ? null : (fullCost * quantity) / h.quantity

  return {
    holding: h,
    quantity,
    price,
    status,
    priceAt: h.manual ? h.manual.at : (quote?.at ?? null),
    valueCents,
    costCents,
    gainCents: valueCents !== null && costCents !== null ? valueCents - costCents : null,
    buy,
  }
}

export interface Portfolio {
  holdings: HoldingView[]
  valueCents: number
  /** Total cost of holdings whose cost is known. */
  investedCents: number
  /** Gain over the holdings that have both a price and a cost. */
  gainCents: number | null
  gainPercent: number | null
  unpriced: number
  uncosted: number
  allocation: { kind: HoldingKind; valueCents: number; share: number }[]
}

export function portfolioOf(
  state: Pick<AppState, 'holdings' | 'transactions' | 'quotes'>,
  now = Date.now(),
): Portfolio {
  const holdings = state.holdings
    .map((h) => viewHolding(h, state, now))
    .filter((v) => v.quantity > 0)
    .sort((a, b) => (b.valueCents ?? -1) - (a.valueCents ?? -1))

  let valueCents = 0
  let investedCents = 0
  let gain = 0
  let gainBase = 0
  let comparable = 0
  const byKind = new Map<HoldingKind, number>()
  for (const v of holdings) {
    valueCents += v.valueCents ?? 0
    investedCents += v.costCents ?? 0
    if (v.gainCents !== null && v.costCents !== null) {
      gain += v.gainCents
      gainBase += v.costCents
      comparable++
    }
    if (v.valueCents) byKind.set(v.holding.kind, (byKind.get(v.holding.kind) ?? 0) + v.valueCents)
  }

  return {
    holdings,
    valueCents,
    investedCents,
    gainCents: comparable ? gain : null,
    gainPercent: comparable && gainBase > 0 ? (gain / gainBase) * 100 : null,
    unpriced: holdings.filter((v) => v.valueCents === null).length,
    uncosted: holdings.filter((v) => v.costCents === null).length,
    allocation: [...byKind]
      .map(([kind, cents]) => ({ kind, valueCents: cents, share: valueCents ? cents / valueCents : 0 }))
      .sort((a, b) => b.valueCents - a.valueCents),
  }
}

/** Records today's value. Skipped while any price is missing or stale, so history never contains a false point. */
export function withSnapshot(state: AppState, day: string, now = Date.now()): AppState {
  const p = portfolioOf(state, now)
  if (!p.holdings.length || p.unpriced || p.holdings.some((v) => v.status === 'stale')) return state
  const last = state.snapshots.at(-1)
  const next = {
    date: day,
    valueCents: Math.round(p.valueCents),
    costCents: p.uncosted ? null : Math.round(p.investedCents),
  }
  if (last && last.date === day && last.valueCents === next.valueCents && last.costCents === next.costCents)
    return state
  return { ...state, snapshots: [...state.snapshots.filter((s) => s.date !== day), next].slice(-MAX_SNAPSHOTS) }
}

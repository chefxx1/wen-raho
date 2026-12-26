import type { Market } from '@/domain/portfolio'
import type { Quote } from '@/domain/types'

export type Fetcher = (url: string, init?: RequestInit) => Promise<Response>

export interface PriceContext {
  fetcher: Fetcher
  now: number
  /** The user's own Finnhub key, or an empty string. */
  finnhubKey: string
}

export interface SymbolMatch {
  symbol: string
  name: string
  /** Set by providers that identify assets by something other than the symbol. */
  coinId: string
}

export interface PriceProvider {
  market: Market
  name: string
  website: string
  /** Starts one request per id, or shares one, and returns a promise for each id. A failed id rejects with PriceError. */
  quotes(ids: string[], context: PriceContext): { id: string; quote: Promise<Quote> }[]
  search?(query: string, context: PriceContext): Promise<SymbolMatch[]>
}

/** A failure with a message that can be shown to the user. */
export class PriceError extends Error {}

import { type Market, quoteKey } from '@/domain/portfolio'
import type { Holding, Quote } from '@/domain/types'
import { coinGecko } from '@/prices/coinGecko'
import { finnhub } from '@/prices/finnhub'
import { goldApi } from '@/prices/goldApi'
import { type PriceContext, PriceError, type PriceProvider, type SymbolMatch } from '@/prices/types'

/** One provider per market. To replace a source, write a new provider and list it here. */
export const PROVIDERS: Record<Market, PriceProvider> = { metal: goldApi, crypto: coinGecko, stock: finnhub }

const MAX_MATCHES = 8

const inBrowser = (finnhubKey: string): PriceContext => ({
  fetcher: (url, init) => fetch(url, init),
  now: Date.now(),
  finnhubKey,
})

export interface PriceUpdate {
  quotes: Record<string, Quote>
  /** Messages by quote key, for the prices that could not be updated. */
  errors: Record<string, string>
}

/** One failed source never blocks the others, and never removes a price already saved. */
export async function fetchQuotes(
  holdings: Holding[],
  finnhubKey: string,
  context: PriceContext = inBrowser(finnhubKey),
): Promise<PriceUpdate> {
  const wanted = new Map<Market, Set<string>>()
  for (const holding of holdings) {
    const key = quoteKey(holding)
    if (!key) continue
    wanted.set(key.market, (wanted.get(key.market) ?? new Set()).add(key.id))
  }
  const update: PriceUpdate = { quotes: {}, errors: {} }
  const jobs = [...wanted].flatMap(([market, ids]) =>
    PROVIDERS[market].quotes([...ids], context).map(async ({ id, quote }) => {
      const key = `${market}:${id}`
      try {
        update.quotes[key] = await quote
      } catch (e) {
        update.errors[key] = e instanceof PriceError ? e.message : 'No price available.'
      }
    }),
  )
  await Promise.all(jobs)
  return update
}

export async function searchSymbols(
  market: Market,
  query: string,
  finnhubKey: string,
  context: PriceContext = inBrowser(finnhubKey),
): Promise<SymbolMatch[]> {
  const clean = query.trim()
  const matches = clean ? await PROVIDERS[market].search?.(clean, context) : []
  return (matches ?? []).slice(0, MAX_MATCHES)
}

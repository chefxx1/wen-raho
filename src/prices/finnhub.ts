import { PRICE_HOSTS } from '@/config'
import { field, getJson, readText, toQuote } from '@/prices/http'
import { PriceError, type PriceProvider } from '@/prices/types'

const API = `${PRICE_HOSTS.finnhub}/api/v1`

/** Finnhub refuses its key header from browsers (no CORS preflight), so the key goes in the HTTPS query. */
const withKey = (path: string, key: string) => `${API}${path}&token=${encodeURIComponent(key)}`

/** US stocks and ETFs, in USD. Needs the user's own free key. */
export const finnhub: PriceProvider = {
  market: 'stock',
  name: 'Finnhub',
  website: 'https://finnhub.io',
  quotes: (ids, { fetcher, now, finnhubKey }) =>
    ids.map((id) => ({
      id,
      quote: finnhubKey
        ? getJson(withKey(`/quote?symbol=${encodeURIComponent(id)}`, finnhubKey), fetcher).then((data) =>
            toQuote(field(data, 'c'), Number(field(data, 't')) * 1000, now),
          )
        : Promise.reject(new PriceError('Add a free Finnhub key in Settings, or enter the price yourself.')),
    })),
  async search(query, { fetcher, finnhubKey }) {
    if (!finnhubKey) return []
    const url = withKey(`/search?q=${encodeURIComponent(query)}&exchange=US`, finnhubKey)
    const found = field(await getJson(url, fetcher), 'result')
    if (!Array.isArray(found)) return []
    return found
      .map((r) => ({ symbol: readText(field(r, 'symbol')), name: readText(field(r, 'description')), coinId: '' }))
      .filter((r) => r.symbol)
  },
}

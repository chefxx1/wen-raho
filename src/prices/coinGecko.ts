import { PRICE_HOSTS } from '@/config'
import { field, getJson, readText, toQuote } from '@/prices/http'
import type { PriceProvider } from '@/prices/types'

const API = `${PRICE_HOSTS.coinGecko}/api/v3`

/** Free public API, no key. Its terms ask for visible attribution. */
export const coinGecko: PriceProvider = {
  market: 'crypto',
  name: 'CoinGecko',
  website: 'https://www.coingecko.com',
  quotes(ids, { fetcher, now }) {
    const list = ids.map(encodeURIComponent).join(',')
    const all = getJson(`${API}/simple/price?ids=${list}&vs_currencies=usd&include_last_updated_at=true`, fetcher)
    return ids.map((id) => ({
      id,
      quote: all.then((data) => {
        const entry = field(data, id)
        return toQuote(field(entry, 'usd'), Number(field(entry, 'last_updated_at')) * 1000, now)
      }),
    }))
  },
  async search(query, { fetcher }) {
    const coins = field(await getJson(`${API}/search?query=${encodeURIComponent(query)}`, fetcher), 'coins')
    if (!Array.isArray(coins)) return []
    return coins
      .map((c) => ({
        symbol: readText(field(c, 'symbol')).toUpperCase(),
        name: readText(field(c, 'name')),
        coinId: readText(field(c, 'id')),
      }))
      .filter((c) => c.coinId)
  },
}

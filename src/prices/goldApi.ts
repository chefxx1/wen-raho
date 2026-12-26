import { PRICE_HOSTS } from '@/config'
import { field, getJson, toQuote } from '@/prices/http'
import { PriceError, type PriceProvider } from '@/prices/types'

/** Spot prices per troy ounce. Free, no key. */
export const goldApi: PriceProvider = {
  market: 'metal',
  name: 'gold-api.com',
  website: 'https://gold-api.com',
  quotes: (ids, { fetcher, now }) =>
    ids.map((id) => ({
      id,
      quote: getJson(`${PRICE_HOSTS.goldApi}/price/${encodeURIComponent(id)}`, fetcher).then((data) => {
        if (field(data, 'currency') !== 'USD') throw new PriceError('No price available.')
        return toQuote(field(data, 'price'), Date.parse(String(field(data, 'updatedAt'))), now)
      }),
    })),
}

/** Values that are likely to change over time, kept in one place. */

export const DEFAULT_RATE = 89_500

/**
 * The smallest default rate accepted, in LBP per USD. It catches typing mistakes such as 89.5.
 * Lower it if the lira is ever redenominated.
 */
export const MIN_DEFAULT_RATE = 1_000

const MINUTE = 60_000
const HOUR = 60 * MINUTE

export const PRICES = {
  refreshEvery: 5 * MINUTE,
  timeout: 10_000,
  /** A price this recent is called live. */
  liveFor: 15 * MINUTE,
  delayedFor: 24 * HOUR,
  /** Stock exchanges close for weekends and holidays, so their last close stays valid for longer. */
  delayedForStocks: 96 * HOUR,
}

/** The only outside addresses the app may contact. The content security policy is built from this list. */
export const PRICE_HOSTS = {
  goldApi: 'https://api.gold-api.com',
  coinGecko: 'https://api.coingecko.com',
  finnhub: 'https://finnhub.io',
}

/** Days of portfolio history kept, about four years. */
export const MAX_SNAPSHOTS = 1_500

export const MAX_BACKUP_BYTES = 50_000_000

import { PRICES } from '@/config'
import type { Quote } from '@/domain/types'
import { type Fetcher, PriceError } from '@/prices/types'

export async function getJson(url: string, fetcher: Fetcher): Promise<unknown> {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), PRICES.timeout)
  try {
    const response = await fetcher(url, {
      signal: controller.signal,
      credentials: 'omit',
      referrerPolicy: 'no-referrer',
    }).catch(() => {
      throw new PriceError('Could not reach the price service.')
    })
    if (response.status === 429) throw new PriceError('Too many price requests. Try again in a minute.')
    if (response.status === 401) throw new PriceError('The price service did not accept the API key.')
    if (response.status === 403) throw new PriceError('This symbol is not covered by your price plan.')
    if (!response.ok) throw new PriceError('The price service had a problem.')
    return await response.json().catch(() => {
      throw new PriceError('The price service sent an unreadable answer.')
    })
  } finally {
    clearTimeout(timer)
  }
}

/** Reads a field from data of unknown shape. */
export const field = (value: unknown, name: string): unknown =>
  value && typeof value === 'object' ? (value as Record<string, unknown>)[name] : undefined

export const readText = (value: unknown): string => (typeof value === 'string' ? value.slice(0, 80) : '')

/** Rejects anything that is not a real positive price, including the 0 some services send for unknown symbols. */
export function toQuote(price: unknown, at: unknown, now: number): Quote {
  if (typeof price !== 'number' || !Number.isFinite(price) || price <= 0) throw new PriceError('No price available.')
  if (typeof at !== 'number' || !Number.isFinite(at) || at <= 0) throw new PriceError('The price has no date.')
  return { price, at: Math.min(at, now), fetchedAt: now }
}

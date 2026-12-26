import { describe, expect, it } from 'vitest'
import { fetchQuotes, searchSymbols } from '@/prices'
import type { Fetcher } from '@/prices/types'
import { holding } from '../helpers'

const NOW = Date.UTC(2026, 11, 26, 12)

describe('price services', () => {
  const reply = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status })
  const holdings = [
    holding({ kind: 'gold', metal: { form: 'weight', purity: 1, unit: 'g', weight: 1, count: 1, preset: '' } }),
    holding({ kind: 'crypto', coinId: 'bitcoin' }),
    holding({ kind: 'crypto', coinId: 'nope' }),
    holding({ kind: 'stock', symbol: 'AAPL' }),
    holding({ kind: 'stock', symbol: 'ZZZZ' }),
  ]
  const calls: string[] = []
  const fetcher: Fetcher = async (url) => {
    calls.push(url)
    if (url.includes('gold-api'))
      return reply({ currency: 'USD', price: 3636.98, symbol: 'XAU', updatedAt: '2026-12-26T11:59:00Z' })
    if (url.includes('coingecko')) return reply({ bitcoin: { usd: 49341, last_updated_at: NOW / 1000 - 30 } })
    if (url.includes('AAPL')) return reply({ c: 200.5, t: NOW / 1000 - 60 })
    return reply({ c: 0, t: 0 })
  }
  it('reads each provider and refuses empty answers', async () => {
    const r = await fetchQuotes(holdings, 'KEY', { fetcher, now: NOW, finnhubKey: 'KEY' })
    expect(r.quotes['metal:XAU']).toMatchObject({ price: 3636.98, at: Date.UTC(2026, 11, 26, 11, 59) })
    expect(r.quotes['crypto:bitcoin'].price).toBe(49341)
    expect(r.quotes['stock:AAPL'].price).toBe(200.5)
    expect(Object.keys(r.errors).sort()).toEqual(['crypto:nope', 'stock:ZZZZ'])
  })
  it('sends the key only to Finnhub, over HTTPS', () => {
    const withKey = calls.filter((url) => url.includes('KEY'))
    expect(withKey).toHaveLength(2)
    expect(withKey.every((url) => url.startsWith('https://finnhub.io/'))).toBe(true)
  })
  it('survives being offline and rate limited', async () => {
    const offline = await fetchQuotes(holdings, 'KEY', {
      fetcher: async () => {
        throw new TypeError('offline')
      },
      now: NOW,
      finnhubKey: 'KEY',
    })
    expect(offline.quotes).toEqual({})
    expect(Object.keys(offline.errors)).toHaveLength(5)
    const limited = await fetchQuotes(holdings.slice(0, 1), '', {
      fetcher: async () => reply({}, 429),
      now: NOW,
      finnhubKey: '',
    })
    expect(limited.errors['metal:XAU']).toMatch(/Too many/)
  })
  it('searches coins and ignores malformed rows', async () => {
    const found = await searchSymbols('crypto', 'bit', '', {
      fetcher: async () => reply({ coins: [{ id: 'bitcoin', symbol: 'btc', name: 'Bitcoin' }, { name: 'x' }] }),
      now: NOW,
      finnhubKey: '',
    })
    expect(found).toEqual([{ symbol: 'BTC', name: 'Bitcoin', coinId: 'bitcoin' }])
  })
  it('explains a missing key without blocking other sources', async () => {
    const update = await fetchQuotes(holdings, '', { fetcher, now: NOW, finnhubKey: '' })
    expect(update.errors['stock:AAPL']).toMatch(/Finnhub key/)
    expect(update.quotes['metal:XAU']).toBeDefined()
  })
})

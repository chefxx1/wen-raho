import { useEffect, useState } from 'react'
import { useApp } from '@/app/AppContext'
import type { Market } from '@/domain/portfolio'
import { searchSymbols } from '@/prices'
import type { SymbolMatch } from '@/prices/types'
import { Icon } from '@/ui/Icon'

export function SymbolSearch({ market, onPick }: { market: Market; onPick: (m: SymbolMatch) => void }) {
  const { finnhubKey } = useApp()
  const [query, setQuery] = useState('')
  const [found, setFound] = useState<SymbolMatch[] | null>(null)
  const [note, setNote] = useState('')
  const canSearch = market === 'crypto' || Boolean(finnhubKey)
  useEffect(() => {
    if (query.trim().length < 2 || !canSearch) {
      setFound(null)
      setNote('')
      return
    }
    let current = true
    setNote('Searching')
    const timer = setTimeout(async () => {
      try {
        const matches = await searchSymbols(market, query, finnhubKey)
        if (!current) return
        setFound(matches)
        setNote(matches.length ? '' : 'Nothing found. You can fill in the symbol below.')
      } catch (e) {
        if (!current) return
        setFound(null)
        setNote(`${e instanceof Error ? e.message : 'Search failed.'} You can fill in the symbol below.`)
      }
    }, 450)
    return () => {
      current = false
      clearTimeout(timer)
    }
  }, [query, market, finnhubKey, canSearch])
  if (!canSearch)
    return (
      <p className="hint">Add a free Finnhub key in Settings to search and price US stocks and ETFs automatically.</p>
    )
  return (
    <div className="search-block">
      <label className="search">
        <Icon name="search" size={18} />
        <input
          type="search"
          placeholder={market === 'crypto' ? 'Search coins' : 'Search US symbols'}
          aria-label="Search symbols"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
      </label>
      {note && (
        <p className="hint" role="status">
          {note}
        </p>
      )}
      {found && found.length > 0 && (
        <ul className="matches">
          {found.map((m) => (
            <li key={m.coinId || m.symbol}>
              <button
                type="button"
                onClick={() => {
                  onPick(m)
                  setQuery('')
                }}
              >
                <b>{m.symbol}</b>
                <span>{m.name}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

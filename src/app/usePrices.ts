import { useCallback, useEffect, useRef, useState } from 'react'
import { PRICES } from '@/config'
import { quoteId, quoteKey } from '@/domain/portfolio'
import type { Holding } from '@/domain/types'
import { fetchQuotes } from '@/prices'
import type { Store } from '@/storage/store'

/** Updates prices on start, when the set of assets changes, on return to the app and every few minutes. */
export function usePrices(store: Store, holdings: Holding[], finnhubKey: string) {
  const [refreshing, setRefreshing] = useState(false)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const busy = useRef(false)

  const refresh = useCallback(async () => {
    const automatic = store.get().holdings.filter((h) => !h.manual && quoteKey(h))
    if (busy.current || !automatic.length) return
    busy.current = true
    setRefreshing(true)
    const update = await fetchQuotes(automatic, finnhubKey)
    if (Object.keys(update.quotes).length) store.update((s) => ({ ...s, quotes: { ...s.quotes, ...update.quotes } }))
    setErrors(update.errors)
    setRefreshing(false)
    busy.current = false
  }, [store, finnhubKey])

  const wanted = holdings.map((h) => (h.manual ? '' : quoteId(h))).join('|')
  // biome-ignore lint/correctness/useExhaustiveDependencies: a new asset needs a price straight away
  useEffect(() => {
    void refresh()
    const ifVisible = () => {
      if (document.visibilityState === 'visible') void refresh()
    }
    const timer = setInterval(ifVisible, PRICES.refreshEvery)
    document.addEventListener('visibilitychange', ifVisible)
    addEventListener('online', ifVisible)
    return () => {
      clearInterval(timer)
      document.removeEventListener('visibilitychange', ifVisible)
      removeEventListener('online', ifVisible)
    }
  }, [refresh, wanted])

  return { refreshing, priceErrors: errors, refresh: () => void refresh() }
}

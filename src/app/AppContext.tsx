import {
  createContext,
  type ReactNode,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from 'react'
import { type SheetRequest, shortcutFrom, type TabId } from '@/app/navigation'
import { FINNHUB_KEY, type Session } from '@/app/session'
import { usePrices } from '@/app/usePrices'
import { useTheme } from '@/app/useTheme'
import { useToday } from '@/app/useToday'
import { withSnapshot } from '@/domain/portfolio'
import type { AppState, Currency } from '@/domain/types'
import type { Platform } from '@/storage/platform'
import type { StorageProblem } from '@/storage/store'
import { useBackLayer } from '@/ui/backLayers'

interface ToastMessage {
  id: number
  text: string
  undo?: () => void
}

interface AppContextValue {
  state: AppState
  update: (change: (s: AppState) => AppState) => void
  /** Applies a change and offers to take it back. */
  updateWithUndo: (text: string, change: (s: AppState) => AppState) => void
  problem: StorageProblem
  platform: Platform
  today: string

  tab: TabId
  navigate: (tab: TabId) => void
  sheets: { key: number; request: SheetRequest }[]
  open: (request: SheetRequest) => void
  dismiss: (key: number) => void

  /** The currency totals are shown in right now. Tapping a balance changes it without changing the default. */
  display: Currency
  setDisplay: (c: Currency) => void
  toast: ToastMessage | null
  say: (text: string) => void
  clearToast: () => void

  finnhubKey: string
  setFinnhubKey: (key: string) => void
  refreshing: boolean
  priceErrors: Record<string, string>
  refresh: () => void
}

const Context = createContext<AppContextValue | null>(null)

export function useApp(): AppContextValue {
  const value = useContext(Context)
  if (!value) throw new Error('useApp needs AppProvider')
  return value
}

export function AppProvider({ session, children }: { session: Session; children: ReactNode }) {
  const { store, platform } = session
  const state = useSyncExternalStore(store.subscribe, store.get)
  const problem = useSyncExternalStore(store.subscribe, store.problem)
  const [tab, navigate] = useState<TabId>('home')
  const [sheets, setSheets] = useState<AppContextValue['sheets']>([])
  const [display, setDisplay] = useState<Currency>(state.settings.currency)
  const [toast, setToast] = useState<ToastMessage | null>(null)
  const [finnhubKey, setKey] = useState(session.finnhubKey)
  const counter = useRef(0)
  const day = useToday()
  const clearToast = useCallback(() => setToast(null), [])

  useTheme(state.settings.theme)
  useBackLayer(tab !== 'home', () => navigate('home'))
  useShortcut((request) => setSheets([{ key: ++counter.current, request }]))
  const prices = usePrices(store, state.holdings, finnhubKey)

  // biome-ignore lint/correctness/useExhaustiveDependencies: these are what changes the portfolio's value
  useEffect(() => {
    store.update((s) => withSnapshot(s, day))
  }, [store, day, state.holdings, state.quotes, state.transactions])

  const say = (text: string, undo?: () => void) => setToast({ id: ++counter.current, text, undo })

  const value: AppContextValue = {
    state,
    update: store.update,
    updateWithUndo(text, change) {
      const before = store.get()
      store.update(change)
      say(text, () => store.update((now) => ({ ...before, quotes: now.quotes })))
    },
    problem,
    platform,
    today: day,
    tab,
    navigate,
    sheets,
    open(request) {
      setToast(null)
      setSheets((all) => [...all, { key: ++counter.current, request }])
    },
    dismiss: (key) => setSheets((all) => all.filter((s) => s.key !== key)),
    display,
    setDisplay,
    toast,
    say: (text) => say(text),
    clearToast,
    finnhubKey,
    setFinnhubKey(key) {
      setKey(key)
      const saving = key ? platform.storage.set(FINNHUB_KEY, key) : platform.storage.remove(FINNHUB_KEY)
      saving.catch(() => say('The key could not be saved on this device.'))
    },
    ...prices,
  }
  return <Context value={value}>{children}</Context>
}

/** Opens the sheet that was picked from the app icon, once, so a reload does not open it again. */
function useShortcut(open: (request: SheetRequest) => void) {
  const latest = useRef(open)
  latest.current = open
  useEffect(() => {
    const request = shortcutFrom(location.search)
    if (!request) return
    history.replaceState(history.state, '', location.pathname)
    latest.current(request)
  }, [])
}

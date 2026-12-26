import { Activity, useEffect, useLayoutEffect, useRef } from 'react'
import { AppProvider, useApp } from '@/app/AppContext'
import { ErrorScreen } from '@/app/ErrorScreen'
import type { TabId } from '@/app/navigation'
import { StorageBanner } from '@/app/StorageBanner'
import type { Session } from '@/app/session'
import { OpenSheets } from '@/app/sheets'
import { Toast } from '@/app/Toast'
import { TABS, TabBar } from '@/app/tabs'
import { moveIconsWhenPressed } from '@/ui/iconMotion'

export function App({ session }: { session: Session }) {
  return (
    <ErrorScreen>
      <AppProvider session={session}>
        <Main />
      </AppProvider>
    </ErrorScreen>
  )
}

/** Tabs stay as they were left, with their filters and scroll position, once they have been opened. */
function Main() {
  const { tab } = useApp()
  const opened = useRef(new Set([tab]))
  opened.current.add(tab)
  useScrollMemory(tab)
  useEffect(moveIconsWhenPressed, [])
  return (
    <>
      {TABS.filter((t) => opened.current.has(t.id)).map(({ id, Screen }) => (
        <Activity key={id} mode={id === tab ? 'visible' : 'hidden'}>
          <main>
            <StorageBanner />
            <Screen />
          </main>
        </Activity>
      ))}
      <TabBar />
      <OpenSheets />
      <Toast />
    </>
  )
}

function useScrollMemory(tab: TabId) {
  const positions = useRef<Partial<Record<TabId, number>>>({})
  useLayoutEffect(() => {
    scrollTo(0, positions.current[tab] ?? 0)
    const remember = () => {
      positions.current[tab] = scrollY
    }
    addEventListener('scroll', remember, { passive: true })
    return () => removeEventListener('scroll', remember)
  }, [tab])
}

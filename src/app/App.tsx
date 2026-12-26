import { useEffect } from 'react'
import { AppProvider, useApp } from '@/app/AppContext'
import { ErrorScreen } from '@/app/ErrorScreen'
import { StorageBanner } from '@/app/StorageBanner'
import type { Session } from '@/app/session'
import { OpenSheets } from '@/app/sheets'
import { Toast } from '@/app/Toast'
import { TABS, TabBar } from '@/app/tabs'

export function App({ session }: { session: Session }) {
  return (
    <ErrorScreen>
      <AppProvider session={session}>
        <Main />
      </AppProvider>
    </ErrorScreen>
  )
}

function Main() {
  const { tab } = useApp()
  const { Screen } = TABS.find((t) => t.id === tab) ?? TABS[0]
  // biome-ignore lint/correctness/useExhaustiveDependencies: a new tab starts at its top
  useEffect(() => {
    scrollTo(0, 0)
  }, [tab])
  return (
    <>
      <main key={tab}>
        <StorageBanner />
        <Screen />
      </main>
      <TabBar />
      <OpenSheets />
      <Toast />
    </>
  )
}

import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { App } from '@/app/App'
import { openSession } from '@/app/session'
import { browserPlatform } from '@/storage/platform'
import '@/styles/index.css'

const root = createRoot(document.getElementById('root') as HTMLElement)

browserPlatform()
  .then(openSession)
  .then((session) =>
    root.render(
      <StrictMode>
        <App session={session} />
      </StrictMode>,
    ),
  )

if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  addEventListener('load', () => void navigator.serviceWorker.register('./sw.js').catch(() => {}))
}

// Asks the browser not to evict the data when space runs low.
void navigator.storage?.persist?.().catch(() => false)

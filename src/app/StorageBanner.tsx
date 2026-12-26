import { useApp } from '@/app/AppContext'
import type { StorageProblem } from '@/storage/store'

const MESSAGES: Record<NonNullable<StorageProblem>, string> = {
  unsaved:
    'Changes are not being saved on this device. Free up space or leave private browsing, and back up from Settings.',
  damaged:
    'Saved data could not be read, so the app started empty. The old copy was kept on this device. You can restore a backup from Settings.',
  newer:
    'Your data was saved by a newer version of this app. Close and reopen the app to update it. Until then nothing you change here is saved.',
}

export function StorageBanner() {
  const { problem } = useApp()
  return (
    problem && (
      <p className="banner" role="alert">
        {MESSAGES[problem]}
      </p>
    )
  )
}

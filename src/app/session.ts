import type { Platform } from '@/storage/platform'
import { openStore, type Store } from '@/storage/store'

/** Kept apart from the main data so it never ends up in a backup file. */
export const FINNHUB_KEY = 'wen-raho:finnhub-key'

export interface Session {
  platform: Platform
  store: Store
  finnhubKey: string
}

/** Loads everything the first screen needs, so the app never shows a wrong balance while it starts. */
export async function openSession(platform: Platform): Promise<Session> {
  const [store, finnhubKey] = await Promise.all([
    openStore(platform.storage),
    platform.storage.get(FINNHUB_KEY).catch(() => null),
  ])
  return { platform, store, finnhubKey: finnhubKey ?? '' }
}

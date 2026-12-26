import { indexedDbStore, indexedDbWorks } from '@/storage/indexedDb'
import { localStore } from '@/storage/localStorage'
import type { Storage } from '@/storage/types'

/** Everything the app needs from the device it runs on. */
export interface Platform {
  storage: Storage
  /** Resolves to false when the user backs out. */
  saveFile(name: string, type: string, text: string): Promise<boolean>
  storageNote: string
  showInstall: boolean
}

const isInstalled = () =>
  matchMedia('(display-mode: standalone)').matches || (navigator as { standalone?: boolean }).standalone === true

async function saveFile(name: string, type: string, text: string): Promise<boolean> {
  const file = new File([text], name, { type })
  if (matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file] })
      return true
    } catch (e) {
      if (e instanceof DOMException && e.name === 'AbortError') return false
    }
  }
  const url = URL.createObjectURL(file)
  const link = document.createElement('a')
  link.href = url
  link.download = name
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 30_000)
  return true
}

export const browserPlatform = async (): Promise<Platform> => ({
  storage: (await indexedDbWorks()) ? indexedDbStore('wen-raho', localStore) : localStore,
  saveFile,
  storageNote:
    'Your data is stored only in this browser on this device. It is not synced or encrypted, and clearing website data deletes it. Safari can also clear it after a week without use unless the app is on your Home Screen. Back up regularly.',
  showInstall: !isInstalled(),
})

import type { Storage } from '@/storage/types'

/** Small and simple. Used only where IndexedDB is not available. */
export const localStore: Storage = {
  get: async (key) => localStorage.getItem(key),
  set: async (key, value) => localStorage.setItem(key, value),
  remove: async (key) => localStorage.removeItem(key),
  watch(key, onChange) {
    const listener = (e: StorageEvent) => {
      if (e.key === key) onChange()
    }
    addEventListener('storage', listener)
    return () => removeEventListener('storage', listener)
  },
}

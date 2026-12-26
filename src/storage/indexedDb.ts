import type { Storage } from '@/storage/types'

const TABLE = 'values'

const promised = <T>(request: IDBRequest<T>): Promise<T> =>
  new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error)
  })

/**
 * Main storage. localStorage stops at about 5 MB, which daily use fills in a few years.
 * `fallback` is read once for a key that is missing here, in case it was saved before IndexedDB was available.
 */
export function indexedDbStore(name: string, fallback?: Storage): Storage {
  let connection: Promise<IDBDatabase> | null = null

  const connect = () => {
    connection ??= new Promise<IDBDatabase>((resolve, reject) => {
      const request = indexedDB.open(name, 1)
      request.onupgradeneeded = () => request.result.createObjectStore(TABLE)
      request.onerror = () => reject(request.error)
      request.onblocked = () => reject(new Error('The database is in use.'))
      request.onsuccess = () => {
        const db = request.result
        db.onclose = () => (connection = null)
        db.onversionchange = () => {
          db.close()
          connection = null
        }
        resolve(db)
      }
    })
    connection.catch(() => (connection = null))
    return connection
  }

  /** iOS can drop the connection while the app is in the background, so a failure is retried on a new one. */
  async function run<T>(mode: IDBTransactionMode, work: (table: IDBObjectStore) => IDBRequest<T>): Promise<T> {
    const attempt = async () => {
      const transaction = (await connect()).transaction(TABLE, mode)
      const finished = new Promise<void>((resolve, reject) => {
        transaction.oncomplete = () => resolve()
        transaction.onabort = () => reject(transaction.error)
        transaction.onerror = () => reject(transaction.error)
      })
      const [result] = await Promise.all([promised(work(transaction.objectStore(TABLE))), finished])
      return result
    }
    try {
      return await attempt()
    } catch {
      connection = null
      return attempt()
    }
  }

  const channel = typeof BroadcastChannel === 'undefined' ? null : new BroadcastChannel(name)

  return {
    async get(key) {
      const value: unknown = await run('readonly', (table) => table.get(key))
      if (typeof value === 'string') return value
      return (await fallback?.get(key).catch(() => null)) ?? null
    },
    async set(key, value) {
      await run('readwrite', (table) => table.put(value, key))
      channel?.postMessage(key)
    },
    async remove(key) {
      await run('readwrite', (table) => table.delete(key))
      await fallback?.remove(key).catch(() => {})
      channel?.postMessage(key)
    },
    watch(key, onChange) {
      const listener = (e: MessageEvent) => {
        if (e.data === key) onChange()
      }
      channel?.addEventListener('message', listener)
      return () => channel?.removeEventListener('message', listener)
    },
  }
}

/** Private browsing and some in-app browsers expose IndexedDB but refuse to open it. */
export async function indexedDbWorks(): Promise<boolean> {
  if (typeof indexedDB === 'undefined') return false
  const name = 'wen-raho-check'
  try {
    ;(await promised(indexedDB.open(name))).close()
    indexedDB.deleteDatabase(name)
    return true
  } catch {
    return false
  }
}

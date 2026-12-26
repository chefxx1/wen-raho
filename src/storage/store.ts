import { emptyState } from '@/domain/emptyState'
import type { AppState } from '@/domain/types'
import { NewerDataError } from '@/storage/migrations'
import { parseState } from '@/storage/schema'
import type { Storage } from '@/storage/types'

export const STATE_KEY = 'wen-raho:data'

/**
 * damaged: saved data could not be read, so a copy was set aside.
 * newer:   it was saved by a newer version of the app, so it is left alone and nothing is saved.
 * unsaved: the last change is only in memory.
 */
export type StorageProblem = 'damaged' | 'newer' | 'unsaved' | null

/** Holds the state in memory, tells the interface about changes and writes them to storage in order. */
export async function openStore(storage: Storage) {
  const listeners = new Set<() => void>()
  let problem: StorageProblem = null
  let state = emptyState()
  let waiting: string | null = null
  let writing: Promise<void> | null = null

  const notify = () => {
    for (const listener of listeners) listener()
  }

  async function read(): Promise<AppState | null> {
    let raw: string | null
    try {
      raw = await storage.get(STATE_KEY)
    } catch {
      problem = 'unsaved'
      return null
    }
    if (!raw) return emptyState()
    try {
      return parseState(JSON.parse(raw))
    } catch (e) {
      if (e instanceof NewerDataError) {
        problem = 'newer'
        return null
      }
      problem = 'damaged'
      await storage.set(`${STATE_KEY}:damaged:${Date.now()}`, raw).catch(() => {})
      return null
    }
  }

  /** Changes made during a write are combined into one more write, so only the latest state matters. */
  async function write() {
    while (waiting !== null) {
      const text = waiting
      waiting = null
      const before = problem
      try {
        await storage.set(STATE_KEY, text)
        if (problem === 'unsaved') problem = null
      } catch {
        problem = 'unsaved'
      }
      if (problem !== before) notify()
    }
    writing = null
  }

  state = (await read()) ?? state

  storage.watch?.(STATE_KEY, async () => {
    if (waiting !== null || writing) return
    const next = await read()
    if (next) state = next
    notify()
  })

  return {
    get: () => state,
    problem: () => problem,
    subscribe(listener: () => void) {
      listeners.add(listener)
      return () => void listeners.delete(listener)
    },
    update(change: (s: AppState) => AppState) {
      const next = change(state)
      if (next === state) return
      state = next
      if (problem !== 'newer') {
        waiting = JSON.stringify(state)
        writing ??= write()
      }
      notify()
    },
    /** Resolves when every change so far has been written or has failed. */
    saved: async () => {
      while (writing) await writing
    },
  }
}

export type Store = Awaited<ReturnType<typeof openStore>>

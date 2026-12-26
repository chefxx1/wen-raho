import { describe, expect, it, vi } from 'vitest'
import { emptyState } from '@/domain/emptyState'
import { CURRENT_VERSION } from '@/storage/migrations'
import { openStore, STATE_KEY } from '@/storage/store'
import type { Storage } from '@/storage/types'
import { expense, stateWith } from '../helpers'

function memory(initial: Record<string, string> = {}) {
  const data = { ...initial }
  const watchers: (() => void)[] = []
  const storage: Storage = {
    get: async (key) => data[key] ?? null,
    set: vi.fn(async (key: string, value: string) => {
      data[key] = value
    }),
    remove: async (key) => void delete data[key],
    watch: (_, onChange) => {
      watchers.push(onChange)
      return () => {}
    },
  }
  return {
    data,
    storage,
    changeElsewhere: () => {
      for (const watcher of watchers) watcher()
    },
  }
}

const add = (note: string) => (s: ReturnType<typeof emptyState>) => ({
  ...s,
  transactions: [...s.transactions, expense(20, 0, 0, 447_500, { note })],
})

describe('store', () => {
  it('keeps data across a restart', async () => {
    const { storage } = memory()
    const first = await openStore(storage)
    first.update(add('lunch'))
    await first.saved()
    expect((await openStore(storage)).get()).toEqual(first.get())
  })
  it('ends with the latest state after many quick changes', async () => {
    const { storage } = memory()
    const store = await openStore(storage)
    for (let i = 0; i < 50; i++) store.update(add(String(i)))
    await store.saved()
    expect((await openStore(storage)).get().transactions).toHaveLength(50)
    expect(vi.mocked(storage.set).mock.calls.length).toBeLessThan(5)
  })
  it('sets damaged data aside instead of losing it', async () => {
    const { data, storage } = memory({ [STATE_KEY]: '{broken' })
    const store = await openStore(storage)
    expect(store.get()).toEqual(emptyState())
    expect(store.problem()).toBe('damaged')
    expect(Object.entries(data).some(([key, value]) => key !== STATE_KEY && value === '{broken')).toBe(true)
  })
  it('never overwrites data saved by a newer version', async () => {
    const newer = JSON.stringify({ ...emptyState(), version: CURRENT_VERSION + 1 })
    const { data, storage } = memory({ [STATE_KEY]: newer })
    const store = await openStore(storage)
    store.update(add('ignored'))
    await store.saved()
    expect(store.problem()).toBe('newer')
    expect(data).toEqual({ [STATE_KEY]: newer })
  })
  it('reports a failed save, keeps working and recovers', async () => {
    const { storage } = memory()
    const store = await openStore(storage)
    vi.mocked(storage.set).mockRejectedValueOnce(new Error('full'))
    store.update(add('first'))
    await store.saved()
    expect(store.problem()).toBe('unsaved')
    store.update(add('second'))
    await store.saved()
    expect(store.problem()).toBeNull()
    expect((await openStore(storage)).get().transactions).toHaveLength(2)
  })
  it('picks up changes from another tab', async () => {
    const { data, storage, changeElsewhere } = memory()
    const store = await openStore(storage)
    data[STATE_KEY] = JSON.stringify(stateWith([expense(5, 0)]))
    changeElsewhere()
    await vi.waitFor(() => expect(store.get().transactions).toHaveLength(1))
  })
})

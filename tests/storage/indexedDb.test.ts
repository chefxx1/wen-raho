import 'fake-indexeddb/auto'
import { describe, expect, it } from 'vitest'
import { indexedDbStore, indexedDbWorks } from '@/storage/indexedDb'
import type { Storage } from '@/storage/types'

describe('IndexedDB storage', () => {
  it('saves, reads and removes', async () => {
    const db = indexedDbStore('basic')
    expect(await db.get('a')).toBeNull()
    await db.set('a', '1')
    expect(await indexedDbStore('basic').get('a')).toBe('1')
    await db.remove('a')
    expect(await db.get('a')).toBeNull()
  })
  it('holds more than localStorage can', async () => {
    const db = indexedDbStore('large')
    const text = 'x'.repeat(8_000_000)
    await db.set('a', text)
    expect(await db.get('a')).toHaveLength(text.length)
  })
  it('reads older data from the fallback and does not bring removed data back', async () => {
    const old = new Map([['a', 'old']])
    const fallback: Storage = {
      get: async (key) => old.get(key) ?? null,
      set: async (key, value) => void old.set(key, value),
      remove: async (key) => void old.delete(key),
    }
    const db = indexedDbStore('moved', fallback)
    expect(await db.get('a')).toBe('old')
    await db.set('a', 'new')
    expect(await db.get('a')).toBe('new')
    await db.remove('a')
    expect(await db.get('a')).toBeNull()
  })
  it('detects whether IndexedDB works', async () => {
    expect(await indexedDbWorks()).toBe(true)
  })
})

import { describe, expect, it } from 'vitest'
import { emptyState } from '@/domain/emptyState'
import { CURRENT_VERSION, type Migration, migrate, NewerDataError } from '@/storage/migrations'
import { parseState } from '@/storage/schema'

describe('migrations', () => {
  const steps: Record<number, Migration> = {
    1: (old) => ({ ...old, accounts: ['cash'] }),
    2: ({ note, ...old }) => ({ ...old, memo: note }),
  }
  it('runs every step in order from the version found', () => {
    expect(migrate({ version: 1, note: 'a' }, steps, 3)).toEqual({ version: 3, accounts: ['cash'], memo: 'a' })
    expect(migrate({ version: 2, note: 'b' }, steps, 3)).toEqual({ version: 3, memo: 'b' })
  })
  it('leaves current data alone', () => {
    expect(parseState(emptyState())).toEqual(emptyState())
  })
  it('refuses data from a newer version, a missing version or a gap', () => {
    expect(() => migrate({ version: CURRENT_VERSION + 1 })).toThrow(NewerDataError)
    expect(() => migrate({})).toThrow(/no version/)
    expect(() => migrate({ version: 1 }, {}, 2)).toThrow(/no longer supported/)
  })
})

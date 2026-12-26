import { DATA_VERSION } from '@/domain/emptyState'

/**
 * Data saved by an older version of the app is upgraded one step at a time when it is loaded.
 *
 * To change the shape of AppState:
 *   1. Raise DATA_VERSION in domain/emptyState.ts by one.
 *   2. Add an entry under the old number that returns the data in its new shape.
 *   3. Update schema.ts, and add a test that upgrades an old sample.
 *
 * Never edit a step that has been released, because someone's data may still need it.
 */
export const CURRENT_VERSION = DATA_VERSION

type Data = Record<string, unknown>
export type Migration = (old: Data) => Data

const MIGRATIONS: Record<number, Migration> = {
  // 1: (old) => ({ ...old, accounts: [] }),
}

export class NewerDataError extends Error {
  constructor() {
    super('This data was saved by a newer version of the app. Update the app and try again.')
  }
}

export function migrate(input: Data, steps = MIGRATIONS, target = CURRENT_VERSION): Data {
  let version = input.version
  if (typeof version !== 'number' || !Number.isInteger(version) || version < 1)
    throw new Error('The data has no version.')
  if (version > target) throw new NewerDataError()
  let data = input
  while (version < target) {
    const step = steps[version]
    if (!step) throw new Error(`Data version ${version} is no longer supported.`)
    version += 1
    data = { ...step(data), version }
  }
  return data
}

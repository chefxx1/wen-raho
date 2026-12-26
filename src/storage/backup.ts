import type { AppState } from '@/domain/types'
import { parseState, StateError } from '@/storage/schema'

const APP = 'wen-raho'

export const toBackup = (state: AppState): string =>
  JSON.stringify({ app: APP, exportedAt: new Date().toISOString(), data: state }, null, 2)

export function fromBackup(text: string): AppState {
  let parsed: unknown
  try {
    parsed = JSON.parse(text)
  } catch {
    throw new StateError('This file is not a Wen Raho? backup.')
  }
  if (!parsed || typeof parsed !== 'object' || (parsed as Record<string, unknown>).app !== APP)
    throw new StateError('This file is not a Wen Raho? backup.')
  return parseState((parsed as Record<string, unknown>).data)
}

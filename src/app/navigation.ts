import type { AdjustmentTx, Currency, ExchangeTx, ExpenseTx, IncomeTx, InvestTx, Transaction } from '@/domain/types'

export type TabId = 'home' | 'history' | 'invest' | 'insights' | 'convert'

/** Every bottom sheet and what it needs. The matching components are listed in sheets.tsx. */
export interface SheetProps {
  confirm: { title: string; message: string; action: string; onConfirm: () => void }
  categories: object
  category: { id?: string }
  expense: { tx?: ExpenseTx }
  income: { tx?: IncomeTx }
  exchange: { tx?: ExchangeTx; preset?: { from: Currency; given: number; received: number } }
  cash: { opening?: boolean }
  adjustment: { tx: AdjustmentTx }
  holding: { id?: string }
  holdingDetail: { id: string }
  sell: { id: string; tx?: InvestTx }
  budget: object
  settings: object
}

export type SheetName = keyof SheetProps
export type SheetRequest = { [N in SheetName]: { name: N } & SheetProps[N] }[SheetName]

/** The sheet that edits a transaction. */
export function editorFor(tx: Transaction): SheetRequest {
  switch (tx.type) {
    case 'expense':
      return { name: 'expense', tx }
    case 'income':
      return { name: 'income', tx }
    case 'exchange':
      return { name: 'exchange', tx }
    case 'adjustment':
      return { name: 'adjustment', tx }
    case 'invest':
      return tx.side === 'buy' ? { name: 'holding', id: tx.holdingId } : { name: 'sell', id: tx.holdingId, tx }
  }
}

/** The sheets that can be opened from the app icon, as listed under "shortcuts" in the manifest. */
const SHORTCUTS: Record<string, SheetRequest> = {
  expense: { name: 'expense' },
  income: { name: 'income' },
  exchange: { name: 'exchange' },
}

export const shortcutFrom = (query: string): SheetRequest | undefined => {
  const name = new URLSearchParams(query).get('new') ?? ''
  return Object.hasOwn(SHORTCUTS, name) ? SHORTCUTS[name] : undefined
}

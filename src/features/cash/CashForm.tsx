import { useState } from 'react'
import { useApp } from '@/app/AppContext'
import { putTransaction } from '@/domain/actions'
import { cash, formatMoney, isZero, subCash } from '@/domain/money'
import { walletOf } from '@/domain/transactions'
import type { AdjustmentTx } from '@/domain/types'
import { CashFields, cashText, readCash, useDetails } from '@/features/transactions/details'
import { ErrorText } from '@/ui/fields'
import { SaveButton } from '@/ui/SaveButton'
import { Sheet } from '@/ui/Sheet'

/** Sets the starting balance, or records the difference when real cash and recorded cash disagree. */
export function CashForm({ opening, onClosed }: { opening?: boolean; onClosed: () => void }) {
  const { state, update, updateWithUndo, say } = useApp()
  const wallet = walletOf(state)
  const starting = opening || (!state.openingSet && !state.transactions.length)
  const current = starting ? state.opening : wallet
  const [value, setValue] = useState(() => cashText(cash(Math.max(0, current.usd), Math.max(0, current.lbp))))
  const [error, setError] = useState('')
  const details = useDetails(undefined)

  const save = (close: () => void) => {
    const next = readCash(value)
    if (!next) return setError('Check the amounts.')
    if (starting) {
      update((s) => ({ ...s, opening: next, openingSet: true }))
      say('Starting cash saved')
    } else {
      const delta = subCash(next, wallet)
      if (!isZero(delta)) {
        const tx: AdjustmentTx = { ...details.base, type: 'adjustment', delta }
        updateWithUndo('Cash updated', (s) => putTransaction(s, tx))
      }
    }
    close()
  }
  return (
    <Sheet
      title={starting ? 'Starting cash' : 'Adjust cash'}
      onClosed={onClosed}
      footer={<SaveButton onSave={save} label="Save" />}
    >
      <p className="hint">
        {starting
          ? 'Count the dollars and liras you had before your first transaction here.'
          : 'Enter what you actually have now. The difference is recorded as an adjustment, not as income or spending.'}
      </p>
      <CashFields label="Cash" value={value} onChange={setValue} autoFocus />
      {!starting && (
        <p className="after">
          Recorded now: {formatMoney(wallet.usd, 'USD')} and {formatMoney(wallet.lbp, 'LBP')}
        </p>
      )}
      <ErrorText>{error}</ErrorText>
    </Sheet>
  )
}

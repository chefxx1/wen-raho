import { useState } from 'react'
import { useApp } from '@/app/AppContext'
import { putTransaction } from '@/domain/actions'
import { cash, parseAmount, toInput } from '@/domain/money'
import { validateTx } from '@/domain/transactions'
import type { AdjustmentTx } from '@/domain/types'
import { DeleteButton } from '@/features/transactions/DeleteButton'
import { CashAfter, DateRow, NoteRow, useDetails } from '@/features/transactions/details'
import { AmountField, ErrorText } from '@/ui/fields'
import { SaveButton } from '@/ui/SaveButton'
import { Sheet } from '@/ui/Sheet'

export function AdjustmentForm({ tx, onClosed }: { tx: AdjustmentTx; onClosed: () => void }) {
  const { update, say } = useApp()
  const details = useDetails(tx)
  const [usd, setUsd] = useState({ text: toInput(Math.abs(tx.delta.usd), 'USD'), negative: tx.delta.usd < 0 })
  const [lbp, setLbp] = useState({ text: toInput(Math.abs(tx.delta.lbp), 'LBP'), negative: tx.delta.lbp < 0 })
  const [error, setError] = useState('')
  const u = parseAmount(usd.text, 'USD')
  const l = parseAmount(lbp.text, 'LBP')
  const draft: AdjustmentTx = {
    ...details.base,
    type: 'adjustment',
    delta: cash((u && (usd.negative ? -u : u)) || 0, (l && (lbp.negative ? -l : l)) || 0),
  }
  const save = (close: () => void) => {
    const problem = u === null || l === null ? 'Check the amounts.' : (details.problem ?? validateTx(draft))
    if (problem) return setError(problem)
    update((s) => putTransaction(s, draft))
    say('Adjustment updated')
    close()
  }
  return (
    <Sheet title="Edit adjustment" onClosed={onClosed} footer={<SaveButton onSave={save} label="Save adjustment" />}>
      <AmountField
        currency="USD"
        label="USD cash"
        value={usd.text}
        negative={usd.negative}
        onChange={(text) => setUsd({ ...usd, text })}
        onNegative={(negative) => setUsd({ ...usd, negative })}
      />
      <AmountField
        currency="LBP"
        label="LBP cash"
        value={lbp.text}
        negative={lbp.negative}
        onChange={(text) => setLbp({ ...lbp, text })}
        onNegative={(negative) => setLbp({ ...lbp, negative })}
      />
      <div className="group">
        <NoteRow details={details} />
        <DateRow details={details} />
      </div>
      <CashAfter tx={draft} />
      <ErrorText>{error}</ErrorText>
      <DeleteButton tx={tx} label="Delete adjustment" />
    </Sheet>
  )
}

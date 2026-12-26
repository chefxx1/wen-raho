import { useState } from 'react'
import { useApp } from '@/app/AppContext'
import { putTransaction } from '@/domain/actions'
import { cash } from '@/domain/money'
import { validateTx } from '@/domain/transactions'
import type { IncomeTx } from '@/domain/types'
import { CategoryPicker } from '@/features/categories/CategoryPicker'
import { DeleteButton } from '@/features/transactions/DeleteButton'
import {
  CashAfter,
  CashFields,
  cashText,
  DateRow,
  NoteRow,
  RateRow,
  readCash,
  useDetails,
} from '@/features/transactions/details'
import { ErrorText } from '@/ui/fields'
import { SaveButton } from '@/ui/SaveButton'
import { Sheet } from '@/ui/Sheet'

export function IncomeForm({ tx, onClosed }: { tx?: IncomeTx; onClosed: () => void }) {
  const { update, say } = useApp()
  const details = useDetails(tx)
  const [amount, setAmount] = useState(() => cashText(tx?.amount))
  const [category, setCategory] = useState(tx?.category ?? '')
  const [error, setError] = useState('')
  const read = readCash(amount)
  const draft: IncomeTx = { ...details.base, type: 'income', category, amount: read ?? cash() }

  const save = (close: () => void) => {
    const problem = !read ? 'Check the amounts.' : (details.problem ?? validateTx(draft))
    if (problem) return setError(problem)
    update((s) => putTransaction(s, draft))
    say(tx ? 'Income updated' : 'Income saved')
    close()
  }
  return (
    <Sheet
      title={tx ? 'Edit income' : 'New income'}
      onClosed={onClosed}
      footer={<SaveButton onSave={save} label="Save income" />}
    >
      <CashFields label="Received" value={amount} onChange={setAmount} autoFocus={!tx} />
      <CategoryPicker kind="income" value={category} onChange={setCategory} />
      <div className="group">
        <NoteRow details={details} />
        <DateRow details={details} />
        <RateRow details={details} />
      </div>
      <CashAfter tx={draft} />
      <ErrorText>{error}</ErrorText>
      {tx && <DeleteButton tx={tx} label="Delete income" />}
    </Sheet>
  )
}

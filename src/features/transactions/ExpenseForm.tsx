import { useState } from 'react'
import { useApp } from '@/app/AppContext'
import { putTransaction } from '@/domain/actions'
import { cash, formatMoney, isZero, subCash, valueIn } from '@/domain/money'
import { validateTx } from '@/domain/transactions'
import type { ExpenseTx } from '@/domain/types'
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

export function ExpenseForm({ tx, onClosed }: { tx?: ExpenseTx; onClosed: () => void }) {
  const { update, say } = useApp()
  const details = useDetails(tx)
  const [paid, setPaid] = useState(() => cashText(tx?.paid))
  const [change, setChange] = useState(() => cashText(tx?.change))
  const [showChange, setShowChange] = useState(() => Boolean(tx && !isZero(tx.change)))
  const [category, setCategory] = useState(tx?.category ?? '')
  const [error, setError] = useState('')

  const paidCash = readCash(paid)
  const changeCash = showChange ? readCash(change) : cash()
  const draft: ExpenseTx = {
    ...details.base,
    type: 'expense',
    category,
    paid: paidCash ?? cash(),
    change: changeCash ?? cash(),
  }
  const net = subCash(draft.paid, draft.change)
  const worth = valueIn(net, 'USD', draft.rate)

  const save = (close: () => void) => {
    const problem = !paidCash || !changeCash ? 'Check the amounts.' : (details.problem ?? validateTx(draft))
    if (problem) return setError(problem)
    update((s) => putTransaction(s, draft))
    say(tx ? 'Expense updated' : `${formatMoney(worth, 'USD')} expense saved`)
    close()
  }

  return (
    <Sheet
      title={tx ? 'Edit expense' : 'New expense'}
      onClosed={onClosed}
      footer={<SaveButton onSave={save} label="Save expense" />}
    >
      <CashFields label="Paid" value={paid} onChange={setPaid} autoFocus={!tx} />
      {showChange ? (
        <CashFields label="Change" value={change} onChange={setChange} />
      ) : (
        <button type="button" className="text-button add-change" onClick={() => setShowChange(true)}>
          Add change received
        </button>
      )}
      <div className="result">
        <span>Actual expense</span>
        <b>{formatMoney(worth, 'USD')}</b>
        <small>{formatMoney(valueIn(net, 'LBP', draft.rate), 'LBP')}</small>
      </div>
      <CategoryPicker kind="expense" value={category} onChange={setCategory} />
      <div className="group">
        <NoteRow details={details} />
        <DateRow details={details} />
        <RateRow details={details} />
      </div>
      <CashAfter tx={draft} />
      <ErrorText>{error}</ErrorText>
      {tx && <DeleteButton tx={tx} label="Delete expense" />}
    </Sheet>
  )
}

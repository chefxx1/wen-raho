import { useState } from 'react'
import { useApp } from '@/app/AppContext'
import { putTransaction } from '@/domain/actions'
import { cash, parseNumber, plain } from '@/domain/money'
import { viewHolding } from '@/domain/portfolio'
import { validateTx } from '@/domain/transactions'
import type { InvestTx } from '@/domain/types'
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
import { Chips, ErrorText, NumberInput, Row } from '@/ui/fields'
import { SaveButton } from '@/ui/SaveButton'
import { Sheet } from '@/ui/Sheet'

export function SellForm({ id, tx, onClosed }: { id: string; tx?: InvestTx; onClosed: () => void }) {
  const { state, update, say } = useApp()
  const holding = state.holdings.find((h) => h.id === id)
  const details = useDetails(tx)
  const [quantity, setQuantity] = useState(tx ? plain(tx.quantity) : '')
  const [amount, setAmount] = useState(() => cashText(tx?.amount))
  const [error, setError] = useState('')
  if (!holding) return <OrphanSale tx={tx} onClosed={onClosed} />
  const available = viewHolding(holding, {
    ...state,
    transactions: state.transactions.filter((t) => t.id !== tx?.id),
  }).quantity
  const typed = parseNumber(quantity) ?? 0
  // "All" fills a rounded number, so anything that close means everything.
  const units = Math.abs(typed - available) < 1e-7 ? available : typed
  const read = readCash(amount)
  const draft: InvestTx = {
    ...details.base,
    type: 'invest',
    side: 'sell',
    holdingId: id,
    holdingName: holding.name,
    amount: read ?? cash(),
    quantity: units,
  }
  const save = (close: () => void) => {
    if (!(units > 0)) return setError('Enter how much you sold.')
    if (units > available) return setError(`You have ${plain(available)}${holding.metal ? ' g' : ''}.`)
    const problem = !read ? 'Check the amounts.' : (details.problem ?? validateTx(draft))
    if (problem) return setError(problem)
    update((s) => putTransaction(s, draft))
    say(tx ? 'Sale updated' : 'Sale saved')
    close()
  }
  return (
    <Sheet
      title={tx ? 'Edit sale' : `Sell ${holding.name}`}
      onClosed={onClosed}
      footer={<SaveButton onSave={save} label="Save sale" />}
    >
      <div className="group">
        <Row
          label={holding.metal ? 'Grams sold' : 'Quantity sold'}
          hint={`You have ${plain(available)}${holding.metal ? ' g' : ''}`}
        >
          <NumberInput label="Quantity sold" decimals={8} value={quantity} onChange={setQuantity} autoFocus={!tx} />
        </Row>
      </div>
      <Chips
        label="Quick quantity"
        value={null}
        options={[{ value: 'all', label: 'Sell all' }]}
        onChange={() => setQuantity(plain(available))}
      />
      <CashFields label="Received" value={amount} onChange={setAmount} />
      <div className="group">
        <NoteRow details={details} />
        <DateRow details={details} />
        <RateRow details={details} />
      </div>
      <CashAfter tx={draft} />
      <p className="hint">The money goes to your cash. It is not counted as income.</p>
      <ErrorText>{error}</ErrorText>
      {tx && <DeleteButton tx={tx} label="Delete sale" />}
    </Sheet>
  )
}

function OrphanSale({ tx, onClosed }: { tx?: InvestTx; onClosed: () => void }) {
  return (
    <Sheet title="Sale" onClosed={onClosed} closeLabel="Close">
      <p className="hint">This investment is no longer in your portfolio.</p>
      {tx && <DeleteButton tx={tx} label="Delete sale" />}
    </Sheet>
  )
}

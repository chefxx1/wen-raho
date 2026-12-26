import { useState } from 'react'
import { useApp } from '@/app/AppContext'
import { putTransaction } from '@/domain/actions'
import {
  cash,
  convertMinor,
  isValidRate,
  isZero,
  otherCurrency,
  parseAmount,
  parseNumber,
  toInput,
} from '@/domain/money'
import { impliedRate, validateTx } from '@/domain/transactions'
import type { Currency, ExchangeTx } from '@/domain/types'
import { DeleteButton } from '@/features/transactions/DeleteButton'
import {
  CashAfter,
  CashFields,
  cashText,
  DateRow,
  NoteRow,
  rateInput,
  readCash,
  useDetails,
} from '@/features/transactions/details'
import { AmountField, ErrorText, NumberInput, Row, Segmented } from '@/ui/fields'
import { SaveButton } from '@/ui/SaveButton'
import { Sheet } from '@/ui/Sheet'

export function ExchangeForm({
  tx,
  preset,
  onClosed,
}: {
  tx?: ExchangeTx
  preset?: { from: Currency; given: number; received: number }
  onClosed: () => void
}) {
  const { state, update, say } = useApp()
  const details = useDetails(tx)
  const start = tx ?? preset
  const [from, setFrom] = useState<Currency>(start?.from ?? 'USD')
  const to = otherCurrency(from)
  const [given, setGiven] = useState(() => toInput(start?.given ?? 0, start?.from ?? 'USD'))
  const [received, setReceived] = useState(() => toInput(start?.received ?? 0, otherCurrency(start?.from ?? 'USD')))
  const [rate, setRate] = useState(() =>
    rateInput((start && impliedRate(start.from, start.given, start.received)) || state.settings.rate),
  )
  const [fee, setFee] = useState(() => cashText(tx?.fee))
  const [showFee, setShowFee] = useState(() => Boolean(tx && !isZero(tx.fee)))
  const [error, setError] = useState('')

  /** The received amount follows the rate until the user types it, and then the rate follows it. */
  const fill = (givenText: string, rateText: string, source: Currency) => {
    const minor = parseAmount(givenText, source)
    const r = parseNumber(rateText, 2)
    if (minor && isValidRate(r))
      setReceived(toInput(convertMinor(minor, source, otherCurrency(source), r), otherCurrency(source)))
    else if (!minor) setReceived('')
  }
  const onReceived = (text: string) => {
    setReceived(text)
    const implied = impliedRate(from, parseAmount(given, from) ?? 0, parseAmount(text, to) ?? 0)
    if (implied) setRate(rateInput(implied))
  }

  const givenMinor = parseAmount(given, from)
  const receivedMinor = parseAmount(received, to)
  const feeCash = showFee ? readCash(fee) : cash()
  const draft: ExchangeTx = {
    ...details.base,
    type: 'exchange',
    from,
    given: givenMinor ?? 0,
    received: receivedMinor ?? 0,
    fee: feeCash ?? cash(),
    rate: impliedRate(from, givenMinor ?? 0, receivedMinor ?? 0) ?? state.settings.rate,
  }

  const save = (close: () => void) => {
    const problem =
      givenMinor === null || receivedMinor === null || !feeCash
        ? 'Check the amounts.'
        : (details.problem ?? validateTx(draft))
    if (problem) return setError(problem)
    update((s) => putTransaction(s, draft))
    say(tx ? 'Exchange updated' : 'Exchange saved')
    close()
  }

  return (
    <Sheet
      title={tx ? 'Edit exchange' : 'Exchange cash'}
      onClosed={onClosed}
      footer={<SaveButton onSave={save} label="Save exchange" />}
    >
      <Segmented<Currency>
        label="Direction"
        value={from}
        options={[
          { value: 'USD', label: 'USD to LBP' },
          { value: 'LBP', label: 'LBP to USD' },
        ]}
        onChange={(c) => {
          if (c === from) return
          setFrom(c)
          setGiven(received)
          setReceived(given)
        }}
      />
      <AmountField
        currency={from}
        label="You give"
        value={given}
        autoFocus={!tx}
        onChange={(v) => {
          setGiven(v)
          fill(v, rate, from)
        }}
      />
      <AmountField currency={to} label="You get" value={received} onChange={onReceived} />
      {showFee ? (
        <CashFields label="Fee" value={fee} onChange={setFee} />
      ) : (
        <button type="button" className="text-button add-change" onClick={() => setShowFee(true)}>
          Add a fee
        </button>
      )}
      <div className="group">
        <Row label="Exchange rate" hint="LBP for 1 USD">
          <NumberInput
            label="Exchange rate, LBP for 1 USD"
            decimals={2}
            value={rate}
            onChange={(v) => {
              setRate(v)
              fill(given, v, from)
            }}
          />
        </Row>
        <NoteRow details={details} placeholder="Exchange shop, optional" />
        <DateRow details={details} />
      </div>
      <CashAfter tx={draft} />
      <p className="hint">
        The exchanged money is not counted as income or spending. Only the fee is, under Exchange fees.
      </p>
      <ErrorText>{error}</ErrorText>
      {tx && <DeleteButton tx={tx} label="Delete exchange" />}
    </Sheet>
  )
}

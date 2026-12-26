import { useState } from 'react'
import { useApp } from '@/app/AppContext'
import { newId } from '@/domain/id'
import { cash, formatMoney, isValidRate, parseAmount, parseNumber, toInput } from '@/domain/money'
import { walletEffect, walletOf } from '@/domain/transactions'
import type { Cash, Currency, Transaction } from '@/domain/types'
import { AmountField, NumberInput, Row } from '@/ui/fields'

export interface CashText {
  usd: string
  lbp: string
}

export const cashText = (c?: Cash): CashText => ({ usd: toInput(c?.usd ?? 0, 'USD'), lbp: toInput(c?.lbp ?? 0, 'LBP') })

export function readCash(t: CashText): Cash | null {
  const usd = parseAmount(t.usd, 'USD')
  const lbp = parseAmount(t.lbp, 'LBP')
  return usd === null || lbp === null ? null : cash(usd, lbp)
}

/** USD and LBP fields for one amount. The user's default currency comes first. */
export function CashFields({
  label,
  value,
  onChange,
  autoFocus,
}: {
  label: string
  value: CashText
  onChange: (v: CashText) => void
  autoFocus?: boolean
}) {
  const { state } = useApp()
  const order: Currency[] = state.settings.currency === 'USD' ? ['USD', 'LBP'] : ['LBP', 'USD']
  return (
    <>
      {order.map((c, i) => {
        const key = c === 'USD' ? 'usd' : 'lbp'
        return (
          <AmountField
            key={c}
            currency={c}
            label={label}
            value={value[key]}
            onChange={(v) => onChange({ ...value, [key]: v })}
            autoFocus={autoFocus && i === 0}
          />
        )
      })}
    </>
  )
}

/** The date, note and rate shared by every transaction form. */
export function useDetails(saved: Transaction | undefined) {
  const { state, today } = useApp()
  // Fixed while the form is open, so saving twice updates one transaction instead of adding two.
  const [id] = useState(() => saved?.id ?? newId())
  // Null until chosen, so a form left open past midnight saves the right day.
  const [chosenDate, setDate] = useState<string | null>(saved?.date ?? null)
  const [note, setNote] = useState(saved?.note ?? '')
  const [rateText, setRateText] = useState(() => rateInput(saved?.rate ?? state.settings.rate))
  const typed = parseNumber(rateText, 2)
  const date = chosenDate ?? today
  const problem = !isValidRate(typed)
    ? 'Enter an exchange rate above zero.'
    : // A date saved in another time zone may be ahead of today here, so an unchanged date is accepted.
      date > today && date !== saved?.date
      ? 'The date cannot be in the future.'
      : null
  return {
    date,
    setDate,
    note,
    setNote,
    rateText,
    setRateText,
    /** Falls back to the default while the field is unreadable. Check `problem` before saving. */
    rate: isValidRate(typed) ? typed : state.settings.rate,
    problem,
    /** The fields every transaction starts with. */
    base: {
      id,
      createdAt: saved?.createdAt ?? Date.now(),
      date,
      note: note.trim(),
      rate: isValidRate(typed) ? typed : state.settings.rate,
    },
  }
}

export type Details = ReturnType<typeof useDetails>

export const rateInput = (rate: number) => rate.toLocaleString('en-US', { maximumFractionDigits: 2 })

export const RateRow = ({ details }: { details: Details }) => (
  <Row label="Exchange rate" hint="LBP for 1 USD">
    <NumberInput
      label="Exchange rate, LBP for 1 USD"
      decimals={2}
      value={details.rateText}
      onChange={details.setRateText}
    />
  </Row>
)

export function DateRow({
  details,
  label = 'Date',
}: {
  details: { date: string; setDate: (day: string) => void }
  label?: string
}) {
  const { today } = useApp()
  return (
    <Row label={label}>
      <input
        type="date"
        value={details.date}
        max={today}
        required
        onChange={(e) => e.target.value && details.setDate(e.target.value)}
      />
    </Row>
  )
}

export const NoteRow = ({ details, placeholder = 'Optional' }: { details: Details; placeholder?: string }) => (
  <Row label="Description">
    <input
      type="text"
      dir="auto"
      maxLength={120}
      placeholder={placeholder}
      value={details.note}
      onChange={(e) => details.setNote(e.target.value)}
      autoComplete="off"
    />
  </Row>
)

/** Cash left once this transaction is saved. Says so plainly when more leaves the wallet than was in it. */
export function CashAfter({ tx }: { tx: Transaction }) {
  const { state } = useApp()
  const before = walletOf(state, tx.id)
  const effect = walletEffect(tx)
  const after = { usd: before.usd + effect.usd, lbp: before.lbp + effect.lbp }
  const short = (effect.usd < 0 && after.usd < 0) || (effect.lbp < 0 && after.lbp < 0)
  return (
    <p className="after" data-short={short || undefined}>
      Cash after: {formatMoney(after.usd, 'USD')} and {formatMoney(after.lbp, 'LBP')}
      {short && '. That is more than your recorded cash.'}
    </p>
  )
}

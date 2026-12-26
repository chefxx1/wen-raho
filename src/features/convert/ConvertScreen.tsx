import { useState } from 'react'
import { useApp } from '@/app/AppContext'
import { Header } from '@/app/Header'
import { convertMinor, isValidRate, otherCurrency, parseAmount, parseNumber, toInput } from '@/domain/money'
import type { Currency } from '@/domain/types'
import { rateInput } from '@/features/transactions/details'
import { AmountField, Chips, ErrorText, NumberInput, Row } from '@/ui/fields'
import { MoneySign } from '@/ui/MoneySign'
import { NotePattern } from '@/ui/NotePattern'

export function ConvertScreen() {
  const { state, open } = useApp()
  const [from, setFrom] = useState<Currency>(state.settings.currency)
  const [text, setText] = useState('')
  const [custom, setCustom] = useState<string | null>(null)
  const typed = custom === null ? state.settings.rate : parseNumber(custom, 2)
  const valid = isValidRate(typed)
  const rate = valid ? typed : state.settings.rate
  const minor = parseAmount(text, from) ?? 0
  const other = otherCurrency(from)
  const result = convertMinor(minor, from, other, rate)
  const shown = (c: Currency) => (c === from ? text : toInput(result, c))
  const amounts: Record<Currency, number[]> = {
    USD: [500, 1000, 2000, 5000, 10000],
    LBP: [100_000, 500_000, 1_000_000, 5_000_000],
  }

  return (
    <>
      <Header title="Convert" />
      <div className="convert">
        {(['USD', 'LBP'] as const).map((c) => (
          <div key={c} className="note big" data-money={c === 'USD' ? 'usd' : 'lbp'}>
            <NotePattern />
            <MoneySign money={c === 'USD' ? 'usd' : 'lbp'} />
            <AmountField
              currency={c}
              label={c === 'USD' ? 'Dollars' : 'Liras'}
              value={shown(c)}
              onChange={(v) => {
                setFrom(c)
                setText(v)
              }}
            />
          </div>
        ))}
      </div>
      <Chips
        label="Quick amounts"
        value={null}
        options={amounts[from].map((a) => ({
          value: String(a),
          label: from === 'USD' ? `$${a / 100}` : toInput(a, 'LBP'),
        }))}
        onChange={(v) => setText(toInput(Number(v), from))}
      />
      <div className="group">
        <Row label="Exchange rate" hint="LBP for 1 USD">
          <NumberInput
            label="Exchange rate, LBP for 1 USD"
            decimals={2}
            value={custom ?? rateInput(state.settings.rate)}
            onChange={setCustom}
          />
        </Row>
      </div>
      {custom !== null && (
        <button type="button" className="text-button" onClick={() => setCustom(null)}>
          Use default rate, {rateInput(state.settings.rate)}
        </button>
      )}
      {!valid && <ErrorText>Enter a rate above zero. Using {rateInput(state.settings.rate)}.</ErrorText>}
      <p className="hint">Converting here does not change your cash.</p>
      <button
        type="button"
        className="secondary"
        disabled={!minor || Math.round(result) < 1}
        onClick={() => open({ name: 'exchange', preset: { from, given: minor, received: Math.round(result) } })}
      >
        Record as an exchange
      </button>
    </>
  )
}

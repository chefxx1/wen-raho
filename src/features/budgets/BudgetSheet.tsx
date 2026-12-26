import { useState } from 'react'
import { useApp } from '@/app/AppContext'
import { allCategories } from '@/domain/categories'
import { convertMinor, formatMoney, parseAmount, toInput } from '@/domain/money'
import type { Currency, Money } from '@/domain/types'
import { AmountField, ErrorText, NumberInput, Row, Segmented } from '@/ui/fields'
import { SaveButton } from '@/ui/SaveButton'
import { Sheet } from '@/ui/Sheet'

export function BudgetSheet({ onClosed }: { onClosed: () => void }) {
  const { state, update, say, display } = useApp()
  const { budget } = state
  const first = budget.total ?? Object.values(budget.categories)[0]
  const [currency, setCurrency] = useState<Currency>(first?.currency ?? display)
  const inCurrency = (limit: Money | null | undefined, c: Currency) =>
    limit ? toInput(convertMinor(limit.amount, limit.currency, c, state.settings.rate), c) : ''
  const categories = allCategories(state).filter((c) => c.kind === 'expense' && !c.archived)
  const read = (c: Currency) => ({
    total: inCurrency(budget.total, c),
    rows: Object.fromEntries(categories.map((cat) => [cat.id, inCurrency(budget.categories[cat.id], c)])),
  })
  const [text, setText] = useState(() => read(currency))
  const [error, setError] = useState('')
  const total = parseAmount(text.total, currency)
  const sum = Object.values(text.rows).reduce((s, t) => s + (parseAmount(t, currency) ?? 0), 0)

  const save = (close: () => void) => {
    const rows = Object.entries(text.rows).map(([id, t]) => [id, parseAmount(t, currency)] as const)
    if (total === null || rows.some(([, amount]) => amount === null)) return setError('Check the amounts.')
    const limits = rows.flatMap(([id, amount]) => (amount ? [[id, { amount, currency }] as const] : []))
    update((s) => ({
      ...s,
      budget: {
        total: total ? { amount: total, currency } : null,
        categories: Object.fromEntries(limits),
      },
    }))
    say('Budget saved')
    close()
  }
  return (
    <Sheet title="Monthly budget" tall onClosed={onClosed} footer={<SaveButton onSave={save} label="Save budget" />}>
      <Segmented<Currency>
        label="Budget currency"
        value={currency}
        options={[
          { value: 'USD', label: 'USD' },
          { value: 'LBP', label: 'LBP' },
        ]}
        onChange={(c) => {
          const swap = (t: string) => {
            const v = parseAmount(t, currency)
            return v ? inCurrency({ amount: v, currency }, c) : ''
          }
          setText({
            total: swap(text.total),
            rows: Object.fromEntries(Object.entries(text.rows).map(([k, v]) => [k, swap(v)])),
          })
          setCurrency(c)
        }}
      />
      <AmountField
        currency={currency}
        label="Total"
        value={text.total}
        onChange={(v) => setText({ ...text, total: v })}
      />
      {total !== null && total > 0 && sum > total && (
        <p className="hint">Category budgets add up to {formatMoney(sum, currency)}, more than the total.</p>
      )}
      <h3>By category, optional</h3>
      <div className="group">
        {categories.map((c) => (
          <Row key={c.id} label={c.name}>
            <NumberInput
              label={`${c.name} budget in ${currency}`}
              decimals={currency === 'USD' ? 2 : 0}
              value={text.rows[c.id] ?? ''}
              placeholder="None"
              onChange={(v) => setText({ ...text, rows: { ...text.rows, [c.id]: v } })}
            />
          </Row>
        ))}
      </div>
      <ErrorText>{error}</ErrorText>
    </Sheet>
  )
}

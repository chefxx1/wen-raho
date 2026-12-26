import { useState } from 'react'
import { useApp } from '@/app/AppContext'
import { allCategories } from '@/domain/categories'
import { addMonths, daysInMonth, monthOf } from '@/domain/dates'
import { NO_FILTER, type TxFilter } from '@/domain/filters'
import { Chips, Row, Segmented } from '@/ui/fields'
import { SaveButton } from '@/ui/SaveButton'
import { Sheet } from '@/ui/Sheet'

const monthRange = (month: string) => ({ from: `${month}-01`, to: `${month}-${daysInMonth(month)}` })

export function FilterSheet({
  filter,
  onApply,
  onClosed,
}: {
  filter: TxFilter
  onApply: (f: Partial<TxFilter>) => void
  onClosed: () => void
}) {
  const { state, today } = useApp()
  const [draft, setDraft] = useState(filter)
  const set = (patch: Partial<TxFilter>) => setDraft((d) => ({ ...d, ...patch }))
  const now = monthOf(today)
  const ranges = {
    this: monthRange(now),
    last: monthRange(addMonths(now, -1)),
    year: { from: `${now.slice(0, 4)}-01-01`, to: `${now.slice(0, 4)}-12-31` },
    all: { from: '', to: '' },
  }
  const preset =
    (Object.keys(ranges) as (keyof typeof ranges)[]).find(
      (k) => ranges[k].from === draft.from && ranges[k].to === draft.to,
    ) ?? null
  const wrong = Boolean(draft.from && draft.to && draft.from > draft.to)
  return (
    <Sheet
      title="Filters"
      onClosed={onClosed}
      footer={
        <SaveButton
          label="Show results"
          onSave={(close) => {
            onApply(wrong ? { ...draft, from: draft.to, to: draft.from } : draft)
            close()
          }}
        />
      }
    >
      <h3>Date</h3>
      <Chips
        label="Date range"
        value={preset}
        options={[
          { value: 'all', label: 'Any time' },
          { value: 'this', label: 'This month' },
          { value: 'last', label: 'Last month' },
          { value: 'year', label: 'This year' },
        ]}
        onChange={(k) => set(ranges[k])}
      />
      <div className="group">
        <Row label="From">
          <input type="date" value={draft.from} onChange={(e) => set({ from: e.target.value })} />
        </Row>
        <Row label="To">
          <input type="date" value={draft.to} onChange={(e) => set({ to: e.target.value })} />
        </Row>
      </div>
      <h3>Currency</h3>
      <Segmented<TxFilter['currency']>
        label="Currency"
        value={draft.currency}
        options={[
          { value: 'any', label: 'Any' },
          { value: 'USD', label: 'USD' },
          { value: 'LBP', label: 'LBP' },
        ]}
        onChange={(currency) => set({ currency })}
      />
      <h3>Category</h3>
      <div className="group">
        <Row label="Category">
          <select value={draft.category} onChange={(e) => set({ category: e.target.value })}>
            <option value="">All</option>
            {(['expense', 'income'] as const).map((kind) => (
              <optgroup key={kind} label={kind === 'expense' ? 'Expenses' : 'Income'}>
                {allCategories(state)
                  .filter((c) => c.kind === kind)
                  .map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
              </optgroup>
            ))}
          </select>
        </Row>
      </div>
      <button
        type="button"
        className="text-button"
        onClick={() => setDraft({ ...NO_FILTER, text: draft.text, type: draft.type })}
      >
        Clear filters
      </button>
    </Sheet>
  )
}

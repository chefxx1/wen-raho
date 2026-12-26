import { useMemo, useState } from 'react'
import { useApp } from '@/app/AppContext'
import { Header } from '@/app/Header'
import { categoryOf } from '@/domain/categories'
import { toCsv } from '@/domain/csv'
import { dayLabel } from '@/domain/dates'
import { filterTx, NO_FILTER, type TxFilter } from '@/domain/filters'
import type { Transaction } from '@/domain/types'
import { FilterSheet } from '@/features/history/FilterSheet'
import { TransactionRow } from '@/features/transactions/TransactionRow'
import { Empty } from '@/ui/Empty'
import { Segmented } from '@/ui/fields'
import { Icon } from '@/ui/Icon'

const PAGE = 80

export function HistoryScreen() {
  const { state, open, platform, say, today } = useApp()
  const [filter, setFilter] = useState<TxFilter>(NO_FILTER)
  const [editing, setEditing] = useState(false)
  const [limit, setLimit] = useState(PAGE)
  const found = useMemo(() => filterTx(state, filter), [state, filter])
  const groups = useMemo(() => {
    const days: { date: string; items: Transaction[] }[] = []
    for (const tx of found.slice(0, limit)) {
      if (days.at(-1)?.date === tx.date) days.at(-1)?.items.push(tx)
      else days.push({ date: tx.date, items: [tx] })
    }
    return days
  }, [found, limit])
  const change = (patch: Partial<TxFilter>) => {
    setFilter((f) => ({ ...f, ...patch }))
    setLimit(PAGE)
  }
  const dates = filter.from || filter.to
  const active = [
    dates && {
      label: `${filter.from ? dayLabel(filter.from) : 'Start'} to ${filter.to ? dayLabel(filter.to) : 'now'}`,
      clear: { from: '', to: '' },
    },
    filter.category && { label: categoryOf(state, filter.category).name, clear: { category: '' } },
    filter.currency !== 'any' && { label: `Uses ${filter.currency}`, clear: { currency: 'any' as const } },
  ].filter((x) => Boolean(x)) as { label: string; clear: Partial<TxFilter> }[]
  const filtered = active.length > 0 || filter.text !== '' || filter.type !== 'all'

  const exportCsv = async () => {
    try {
      if (await platform.saveFile(`wen-raho-${today}.csv`, 'text/csv', toCsv(state, found)))
        say(`${found.length} ${found.length === 1 ? 'transaction' : 'transactions'} exported`)
    } catch {
      say('The file could not be saved.')
    }
  }

  return (
    <>
      <Header title="History">
        <button
          type="button"
          className="icon-button"
          aria-label="New expense"
          onClick={() => open({ name: 'expense' })}
        >
          <Icon name="plus" size={24} />
        </button>
      </Header>
      <div className="filters">
        <label className="search">
          <Icon name="search" size={18} />
          <input
            type="search"
            placeholder="Search"
            aria-label="Search transactions"
            value={filter.text}
            onChange={(e) => change({ text: e.target.value })}
          />
        </label>
        <button
          type="button"
          className="icon-button"
          aria-label={`Filters${active.length ? `, ${active.length} active` : ''}`}
          data-on={active.length > 0 || undefined}
          onClick={() => setEditing(true)}
        >
          <Icon name="sliders" size={23} />
        </button>
      </div>
      <Segmented<TxFilter['type']>
        label="Type"
        value={filter.type}
        options={[
          { value: 'all', label: 'All' },
          { value: 'expense', label: 'Expense' },
          { value: 'income', label: 'Income' },
          { value: 'exchange', label: 'Exchange' },
          { value: 'other', label: 'Other' },
        ]}
        onChange={(type) => change({ type })}
      />
      {active.length > 0 && (
        <div className="chips active-filters">
          {active.map((a) => (
            <button
              key={a.label}
              type="button"
              className="chip"
              onClick={() => change(a.clear)}
              aria-label={`Remove filter ${a.label}`}
            >
              {a.label}
              <Icon name="close" size={14} />
            </button>
          ))}
        </div>
      )}
      {groups.map((g) => (
        <section key={g.date} className="day">
          <h2>{dayLabel(g.date)}</h2>
          <ul className="plain">
            {g.items.map((tx) => (
              <TransactionRow key={tx.id} tx={tx} />
            ))}
          </ul>
        </section>
      ))}
      {!found.length &&
        (filtered && state.transactions.length ? (
          <Empty title="Nothing matches these filters">
            <button type="button" className="secondary" onClick={() => change(NO_FILTER)}>
              Clear filters
            </button>
          </Empty>
        ) : (
          <Empty title="Nothing recorded yet" text="Everything you spend, earn and exchange is kept here." />
        ))}
      {found.length > limit && (
        <button type="button" className="secondary" onClick={() => setLimit(limit + PAGE)}>
          Show more
        </button>
      )}
      {found.length > 0 && (
        <button type="button" className="text-button export" onClick={() => void exportCsv()}>
          Export {filtered ? 'these' : 'all'} {found.length} as CSV
        </button>
      )}
      {editing && <FilterSheet filter={filter} onApply={change} onClosed={() => setEditing(false)} />}
    </>
  )
}

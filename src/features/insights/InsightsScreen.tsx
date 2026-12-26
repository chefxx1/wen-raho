import { useMemo, useState } from 'react'
import { useApp } from '@/app/AppContext'
import { Header } from '@/app/Header'
import { categoryOf } from '@/domain/categories'
import { addMonths, dayLabel, monthLabel, monthOf } from '@/domain/dates'
import { budgetIn, byCategory, dailySpending, monthTotals, recentMonths } from '@/domain/insights'
import { formatCompact, formatMoney } from '@/domain/money'
import type { Currency } from '@/domain/types'
import { toneOf } from '@/features/investments/StatusLabel'
import { BarChart } from '@/ui/charts'
import { Segmented } from '@/ui/fields'
import { Icon } from '@/ui/Icon'

export function InsightsScreen() {
  const { state, display, setDisplay, open, today } = useApp()
  const thisMonth = monthOf(today)
  // Null follows the calendar, so the screen moves on by itself when a new month starts.
  const [chosen, setMonth] = useState<string | null>(null)
  const month = chosen ?? thisMonth
  const txs = state.transactions
  const data = useMemo(
    () => ({
      totals: monthTotals(txs, month, display),
      previous: monthTotals(txs, addMonths(month, -1), display),
      categories: byCategory(txs, month, display),
      daily: dailySpending(txs, month, display),
      months: recentMonths(txs, month, display),
    }),
    [txs, month, display],
  )
  const { totals, previous } = data
  const money = (v: number, sign = false) => formatMoney(v, display, { sign })
  const net = totals.income - totals.spending
  const isNow = month === thisMonth
  const day = Number(today.slice(8))
  const elapsed = isNow ? day : data.daily.length
  const budget = state.budget.total && budgetIn(state.budget.total, display, state)
  const change = previous.spending ? ((totals.spending - previous.spending) / previous.spending) * 100 : null
  const rows = [
    ...data.categories,
    ...Object.keys(state.budget.categories)
      .filter((id) => !data.categories.some((c) => c.id === id))
      .map((id) => ({ id, amount: 0 })),
  ]
  const top = data.categories[0]?.amount ?? 0
  const earliest = txs.map((t) => t.date).sort()[0] ?? today

  return (
    <>
      <Header title="Insights" />
      <div className="month">
        <button
          type="button"
          className="icon-button"
          aria-label="Previous month"
          disabled={month <= monthOf(earliest)}
          onClick={() => setMonth(addMonths(month, -1))}
        >
          <Icon name="left" />
        </button>
        <h2>{monthLabel(month)}</h2>
        <button
          type="button"
          className="icon-button"
          aria-label="Next month"
          disabled={isNow}
          onClick={() => setMonth(addMonths(month, 1) === thisMonth ? null : addMonths(month, 1))}
        >
          <Icon name="right" />
        </button>
      </div>
      <Segmented<Currency>
        label="Currency"
        value={display}
        options={[
          { value: 'USD', label: 'USD' },
          { value: 'LBP', label: 'LBP' },
        ]}
        onChange={setDisplay}
      />

      <dl className="figures">
        <div className="lead">
          <dt>Spent</dt>
          <dd>{money(totals.spending)}</dd>
        </div>
        <div>
          <dt>Income</dt>
          <dd>{money(totals.income)}</dd>
        </div>
        <div>
          <dt>Net cash flow</dt>
          <dd data-tone={toneOf(net)}>{money(net, true)}</dd>
        </div>
      </dl>

      <section>
        <div className="section-head">
          <h2>Budget</h2>
          <button type="button" className="text-button" onClick={() => open({ name: 'budget' })}>
            {state.budget.total || Object.keys(state.budget.categories).length ? 'Edit' : 'Set a budget'}
          </button>
        </div>
        {budget ? (
          <div className="meter" data-over={totals.spending > budget || undefined}>
            <p>
              <b>{money(Math.abs(budget - totals.spending))}</b> {totals.spending > budget ? 'over budget' : 'left'}
            </p>
            <i>
              <b style={{ width: `${Math.min(100, (totals.spending / budget) * 100)}%` }} />
            </i>
            <small>
              {money(totals.spending)} of {money(budget)}
            </small>
          </div>
        ) : (
          <p className="hint">Set a monthly limit to see what you have left.</p>
        )}
      </section>

      <section>
        <div className="section-head">
          <h2>Daily spending</h2>
        </div>
        <BarChart
          label={`Daily spending in ${monthLabel(month)}`}
          labels={data.daily.map((_, i) => dayLabel(`${month}-${String(i + 1).padStart(2, '0')}`))}
          ticks={data.daily.map((_, i) => ([0, 7, 14, 21, 28].includes(i) ? String(i + 1) : ''))}
          series={[{ name: 'Spent', tone: 'ink', values: data.daily }]}
          format={money}
          axis={(v) => formatCompact(v, display)}
          rest={<span>{money(totals.spending / elapsed)} a day on average</span>}
        />
      </section>

      <section>
        <div className="section-head">
          <h2>Categories</h2>
        </div>
        {rows.length ? (
          <ul className="meters">
            {rows.map((c) => {
              const limit = state.budget.categories[c.id]
              const cap = limit && budgetIn(limit, display, state)
              const category = categoryOf(state, c.id)
              return (
                <li key={c.id} data-over={(cap && c.amount > cap) || undefined}>
                  <span dir="auto">
                    <Icon name={category.icon} size={16} />
                    {category.name}
                  </span>
                  <span>{money(c.amount)}</span>
                  <i>
                    <b
                      style={{
                        width: `${cap ? Math.min(100, (c.amount / cap) * 100) : top ? (c.amount / top) * 100 : 0}%`,
                      }}
                    />
                  </i>
                  <small>
                    {cap
                      ? c.amount > cap
                        ? `${money(c.amount - cap)} over its ${money(cap)} budget`
                        : `${money(cap - c.amount)} left of ${money(cap)}`
                      : `${c.amount / totals.spending < 0.01 ? 'Under 1' : Math.round((c.amount / totals.spending) * 100)}% of spending`}
                  </small>
                </li>
              )
            })}
          </ul>
        ) : (
          <p className="hint">Nothing spent this month.</p>
        )}
      </section>

      <section>
        <div className="section-head">
          <h2>Last 6 months</h2>
        </div>
        <BarChart
          label="Spending and income by month"
          labels={data.months.map((m) => monthLabel(m.month))}
          ticks={data.months.map((m) => monthLabel(m.month, 'short'))}
          series={[
            { name: 'Spent', tone: 'ink', values: data.months.map((m) => m.spending) },
            { name: 'Income', tone: 'soft', values: data.months.map((m) => m.income) },
          ]}
          format={money}
          axis={(v) => formatCompact(v, display)}
          rest={
            <span>
              {change === null
                ? 'No spending the month before to compare'
                : `${Math.abs(Math.round(change))}% ${change >= 0 ? 'more' : 'less'} spent than in ${monthLabel(addMonths(month, -1))}`}
            </span>
          }
        />
      </section>
    </>
  )
}

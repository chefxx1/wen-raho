import { useApp } from '@/app/AppContext'
import { removeHolding } from '@/domain/actions'
import { dayLabel } from '@/domain/dates'
import { GRAMS_PER_OZT } from '@/domain/metals'
import { convertMinor, formatMoney } from '@/domain/money'
import { quoteId, viewHolding } from '@/domain/portfolio'
import { formatPrice, quantityText } from '@/features/investments/format'
import { StatusLabel, signedPercent, toneOf } from '@/features/investments/StatusLabel'
import { Sheet, useCloseSheet } from '@/ui/Sheet'

export function HoldingDetail({ id, onClosed }: { id: string; onClosed: () => void }) {
  const { state, display, priceErrors } = useApp()
  const holding = state.holdings.find((h) => h.id === id)
  if (!holding)
    return (
      <Sheet title="Investment" closeLabel="Close" onClosed={onClosed}>
        <p className="hint">This investment was deleted.</p>
      </Sheet>
    )
  const v = viewHolding(holding, state)
  const show = (cents: number) => formatMoney(convertMinor(cents, 'USD', display, state.settings.rate), display)
  const key = quoteId(holding)
  const problem = !holding.manual && key ? priceErrors[key] : undefined
  const line = (label: string, value: string, tone?: string) => (
    <div className="row">
      <span className="row-label">{label}</span>
      <span className="row-value" data-tone={tone}>
        {value}
      </span>
    </div>
  )
  return (
    <Sheet title={holding.name} closeLabel="Done" onClosed={onClosed}>
      <p className="detail-value">{v.valueCents === null ? 'No price yet' : show(v.valueCents)}</p>
      <p className="detail-sub">
        {v.gainCents !== null && (
          <span data-tone={toneOf(v.gainCents)}>
            {formatMoney(convertMinor(v.gainCents, 'USD', display, state.settings.rate), display, { sign: true })}
            {v.costCents ? ` (${signedPercent((v.gainCents / v.costCents) * 100)})` : ''}
          </span>
        )}
      </p>
      {problem && (
        <p className="hint" role="status">
          {problem}
          {v.price !== null && ' Showing the last price received.'}
        </p>
      )}
      <div className="group">
        {line('You hold', quantityText(v))}
        {v.price !== null && line(holding.metal ? 'Spot per troy oz' : 'Price', formatPrice(v.price))}
        {holding.metal &&
          v.price !== null &&
          line('Per gram at this purity', formatPrice((v.price * holding.metal.purity) / GRAMS_PER_OZT))}
        <div className="row">
          <span className="row-label">Price status</span>
          <span className="row-value">
            <StatusLabel view={v} withTime />
          </span>
        </div>
        {line('Invested', v.costCents === null ? 'Unknown' : show(v.costCents))}
        {line('Bought', `${dayLabel(holding.date)}${v.buy ? ', from cash' : ''}`)}
      </div>
      {holding.metal && (
        <p className="hint">Metal value only. Shops add making charges when selling and deduct a margin when buying.</p>
      )}
      <Actions
        id={id}
        name={holding.name}
        linked={state.transactions.some((t) => t.type === 'invest' && t.holdingId === id)}
        canSell={v.quantity > 0}
      />
    </Sheet>
  )
}

function Actions({ id, name, linked, canSell }: { id: string; name: string; linked: boolean; canSell: boolean }) {
  const { open, updateWithUndo } = useApp()
  const close = useCloseSheet()
  const remove = () =>
    open({
      name: 'confirm',
      title: `Delete ${name}?`,
      message: linked
        ? 'This also deletes its purchase and sale entries and puts your cash back as it was before them. If you sold it, record a sale instead.'
        : 'It is removed from your portfolio. Your cash is not changed.',
      action: 'Delete investment',
      onConfirm: () => {
        updateWithUndo('Investment deleted', (s) => removeHolding(s, id))
        close()
      },
    })
  return (
    <div className="group">
      <button
        type="button"
        className="row"
        onClick={() => {
          open({ name: 'holding', id })
          close()
        }}
      >
        <span className="row-label">Edit or update price</span>
      </button>
      {canSell && (
        <button
          type="button"
          className="row"
          onClick={() => {
            open({ name: 'sell', id })
            close()
          }}
        >
          <span className="row-label">Record a sale</span>
        </button>
      )}
      <button type="button" className="row" data-tone="red" onClick={remove}>
        <span className="row-label">Delete</span>
      </button>
    </div>
  )
}

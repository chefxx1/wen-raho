import { timeLabel } from '@/domain/dates'
import type { HoldingView, PriceStatus } from '@/domain/portfolio'

const NAMES: Record<PriceStatus, string> = {
  live: 'Live',
  delayed: 'Delayed',
  stale: 'Stale',
  manual: 'Manual',
  none: 'No price',
}

export function StatusLabel({ view, withTime }: { view: Pick<HoldingView, 'status' | 'priceAt'>; withTime?: boolean }) {
  return (
    <span className="status" data-status={view.status}>
      {NAMES[view.status]}
      {withTime && view.priceAt !== null && `, ${timeLabel(view.priceAt)}`}
    </span>
  )
}

export const signedPercent = (n: number) =>
  `${n > 0 ? '+' : n < 0 ? '\u2212' : ''}${Math.abs(n).toLocaleString('en-US', { maximumFractionDigits: 1 })}%`
export const toneOf = (n: number | null) => (n === null || Math.round(n) === 0 ? undefined : n > 0 ? 'green' : 'red')

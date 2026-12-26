import { dayLabel } from '@/domain/dates'
import { isMetal, purityLabel } from '@/domain/metals'
import type { HoldingView } from '@/domain/portfolio'

export const formatPrice = (usd: number) =>
  `$${usd.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: usd < 1 ? 8 : 2 })}`

export function quantityText(v: HoldingView): string {
  const n = v.quantity.toLocaleString('en-US', { maximumFractionDigits: v.holding.metal ? 3 : 8 })
  if (v.holding.metal && isMetal(v.holding.kind))
    return `${n} g, ${purityLabel(v.holding.kind, v.holding.metal.purity)}`
  if (v.holding.kind === 'realestate') return dayLabel(v.holding.date)
  return v.holding.symbol ? `${n} ${v.holding.symbol}` : `${n} ${v.quantity === 1 ? 'unit' : 'units'}`
}

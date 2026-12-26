import type { CSSProperties } from 'react'
import { otherCurrency, signedNumber } from '@/domain/money'
import type { Currency } from '@/domain/types'
import { Icon } from '@/ui/Icon'

/** A headline amount that shrinks to fit. Tapping it switches the currency. */
export function BigAmount({
  label,
  minor,
  currency,
  onSwitch,
}: {
  label: string
  minor: number
  currency: Currency
  onSwitch: (currency: Currency) => void
}) {
  const digits = signedNumber(minor, currency)
  const other = otherCurrency(currency)
  return (
    <button
      type="button"
      className="total"
      style={{ '--len': digits.length } as CSSProperties}
      aria-label={`${label} ${digits} ${currency}. Show in ${other}`}
      onClick={() => onSwitch(other)}
    >
      <span key={currency}>{digits}</span>
      <small data-money={currency === 'USD' ? 'usd' : 'lbp'}>
        {currency}
        <Icon name="swap" size={13} />
      </small>
    </button>
  )
}

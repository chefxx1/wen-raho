import { type CSSProperties, useState } from 'react'
import { otherCurrency, signedNumber } from '@/domain/money'
import type { Currency } from '@/domain/types'
import { Icon } from '@/ui/Icon'

interface Shown {
  digits: string
  minor: number
  currency: Currency
  /** Counts the changes, so a digit that changes twice moves twice. */
  change: number
  moves?: 'up' | 'down'
  /** What stood in the places that changed, counted from the right because that is how amounts line up. */
  before: ReadonlyMap<number, string>
}

const digitAt = (text: string, place: number) => text[text.length - 1 - place]

function next(shown: Shown, digits: string, minor: number, currency: Currency): Shown {
  const before = new Map<number, string>()
  for (let place = 0; place < digits.length; place++)
    if (digitAt(digits, place) !== digitAt(shown.digits, place)) before.set(place, digitAt(shown.digits, place) ?? '')
  return {
    digits,
    minor,
    currency,
    change: shown.change + 1,
    moves: currency === shown.currency ? (minor > shown.minor ? 'up' : 'down') : undefined,
    before,
  }
}

/** A headline amount that shrinks to fit. Tapping it switches the currency. Digits that change roll into place. */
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
  const [shown, setShown] = useState<Shown>({ digits, minor, currency, change: 0, before: new Map() })
  const now = digits === shown.digits && currency === shown.currency ? shown : next(shown, digits, minor, currency)
  if (now !== shown) setShown(now)

  return (
    <button
      type="button"
      className="total"
      style={{ '--len': digits.length } as CSSProperties}
      aria-label={`${label} ${digits} ${currency}. Show in ${other}`}
      onClick={() => onSwitch(other)}
    >
      <span
        key={currency}
        data-moves={now.moves}
        onAnimationEnd={(e) => e.pseudoElement === '' && setShown({ ...now, moves: undefined })}
      >
        {Array.from(digits, (digit, i) => {
          const place = digits.length - 1 - i
          const before = now.moves && now.before.get(place)
          if (before === undefined) return <i key={place}>{digit}</i>
          return (
            <i key={`${place}-${now.change}`} data-before={before}>
              <b>{digit}</b>
            </i>
          )
        })}
      </span>
      <small data-money={currency === 'USD' ? 'usd' : 'lbp'}>
        {currency}
        <Icon name="swap" size={13} />
      </small>
    </button>
  )
}

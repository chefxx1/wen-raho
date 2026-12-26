import { type ChangeEvent, type CSSProperties, type ReactNode, useEffect, useId, useLayoutEffect, useRef } from 'react'
import { cleanNumber, groupDigits, latinDigits } from '@/domain/money'
import type { Currency } from '@/domain/types'

interface NumberInputProps {
  value: string
  onChange: (value: string) => void
  decimals: number
  label: string
  id?: string
  placeholder?: string
  autoFocus?: boolean
  className?: string
}

/** Text field that groups thousands while typing and keeps the caret in place. */
export function NumberInput({
  value,
  onChange,
  decimals,
  label,
  id,
  placeholder = '0',
  autoFocus,
  className,
}: NumberInputProps) {
  const input = useRef<HTMLInputElement>(null)
  const caret = useRef<number | null>(null)
  const commaDecimal = useRef(false)

  const change = (e: ChangeEvent<HTMLInputElement>) => {
    let text = latinDigits(e.target.value)
    let end = e.target.selectionEnd ?? text.length
    // Some keyboards only offer a comma for decimals, so a typed comma starts the decimals.
    // A third digit after it means it was a thousands separator: "1,200" is not 1.20.
    const { data: typed, inputType = '' } = e.nativeEvent as InputEvent
    if (decimals > 0 && (typed === ',' || typed === '\u066B') && end > 0) {
      text = `${text.slice(0, end - 1)}.${text.slice(end)}`
      commaDecimal.current = true
    } else if (!text.includes('.')) commaDecimal.current = false
    else if (commaDecimal.current && decimals === 2 && /^[\d,]+\.\d{3}$/.test(text)) {
      text = text.replace('.', '')
      commaDecimal.current = false
    }
    const keyed = typed?.length === 1 || inputType.startsWith('delete')
    const clean = cleanNumber(keyed ? text.replace(/,/g, '') : text, decimals)
    const next = groupDigits(clean.startsWith('.') ? `0${clean}` : clean)
    const digitsAfter = text.slice(end).replace(/[^\d.]/g, '').length
    end = next.length
    for (let seen = 0; end > 0 && seen < digitsAfter; end--) if (/[\d.]/.test(next[end - 1])) seen++
    caret.current = end
    onChange(next)
  }
  // biome-ignore lint/correctness/useExhaustiveDependencies: the caret moves whenever the text changes
  useLayoutEffect(() => {
    if (caret.current !== null && document.activeElement === input.current)
      input.current?.setSelectionRange(caret.current, caret.current)
    caret.current = null
  }, [value])

  return (
    <input
      ref={input}
      id={id}
      className={className}
      value={value}
      onChange={change}
      inputMode={decimals > 0 ? 'decimal' : 'numeric'}
      autoComplete="off"
      placeholder={placeholder}
      aria-label={label}
      maxLength={24}
      data-autofocus={autoFocus || undefined}
    />
  )
}

interface AmountProps {
  currency: Currency
  label: string
  value: string
  onChange: (value: string) => void
  autoFocus?: boolean
  /** Adds a plus/minus switch. */
  negative?: boolean
  onNegative?: (negative: boolean) => void
}

export function AmountField({ currency, label, value, onChange, autoFocus, negative, onNegative }: AmountProps) {
  return (
    <div className="amount">
      <span className="amount-label">{label}</span>
      {onNegative && (
        <button
          type="button"
          className="chip"
          onClick={() => onNegative(!negative)}
          aria-label={`${label}: ${negative ? 'removing' : 'adding'}`}
        >
          {negative ? 'Remove' : 'Add'}
        </button>
      )}
      <NumberInput
        value={value}
        onChange={onChange}
        decimals={currency === 'USD' ? 2 : 0}
        label={`${label}, ${currency}`}
        autoFocus={autoFocus}
        className="amount-input"
      />
      <span className="amount-currency" data-money={currency === 'USD' ? 'usd' : 'lbp'}>
        {currency}
      </span>
      {currency === 'LBP' && (
        <button
          type="button"
          className="chip"
          disabled={!value || value.length > 18}
          onClick={() => onChange(groupDigits(`${cleanNumber(value, 0)}000`))}
          aria-label={`${label}: add three zeros`}
        >
          000
        </button>
      )}
    </div>
  )
}

export function Row({ label, children, hint }: { label: string; children: ReactNode; hint?: ReactNode }) {
  return (
    // biome-ignore lint/a11y/noLabelWithoutControl: the control is passed in as children
    <label className="row">
      <span className="row-label">
        {label}
        {hint && <small>{hint}</small>}
      </span>
      <span className="row-value">{children}</span>
    </label>
  )
}

export function ButtonRow({
  label,
  value,
  onClick,
  tone,
}: {
  label: string
  value?: ReactNode
  onClick: () => void
  tone?: 'red'
}) {
  return (
    <button type="button" className="row" onClick={onClick} data-tone={tone}>
      <span className="row-label">{label}</span>
      {value !== undefined && <span className="row-value dim">{value}</span>}
    </button>
  )
}

export function Segmented<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string
  value: T
  options: { value: T; label: string }[]
  onChange: (value: T) => void
}) {
  const name = useId()
  const thumb = { '--count': options.length, '--on': options.findIndex((o) => o.value === value) } as CSSProperties
  return (
    <div className="segmented" role="radiogroup" aria-label={label} style={thumb}>
      {options.map((o) => (
        <label key={o.value} data-on={o.value === value || undefined}>
          <input type="radio" name={name} checked={o.value === value} onChange={() => onChange(o.value)} />
          {o.label}
        </label>
      ))}
    </div>
  )
}

export function Switch({
  label,
  checked,
  onChange,
  hint,
}: {
  label: string
  checked: boolean
  onChange: (on: boolean) => void
  hint?: ReactNode
}) {
  return (
    <label className="row">
      <span className="row-label">
        {label}
        {hint && <small>{hint}</small>}
      </span>
      <input
        type="checkbox"
        role="switch"
        aria-checked={checked}
        className="switch"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
      />
    </label>
  )
}

export function Chips<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string
  value: T | null
  options: { value: T; label: string }[]
  onChange: (value: T) => void
}) {
  return (
    <fieldset className="chips" aria-label={label}>
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          className="chip"
          aria-pressed={o.value === value}
          onClick={() => onChange(o.value)}
        >
          {o.label}
        </button>
      ))}
    </fieldset>
  )
}

/** What is wrong with a form. It comes into view, because the button that was pressed may be far from it. */
export function ErrorText({ children }: { children: ReactNode }) {
  const text = useRef<HTMLParagraphElement>(null)
  // biome-ignore lint/correctness/useExhaustiveDependencies: a new message has to be seen as well
  useEffect(() => {
    text.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' })
  }, [children])
  if (!children) return null
  return (
    <p ref={text} className="error" role="alert">
      {children}
    </p>
  )
}

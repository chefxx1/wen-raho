import type { Cash, Currency } from '@/domain/types'

export const MINUS = '\u2212'

const MAX_MAJOR: Record<Currency, number> = { USD: 1e10, LBP: 1e14 }

export const cash = (usd = 0, lbp = 0): Cash => ({ usd, lbp })
export const addCash = (a: Cash, b: Cash): Cash => cash(a.usd + b.usd, a.lbp + b.lbp)
export const subCash = (a: Cash, b: Cash): Cash => cash(a.usd - b.usd, a.lbp - b.lbp)
export const isZero = (c: Cash) => c.usd === 0 && c.lbp === 0
export const otherCurrency = (c: Currency): Currency => (c === 'USD' ? 'LBP' : 'USD')
export const only = (currency: Currency, minor: number): Cash => (currency === 'USD' ? cash(minor, 0) : cash(0, minor))

/**
 * Value of a mixed amount in one currency, in minor units (cents or pounds).
 * The result is not rounded, so totals are rounded once, at display time.
 */
export function valueIn(c: Cash, currency: Currency, rate: number): number {
  return currency === 'USD' ? c.usd + (c.lbp * 100) / rate : (c.usd * rate) / 100 + c.lbp
}

export function convertMinor(minor: number, from: Currency, to: Currency, rate: number): number {
  return from === to ? minor : valueIn(only(from, minor), to, rate)
}

const usdFormat = new Intl.NumberFormat('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
const intFormat = new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 })

/** Digits only, no sign and no currency. */
export function formatNumber(minor: number, currency: Currency): string {
  const abs = Math.abs(Math.round(minor))
  return currency === 'USD' ? usdFormat.format(abs / 100) : intFormat.format(abs)
}

/** For places where the currency is shown separately. */
export const signedNumber = (minor: number, currency: Currency) =>
  `${Math.round(minor) < 0 ? MINUS : ''}${formatNumber(minor, currency)}`

export function formatMoney(minor: number, currency: Currency, options: { sign?: boolean } = {}): string {
  const rounded = Math.round(minor)
  const sign = rounded < 0 ? MINUS : options.sign && rounded > 0 ? '+' : ''
  const digits = formatNumber(rounded, currency)
  return currency === 'USD' ? `${sign}$${digits}` : `${sign}${digits} LBP`
}

/** A quantity with as many decimals as it needs. */
export const plain = (n: number) => n.toLocaleString('en-US', { maximumFractionDigits: 8 })

/** Both parts of a mixed amount, e.g. "$20.00 + 100,000 LBP". */
export function formatCash(c: Cash): string {
  const parts: string[] = []
  if (c.usd) parts.push(formatMoney(c.usd, 'USD'))
  if (c.lbp) parts.push(formatMoney(c.lbp, 'LBP'))
  return parts.join(' + ') || formatMoney(0, 'USD')
}

/** Short form for chart axes: 1.2K, 34M. */
export function formatCompact(minor: number, currency: Currency): string {
  const major = currency === 'USD' ? minor / 100 : minor
  const text = new Intl.NumberFormat('en-US', { notation: 'compact', maximumFractionDigits: 1 }).format(major)
  return currency === 'USD' ? `$${text}` : text
}

/** Arabic-Indic and Persian digits become Latin digits. */
export function latinDigits(text: string): string {
  return text
    .replace(/[\u0660-\u0669]/g, (d) => String(d.charCodeAt(0) - 0x0660))
    .replace(/[\u06F0-\u06F9]/g, (d) => String(d.charCodeAt(0) - 0x06f0))
    .replace(/\u066B/g, '.')
    .replace(/\u066C/g, ',')
}

/**
 * Cleans typed text into "1234.5". A lone comma followed by one or two digits
 * is read as a decimal comma, because some keyboards offer no dot.
 */
export function cleanNumber(text: string, decimals: number): string {
  let t = latinDigits(text).replace(/[^\d.,]/g, '')
  if (decimals > 0 && !t.includes('.') && /^\d+,\d{1,2}$/.test(t)) t = t.replace(',', '.')
  t = t.replace(/,/g, '')
  const dot = t.indexOf('.')
  if (dot >= 0) {
    const whole = t.slice(0, dot)
    t =
      decimals > 0
        ? `${whole}.${t
            .slice(dot + 1)
            .replace(/\./g, '')
            .slice(0, decimals)}`
        : whole
  }
  return t.replace(/^0+(?=\d)/, '')
}

/** Adds thousands separators to a cleaned number, keeping a trailing dot while typing. */
export function groupDigits(clean: string): string {
  if (!clean) return ''
  const [whole, fraction] = clean.split('.')
  const grouped = (whole || '0').replace(/\B(?=(\d{3})+(?!\d))/g, ',')
  return fraction === undefined ? grouped : `${grouped}.${fraction}`
}

/** Reads a field into minor units. An empty field is 0, unreadable or oversized text is null. */
export function parseAmount(text: string, currency: Currency): number | null {
  if (!text.trim()) return 0
  if (/[-\u2212]/.test(text)) return null
  const clean = cleanNumber(text, currency === 'USD' ? 2 : 0)
  if (!clean || clean === '.') return null
  const value = Number(clean)
  if (!Number.isFinite(value) || value > MAX_MAJOR[currency]) return null
  return Math.round(currency === 'USD' ? value * 100 : value)
}

export function parseNumber(text: string, decimals = 8): number | null {
  const clean = cleanNumber(text, decimals)
  if (!clean || clean === '.') return null
  const value = Number(clean)
  return Number.isFinite(value) ? value : null
}

/** Minor units back to editable text. Zero becomes empty. */
export function toInput(minor: number, currency: Currency): string {
  if (!minor) return ''
  if (currency === 'LBP') return groupDigits(String(Math.round(minor)))
  const whole = Math.round(minor)
  return groupDigits(whole % 100 === 0 ? String(whole / 100) : (whole / 100).toFixed(2))
}

export const isValidRate = (rate: number | null): rate is number =>
  rate !== null && Number.isFinite(rate) && rate >= 1 && rate <= 100_000_000

const pad = (n: number) => String(n).padStart(2, '0')

export const toDay = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
export const today = () => toDay(new Date())

export function fromDay(day: string): Date {
  const [y, m, d] = day.split('-').map(Number)
  return new Date(y, m - 1, d)
}

export function isDay(value: unknown): value is string {
  return typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value) && toDay(fromDay(value)) === value
}

export function addDays(day: string, count: number): string {
  const d = fromDay(day)
  d.setDate(d.getDate() + count)
  return toDay(d)
}

export const monthOf = (day: string) => day.slice(0, 7)
export const currentMonth = () => monthOf(today())

export function addMonths(month: string, count: number): string {
  const [y, m] = month.split('-').map(Number)
  return monthOf(toDay(new Date(y, m - 1 + count, 1)))
}

export function daysInMonth(month: string): number {
  const [y, m] = month.split('-').map(Number)
  return new Date(y, m, 0).getDate()
}

export function dayLabel(day: string, now = today()): string {
  if (day === now) return 'Today'
  if (day === addDays(now, -1)) return 'Yesterday'
  const sameYear = day.slice(0, 4) === now.slice(0, 4)
  return fromDay(day).toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    ...(sameYear ? {} : { year: 'numeric' }),
  })
}

export function monthLabel(month: string, style: 'long' | 'short' = 'long'): string {
  const d = fromDay(`${month}-01`)
  return d.toLocaleDateString('en-US', style === 'long' ? { month: 'long', year: 'numeric' } : { month: 'short' })
}

export function timeLabel(at: number, now = Date.now()): string {
  const d = new Date(at)
  const time = d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })
  const day = dayLabel(toDay(d), toDay(new Date(now)))
  return day === 'Today' ? time : `${day}, ${time}`
}

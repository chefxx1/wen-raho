import { useEffect, useState } from 'react'
import { today } from '@/domain/dates'

/** Today's date, kept right when the app stays open past midnight or the time zone changes. */
export function useToday(): string {
  const [day, setDay] = useState(today)
  useEffect(() => {
    const check = () => setDay(today())
    const timer = setInterval(check, 60_000)
    document.addEventListener('visibilitychange', check)
    return () => {
      clearInterval(timer)
      document.removeEventListener('visibilitychange', check)
    }
  }, [])
  return day
}

import type { ReactNode } from 'react'
import { NotePattern } from '@/ui/NotePattern'

type Money = 'usd' | 'lbp' | 'gold'

/** Shown where a list will be. It says what belongs there and how to begin. */
export function Empty({
  title,
  text,
  notes: [back, front] = ['usd', 'lbp'],
  children,
}: {
  title: string
  text?: string
  notes?: [back: Money, front: Money]
  /** The button that begins. */
  children?: ReactNode
}) {
  return (
    <div className="empty">
      <div className="fan" aria-hidden="true">
        {[back, front].map((money, i) => (
          <span key={i === 0 ? 'back' : 'front'} data-money={money}>
            {money === 'gold' ? <NotePattern /> : <span className="bill" />}
          </span>
        ))}
      </div>
      <h3>{title}</h3>
      {text && <p>{text}</p>}
      {children}
    </div>
  )
}

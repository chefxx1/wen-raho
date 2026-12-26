import { type CSSProperties, useEffect, useRef, useState } from 'react'
import { useApp } from '@/app/AppContext'
import type { SheetRequest } from '@/app/navigation'
import { formatMoney, signedNumber } from '@/domain/money'
import { portfolioOf } from '@/domain/portfolio'
import { walletOf } from '@/domain/transactions'
import { Icon } from '@/ui/Icon'
import { MoneySign } from '@/ui/MoneySign'
import { NotePattern } from '@/ui/NotePattern'

// The middle of a note always shows, because that is where assistive technology taps.
const LOWEST = 62
const HIGHEST = 104

/** How much of a note shows above the one in front: always readable, and more the more of the money it holds. */
const peek = (value: number, total: number) =>
  Math.round(LOWEST + (HIGHEST - LOWEST) * (total > 0 ? Math.min(1, Math.max(0, value) / total) : 0))

const ACTIONS: { sheet: SheetRequest; icon: string; label: string }[] = [
  { sheet: { name: 'expense' }, icon: 'receipt', label: 'Expense' },
  { sheet: { name: 'income' }, icon: 'income', label: 'Income' },
  { sheet: { name: 'exchange' }, icon: 'swap', label: 'Exchange' },
  { sheet: { name: 'budget' }, icon: 'budget', label: 'Budget' },
]

interface Held {
  money: 'usd' | 'lbp' | 'gold'
  name: string
  amount: string
  value: number
  action: string
  onClick: () => void
}

/** The notes come out of the pocket when the app starts, and not each time the screen is shown. */
let started = false

/** `up` is how far the note stands out of the pocket. It rises there from `from`, or is there at once without it. */
function Note({ note, up, from }: { note: Held; up: number; from?: number }) {
  const { money, name, amount, action, onClick } = note
  const [start, setStart] = useState(from)
  const style = {
    transform: `translateY(-${up}px)`,
    '--from': start === undefined ? undefined : `-${start}px`,
    '--len': amount.length,
  } as CSSProperties
  return (
    <button
      type="button"
      className="note"
      data-money={money}
      data-rising={start !== undefined || undefined}
      style={style}
      onClick={onClick}
      onAnimationEnd={() => setStart(undefined)}
    >
      <NotePattern />
      {money !== 'gold' && <MoneySign money={money} />}
      <span>{name}</span>
      <b>{amount}</b>
      <em>{action}</em>
    </button>
  )
}

/** Notes from back to front, each lifted by what shows of it and of every note in front. */
function Notes({ notes }: { notes: Held[] }) {
  const shown = useRef(false)
  const total = notes.reduce((sum, note) => sum + Math.max(0, note.value), 0)
  const peeks = notes.map((note) => peek(note.value, total))
  useEffect(() => {
    shown.current = true
    started = true
  }, [])
  const height = peeks.reduce((sum, p) => sum + p, 0)
  return (
    <div className="notes" style={{ height }}>
      {notes.map((note, i) => {
        const inFront = peeks.slice(i + 1).reduce((sum, p) => sum + p, 0)
        // At the start all notes come from the pocket. One added later comes from behind the note in front of it.
        const from = started ? (shown.current ? inFront : undefined) : 0
        return <Note key={note.money} note={note} up={inFront + peeks[i]} from={from} />
      })}
    </div>
  )
}

/** Cash on hand, drawn as the wallet it is in. When a dollar comes back as liras, one note sinks and the other rises. */
export function Wallet() {
  const { state, update, open, navigate } = useApp()
  const { includeInvestments, rate } = state.settings
  const cash = walletOf(state)
  const portfolio = portfolioOf(state)
  const action = state.openingSet || state.transactions.length > 0 ? 'Adjust' : 'Set'
  const openCash = () => open({ name: 'cash' })

  const notes: Held[] = [
    {
      money: 'usd',
      name: 'Dollars',
      amount: formatMoney(cash.usd, 'USD'),
      value: cash.usd,
      action,
      onClick: openCash,
    },
    {
      money: 'lbp',
      name: 'Liras',
      amount: signedNumber(cash.lbp, 'LBP'),
      value: (cash.lbp * 100) / rate,
      action,
      onClick: openCash,
    },
  ]
  if (includeInvestments)
    notes.unshift({
      money: 'gold',
      name: 'Invested',
      amount: formatMoney(portfolio.valueCents, 'USD'),
      value: portfolio.valueCents,
      action: 'Open',
      onClick: () => navigate('invest'),
    })

  return (
    <section className="wallet" aria-label="Wallet">
      <Notes notes={notes} />
      <div className="pocket">
        <div className="actions">
          {ACTIONS.map(({ sheet, icon, label }) => (
            <button key={sheet.name} type="button" onClick={() => open(sheet)}>
              <Icon name={icon} size={30} />
              {label}
            </button>
          ))}
        </div>
        <label className="include">
          <span>
            Include investments
            {includeInvestments && portfolio.unpriced > 0 && (
              <small>{portfolio.unpriced} without a price, not counted</small>
            )}
          </span>
          <input
            type="checkbox"
            role="switch"
            aria-checked={includeInvestments}
            className="switch small"
            checked={includeInvestments}
            onChange={(e) =>
              update((s) => ({ ...s, settings: { ...s.settings, includeInvestments: e.target.checked } }))
            }
          />
        </label>
      </div>
    </section>
  )
}

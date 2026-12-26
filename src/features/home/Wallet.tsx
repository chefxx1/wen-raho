import type { CSSProperties } from 'react'
import { useApp } from '@/app/AppContext'
import { formatMoney, signedNumber } from '@/domain/money'
import { portfolioOf } from '@/domain/portfolio'
import { walletOf } from '@/domain/transactions'
import { Icon } from '@/ui/Icon'
import { NotePattern } from '@/ui/NotePattern'

/** How far a note sticks out of the pocket: always readable, and further the more of the money it holds. */
const peek = (value: number, total: number) =>
  Math.round(58 + 46 * (total > 0 ? Math.min(1, Math.max(0, value) / total) : 0))

interface NoteProps {
  money: 'usd' | 'lbp' | 'gold'
  name: string
  amount: string
  value: number
  total: number
  action: string
  onClick: () => void
}

function Note({ money, name, amount, value, total, action, onClick }: NoteProps) {
  const style = { '--peek': `${peek(value, total)}px`, '--len': amount.length } as CSSProperties
  return (
    <button type="button" className="note" data-money={money} style={style} onClick={onClick}>
      <NotePattern />
      <span>{name}</span>
      <b>{amount}</b>
      <em>{action}</em>
    </button>
  )
}

/** Cash on hand, drawn as the wallet it is in. When a dollar comes back as liras, one note sinks and the other rises. */
export function Wallet() {
  const { state, update, open, navigate } = useApp()
  const { includeInvestments, rate } = state.settings
  const cash = walletOf(state)
  const portfolio = portfolioOf(state)
  const liras = (cash.lbp * 100) / rate
  const invested = includeInvestments ? portfolio.valueCents : 0
  const total = Math.max(0, cash.usd) + Math.max(0, liras) + invested
  const action = state.openingSet || state.transactions.length > 0 ? 'Adjust' : 'Set'
  const openCash = () => open({ name: 'cash' })

  return (
    <section className="wallet" aria-label="Wallet">
      <div className="notes">
        {includeInvestments && (
          <Note
            money="gold"
            name="Invested"
            amount={formatMoney(portfolio.valueCents, 'USD')}
            value={invested}
            total={total}
            action="Open"
            onClick={() => navigate('invest')}
          />
        )}
        <Note
          money="usd"
          name="Dollars"
          amount={formatMoney(cash.usd, 'USD')}
          value={cash.usd}
          total={total}
          action={action}
          onClick={openCash}
        />
        <Note
          money="lbp"
          name="Liras"
          amount={signedNumber(cash.lbp, 'LBP')}
          value={liras}
          total={total}
          action={action}
          onClick={openCash}
        />
      </div>
      <div className="pocket">
        <div className="actions">
          <button type="button" className="pay" onClick={() => open({ name: 'expense' })}>
            <Icon name="plus" />
            Expense
          </button>
          <button type="button" onClick={() => open({ name: 'income' })}>
            Income
          </button>
          <button type="button" onClick={() => open({ name: 'exchange' })}>
            Exchange
          </button>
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

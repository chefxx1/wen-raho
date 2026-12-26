import type { CSSProperties } from 'react'
import { useApp } from '@/app/AppContext'
import { Header } from '@/app/Header'
import { convertMinor, formatMoney, formatNumber, MINUS, otherCurrency, valueIn } from '@/domain/money'
import { portfolioOf } from '@/domain/portfolio'
import { newestFirst, walletOf } from '@/domain/transactions'
import { NoTransactions } from '@/features/transactions/NoTransactions'
import { TransactionRow } from '@/features/transactions/TransactionRow'
import { Icon } from '@/ui/Icon'

const RECENT = 6

export function HomeScreen() {
  const { state, update, display, setDisplay, open, navigate } = useApp()
  const { rate, includeInvestments } = state.settings
  const wallet = walletOf(state)
  const portfolio = portfolioOf(state)
  const total =
    valueIn(wallet, display, rate) + (includeInvestments ? convertMinor(portfolio.valueCents, 'USD', display, rate) : 0)
  const digits = `${Math.round(total) < 0 ? MINUS : ''}${formatNumber(total, display)}`
  const recent = [...state.transactions].sort(newestFirst).slice(0, RECENT)
  const started = state.openingSet || state.transactions.length > 0

  return (
    <>
      <Header title="Wen Raho?" />
      <section className="balance">
        <button
          type="button"
          className="total"
          onClick={() => setDisplay(otherCurrency(display))}
          aria-label={`Total balance ${digits} ${display}. Show in ${otherCurrency(display)}`}
          style={{ '--len': digits.length } as CSSProperties}
        >
          <span key={display}>{digits}</span>
          <small>{display}</small>
        </button>
        <button
          type="button"
          className="wallets"
          onClick={() => open({ name: 'cash' })}
          aria-label={`Cash: ${formatMoney(wallet.usd, 'USD')} and ${formatMoney(wallet.lbp, 'LBP')}. ${started ? 'Adjust cash' : 'Set available cash'}`}
        >
          <span>{formatMoney(wallet.usd, 'USD')}</span>
          <span>{formatMoney(wallet.lbp, 'LBP')}</span>
          <b>{started ? 'Adjust' : 'Set available cash'}</b>
        </button>
        <label className="include">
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
          <span>
            Include investments
            {portfolio.holdings.length > 0 &&
              ` (${formatMoney(convertMinor(portfolio.valueCents, 'USD', display, rate), display)})`}
          </span>
        </label>
        {includeInvestments && portfolio.unpriced > 0 && (
          <p className="hint">
            {portfolio.unpriced === 1 ? '1 investment has' : `${portfolio.unpriced} investments have`} no price and{' '}
            {portfolio.unpriced === 1 ? 'is' : 'are'} not counted.
          </p>
        )}
      </section>

      <div className="actions">
        <button type="button" className="primary" onClick={() => open({ name: 'expense' })}>
          <Icon name="plus" />
          Expense
        </button>
        <button type="button" className="secondary" onClick={() => open({ name: 'income' })}>
          Income
        </button>
        <button type="button" className="secondary" onClick={() => open({ name: 'exchange' })}>
          Exchange
        </button>
      </div>

      <section>
        <div className="section-head">
          <h2>Transactions</h2>
          {state.transactions.length > RECENT && (
            <button type="button" className="text-button" onClick={() => navigate('history')}>
              See all
            </button>
          )}
        </div>
        {recent.length ? (
          <ul className="plain">
            {recent.map((tx) => (
              <TransactionRow key={tx.id} tx={tx} showDate />
            ))}
          </ul>
        ) : (
          <NoTransactions />
        )}
      </section>
    </>
  )
}

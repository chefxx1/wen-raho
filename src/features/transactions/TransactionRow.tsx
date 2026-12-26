import { useApp } from '@/app/AppContext'
import { editorFor } from '@/app/navigation'
import { removeTransaction } from '@/domain/actions'
import { dayLabel } from '@/domain/dates'
import { formatCash, formatMoney, isZero, otherCurrency, subCash } from '@/domain/money'
import { txIcon, txTitle, txValue, walletEffect } from '@/domain/transactions'
import type { Cash, Currency, Transaction } from '@/domain/types'
import { Icon } from '@/ui/Icon'
import { SwipeRow } from '@/ui/SwipeRow'

/** Which money the transaction moved, for the colour of its icon. */
function moneyOf(tx: Transaction): 'usd' | 'lbp' | 'both' | 'gold' {
  if (tx.type === 'invest') return 'gold'
  if (tx.type === 'exchange') return 'both'
  const { usd, lbp } = tx.type === 'expense' ? tx.paid : walletEffect(tx)
  return usd && lbp ? 'both' : usd ? 'usd' : 'lbp'
}

interface Summary {
  main: string
  detail: string
  tone?: 'green'
}

/** The true value in the chosen currency, with the cash that really changed hands below it. */
function summarise(tx: Transaction, currency: Currency): Summary {
  const inCurrency = (amount: Cash, direction: 1 | -1) =>
    formatMoney(direction * txValue(tx, amount, currency), currency, { sign: true })
  switch (tx.type) {
    case 'expense': {
      const change = isZero(tx.change) ? '' : `, ${formatCash(tx.change)} back`
      return { main: inCurrency(subCash(tx.paid, tx.change), -1), detail: formatCash(tx.paid) + change }
    }
    case 'income':
      return { main: inCurrency(tx.amount, 1), detail: formatCash(tx.amount), tone: 'green' }
    case 'invest':
      return { main: inCurrency(tx.amount, tx.side === 'buy' ? -1 : 1), detail: formatCash(tx.amount) }
    case 'exchange': {
      const fee = isZero(tx.fee) ? '' : `, fee ${formatCash(tx.fee)}`
      return {
        main: formatMoney(tx.received, otherCurrency(tx.from), { sign: true }),
        detail: formatMoney(-tx.given, tx.from) + fee,
      }
    }
    case 'adjustment': {
      const { usd, lbp } = tx.delta
      const parts = [
        usd ? formatMoney(usd, 'USD', { sign: true }) : '',
        lbp ? formatMoney(lbp, 'LBP', { sign: true }) : '',
      ]
      const [main = '', detail = ''] = parts.filter(Boolean)
      return { main, detail }
    }
  }
}

export function TransactionRow({ tx, showDate }: { tx: Transaction; showDate?: boolean }) {
  const { state, display, open, today, updateWithUndo } = useApp()
  const { main, detail, tone } = summarise(tx, display)
  const money = moneyOf(tx)
  const title = txTitle(state, tx)
  const sub = [tx.note && title, showDate && dayLabel(tx.date, today)].filter(Boolean).join(', ')
  const showDetail = detail !== '' && detail !== main.replace(/^[+\u2212]/, '')

  const row = (
    <button type="button" className="tx" onClick={() => open(editorFor(tx))}>
      <span className="tx-icon" data-money={money}>
        <Icon name={txIcon(state, tx)} size={27} split={money === 'both'} />
      </span>
      <span className="tx-text">
        <span dir="auto">{tx.note || title}</span>
        {sub && <small>{sub}</small>}
      </span>
      <span className="tx-amount">
        <span data-tone={tone}>{main}</span>
        {showDetail && <small>{detail}</small>}
      </span>
    </button>
  )
  // A purchase goes with its holding, so it is only deleted there.
  if (tx.type === 'invest' && tx.side === 'buy') return <li>{row}</li>
  return <SwipeRow onDelete={() => updateWithUndo('Deleted', (s) => removeTransaction(s, tx.id))}>{row}</SwipeRow>
}

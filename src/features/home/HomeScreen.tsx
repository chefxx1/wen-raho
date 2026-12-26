import { useApp } from '@/app/AppContext'
import { Header } from '@/app/Header'
import { convertMinor, valueIn } from '@/domain/money'
import { portfolioOf } from '@/domain/portfolio'
import { newestFirst, walletOf } from '@/domain/transactions'
import { Wallet } from '@/features/home/Wallet'
import { TransactionRow } from '@/features/transactions/TransactionRow'
import { BigAmount } from '@/ui/BigAmount'
import { Empty } from '@/ui/Empty'

const RECENT = 6

export function HomeScreen() {
  const { state, display, setDisplay, navigate, open } = useApp()
  const { rate, includeInvestments } = state.settings
  const wallet = walletOf(state)
  const portfolio = portfolioOf(state)
  const total =
    valueIn(wallet, display, rate) + (includeInvestments ? convertMinor(portfolio.valueCents, 'USD', display, rate) : 0)
  const recent = [...state.transactions].sort(newestFirst).slice(0, RECENT)

  return (
    <>
      <Header title="Wen Raho?" arabic="وين راحوا؟" />
      <section className="balance">
        <BigAmount label="Total balance" minor={total} currency={display} onSwitch={setDisplay} />
      </section>
      <Wallet />

      {recent.length > 0 || state.openingSet ? (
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
            <Empty title="Nothing recorded yet" text="Your first expense or income shows up here." />
          )}
        </section>
      ) : (
        <Empty
          title="Start with the cash you have"
          text="Count your dollars and liras once. After that, every payment comes out of your wallet."
        >
          <button type="button" className="primary" onClick={() => open({ name: 'cash', opening: true })}>
            Set my cash
          </button>
        </Empty>
      )}
    </>
  )
}

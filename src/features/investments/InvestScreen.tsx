import { Fragment } from 'react'
import { useApp } from '@/app/AppContext'
import { Header } from '@/app/Header'
import { dayLabel, timeLabel } from '@/domain/dates'
import { convertMinor, formatMoney } from '@/domain/money'
import { KINDS, portfolioOf, quoteId } from '@/domain/portfolio'
import { formatPrice, quantityText } from '@/features/investments/format'
import { StatusLabel, signedPercent, toneOf } from '@/features/investments/StatusLabel'
import { PROVIDERS } from '@/prices'
import { BigAmount } from '@/ui/BigAmount'
import { LineChart } from '@/ui/charts'
import { Empty } from '@/ui/Empty'
import { Icon } from '@/ui/Icon'
import { NotePattern } from '@/ui/NotePattern'

export function InvestScreen() {
  const { state, display, setDisplay, open, refresh, refreshing, priceErrors } = useApp()
  const p = portfolioOf(state)
  const convert = (cents: number) => convertMinor(cents, 'USD', display, state.settings.rate)
  const show = (cents: number, sign = false) => formatMoney(convert(cents), display, { sign })
  const market = p.holdings.filter((v) => !v.holding.manual && quoteId(v.holding))
  const used = market.map((v) => state.quotes[quoteId(v.holding) as string]).filter(Boolean)
  const lastUpdate = used.length ? Math.max(...used.map((q) => q.fetchedAt)) : null
  const failed = [...new Set(market.map((v) => priceErrors[quoteId(v.holding) as string]).filter(Boolean))]
  const sources = [...new Set(market.map((v) => KINDS[v.holding.kind].market))].flatMap((m) => (m ? PROVIDERS[m] : []))

  return (
    <>
      <Header title="Invest">
        <button
          type="button"
          className="icon-button"
          aria-label="Add investment"
          onClick={() => open({ name: 'holding' })}
        >
          <Icon name="plus" size={24} />
        </button>
      </Header>
      {!p.holdings.length ? (
        <Empty
          title="Add what you own"
          text="Gold, silver, stocks, crypto, property and more. Market prices are filled in for you."
          notes={['gold', 'gold']}
        >
          <button type="button" className="primary" onClick={() => open({ name: 'holding' })}>
            Add investment
          </button>
        </Empty>
      ) : (
        <>
          <section className="balance gold-note">
            <NotePattern />
            <BigAmount label="Portfolio value" minor={convert(p.valueCents)} currency={display} onSwitch={setDisplay} />
            {p.gainCents !== null && (
              <p className="gain" data-tone={toneOf(p.gainCents)}>
                {show(p.gainCents, true)}
                {p.gainPercent !== null && ` (${signedPercent(p.gainPercent)})`}
              </p>
            )}
            <p className="hint">
              {p.uncosted === p.holdings.length
                ? 'Add a purchase price to see your return'
                : `${show(p.investedCents)} invested`}
              {p.uncosted > 0 &&
                p.uncosted < p.holdings.length &&
                `. ${p.uncosted} without a purchase price, left out of the return`}
              {p.unpriced > 0 && `. ${p.unpriced} without a price, not counted`}
            </p>
            {market.length > 0 && (
              <button type="button" className="updated" onClick={refresh} disabled={refreshing}>
                <Icon name="refresh" size={14} />
                {refreshing ? 'Updating prices' : lastUpdate ? `Prices updated ${timeLabel(lastUpdate)}` : 'Get prices'}
              </button>
            )}
            {failed.map((message) => (
              <p key={message} className="hint" role="status">
                {message}
              </p>
            ))}
          </section>

          <section>
            <div className="section-head">
              <h2>Holdings</h2>
            </div>
            <ul className="plain">
              {p.holdings.map((v) => (
                <li key={v.holding.id}>
                  <button
                    type="button"
                    className="tx"
                    onClick={() => open({ name: 'holdingDetail', id: v.holding.id })}
                  >
                    <span className="tx-icon" data-money="gold">
                      <Icon name={KINDS[v.holding.kind].icon} size={27} />
                    </span>
                    <span className="tx-text">
                      <span dir="auto">{v.holding.name}</span>
                      <small>{quantityText(v)}</small>
                      <small>
                        {v.price !== null && `${formatPrice(v.price)}${v.holding.metal ? '/oz' : ''} `}
                        <StatusLabel view={v} />
                      </small>
                    </span>
                    <span className="tx-amount">
                      <span>{v.valueCents === null ? 'No price' : show(v.valueCents)}</span>
                      {v.gainCents !== null && v.costCents ? (
                        <small data-tone={toneOf(v.gainCents)}>
                          {signedPercent((v.gainCents / v.costCents) * 100)}
                        </small>
                      ) : null}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </section>

          {p.allocation.length > 0 && (
            <section>
              <div className="section-head">
                <h2>Allocation</h2>
              </div>
              <ul className="meters" data-money="gold">
                {p.allocation.map((a) => (
                  <li key={a.kind}>
                    <span>{KINDS[a.kind].plural}</span>
                    <span>{(a.share * 100).toLocaleString('en-US', { maximumFractionDigits: 1 })}%</span>
                    <i>
                      <b style={{ width: `${a.share * 100}%` }} />
                    </i>
                  </li>
                ))}
              </ul>
            </section>
          )}

          <section>
            <div className="section-head">
              <h2>Performance</h2>
            </div>
            {state.snapshots.length >= 2 ? (
              <LineChart
                label="Portfolio value over time"
                points={state.snapshots.map((s) => ({
                  label: dayLabel(s.date),
                  value: convert(s.valueCents),
                  base: s.costCents === null ? null : convert(s.costCents),
                }))}
                format={(v) => formatMoney(v, display)}
                rest={<span>One point for each day you open the app</span>}
              />
            ) : (
              <p className="hint">
                A chart appears once the app has recorded your portfolio on two different days.
                {p.unpriced > 0 && ' Every investment needs a price first.'}
              </p>
            )}
          </section>
          {sources.length > 0 && (
            <p className="hint sources">
              Prices from{' '}
              {sources.map((source, i) => (
                <Fragment key={source.name}>
                  {i > 0 && ', '}
                  <a href={source.website} target="_blank" rel="noreferrer">
                    {source.name}
                  </a>
                </Fragment>
              ))}
              . For information only.
            </p>
          )}
        </>
      )}
    </>
  )
}

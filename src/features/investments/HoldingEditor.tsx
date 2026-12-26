import { useState } from 'react'
import { useApp } from '@/app/AppContext'
import { putHolding } from '@/domain/actions'
import { newId } from '@/domain/id'
import { grossGrams, isMetal, METALS } from '@/domain/metals'
import { cash, formatMoney, isZero, parseAmount, parseNumber, plain, toInput, valueIn } from '@/domain/money'
import { KINDS, viewHolding } from '@/domain/portfolio'
import { validateTx } from '@/domain/transactions'
import type { Holding, HoldingKind, InvestTx } from '@/domain/types'
import { MetalFields, useMetalFields } from '@/features/investments/MetalFields'
import { SymbolSearch } from '@/features/investments/SymbolSearch'
import {
  CashAfter,
  CashFields,
  cashText,
  DateRow,
  RateRow,
  readCash,
  useDetails,
} from '@/features/transactions/details'
import { ErrorText, NumberInput, Row, Segmented, Switch } from '@/ui/fields'
import { SaveButton } from '@/ui/SaveButton'
import { Sheet } from '@/ui/Sheet'

const MAX_QUANTITY = 1e12

export function HoldingEditor({
  kind,
  existing,
  onClosed,
}: {
  kind: HoldingKind
  existing?: Holding
  onClosed: () => void
}) {
  const { state, update, say, today } = useApp()
  const { name: kindName, market, single } = KINDS[kind]
  const metal = isMetal(kind) ? kind : null
  const searchable = market && !metal ? market : null
  const view = existing && viewHolding(existing, state)
  const purchase = view?.buy ?? undefined

  const details = useDetails(purchase)
  const metalFields = useMetalFields(metal, existing?.metal ?? null)
  const [holdingId] = useState(() => existing?.id ?? newId())
  const [name, setName] = useState(existing?.name ?? '')
  const [symbol, setSymbol] = useState(existing?.symbol ?? '')
  const [coinId, setCoinId] = useState(existing?.coinId ?? '')
  const [quantity, setQuantity] = useState(existing && !metal ? plain(existing.quantity) : market ? '' : '1')
  const [funding, setFunding] = useState<'existing' | 'cash'>(purchase ? 'cash' : 'existing')
  const [paid, setPaid] = useState(() => cashText(purchase?.amount))
  const [cost, setCost] = useState(toInput(existing?.costCents ?? 0, 'USD'))
  const [costMode, setCostMode] = useState<'total' | 'unit'>('total')
  const [date, setDate] = useState(existing?.date ?? today)
  const [useManual, setUseManual] = useState(Boolean(existing?.manual) || !market)
  const [price, setPrice] = useState(existing?.manual ? plain(existing.manual.price) : '')
  const [error, setError] = useState('')

  const { spec } = metalFields
  const units = spec ? grossGrams(spec) : single ? 1 : (parseNumber(quantity) ?? 0)
  const displayName = name.trim() || (metal ? METALS[metal].name : symbol)
  const paidCash = readCash(paid)
  const costCents = parseAmount(cost, 'USD')
  const totalCost = costCents ? Math.round(costMode === 'total' ? costCents : costCents * units) : null
  const manualPrice = useManual ? parseNumber(price) : null
  const draft: InvestTx = {
    ...details.base,
    type: 'invest',
    side: 'buy',
    holdingId,
    holdingName: displayName,
    amount: paidCash ?? cash(),
    quantity: 0,
  }

  const findProblem = (): string | null => {
    const sold = existing && view ? existing.quantity - view.quantity : 0
    if (!displayName) return searchable ? 'Enter a symbol or a name.' : 'Enter a name.'
    if (!(units > 0)) return metal ? 'Enter a weight and a count above zero.' : 'Enter a quantity above zero.'
    if (units > MAX_QUANTITY) return 'That quantity is too large.'
    if (spec && !(spec.purity > 0 && spec.purity <= 1)) return 'Purity must be between 1 and 1000.'
    if (units < sold * (1 - 1e-9)) return 'You already recorded selling more than this.'
    if (useManual && price && !(manualPrice && manualPrice > 0)) return 'Enter a price above zero, or leave it empty.'
    if (funding === 'cash') {
      if (!paidCash) return 'Check the amounts.'
      return isZero(paidCash) ? 'Enter what you paid from your cash.' : (details.problem ?? validateTx(draft))
    }
    if (costCents === null) return 'Check the purchase price.'
    if (totalCost !== null && !Number.isSafeInteger(totalCost)) return 'That purchase price is too large.'
    return date > today && date !== existing?.date ? 'The date cannot be in the future.' : null
  }

  const save = (close: () => void) => {
    const problem = findProblem()
    if (problem) return setError(problem)
    const unchangedPrice = existing?.manual && existing.manual.price === manualPrice
    const holding: Holding = {
      id: holdingId,
      kind,
      name: displayName,
      symbol,
      coinId,
      quantity: units,
      metal: spec,
      date: funding === 'cash' ? details.date : date,
      costCents: funding === 'cash' ? null : totalCost,
      manual: unchangedPrice ? existing.manual : manualPrice ? { price: manualPrice, at: Date.now() } : null,
      createdAt: existing?.createdAt ?? Date.now(),
    }
    update((s) => putHolding(s, holding, funding === 'cash' ? draft : null))
    say(existing ? 'Investment updated' : 'Investment added')
    close()
  }

  const priceLabel = metal ? 'Price per troy ounce, pure' : single ? 'Current value' : 'Price per unit'
  return (
    <Sheet
      title={`${existing ? 'Edit' : 'Add'} ${kind === 'etf' ? 'ETF' : kindName.toLowerCase()}`}
      onClosed={onClosed}
      tall
      footer={<SaveButton onSave={save} label={existing ? 'Save changes' : 'Add to portfolio'} />}
    >
      {searchable && (
        <SymbolSearch
          market={searchable}
          onPick={(match) => {
            setSymbol(match.symbol)
            setName(match.name)
            setCoinId(match.coinId)
          }}
        />
      )}
      {metal && <MetalFields metal={metal} fields={metalFields} />}
      <div className="group">
        {searchable && (
          <Row label="Symbol">
            <input
              type="text"
              autoCapitalize="characters"
              autoCorrect="off"
              spellCheck={false}
              maxLength={15}
              value={symbol}
              placeholder={kind === 'crypto' ? 'BTC' : 'AAPL'}
              onChange={(e) => {
                setSymbol(e.target.value.toUpperCase().replace(/[^A-Z0-9.-]/g, ''))
                setCoinId('')
              }}
            />
          </Row>
        )}
        <Row label="Name">
          <input
            type="text"
            dir="auto"
            maxLength={60}
            autoComplete="off"
            value={name}
            placeholder={metal ? METALS[metal].name : single ? 'Apartment in Hamra' : 'Name'}
            onChange={(e) => setName(e.target.value)}
          />
        </Row>
        {!metal && !single && (
          <Row label="Quantity">
            <NumberInput label="Quantity" decimals={8} value={quantity} onChange={setQuantity} />
          </Row>
        )}
      </div>

      <h3>How did you get it?</h3>
      <Segmented
        label="Funding"
        value={funding}
        options={[
          { value: 'existing', label: 'Already owned' },
          { value: 'cash', label: 'Bought with my cash' },
        ]}
        onChange={setFunding}
      />
      {funding === 'cash' ? (
        <>
          <CashFields label="Paid" value={paid} onChange={setPaid} />
          <div className="group">
            <DateRow details={details} label="Purchase date" />
            <RateRow details={details} />
          </div>
          <p className="after">Total cost {formatMoney(valueIn(draft.amount, 'USD', draft.rate), 'USD')}</p>
          <CashAfter tx={draft} />
        </>
      ) : (
        <>
          <div className="group">
            <Row label="Purchase price">
              <NumberInput
                label="Purchase price in USD"
                decimals={2}
                value={cost}
                onChange={setCost}
                placeholder="Unknown"
              />
              {single ? (
                <span className="unit">USD</span>
              ) : (
                <select
                  aria-label="Purchase price is"
                  value={costMode}
                  onChange={(e) => setCostMode(e.target.value as 'total' | 'unit')}
                >
                  <option value="total">USD total</option>
                  <option value="unit">{metal ? 'USD per gram' : 'USD each'}</option>
                </select>
              )}
            </Row>
            <DateRow details={{ date, setDate }} label="Purchase date" />
          </div>
          <p className="hint">Your cash is not changed.</p>
        </>
      )}

      <h3>Price</h3>
      <div className="group">
        {market && <Switch label="Set the price myself" checked={useManual} onChange={setUseManual} />}
        {useManual && (
          <Row label={priceLabel}>
            <NumberInput
              label={`${priceLabel} in USD`}
              decimals={8}
              value={price}
              onChange={setPrice}
              placeholder="0.00"
            />
            <span className="unit">USD</span>
          </Row>
        )}
      </div>
      {kind === 'crypto' && symbol && !coinId && !useManual && (
        <p className="hint">
          Pick the coin from the search results to get automatic prices, or set the price yourself.
        </p>
      )}
      <ErrorText>{error}</ErrorText>
    </Sheet>
  )
}

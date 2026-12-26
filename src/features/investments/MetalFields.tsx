import { useState } from 'react'
import { BARS, COINS, grossGrams, METALS, PURITIES, purityLabel } from '@/domain/metals'
import { parseNumber, plain } from '@/domain/money'
import type { Metal, MetalSpec } from '@/domain/types'
import { Chips, NumberInput, Row, Segmented } from '@/ui/fields'

const PURITY_STEP = 1e-6
const isListed = (metal: Metal, purity: number) => PURITIES[metal].some((p) => Math.abs(p.value - purity) < PURITY_STEP)

/** The weight and purity part of the investment form. */
export function useMetalFields(metal: Metal | null, saved: MetalSpec | null) {
  const [form, setForm] = useState<MetalSpec['form']>(saved?.form ?? 'weight')
  const [preset, setPreset] = useState(saved?.preset ?? '')
  const [weight, setWeight] = useState(saved ? plain(saved.weight) : '')
  const [unit, setUnit] = useState<MetalSpec['unit']>(saved?.unit ?? 'g')
  const [count, setCount] = useState(saved ? plain(saved.count) : '1')
  const [purity, setPurity] = useState(saved?.purity ?? (metal ? PURITIES[metal][0].value : 1))
  /** Parts per thousand, or null while a listed purity is chosen. */
  const [customPurity, setCustomPurity] = useState(() =>
    saved && metal && !isListed(metal, saved.purity) ? plain(Math.round(saved.purity * 1e6) / 1e3) : null,
  )
  const pieces = !metal || form === 'weight' ? [] : form === 'bar' ? BARS : (COINS[metal] ?? [])

  const spec: MetalSpec | null = metal && {
    form,
    preset: form === 'weight' ? '' : preset,
    unit,
    weight: parseNumber(weight, 6) ?? 0,
    count: form === 'weight' ? 1 : (parseNumber(count, 0) ?? 0),
    purity: customPurity === null ? purity : (parseNumber(customPurity, 3) ?? 0) / 1000,
  }

  return {
    spec,
    pieces,
    form,
    preset,
    weight,
    unit,
    count,
    purity,
    customPurity,
    setCount,
    setCustomPurity,
    changeForm(next: MetalSpec['form']) {
      setForm(next)
      setPreset('')
      if (next === 'bar' && metal) {
        setCustomPurity(null)
        setPurity(PURITIES[metal][0].value)
      }
    },
    choosePiece(id: string) {
      setPreset(id)
      const piece = pieces.find((p) => p.id === id)
      if (!piece || !metal) return
      setWeight(plain(piece.weight))
      setUnit(piece.unit)
      if (!piece.purity) return
      setPurity(piece.purity)
      setCustomPurity(isListed(metal, piece.purity) ? null : plain(piece.purity * 1000))
    },
    changeWeight(next: string, nextUnit: MetalSpec['unit']) {
      setWeight(next)
      setUnit(nextUnit)
      setPreset('')
    },
    choosePurity(choice: string) {
      if (choice === 'custom') return setCustomPurity(plain(Math.round(purity * 1000)))
      setCustomPurity(null)
      setPurity(Number(choice))
    },
  }
}

const round3 = (n: number) => plain(Math.round(n * 1000) / 1000)

export function MetalFields({ metal, fields: f }: { metal: Metal; fields: ReturnType<typeof useMetalFields> }) {
  const fine = f.spec && f.spec.purity > 0 && f.spec.purity <= 1 ? grossGrams(f.spec) : 0
  return (
    <>
      <Segmented<MetalSpec['form']>
        label="Form"
        value={f.form}
        options={[
          { value: 'weight', label: 'By weight' },
          { value: 'bar', label: 'Bars' },
          { value: 'coin', label: 'Coins' },
        ]}
        onChange={f.changeForm}
      />
      {f.pieces.length > 0 && (
        <Chips
          label="Size"
          value={f.preset}
          options={[...f.pieces.map((p) => ({ value: p.id, label: p.label })), { value: '', label: 'Custom' }]}
          onChange={f.choosePiece}
        />
      )}
      <div className="group">
        <Row label={f.form === 'weight' ? 'Weight' : 'Weight each'}>
          <NumberInput label="Weight" decimals={6} value={f.weight} onChange={(v) => f.changeWeight(v, f.unit)} />
          <select
            aria-label="Weight unit"
            value={f.unit}
            onChange={(e) => f.changeWeight(f.weight, e.target.value as MetalSpec['unit'])}
          >
            <option value="g">grams</option>
            <option value="ozt">troy oz</option>
          </select>
        </Row>
        {f.form !== 'weight' && (
          <Row label="How many">
            <NumberInput label="How many" decimals={0} value={f.count} onChange={f.setCount} />
          </Row>
        )}
      </div>
      <h3>Purity</h3>
      <Chips
        label="Purity"
        value={f.customPurity === null ? String(f.purity) : 'custom'}
        options={[
          ...PURITIES[metal].map((p) => ({ value: String(p.value), label: p.label })),
          { value: 'custom', label: 'Custom' },
        ]}
        onChange={f.choosePurity}
      />
      {f.customPurity !== null && (
        <div className="group">
          <Row label="Parts per thousand">
            <NumberInput
              label="Purity in parts per thousand"
              decimals={3}
              value={f.customPurity}
              onChange={f.setCustomPurity}
            />
          </Row>
        </div>
      )}
      {f.spec && fine > 0 && (
        <p className="after">
          {round3(fine * f.spec.purity)} g of pure {METALS[metal].name.toLowerCase()} in {round3(fine)} g at{' '}
          {purityLabel(metal, f.spec.purity)}
        </p>
      )}
    </>
  )
}

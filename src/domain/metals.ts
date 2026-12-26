import type { Metal, MetalSpec } from '@/domain/types'

export const GRAMS_PER_OZT = 31.1034768

export const METALS: Record<Metal, { name: string; code: string }> = {
  gold: { name: 'Gold', code: 'XAU' },
  silver: { name: 'Silver', code: 'XAG' },
  platinum: { name: 'Platinum', code: 'XPT' },
  palladium: { name: 'Palladium', code: 'XPD' },
}

export const isMetal = (kind: string): kind is Metal => kind in METALS

/** Karats are 24ths. Silver, platinum and palladium use parts per thousand. */
export const PURITIES: Record<Metal, { label: string; value: number }[]> = {
  gold: [24, 22, 21, 18, 14].map((k) => ({ label: `${k}K`, value: k / 24 })),
  silver: [999, 958, 925, 900, 800].map((p) => ({ label: String(p), value: p / 1000 })),
  platinum: [999, 950, 900, 850].map((p) => ({ label: String(p), value: p / 1000 })),
  palladium: [999, 950, 500].map((p) => ({ label: String(p), value: p / 1000 })),
}

export function purityLabel(metal: Metal, purity: number): string {
  const known = PURITIES[metal].find((p) => Math.abs(p.value - purity) < 1e-6)
  return known?.label ?? `${Math.round(purity * 10000) / 10} / 1000`
}

export interface Piece {
  id: string
  label: string
  weight: number
  unit: 'g' | 'ozt'
  purity?: number
}

export const BARS: Piece[] = [
  ...[1, 2.5, 5, 10, 20].map((w) => ({ id: `bar-${w}g`, label: `${w} g`, weight: w, unit: 'g' as const })),
  { id: 'bar-1oz', label: '1 oz', weight: 1, unit: 'ozt' },
  ...[50, 100, 250, 500, 1000].map((w) => ({
    id: `bar-${w}g`,
    label: w === 1000 ? '1 kg' : `${w} g`,
    weight: w,
    unit: 'g' as const,
  })),
]

/** Gross weights with alloy, so weight times purity gives the fine content. */
export const COINS: Partial<Record<Metal, Piece[]>> = {
  gold: [
    { id: 'sovereign', label: 'English lira (sovereign)', weight: 7.98805, unit: 'g', purity: 22 / 24 },
    { id: 'half-sovereign', label: 'Half sovereign', weight: 3.99403, unit: 'g', purity: 22 / 24 },
    { id: 'krugerrand', label: 'Krugerrand, 1 oz', weight: 33.9305, unit: 'g', purity: 22 / 24 },
    { id: 'eagle', label: 'American Eagle, 1 oz', weight: 33.9305, unit: 'g', purity: 22 / 24 },
    { id: 'coin-1oz', label: 'Maple Leaf, Britannia, 1 oz', weight: 1, unit: 'ozt', purity: 1 },
  ],
  silver: [{ id: 'coin-1oz', label: '1 oz fine silver coin', weight: 1, unit: 'ozt', purity: 0.999 }],
  platinum: [{ id: 'coin-1oz', label: '1 oz platinum coin', weight: 1, unit: 'ozt', purity: 0.999 }],
  palladium: [{ id: 'coin-1oz', label: '1 oz palladium coin', weight: 1, unit: 'ozt', purity: 0.999 }],
}

export const toGrams = (weight: number, unit: 'g' | 'ozt') => (unit === 'g' ? weight : weight * GRAMS_PER_OZT)
export const grossGrams = (m: MetalSpec) => toGrams(m.weight, m.unit) * m.count

/** Melt value in USD: fine troy ounces times spot. Making charges and dealer spread are not included. */
export const metalValue = (grams: number, purity: number, spotPerOzt: number) =>
  ((grams * purity) / GRAMS_PER_OZT) * spotPerOzt

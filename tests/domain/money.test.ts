import { describe, expect, it } from 'vitest'
import { cash, cleanNumber, formatMoney, groupDigits, parseAmount, toInput, valueIn } from '@/domain/money'

describe('valueIn', () => {
  it('values mixed cash in either currency', () => {
    expect(valueIn(cash(2000, 895_000), 'USD', 89_500)).toBe(3000)
    expect(valueIn(cash(2000, 895_000), 'LBP', 89_500)).toBe(2_685_000)
  })
})

describe('parseAmount', () => {
  it('reads USD into cents and LBP into pounds', () => {
    expect(parseAmount('1,234.56', 'USD')).toBe(123_456)
    expect(parseAmount('447,500', 'LBP')).toBe(447_500)
    expect(parseAmount('', 'USD')).toBe(0)
  })
  it('does not lose cents to floating point', () => {
    for (let c = 0; c < 5000; c++) expect(parseAmount((c / 100).toFixed(2), 'USD')).toBe(c)
  })
  it('reads decimal commas and Arabic digits', () => {
    expect(parseAmount('12,50', 'USD')).toBe(1250)
    expect(parseAmount('12,500', 'USD')).toBe(1_250_000)
    expect(parseAmount('٤٤٧٥٠٠', 'LBP')).toBe(447_500)
    expect(parseAmount('١٢٫٥', 'USD')).toBe(1250)
  })
  it('rejects negatives, text and absurd sizes', () => {
    expect(parseAmount('-5', 'USD')).toBeNull()
    expect(parseAmount('abc', 'USD')).toBeNull()
    expect(parseAmount('9'.repeat(20), 'LBP')).toBeNull()
  })
})

describe('formatting', () => {
  it('rounds USD to cents and LBP to pounds', () => {
    expect(formatMoney(1499.6, 'USD')).toBe('$15.00')
    expect(formatMoney(-1_342_500.4, 'LBP')).toBe('\u22121,342,500 LBP')
    expect(formatMoney(-0.2, 'USD')).toBe('$0.00')
    expect(formatMoney(500, 'USD', { sign: true })).toBe('+$5.00')
  })
  it('groups while typing and round trips', () => {
    expect(groupDigits(cleanNumber('1234567', 0))).toBe('1,234,567')
    expect(groupDigits(cleanNumber('12.', 2))).toBe('12.')
    expect(groupDigits(cleanNumber('0005', 0))).toBe('5')
    expect(toInput(1250, 'USD')).toBe('12.50')
    expect(toInput(2000, 'USD')).toBe('20')
    expect(toInput(447_500, 'LBP')).toBe('447,500')
  })
})

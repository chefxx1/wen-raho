import { describe, expect, it } from 'vitest'
import { csvText, toCsv } from '@/domain/csv'
import { expense, stateWith } from '../helpers'

describe('CSV', () => {
  it('escapes quotes and formulas', () => {
    expect(csvText('a,"b"')).toBe('"a,""b"""')
    expect(csvText('=HYPERLINK("x")')).toBe(`"'=HYPERLINK(""x"")"`)
  })
  it('writes one row per transaction', () => {
    const s = stateWith([expense(20, 0, 0, 447_500, { note: 'Lunch' })])
    const lines = toCsv(s, s.transactions).trim().split('\r\n')
    expect(lines).toHaveLength(2)
    expect(lines[1]).toBe('2026-12-20,expense,Groceries,Lunch,20.00,0,0.00,447500,0.00,0,-20.00,447500,89500,15.00,')
  })
})

import { describe, expect, it } from 'vitest'
import { formatUnits, roundHalfAway } from './units.js'

describe('formatUnits', () => {
  it('writes exact decimals, with leading zeros and a sign', () => {
    expect(formatUnits(15025, 2)).toBe('150.25')
    expect(formatUnits(5, 2)).toBe('0.05')
    expect(formatUnits(-5, 2)).toBe('-0.05')
    expect(formatUnits(0, 2)).toBe('0.00')
    expect(formatUnits(37214, 4)).toBe('3.7214')
  })

  it('refuses a fraction of a unit', () => {
    expect(() => formatUnits(1.5, 2)).toThrow(RangeError)
  })
})

describe('roundHalfAway', () => {
  it('rounds gains and losses the same way', () => {
    expect(roundHalfAway(2.5)).toBe(3)
    expect(roundHalfAway(-2.5)).toBe(-3)
    expect(roundHalfAway(-0.4)).toBe(0)
  })
})

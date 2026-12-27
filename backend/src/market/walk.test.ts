import { describe, expect, it } from 'vitest'
import { seededNoise, seededRandom, walkUntil, type Walk } from './walk.js'

const flat: Walk = {
  seed: 'TEST',
  start: '2026-01-02',
  startUnits: 100_00,
  yearlyGrowth: 0.252, // 0.252 / 252 trading days = 0.1% a day
  dailyVolatility: 0,
}

describe('seeded randomness', () => {
  it('always gives the same number for the same text', () => {
    // Pinned value: if it moves, every mock price in the product moves with it.
    expect(seededRandom('a')).toBe(0.10352621669881046)
    expect(seededRandom('b')).not.toBe(seededRandom('a'))
  })

  it('gives noise with mean 0 and standard deviation 1, within ±3', () => {
    const values = Array.from({ length: 10_000 }, (_, i) => seededNoise(`sample ${i}`))
    const mean = values.reduce((sum, value) => sum + value, 0) / values.length
    const variance = values.reduce((sum, value) => sum + (value - mean) ** 2, 0) / values.length
    expect(Math.abs(mean)).toBeLessThan(0.05)
    expect(Math.abs(Math.sqrt(variance) - 1)).toBeLessThan(0.05)
    expect(Math.max(...values.map(Math.abs))).toBeLessThanOrEqual(3)
  })
})

describe('walkUntil', () => {
  it('grows by the daily rate when there is no volatility, skipping the weekend', () => {
    // 10000 × 1.001 = 10010, then 10010 × 1.001 = 10020.01, rounded to 10020
    expect(walkUntil(flat, '2026-01-06')).toEqual([
      { date: '2026-01-02', units: 10000 },
      { date: '2026-01-05', units: 10010 },
      { date: '2026-01-06', units: 10020 },
    ])
  })

  it('never changes past values when the range grows', () => {
    const walk = { ...flat, dailyVolatility: 0.03 }
    const short = walkUntil(walk, '2026-03-31')
    const long = walkUntil(walk, '2026-12-24')
    expect(long.slice(0, short.length)).toEqual(short)
    expect(long.length).toBeGreaterThan(short.length)
  })

  it('stays at one unit or more under extreme volatility', () => {
    const values = walkUntil({ ...flat, startUnits: 5, dailyVolatility: 0.9 }, '2026-12-24')
    expect(Math.min(...values.map(({ units }) => units))).toBeGreaterThanOrEqual(1)
  })

  it('is empty before the series starts', () => {
    expect(walkUntil(flat, '2025-12-31')).toEqual([])
  })
})

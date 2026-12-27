import { describe, expect, it } from 'vitest'
import type { Transaction } from './holdings'
import { dayMoves, inRange, performance, type MarketDay } from './performance'

const base = { id: 'x', accountId: 'a', currency: 'USD' as const }
const flow = (type: 'DEPOSIT' | 'WITHDRAWAL', date: string, amount: string): Transaction => ({ ...base, type, date, amount })
const trade = (type: 'BUY' | 'SELL', date: string, shares: number, price: string): Transaction => ({
  ...base, type, date, shares, price, symbol: 'ADBE', fees: '0.00',
})
const day = (date: string, price: string, usdIls = '4.0000'): MarketDay => ({ date, usdIls, prices: new Map([['ADBE', price]]) })
const show = (points: ReturnType<typeof performance>) =>
  points.map(({ value, growth }) => [value.toFixed(2), growth.toFixed(4)])

describe('performance', () => {
  const start = [flow('DEPOSIT', '2026-01-05', '1000.00'), trade('BUY', '2026-01-05', 10, '100.00')]

  it('does not count a deposit as a gain', () => {
    const ledger = [...start, flow('DEPOSIT', '2026-01-07', '1100.00')]
    const days = [day('2026-01-05', '100.00'), day('2026-01-06', '110.00'), day('2026-01-07', '110.00'), day('2026-01-08', '132.00')]
    // Day 2: 1,100 / 1,000 = 1.1. Day 3: 2,200 / (1,100 + 1,100) = 1.
    // Day 4: 10 × 132 + 1,100 = 2,420; 2,420 / 2,200 = 1.1; 1.1 × 1.1 = 1.21
    expect(show(performance(ledger, days, 'USD'))).toEqual([
      ['1000.00', '1.0000'], ['1100.00', '1.1000'], ['2200.00', '1.1000'], ['2420.00', '1.2100'],
    ])
  })

  it('keeps the return when everything is sold and withdrawn, also after a new start', () => {
    const ledger = [
      ...start,
      trade('SELL', '2026-01-06', 10, '120.00'), flow('WITHDRAWAL', '2026-01-06', '1200.00'),
      flow('DEPOSIT', '2026-01-08', '500.00'),
    ]
    const days = [day('2026-01-05', '100.00'), day('2026-01-06', '125.00'), day('2026-01-07', '90.00'), day('2026-01-08', '90.00')]
    // Day 2: (0 + 1,200) / 1,000 = 1.2, then no money is at work and nothing changes.
    expect(show(performance(ledger, days, 'USD'))).toEqual([
      ['1000.00', '1.0000'], ['0.00', '1.2000'], ['0.00', '1.2000'], ['500.00', '1.2000'],
    ])
  })

  it('uses the exchange rate of each day', () => {
    const days = [day('2026-01-05', '100.00', '4.0000'), day('2026-01-06', '100.00', '3.8000')]
    // The dollar value stays 1,000: 1,000 × 4 = 4,000, then 1,000 × 3.8 = 3,800; 3,800 / 4,000 = 0.95
    expect(show(performance(start, days, 'ILS'))).toEqual([['4000.00', '1.0000'], ['3800.00', '0.9500']])
  })

  it('counts weekend entries on the next day, and starts with the first entry', () => {
    const ledger = [flow('DEPOSIT', '2026-01-10', '1000.00'), trade('BUY', '2026-01-11', 10, '100.00')]
    const points = performance(ledger, [day('2026-01-09', '90.00'), day('2026-01-12', '105.00')], 'USD')
    expect(points.map(({ date }) => date)).toEqual(['2026-01-12'])
    expect(show(points)).toEqual([['1050.00', '1.0500']]) // 10 × 105 / 1,000
  })
})

describe('inRange', () => {
  it('measures the return from the close before the range', () => {
    const start = [flow('DEPOSIT', '2025-12-30', '1000.00'), trade('BUY', '2025-12-30', 10, '100.00')]
    const days = [day('2025-12-30', '100.00'), day('2025-12-31', '110.00'), day('2026-02-27', '120.00'), day('2026-03-31', '132.00')]
    const points = performance(start, days, 'USD')
    const result = (range: Parameters<typeof inRange>[1]) => {
      const { points: shown, returnPercent } = inRange(points, range)
      return [shown[0]?.date, returnPercent.toFixed(2)]
    }
    expect(result('ALL')).toEqual(['2025-12-30', '32.00']) // 132 / 100
    expect(result('YTD')).toEqual(['2025-12-31', '20.00']) // 132 / 110
    expect(result('1M')).toEqual(['2026-02-27', '10.00']) // from February 28: 132 / 120
    expect(inRange([], '1W').points).toEqual([])
  })
})

describe('dayMoves', () => {
  const quote = { symbol: 'ADBE', price: '110.00', previousClose: '100.00', sessionDate: '2026-01-06' }

  it('counts shares bought or sold today from their own price', () => {
    const profit = (...ledger: Transaction[]) => dayMoves(ledger, [quote]).map((move) => move.profit.toFixed(2))
    const held = trade('BUY', '2026-01-05', 10, '50.00')
    expect(profit(held)).toEqual(['100.00']) // 10 × (110 − 100)
    expect(profit(held, trade('BUY', '2026-01-06', 5, '108.00'))).toEqual(['110.00']) // 100 + 5 × (110 − 108)
    expect(profit(held, trade('SELL', '2026-01-06', 10, '104.00'))).toEqual(['40.00']) // 10 × (104 − 100)
    expect(profit(held, trade('SELL', '2026-01-05', 10, '104.00'))).toEqual([])
  })
})

import { describe, expect, it } from 'vitest'
import { changeInBasisPoints, dailyCloses, lastFinishedSession, quoteAt } from './prices.js'

const at = (instant: string) => new Date(instant)

/** Decimal text to cents, without floating point. */
const cents = (text: string) => Number(text.replace('.', ''))

describe('changeInBasisPoints', () => {
  it('measures the change against the starting value', () => {
    expect(changeInBasisPoints(200_00, 205_00)).toBe(250) // 5 / 200 = 2.50%
    expect(changeInBasisPoints(200_00, 195_00)).toBe(-250)
    expect(changeInBasisPoints(300_00, 301_00)).toBe(33) // 1 / 300 = 0.333%
  })
})

describe('lastFinishedSession', () => {
  it('excludes a session until it closes', () => {
    expect(lastFinishedSession(at('2026-01-06T20:59:00Z'))).toBe('2026-01-05')
    expect(lastFinishedSession(at('2026-01-06T21:00:00Z'))).toBe('2026-01-06')
  })
})

describe('quoteAt', () => {
  it('starts the session at the previous close', () => {
    const quote = quoteAt('AAPL', at('2026-01-06T14:30:00Z'))
    expect(quote.price).toBe(quote.previousClose)
    expect(quote).toMatchObject({ change: '0.00', changePercent: '0.00', isCurrent: true, sessionDate: '2026-01-06' })
  })

  it('refreshes every two minutes', () => {
    const first = quoteAt('AAPL', at('2026-01-06T16:00:00Z'))
    expect(quoteAt('AAPL', at('2026-01-06T16:01:59Z'))).toEqual(first)
    const next = quoteAt('AAPL', at('2026-01-06T16:02:00Z'))
    expect(first.asOf).toBe('2026-01-06T16:00:00.000Z')
    expect(next.asOf).toBe('2026-01-06T16:02:00.000Z')
    expect(next.price).not.toBe(first.price)
  })

  it('ends the session at the close that enters the history', () => {
    const now = at('2026-01-06T21:00:00Z')
    const [previous, last] = dailyCloses('AAPL', '2026-01-05', '2026-01-06', now)
    expect(quoteAt('AAPL', now)).toMatchObject({
      price: last?.close,
      previousClose: previous?.close,
      asOf: '2026-01-06T21:00:00.000Z',
      isCurrent: true,
    })
  })

  it('keeps the last price but stops calling it current on a holiday weekend', () => {
    expect(quoteAt('VOO', at('2026-12-27T15:00:00Z'))).toMatchObject({
      sessionDate: '2026-12-24',
      asOf: '2026-12-24T18:00:00.000Z', // early close, 13:00 in New York
      isCurrent: false,
    })
  })

  it('reports a change equal to price minus previous close', () => {
    const quote = quoteAt('NVDA', at('2026-06-10T17:44:00Z'))
    expect(cents(quote.change)).toBe(cents(quote.price) - cents(quote.previousClose))
  })

  it('refuses an unknown symbol and a time before the first price', () => {
    expect(() => quoteAt('NOPE', at('2026-01-06T16:00:00Z'))).toThrow('Unknown symbol NOPE')
    expect(() => quoteAt('ARM', at('2023-06-01T16:00:00Z'))).toThrow('ARM has no price on 2023-06-01')
  })
})

describe('dailyCloses', () => {
  const now = at('2026-12-27T08:00:00Z')

  it('has one close for every session since 2021', () => {
    // Sessions a year: 252 + 251 + 250 + 252 + 250, then 247 in 2026 up to December 24
    expect(dailyCloses('AAPL', '2021-01-01', '2026-12-31', now)).toHaveLength(1502)
  })

  it('returns only the days asked for', () => {
    const dates = dailyCloses('AAPL', '2026-12-18', '2026-12-22', now).map(({ date }) => date)
    expect(dates).toEqual(['2026-12-18', '2026-12-21', '2026-12-22'])
  })

  it('does not reveal the close of a session in progress', () => {
    const dates = dailyCloses('AAPL', '2026-01-05', '2026-01-09', at('2026-01-06T16:00:00Z')).map(({ date }) => date)
    expect(dates).toEqual(['2026-01-05'])
  })

  it('starts a recent listing on its first day, with under 200 weeks of history', () => {
    const closes = dailyCloses('ARM', '2021-01-01', '2026-12-31', now)
    expect(closes[0]).toEqual({ date: '2023-09-14', close: '60.00' })
    expect(closes.length).toBeLessThan(200 * 5)
  })
})

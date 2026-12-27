import { describe, expect, it } from 'vitest'
import {
  easterSunday,
  isEarlyClose,
  isTradingDay,
  marketHolidays,
  marketStateAt,
  newYorkDate,
  sessionOf,
  tradingDayOnOrBefore,
  tradingDays,
} from './calendar.js'
import { isIsoDate } from './dates.js'

describe('isIsoDate', () => {
  it('accepts real dates and rejects malformed or impossible ones', () => {
    expect(isIsoDate('2024-02-29')).toBe(true)
    expect(isIsoDate('2026-02-29')).toBe(false)
    expect(isIsoDate('2026-13-01')).toBe(false)
    expect(isIsoDate('2026-1-5')).toBe(false)
    expect(isIsoDate('')).toBe(false)
  })
})

describe('market holidays', () => {
  it('matches the published 2026 calendar', () => {
    // July 4, 2026 is a Saturday, so the market closes on Friday, July 3.
    expect([...marketHolidays(2026)].sort()).toEqual([
      '2026-01-01',
      '2026-01-19',
      '2026-02-16',
      '2026-04-03',
      '2026-05-25',
      '2026-06-19',
      '2026-07-03',
      '2026-09-07',
      '2026-11-26',
      '2026-12-25',
    ])
  })

  it('finds Easter Sunday', () => {
    expect(easterSunday(2024)).toBe('2024-03-31')
    expect(easterSunday(2025)).toBe('2025-04-20')
    expect(easterSunday(2026)).toBe('2026-04-05')
  })

  it('moves a Sunday holiday to Monday', () => {
    // January 1, 2023 was a Sunday.
    expect(isTradingDay('2023-01-02')).toBe(false)
  })

  it('does not observe a Saturday New Year on the Friday before', () => {
    // January 1, 2022 was a Saturday.
    expect(isTradingDay('2021-12-31')).toBe(true)
    expect(marketHolidays(2022).has('2021-12-31')).toBe(false)
  })

  it('closes for Juneteenth only from 2022', () => {
    expect(isTradingDay('2021-06-18')).toBe(true)
    expect(isTradingDay('2022-06-20')).toBe(false)
  })

  it('knows the one-off closure of January 9, 2025', () => {
    expect(isTradingDay('2025-01-09')).toBe(false)
  })
})

describe('trading days', () => {
  it('lists a holiday week, both ends included', () => {
    expect(tradingDays('2026-11-23', '2026-11-29')).toEqual(['2026-11-23', '2026-11-24', '2026-11-25', '2026-11-27'])
  })

  it('steps back over a long weekend', () => {
    // Christmas 2026 is a Friday, so Sunday the 27th falls back to Thursday the 24th.
    expect(tradingDayOnOrBefore('2026-12-27')).toBe('2026-12-24')
    expect(tradingDayOnOrBefore('2026-12-24')).toBe('2026-12-24')
  })
})

describe('sessions', () => {
  it('opens at 14:30 UTC in winter and 13:30 UTC in summer', () => {
    expect(sessionOf('2026-01-05').open.toISOString()).toBe('2026-01-05T14:30:00.000Z') // UTC-5
    expect(sessionOf('2026-07-06').open.toISOString()).toBe('2026-07-06T13:30:00.000Z') // UTC-4
    expect(sessionOf('2026-07-06').close.toISOString()).toBe('2026-07-06T20:00:00.000Z')
  })

  it('uses the new offset on the first session after the clocks change', () => {
    expect(sessionOf('2026-03-06').open.toISOString()).toBe('2026-03-06T14:30:00.000Z')
    expect(sessionOf('2026-03-09').open.toISOString()).toBe('2026-03-09T13:30:00.000Z')
  })

  it('closes at 13:00 New York time on early-close days', () => {
    expect(sessionOf('2026-11-27').close.toISOString()).toBe('2026-11-27T18:00:00.000Z')
    expect(isEarlyClose('2026-12-24')).toBe(true)
    expect(isEarlyClose('2025-07-03')).toBe(true)
    expect(isEarlyClose('2026-07-03')).toBe(false) // full holiday in 2026
  })

  it('refuses a day without a session', () => {
    expect(() => sessionOf('2026-12-25')).toThrow('2026-12-25 is not a trading day')
  })
})

describe('marketStateAt', () => {
  const state = (instant: string) => {
    const { isOpen, session } = marketStateAt(new Date(instant))
    return { isOpen, date: session.date }
  }

  it('is open from the opening minute until just before the close', () => {
    expect(state('2026-01-06T14:29:59Z')).toEqual({ isOpen: false, date: '2026-01-05' })
    expect(state('2026-01-06T14:30:00Z')).toEqual({ isOpen: true, date: '2026-01-06' })
    expect(state('2026-01-06T20:59:59Z')).toEqual({ isOpen: true, date: '2026-01-06' })
    expect(state('2026-01-06T21:00:00Z')).toEqual({ isOpen: false, date: '2026-01-06' })
  })

  it('points to the last session on weekends and holidays', () => {
    expect(state('2026-12-27T15:00:00Z')).toEqual({ isOpen: false, date: '2026-12-24' })
  })

  it('uses the date in New York, not in UTC', () => {
    // 02:00 UTC on January 7 is still 21:00 on January 6 in New York.
    expect(newYorkDate(new Date('2026-01-07T02:00:00Z'))).toBe('2026-01-06')
    expect(state('2026-01-07T02:00:00Z')).toEqual({ isOpen: false, date: '2026-01-06' })
  })
})

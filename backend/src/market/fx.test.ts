import { describe, expect, it } from 'vitest'
import { dailyUsdIls } from './fx.js'

const now = new Date('2026-12-27T08:00:00Z')
const dates = (from: string, to: string, at = now) => dailyUsdIls(from, to, at).map(({ date }) => date)

describe('dailyUsdIls', () => {
  it('starts the series at 3.4000 with four decimals', () => {
    expect(dailyUsdIls('2021-01-04', '2021-01-04', now)).toEqual([{ date: '2021-01-04', rate: '3.4000' }])
  })

  it('returns one rate per trading day', () => {
    expect(dates('2026-12-21', '2026-12-24')).toEqual(['2026-12-21', '2026-12-22', '2026-12-23', '2026-12-24'])
  })

  it('starts with the rate in force when the range begins on a weekend', () => {
    // Saturday, December 19 uses the rate of Friday the 18th.
    expect(dates('2026-12-19', '2026-12-21')).toEqual(['2026-12-18', '2026-12-21'])
    expect(dates('2026-12-26', '2026-12-27')).toEqual(['2026-12-24'])
  })

  it('has no rate for a session still in progress', () => {
    expect(dates('2026-01-06', '2026-01-06', new Date('2026-01-06T16:00:00Z'))).toEqual(['2026-01-05'])
  })

  it('is empty before the series starts', () => {
    expect(dates('2020-01-01', '2020-12-31')).toEqual([])
  })
})

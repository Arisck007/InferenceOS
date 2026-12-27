import { addDays, type IsoDate } from './dates.js'
import { lastFinishedSession } from './prices.js'
import { formatUnits } from './units.js'
import { walkUntil, type Walk } from './walk.js'

const RATE_DECIMALS = 4

/** Invented USD/ILS series, in 1/10,000 of a shekel per dollar. */
const USD_ILS: Walk = {
  seed: 'USD/ILS',
  start: '2021-01-04',
  startUnits: 3_4000,
  yearlyGrowth: 0.01,
  dailyVolatility: 0.004,
}

export interface DailyRate {
  date: IsoDate
  /** Shekels per dollar, as a decimal string. */
  rate: string
}

/**
 * Daily USD/ILS rates in a date range, oldest first. Rates exist on US trading
 * days; the first entry can be older than `from`, because the rate in force on
 * a weekend or holiday is the last one before it.
 */
export function dailyUsdIls(from: IsoDate, to: IsoDate, now: Date): DailyRate[] {
  const last = lastFinishedSession(now)
  const rates = walkUntil(USD_ILS, to < last ? to : last)
  const firstAfter = rates.findIndex(({ date }) => date >= addDays(from, 1))
  const start = firstAfter === -1 ? rates.length - 1 : firstAfter - 1
  return rates
    .slice(Math.max(0, start))
    .map(({ date, units }) => ({ date, rate: formatUnits(units, RATE_DECIMALS) }))
}

/** The USD/ILS rate on a trading day, in 1/10,000 of a shekel. */
export function usdIlsUnits(date: IsoDate): number {
  const last = walkUntil(USD_ILS, date).at(-1)
  if (last?.date !== date) throw new RangeError(`No USD/ILS rate on ${date}`)
  return last.units
}

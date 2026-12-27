import { tradingDays } from './calendar.js'
import type { IsoDate } from './dates.js'

/**
 * A repeatable random walk over trading days. Values are whole units (cents
 * for prices, 1/10,000 for rates), so no rounding error builds up over time.
 */
export interface Walk {
  seed: string
  /** The first trading day of the series. */
  start: IsoDate
  startUnits: number
  yearlyGrowth: number
  /** Standard deviation of one day's change, as a fraction. */
  dailyVolatility: number
}

export interface WalkPoint {
  date: IsoDate
  units: number
}

const TRADING_DAYS_PER_YEAR = 252
/** Share of the gap to the long-term trend that closes each day. */
const PULL_TO_TREND = 0.005

/** A number in [0, 1) that depends only on the text (FNV-1a with a final mix). */
export function seededRandom(text: string): number {
  let hash = 0x811c9dc5
  for (let i = 0; i < text.length; i++) {
    hash = Math.imul(hash ^ text.charCodeAt(i), 0x01000193)
  }
  hash = Math.imul(hash ^ (hash >>> 16), 0x85ebca6b)
  hash = Math.imul(hash ^ (hash >>> 13), 0xc2b2ae35)
  return ((hash ^ (hash >>> 16)) >>> 0) / 2 ** 32
}

/** Bell-shaped noise with mean 0 and standard deviation 1, always within ±3. */
export function seededNoise(text: string): number {
  return (seededRandom(`${text}#1`) + seededRandom(`${text}#2`) + seededRandom(`${text}#3`) - 1.5) * 2
}

/**
 * Every value of the series up to a date, oldest first. A day's value depends
 * only on earlier days, so extending the range never changes past values.
 */
export function walkUntil(walk: Walk, to: IsoDate): WalkPoint[] {
  const dailyGrowth = walk.yearlyGrowth / TRADING_DAYS_PER_YEAR
  let trend = walk.startUnits
  let units = walk.startUnits
  return tradingDays(walk.start, to).map((date, index) => {
    if (index > 0) {
      trend *= 1 + dailyGrowth
      const change =
        dailyGrowth +
        PULL_TO_TREND * (trend / units - 1) +
        walk.dailyVolatility * seededNoise(`${walk.seed}:${date}`)
      units = Math.max(1, Math.round(units * (1 + change)))
    }
    return { date, units }
  })
}

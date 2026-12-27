import { addDays, type IsoDate } from './dates.js'
import { marketStateAt, newYorkDate, tradingDayOnOrBefore } from './calendar.js'
import { priceWalk } from './instruments.js'
import { formatUnits, roundHalfAway } from './units.js'
import { seededNoise, walkUntil } from './walk.js'

const REFRESH_MS = 2 * 60_000
const PRICE_DECIMALS = 2

export interface Quote {
  symbol: string
  currency: 'USD'
  /** Decimal strings, so no precision is lost on the way to the browser. */
  price: string
  previousClose: string
  change: string
  changePercent: string
  /** When this price was set, ISO 8601 in UTC. */
  asOf: string
  sessionDate: IsoDate
  /** True only if the price is from today's session in New York. */
  isCurrent: boolean
}

export interface DailyClose {
  date: IsoDate
  close: string
}

/** The last trading day whose closing price is final. */
export function lastFinishedSession(now: Date): IsoDate {
  const { isOpen, session } = marketStateAt(now)
  return isOpen ? tradingDayOnOrBefore(addDays(session.date, -1)) : session.date
}

/** Change from one value to another in hundredths of a percent. */
export function changeInBasisPoints(from: number, to: number): number {
  return roundHalfAway(((to - from) * 10_000) / from)
}

/**
 * The price at a moment. During a session it moves every two minutes from the
 * previous close to the day's close, so the last live price joins the history.
 */
export function quoteAt(symbol: string, now: Date): Quote {
  const walk = priceWalk(symbol)
  const { isOpen, session } = marketStateAt(now)
  const [previous, current] = walkUntil(walk, session.date).slice(-2)
  if (!previous || !current) throw new RangeError(`${symbol} has no price on ${session.date}`)

  let units = current.units
  let asOf = session.close
  if (isOpen) {
    const steps = (session.close.getTime() - session.open.getTime()) / REFRESH_MS
    const step = Math.floor((now.getTime() - session.open.getTime()) / REFRESH_MS)
    const progress = step / steps
    // Zero at the open and the close, largest in the middle of the session.
    const swing = 2 * progress * (1 - progress) * walk.dailyVolatility * previous.units
    const noise = seededNoise(`${symbol}:${session.date}:${step}`)
    const path = previous.units + (current.units - previous.units) * progress
    units = Math.max(1, Math.round(path + swing * noise * 0.5))
    asOf = new Date(session.open.getTime() + step * REFRESH_MS)
  }

  return {
    symbol,
    currency: 'USD',
    price: formatUnits(units, PRICE_DECIMALS),
    previousClose: formatUnits(previous.units, PRICE_DECIMALS),
    change: formatUnits(units - previous.units, PRICE_DECIMALS),
    changePercent: formatUnits(changeInBasisPoints(previous.units, units), 2),
    asOf: asOf.toISOString(),
    sessionDate: session.date,
    isCurrent: session.date === newYorkDate(now),
  }
}

/** The closing price on a trading day, in cents. */
export function closeCents(symbol: string, date: IsoDate): number {
  const last = walkUntil(priceWalk(symbol), date).at(-1)
  if (last?.date !== date) throw new RangeError(`${symbol} has no close on ${date}`)
  return last.units
}

/** Final daily closes in a date range, oldest first. Today's close appears once the session ends. */
export function dailyCloses(symbol: string, from: IsoDate, to: IsoDate, now: Date): DailyClose[] {
  const last = lastFinishedSession(now)
  return walkUntil(priceWalk(symbol), to < last ? to : last)
    .filter(({ date }) => date >= from)
    .map(({ date, units }) => ({ date, close: formatUnits(units, PRICE_DECIMALS) }))
}

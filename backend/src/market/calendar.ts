import { addDays, isoDate, weekday, type IsoDate } from './dates.js'

const SATURDAY = 6
const SUNDAY = 0
const TIME_ZONE = 'America/New_York'

/** One-off closures that no yearly rule predicts. */
const SPECIAL_CLOSURES: ReadonlySet<IsoDate> = new Set([
  '2025-01-09', // National day of mourning for President Carter
])

/** The nth given weekday of a month, e.g. the third Monday of January. */
function nthWeekday(year: number, month: number, day: number, n: number): IsoDate {
  const first = isoDate(year, month, 1)
  return addDays(first, ((day - weekday(first) + 7) % 7) + (n - 1) * 7)
}

function lastMondayOfMay(year: number): IsoDate {
  const last = isoDate(year, 5, 31)
  return addDays(last, -((weekday(last) + 6) % 7))
}

/** Easter Sunday in the Gregorian calendar (Meeus/Jones/Butcher algorithm). */
export function easterSunday(year: number): IsoDate {
  const a = year % 19
  const b = Math.floor(year / 100)
  const c = year % 100
  const d = Math.floor(b / 4)
  const e = b % 4
  const f = Math.floor((b + 8) / 25)
  const g = Math.floor((b - f + 1) / 3)
  const h = (19 * a + b - d - g + 15) % 30
  const i = Math.floor(c / 4)
  const k = c % 4
  const l = (32 + 2 * e + 2 * i - h - k) % 7
  const m = Math.floor((a + 11 * h + 22 * l) / 451)
  const n = h + l - 7 * m + 114
  return isoDate(year, Math.floor(n / 31), (n % 31) + 1)
}

/** Saturday holidays are observed on Friday, Sunday holidays on Monday. */
function observed(date: IsoDate): IsoDate {
  if (weekday(date) === SATURDAY) return addDays(date, -1)
  if (weekday(date) === SUNDAY) return addDays(date, 1)
  return date
}

const holidaysByYear = new Map<number, ReadonlySet<IsoDate>>()

/** Full-day closures of the US stock market in a year. */
export function marketHolidays(year: number): ReadonlySet<IsoDate> {
  const known = holidaysByYear.get(year)
  if (known) return known

  const holidays = new Set<IsoDate>([
    nthWeekday(year, 1, 1, 3), // Martin Luther King Jr. Day
    nthWeekday(year, 2, 1, 3), // Presidents' Day
    addDays(easterSunday(year), -2), // Good Friday
    lastMondayOfMay(year), // Memorial Day
    observed(isoDate(year, 7, 4)), // Independence Day
    nthWeekday(year, 9, 1, 1), // Labor Day
    nthWeekday(year, 11, 4, 4), // Thanksgiving
    observed(isoDate(year, 12, 25)), // Christmas
  ])
  // A Saturday New Year's Day is not observed: the market opens on December 31.
  const newYear = isoDate(year, 1, 1)
  if (weekday(newYear) !== SATURDAY) holidays.add(observed(newYear))
  // The market first closed for Juneteenth in 2022.
  if (year >= 2022) holidays.add(observed(isoDate(year, 6, 19)))

  holidaysByYear.set(year, holidays)
  return holidays
}

export function isTradingDay(date: IsoDate): boolean {
  const day = weekday(date)
  if (day === SATURDAY || day === SUNDAY) return false
  return !SPECIAL_CLOSURES.has(date) && !marketHolidays(Number(date.slice(0, 4))).has(date)
}

/** Trading days that end at 13:00 instead of 16:00 New York time. */
export function isEarlyClose(date: IsoDate): boolean {
  if (!isTradingDay(date)) return false
  const year = Number(date.slice(0, 4))
  return (
    date === addDays(nthWeekday(year, 11, 4, 4), 1) ||
    date === isoDate(year, 7, 3) ||
    date === isoDate(year, 12, 24)
  )
}

/** The given date if the market trades on it, otherwise the last trading day before it. */
export function tradingDayOnOrBefore(date: IsoDate): IsoDate {
  let day = date
  while (!isTradingDay(day)) day = addDays(day, -1)
  return day
}

/** Every trading day from `from` to `to`, both included, oldest first. */
export function tradingDays(from: IsoDate, to: IsoDate): IsoDate[] {
  const days: IsoDate[] = []
  for (let day = from; day <= to; day = addDays(day, 1)) {
    if (isTradingDay(day)) days.push(day)
  }
  return days
}

const newYorkClock = new Intl.DateTimeFormat('en-US', {
  timeZone: TIME_ZONE,
  hourCycle: 'h23',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
})

function newYorkParts(instant: Date): { date: IsoDate; minutes: number } {
  const parts = Object.fromEntries(newYorkClock.formatToParts(instant).map(({ type, value }) => [type, value]))
  return {
    date: `${parts.year}-${parts.month}-${parts.day}`,
    minutes: Number(parts.hour) * 60 + Number(parts.minute),
  }
}

/** The calendar date in New York at an instant. */
export function newYorkDate(instant: Date): IsoDate {
  return newYorkParts(instant).date
}

/**
 * The instant of a New York wall-clock time on a date. The UTC offset is read
 * at noon UTC: clocks change at 02:00 on Sundays, never during a session.
 */
function newYorkTime(date: IsoDate, minutes: number): Date {
  const noonUtc = new Date(`${date}T12:00:00Z`)
  const offset = 12 * 60 - newYorkParts(noonUtc).minutes
  return new Date(Date.parse(`${date}T00:00:00Z`) + (minutes + offset) * 60_000)
}

export interface Session {
  date: IsoDate
  open: Date
  close: Date
}

/** Opening and closing instants of a trading day: 09:30 to 16:00, or 13:00 on early closes. */
export function sessionOf(date: IsoDate): Session {
  if (!isTradingDay(date)) throw new RangeError(`${date} is not a trading day`)
  return {
    date,
    open: newYorkTime(date, 9 * 60 + 30),
    close: newYorkTime(date, (isEarlyClose(date) ? 13 : 16) * 60),
  }
}

export interface MarketState {
  isOpen: boolean
  /** The session in progress, or the last one that finished. */
  session: Session
}

export function marketStateAt(now: Date): MarketState {
  const today = newYorkDate(now)
  if (isTradingDay(today)) {
    const session = sessionOf(today)
    if (now >= session.open) return { isOpen: now < session.close, session }
  }
  return { isOpen: false, session: sessionOf(tradingDayOnOrBefore(addDays(today, -1))) }
}

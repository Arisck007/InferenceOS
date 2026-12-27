/** A calendar date without a time, formatted YYYY-MM-DD. */
export type IsoDate = string

const DAY_MS = 86_400_000

function toUtc(date: IsoDate): Date {
  return new Date(`${date}T00:00:00Z`)
}

export function isIsoDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false
  const parsed = toUtc(value)
  // Rejects dates that do not exist: some engines roll 2026-02-30 over to March.
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value
}

export function isoDate(year: number, month: number, day: number): IsoDate {
  return new Date(Date.UTC(year, month - 1, day)).toISOString().slice(0, 10)
}

export function addDays(date: IsoDate, days: number): IsoDate {
  return new Date(toUtc(date).getTime() + days * DAY_MS).toISOString().slice(0, 10)
}

/** Day of the week: 0 is Sunday, 6 is Saturday. */
export function weekday(date: IsoDate): number {
  return toUtc(date).getUTCDay()
}

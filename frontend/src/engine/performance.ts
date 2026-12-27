import { Decimal } from 'decimal.js'
import { replayAccounts, type Currency, type Ledger, type Transaction } from './holdings'

/** Closing prices in dollars and the USD/ILS rate of one day. */
export interface MarketDay {
  date: string
  usdIls: string
  prices: ReadonlyMap<string, string>
}

export interface PerformancePoint {
  date: string
  /** Cash plus holdings, in the chosen currency. */
  value: Decimal
  /** Time-weighted growth since the first day: 1.05 is a return of 5%. */
  growth: Decimal
}

const sum = (amounts: Decimal[]) => amounts.reduce((total, amount) => total.plus(amount), new Decimal(0))

/**
 * Values the ledger on each day and chains the daily returns. Deposits count
 * from the start of their day and withdrawals leave at its end, so neither
 * changes the return. Amounts in the other currency use that day's rate.
 */
export function performance(
  transactions: readonly Transaction[],
  days: readonly MarketDay[],
  currency: Currency,
): PerformancePoint[] {
  const points: PerformancePoint[] = []
  const lastPrices = new Map<string, string>()
  let ledger: Ledger = replayAccounts([])
  let next = 0
  let value = new Decimal(0)
  let growth = new Decimal(1)

  for (const { date, usdIls, prices } of days) {
    const convert = (amount: Decimal.Value, from: Currency) => {
      if (from === currency) return new Decimal(amount)
      return from === 'USD' ? new Decimal(amount).times(usdIls) : new Decimal(amount).div(usdIls)
    }
    const start = next
    while (next < transactions.length && (transactions[next]?.date ?? '') <= date) next += 1
    const today = transactions.slice(start, next)
    if (today.length > 0) ledger = replayAccounts(transactions.slice(0, next))

    // Until a symbol has a closing price, its last traded price is used.
    for (const entry of today) if (entry.type === 'BUY' || entry.type === 'SELL') lastPrices.set(entry.symbol, entry.price)
    for (const [symbol, price] of prices) lastPrices.set(symbol, price)

    const flow = (type: 'DEPOSIT' | 'WITHDRAWAL') =>
      sum(today.map((entry) => (entry.type === type ? convert(entry.amount, entry.currency) : new Decimal(0))))
    const startValue = value.plus(flow('DEPOSIT'))
    value = sum([
      convert(ledger.cash.USD, 'USD'),
      convert(ledger.cash.ILS, 'ILS'),
      ...ledger.positions.map(({ symbol, shares }) => convert(new Decimal(lastPrices.get(symbol) ?? 0).times(shares), 'USD')),
    ])
    if (startValue.isPositive() && !startValue.isZero()) growth = growth.times(value.plus(flow('WITHDRAWAL')).div(startValue))
    if (next > 0) points.push({ date, value, growth })
  }
  return points
}

export const ranges = ['1W', '1M', 'YTD', 'ALL'] as const
export type Range = (typeof ranges)[number]

function rangeStart(range: Range, last: string): string {
  const date = new Date(`${last}T00:00:00Z`)
  if (range === 'ALL') return ''
  if (range === 'YTD') return `${date.getUTCFullYear() - 1}-12-31`
  if (range === '1W') date.setUTCDate(date.getUTCDate() - 7)
  else {
    const day = date.getUTCDate()
    date.setUTCMonth(date.getUTCMonth() - 1)
    // March 31 minus a month is the end of February, not early March.
    if (date.getUTCDate() !== day) date.setUTCDate(0)
  }
  return date.toISOString().slice(0, 10)
}

/** The points of a range, starting at the close before it, and the return in percent. */
export function inRange(points: readonly PerformancePoint[], range: Range) {
  const last = points.at(-1)
  if (!last) return { points: [], returnPercent: new Decimal(0) }
  const start = rangeStart(range, last.date)
  const base = points.filter(({ date }) => date <= start).length - 1
  const baseGrowth = points[base]?.growth ?? new Decimal(1)
  return {
    points: points.slice(Math.max(0, base)),
    returnPercent: baseGrowth.isZero() ? new Decimal(0) : last.growth.div(baseGrowth).minus(1).times(100),
  }
}

export interface SessionQuote {
  symbol: string
  price: string
  previousClose: string
  sessionDate: string
}

export interface Move {
  symbol: string
  /** Dollars gained or lost since the previous close. */
  profit: Decimal
}

/** What each holding gained since the previous close. Shares traded since then count from their own price. */
export function dayMoves(transactions: readonly Transaction[], quotes: readonly SessionQuote[]): Move[] {
  return quotes.flatMap(({ symbol, price, previousClose, sessionDate }) => {
    let before = 0
    let held = 0
    let traded = new Decimal(0)
    for (const entry of transactions) {
      if ((entry.type !== 'BUY' && entry.type !== 'SELL') || entry.symbol !== symbol) continue
      const shares = entry.type === 'BUY' ? entry.shares : -entry.shares
      held += shares
      if (entry.date < sessionDate) before += shares
      else traded = traded.plus(new Decimal(entry.price).times(shares))
    }
    if (held === 0 && before === 0 && traded.isZero()) return []
    return [{ symbol, profit: new Decimal(price).times(held).minus(new Decimal(previousClose).times(before)).minus(traded) }]
  })
}

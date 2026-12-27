import { describe, expect, it } from 'vitest'
import { isTradingDay } from '../market/calendar.js'
import { dividend, sampleData } from './data.js'
import type { Transaction } from './types.js'

const data = sampleData()
const cents = (text: string) => Number(text.replace('.', ''))

/** Cash changes of a transaction, following the table in CLAUDE.md section 5.2. */
function cashChanges(entry: Transaction): [currency: string, cents: number][] {
  switch (entry.type) {
    case 'BUY':
      return [['USD', -(entry.shares * cents(entry.price) + cents(entry.fees))]]
    case 'SELL':
      return [['USD', entry.shares * cents(entry.price) - cents(entry.fees)]]
    case 'DEPOSIT':
      return [[entry.currency, cents(entry.amount)]]
    case 'WITHDRAWAL':
    case 'FEE':
      return [[entry.currency, -cents(entry.amount)]]
    case 'DIVIDEND':
      return [['USD', cents(entry.grossAmount) - cents(entry.taxWithheld)]]
    case 'FX_CONVERSION':
      return [
        [entry.fromCurrency, -cents(entry.fromAmount)],
        [entry.toCurrency, cents(entry.toAmount)],
      ]
  }
}

describe('dividend', () => {
  it('withholds 25% and rounds the tax to the cent', () => {
    // 25 shares × 0.83 = 20.75; 25% of that is 5.1875, rounded to 5.19
    expect(dividend('x', 'a', '2025-03-13', 'MSFT', 25, 83)).toMatchObject({ grossAmount: '20.75', taxWithheld: '5.19' })
  })
})

describe('sample ledger', () => {
  it('is in date order with unique ids', () => {
    const dates = data.transactions.map(({ date }) => date)
    expect(dates).toEqual([...dates].sort())
    expect(new Set(data.transactions.map(({ id }) => id)).size).toBe(data.transactions.length)
  })

  it('uses every transaction type', () => {
    expect([...new Set(data.transactions.map(({ type }) => type))].sort()).toEqual([
      'BUY',
      'DEPOSIT',
      'DIVIDEND',
      'FEE',
      'FX_CONVERSION',
      'SELL',
      'WITHDRAWAL',
    ])
  })

  it('never spends cash an account does not have, in either currency', () => {
    const cash = new Map<string, number>()
    for (const entry of data.transactions) {
      for (const [currency, change] of cashChanges(entry)) {
        const key = `${entry.accountId} ${currency}`
        const balance = (cash.get(key) ?? 0) + change
        expect(balance, `${key} after ${entry.id}`).toBeGreaterThanOrEqual(0)
        cash.set(key, balance)
      }
    }
    // 120,000 − 110,000 + 40,000 − 40,000 shekels stay unconverted
    expect(cash.get('retirement-ils ILS')).toBe(10_000_00)
  })

  it('never sells, or pays a dividend on, shares that are not held', () => {
    const held = new Map<string, number>()
    for (const entry of data.transactions) {
      if (entry.type !== 'BUY' && entry.type !== 'SELL' && entry.type !== 'DIVIDEND') continue
      const key = `${entry.accountId} ${entry.symbol}`
      const before = held.get(key) ?? 0
      if (entry.type === 'DIVIDEND') {
        expect(before, entry.id).toBeGreaterThan(0)
        continue
      }
      const after = before + (entry.type === 'BUY' ? entry.shares : -entry.shares)
      expect(after, entry.id).toBeGreaterThanOrEqual(0)
      held.set(key, after)
    }
    expect(held.get('long-term-usd GOOGL')).toBe(30) // 40 bought − 10 sold
    expect(held.get('long-term-usd ADBE')).toBe(25) // 15 + 10
  })

  it('trades only on days the market is open', () => {
    const trades = data.transactions.filter(({ type }) => type === 'BUY' || type === 'SELL')
    expect(trades.filter(({ date }) => !isTradingDay(date))).toEqual([])
  })
})

describe('test portfolio', () => {
  it('spends most of $100,000 on 15 holdings and keeps some cash', () => {
    const entries = data.transactions.filter(({ accountId }) => accountId === 'test-usd')
    const buys = entries.flatMap((entry) => (entry.type === 'BUY' ? [entry] : []))
    expect(new Set(buys.map(({ symbol }) => symbol)).size).toBe(15)
    expect(buys.every(({ shares }) => shares > 0)).toBe(true)
    const cash = entries.flatMap(cashChanges).reduce((sum, [, change]) => sum + change, 0)
    // The planned 4,000 less 15 fees of 1.00, plus what whole shares leave unspent
    expect(cash).toBeGreaterThanOrEqual(3_985_00)
    expect(cash).toBeLessThan(8_000_00)
  })
})

describe('sample orders', () => {
  it('books exactly the filled shares, at the limit price or better', () => {
    for (const order of data.orders) {
      const fills = order.transactionIds.map((id) => data.transactions.find((entry) => entry.id === id))
      let shares = 0
      for (const fill of fills) {
        if (fill?.type !== 'BUY') throw new Error(`${order.id} has no matching purchase`)
        expect(fill.symbol).toBe(order.symbol)
        expect(fill.accountId).toBe(order.accountId)
        expect(cents(fill.price)).toBeLessThanOrEqual(cents(order.limitPrice))
        shares += fill.shares
      }
      expect(shares, order.id).toBe(order.filledShares)
    }
  })

  it('has filled shares that agree with each status', () => {
    for (const { id, status, shares, filledShares } of data.orders) {
      if (status === 'FILLED') expect(filledShares, id).toBe(shares)
      else if (status === 'PARTIALLY_FILLED') expect(filledShares > 0 && filledShares < shares, id).toBe(true)
      else expect(filledShares, id).toBe(0)
    }
  })
})

describe('sample buy ladder', () => {
  it('lists rungs from the highest price down, with the target below the hard cap', () => {
    for (const asset of data.scenarioBooks.flatMap(({ assets }) => assets)) {
      const prices = asset.rungs.map(({ limitPrice }) => cents(limitPrice))
      expect(prices).toEqual([...prices].sort((a, b) => b - a))
      expect(Number(asset.targetWeight)).toBeLessThan(Number(asset.hardCap))
    }
  })
})

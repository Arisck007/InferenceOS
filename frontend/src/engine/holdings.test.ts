import { describe, expect, it } from 'vitest'
import { replay, replayAccounts, valuate, withTransaction, type Transaction } from './holdings'

const base = { id: 'x', accountId: 'a', date: '2026-01-05' }
const deposit = (amount: string): Transaction => ({ ...base, type: 'DEPOSIT', amount, currency: 'USD' })
const trade = (type: 'BUY' | 'SELL', shares: number, price: string, symbol = 'ADBE'): Transaction => ({
  ...base, type, symbol, shares, price, fees: '1.00', currency: 'USD',
})

describe('replay', () => {
  it('sells the oldest shares first', () => {
    const { cash, positions } = replay([
      deposit('10000.00'),
      trade('BUY', 10, '100.00'), // costs 1,001
      trade('BUY', 10, '200.00'), // costs 2,001
      trade('SELL', 15, '300.00'), // brings 4,499; uses the first 10 shares and 5 of the second lot
    ])
    expect(cash.USD.toFixed(2)).toBe('11497.00') // 10,000 − 1,001 − 2,001 + 4,499
    expect(positions).toHaveLength(1)
    expect(positions[0]?.shares).toBe(5)
    expect(positions[0]?.cost.toFixed(2)).toBe('1000.50') // 2,001 × 5 / 10
  })

  it('drops a position that is fully sold and refuses to sell more than is held', () => {
    expect(replay([trade('BUY', 5, '10.00'), trade('SELL', 5, '12.00')]).positions).toEqual([])
    expect(() => replay([trade('BUY', 5, '10.00'), trade('SELL', 6, '12.00')])).toThrow('Cannot sell more ADBE')
  })

  it('applies dividends after tax, fees, withdrawals and conversions to the right cash', () => {
    const { cash } = replay([
      { ...base, type: 'DEPOSIT', amount: '3700.00', currency: 'ILS' },
      { ...base, type: 'FX_CONVERSION', fromCurrency: 'ILS', fromAmount: '3000.00', toCurrency: 'USD', toAmount: '800.00' },
      { ...base, type: 'DIVIDEND', symbol: 'MSFT', grossAmount: '41.50', taxWithheld: '10.38', currency: 'USD' },
      { ...base, type: 'FEE', amount: '1.12', currency: 'USD' },
      { ...base, type: 'WITHDRAWAL', amount: '100.00', currency: 'USD' },
    ])
    expect(cash.ILS.toFixed(2)).toBe('700.00')
    expect(cash.USD.toFixed(2)).toBe('730.00') // 800 + 31.12 − 1.12 − 100
  })
})

describe('replayAccounts', () => {
  it('adds up accounts, but never sells shares held in another one', () => {
    const elsewhere = { accountId: 'b' }
    const { cash, positions } = replayAccounts([
      trade('BUY', 10, '100.00'),
      { ...trade('BUY', 5, '200.00'), ...elsewhere },
    ])
    expect(positions).toHaveLength(1)
    expect(positions[0]?.shares).toBe(15)
    expect(positions[0]?.cost.toFixed(2)).toBe('2002.00') // 1,001 + 1,001
    expect(cash.USD.toFixed(2)).toBe('-2002.00')
    expect(() => replayAccounts([trade('BUY', 10, '100.00'), { ...trade('SELL', 1, '100.00'), ...elsewhere }])).toThrow()
  })
})

describe('withTransaction', () => {
  const on = (id: string, date: string): Transaction => ({ ...deposit('1.00'), id, date })
  const ids = (entries: Transaction[]) => entries.map(({ id }) => id)

  it('adds by date, after entries of the same day, and replaces a known one', () => {
    const ledger = [on('1', '2026-01-05'), on('2', '2026-01-07')]
    expect(ids(withTransaction(ledger, on('3', '2026-01-05')))).toEqual(['1', '3', '2'])
    expect(ids(withTransaction(ledger, on('1', '2026-01-09')))).toEqual(['2', '1'])
  })
})

describe('valuate', () => {
  it('works out value, profit and weight for each holding, largest first', () => {
    const ledger = replay([deposit('10000.00'), trade('BUY', 10, '99.90', 'V'), trade('BUY', 20, '199.95')])
    const result = valuate(ledger, new Map([['V', '90.00'], ['ADBE', '220.00']]), '3.7000')
    // Cash 10,000 − 1,000 − 4,000 = 5,000; V 10 × 90 = 900; ADBE 20 × 220 = 4,400
    expect(result.cash.toFixed(2)).toBe('5000.00')
    expect(result.invested.toFixed(2)).toBe('5300.00')
    expect(result.netLiquidity.toFixed(2)).toBe('10300.00')
    expect(result.profit.toFixed(2)).toBe('300.00') // 400 − 100
    expect(result.holdings.map(({ symbol }) => symbol)).toEqual(['ADBE', 'V'])
    const [adbe, visa] = result.holdings
    expect(adbe?.averageCost.toFixed(2)).toBe('200.00') // (3,999 + 1) / 20
    expect(adbe?.profitPercent.toFixed(2)).toBe('10.00') // 400 / 4,000
    expect(adbe?.weight.toFixed(2)).toBe('42.72') // 4,400 / 10,300
    expect(visa?.profit.toFixed(2)).toBe('-100.00') // 900 − 1,000
  })

  it('counts shekel cash in dollars, and refuses to guess a missing price', () => {
    const shekels = replay([{ ...base, type: 'DEPOSIT', amount: '370.00', currency: 'ILS' }])
    expect(valuate(shekels, new Map(), '3.7000').netLiquidity.toFixed(2)).toBe('100.00')
    expect(() => valuate(replay([trade('BUY', 1, '10.00')]), new Map(), '3.7000')).toThrow('No price for ADBE')
  })
})

import { expect, it } from 'vitest'
import type { Transaction } from '../engine/holdings'
import { toRow, toTransaction } from './rows'

const base = { id: '1', accountId: 'a', date: '2026-01-05' }
const entries: Transaction[] = [
  { ...base, type: 'BUY', currency: 'USD', symbol: 'ADBE', shares: 20, price: '140.00', fees: '1.00', notes: 'Averaged down' },
  { ...base, type: 'SELL', currency: 'USD', symbol: 'ADBE', shares: 5, price: '150.00', fees: '1.00' },
  { ...base, type: 'DEPOSIT', currency: 'ILS', amount: '5000.00' },
  { ...base, type: 'WITHDRAWAL', currency: 'USD', amount: '100.00' },
  { ...base, type: 'FEE', currency: 'USD', amount: '10.00' },
  { ...base, type: 'DIVIDEND', currency: 'USD', symbol: 'MSFT', grossAmount: '41.50', taxWithheld: '10.38' },
  { ...base, type: 'FX_CONVERSION', fromCurrency: 'ILS', fromAmount: '3700.00', toCurrency: 'USD', toAmount: '998.00' },
]

it.each(entries)('saves and loads a $type without changing it', (entry) => {
  expect(toTransaction({ id: entry.id, ...toRow(entry) })).toEqual(entry)
})

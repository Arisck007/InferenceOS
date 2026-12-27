import type { Currency, Transaction } from '../engine/holdings'

/** A row of the transactions table. Fields a type does not use are null. */
export interface TransactionRow {
  id: string
  account_id: string
  type: Transaction['type']
  trade_date: string
  currency: Currency
  symbol: string | null
  shares: number | null
  price: string | null
  fees: string
  amount: string | null
  tax_withheld: string
  to_currency: Currency | null
  to_amount: string | null
  notes: string | null
}

export function toTransaction(row: TransactionRow): Transaction {
  const { type, currency } = row
  const base = { id: row.id, accountId: row.account_id, date: row.trade_date, ...(row.notes && { notes: row.notes }) }
  const symbol = row.symbol ?? ''
  const amount = row.amount ?? '0'
  switch (type) {
    case 'BUY':
    case 'SELL':
      return { ...base, type, currency, symbol, shares: Number(row.shares), price: row.price ?? '0', fees: row.fees }
    case 'DIVIDEND':
      return { ...base, type, currency, symbol, grossAmount: amount, taxWithheld: row.tax_withheld }
    case 'FX_CONVERSION':
      return {
        ...base, type,
        fromCurrency: currency, fromAmount: amount,
        toCurrency: row.to_currency ?? 'USD', toAmount: row.to_amount ?? '0',
      }
    default:
      return { ...base, type, currency, amount }
  }
}

/** The columns to save. Unused ones are cleared, so an edit can change the type. */
export function toRow(entry: Transaction): Omit<TransactionRow, 'id'> {
  const row = {
    account_id: entry.accountId, type: entry.type, trade_date: entry.date, notes: entry.notes ?? null,
    symbol: null, shares: null, price: null, fees: '0', amount: null, tax_withheld: '0', to_currency: null, to_amount: null,
  }
  switch (entry.type) {
    case 'BUY':
    case 'SELL':
      return { ...row, currency: entry.currency, symbol: entry.symbol, shares: entry.shares, price: entry.price, fees: entry.fees }
    case 'DIVIDEND':
      return { ...row, currency: entry.currency, symbol: entry.symbol, amount: entry.grossAmount, tax_withheld: entry.taxWithheld }
    case 'FX_CONVERSION':
      return { ...row, currency: entry.fromCurrency, amount: entry.fromAmount, to_currency: entry.toCurrency, to_amount: entry.toAmount }
    default:
      return { ...row, currency: entry.currency, amount: entry.amount }
  }
}

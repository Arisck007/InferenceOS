import { Decimal } from 'decimal.js'
import { replay, withTransaction, type Currency, type Transaction } from '../engine/holdings'

export const typeLabels: Record<Transaction['type'], string> = {
  BUY: 'Buy',
  SELL: 'Sell',
  DEPOSIT: 'Deposit',
  WITHDRAWAL: 'Withdrawal',
  DIVIDEND: 'Dividend',
  FEE: 'Fee',
  FX_CONVERSION: 'Currency conversion',
}

/** What the form holds: text, as typed. */
export interface TransactionValues {
  type: Transaction['type']
  accountId: string
  date: string
  currency: Currency
  symbol: string
  shares: string
  price: string
  fees: string
  amount: string
  tax: string
  received: string
  notes: string
}

/** Default withholding on US dividends paid to Israeli residents. */
const WITHHOLDING = new Decimal('0.25')

/** Builds the transaction to save. Empty fees are zero, and empty tax is 25% of the dividend. */
export function toEntry(values: TransactionValues, id: string): Transaction {
  const { type, accountId, date, currency, symbol } = values
  const notes = values.notes.trim()
  const base = { id, accountId, date, ...(notes && { notes }) }
  switch (type) {
    case 'BUY':
    case 'SELL':
      return { ...base, type, currency: 'USD', symbol, shares: Number(values.shares), price: values.price, fees: values.fees || '0' }
    case 'DIVIDEND': {
      const tax = values.tax || new Decimal(values.amount).times(WITHHOLDING).toFixed(2)
      return { ...base, type, currency: 'USD', symbol, grossAmount: values.amount, taxWithheld: tax }
    }
    case 'FX_CONVERSION':
      return {
        ...base, type,
        fromCurrency: currency, fromAmount: values.amount,
        toCurrency: currency === 'USD' ? 'ILS' : 'USD', toAmount: values.received,
      }
    default:
      return { ...base, type, currency, amount: values.amount }
  }
}

const plain = (amount: string) => new Decimal(amount).toFixed()

/** Fills the form from a saved transaction. */
export function toValues(entry: Transaction): TransactionValues {
  const values: TransactionValues = {
    type: entry.type, accountId: entry.accountId, date: entry.date, notes: entry.notes ?? '',
    currency: 'USD', symbol: '', shares: '', price: '', fees: '', amount: '', tax: '', received: '',
  }
  switch (entry.type) {
    case 'BUY':
    case 'SELL':
      return { ...values, symbol: entry.symbol, shares: String(entry.shares), price: plain(entry.price), fees: plain(entry.fees) }
    case 'DIVIDEND':
      return { ...values, symbol: entry.symbol, amount: plain(entry.grossAmount), tax: plain(entry.taxWithheld) }
    case 'FX_CONVERSION':
      return { ...values, currency: entry.fromCurrency, amount: plain(entry.fromAmount), received: plain(entry.toAmount) }
    default:
      return { ...values, currency: entry.currency, amount: plain(entry.amount) }
  }
}

const inAccounts = (transactions: readonly Transaction[], ids: string[]) =>
  ids.map((id) => transactions.filter(({ accountId }) => accountId === id))

/** Why the ledger could not be replayed after a change, or null if it still adds up. */
export function ledgerProblem(transactions: readonly Transaction[]): string | null {
  try {
    const ids = [...new Set(transactions.map(({ accountId }) => accountId))]
    inAccounts(transactions, ids).forEach(replay)
    return null
  } catch (error) {
    if (error instanceof RangeError) return `${error.message}. Check the shares and dates of your sales.`
    throw error
  }
}

/** Cash in the transaction's account once it is saved, or null while the form is incomplete. */
export function cashAfter(transactions: readonly Transaction[], entry: Transaction): Record<Currency, Decimal> | null {
  try {
    const next = withTransaction(transactions, entry).filter(({ accountId }) => accountId === entry.accountId)
    return replay(next).cash
  } catch {
    return null
  }
}

/** The change in cash caused by one transaction, one entry per currency. */
export function cashEffect(entry: Transaction): [Currency, Decimal][] {
  switch (entry.type) {
    case 'BUY':
      return [[entry.currency, new Decimal(entry.price).times(entry.shares).plus(entry.fees).neg()]]
    case 'SELL':
      return [[entry.currency, new Decimal(entry.price).times(entry.shares).minus(entry.fees)]]
    case 'DEPOSIT':
      return [[entry.currency, new Decimal(entry.amount)]]
    case 'WITHDRAWAL':
    case 'FEE':
      return [[entry.currency, new Decimal(entry.amount).neg()]]
    case 'DIVIDEND':
      return [[entry.currency, new Decimal(entry.grossAmount).minus(entry.taxWithheld)]]
    case 'FX_CONVERSION':
      return [
        [entry.fromCurrency, new Decimal(entry.fromAmount).neg()],
        [entry.toCurrency, new Decimal(entry.toAmount)],
      ]
  }
}

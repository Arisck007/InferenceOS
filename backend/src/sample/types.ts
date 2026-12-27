import type { IsoDate } from '../market/dates.js'

export type Currency = 'USD' | 'ILS'

export interface Portfolio {
  id: string
  name: string
}

export interface Account {
  id: string
  portfolioId: string
  name: string
  currency: Currency
}

interface Entry {
  id: string
  accountId: string
  date: IsoDate
  notes?: string
}

/** Money and prices are decimal strings; shares are whole numbers. */
export type Transaction = Entry &
  (
    | { type: 'BUY' | 'SELL'; symbol: string; shares: number; price: string; fees: string; currency: 'USD' }
    | { type: 'DEPOSIT' | 'WITHDRAWAL' | 'FEE'; amount: string; currency: Currency }
    | { type: 'DIVIDEND'; symbol: string; grossAmount: string; taxWithheld: string; currency: 'USD' }
    | {
        type: 'FX_CONVERSION'
        fromCurrency: Currency
        fromAmount: string
        toCurrency: Currency
        /** What arrives, after the fee. */
        toAmount: string
        fee: string
      }
  )

export type OrderStatus =
  | 'DRAFT'
  | 'SUBMITTED'
  | 'PARTIALLY_FILLED'
  | 'FILLED'
  | 'CANCELLED'
  | 'FAILED'
  | 'EXPIRED'

export interface Order {
  id: string
  accountId: string
  symbol: string
  side: 'BUY' | 'SELL'
  status: OrderStatus
  shares: number
  filledShares: number
  limitPrice: string
  createdOn: IsoDate
  /** Ledger transactions booked by this order's fills. */
  transactionIds: string[]
}

export interface Rung {
  id: string
  type: 'BUY_POINT' | 'LOWER_BUY_POINT' | 'DEEP_TECHNICAL_TARGET'
  limitPrice: string
  shares: number
  fundingClass: 'PROTECTED' | 'FLEX' | 'CANCEL_FIRST'
  enabled: boolean
}

export interface ScenarioAsset {
  id: string
  symbol: string
  /** Percent of the portfolio. */
  targetWeight: string
  hardCap: string
  rungs: Rung[]
}

export interface ScenarioBook {
  portfolioId: string
  /** Planned deposits, in dollars. */
  externalFunding: string
  assets: ScenarioAsset[]
}

export interface SampleData {
  portfolios: Portfolio[]
  accounts: Account[]
  transactions: Transaction[]
  orders: Order[]
  scenarioBooks: ScenarioBook[]
}

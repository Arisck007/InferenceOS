import type { IsoDate } from '../market/dates.js'
import { usdIlsUnits } from '../market/fx.js'
import { closeCents } from '../market/prices.js'
import { formatUnits, roundHalfAway } from '../market/units.js'
import type { Order, OrderStatus, Rung, SampleData, Transaction } from './types.js'

const LONG_TERM = 'long-term-usd'
const RETIREMENT = 'retirement-ils'
const TEST = 'test-usd'

const TRADE_FEE_CENTS = 1_00
const FX_FEE_CENTS = 2_00
/** Default withholding on US dividends paid to Israeli residents. */
const WITHHOLDING_PERCENT = 25

const money = (cents: number) => formatUnits(cents, 2)

/** A trade at that day's mock closing price. */
function trade(
  id: string,
  accountId: string,
  type: 'BUY' | 'SELL',
  date: IsoDate,
  symbol: string,
  shares: number,
  notes?: string,
): Transaction {
  return {
    id,
    accountId,
    date,
    type,
    symbol,
    shares,
    price: money(closeCents(symbol, date)),
    fees: money(TRADE_FEE_CENTS),
    currency: 'USD',
    ...(notes && { notes }),
  }
}

/** A dividend on shares held, with withholding tax rounded to the cent. */
export function dividend(
  id: string,
  accountId: string,
  date: IsoDate,
  symbol: string,
  shares: number,
  centsPerShare: number,
): Transaction {
  const gross = shares * centsPerShare
  return {
    id,
    accountId,
    date,
    type: 'DIVIDEND',
    symbol,
    grossAmount: money(gross),
    taxWithheld: money(roundHalfAway((gross * WITHHOLDING_PERCENT) / 100)),
    currency: 'USD',
  }
}

/** Shekels to dollars at that day's mock rate, less a fixed fee. */
function toDollars(id: string, accountId: string, date: IsoDate, agorot: number): Transaction {
  const cents = roundHalfAway((agorot * 10_000) / usdIlsUnits(date)) - FX_FEE_CENTS
  return {
    id,
    accountId,
    date,
    type: 'FX_CONVERSION',
    fromCurrency: 'ILS',
    fromAmount: money(agorot),
    toCurrency: 'USD',
    toAmount: money(cents),
    fee: money(FX_FEE_CENTS),
  }
}

function transactions(): Transaction[] {
  return [
    { id: 't01', accountId: LONG_TERM, date: '2023-01-10', type: 'DEPOSIT', amount: '45000.00', currency: 'USD', notes: 'First deposit' },
    trade('t02', LONG_TERM, 'BUY', '2023-01-17', 'VOO', 20, 'Core index position'),
    trade('t03', LONG_TERM, 'BUY', '2023-01-17', 'MSFT', 25),
    trade('t04', LONG_TERM, 'BUY', '2023-01-17', 'GOOGL', 40),
    { id: 't05', accountId: RETIREMENT, date: '2023-02-01', type: 'DEPOSIT', amount: '120000.00', currency: 'ILS' },
    toDollars('t06', RETIREMENT, '2023-02-02', 110_000_00),
    trade('t07', RETIREMENT, 'BUY', '2023-02-06', 'SCHD', 300, 'Dividend core'),
    trade('t08', RETIREMENT, 'BUY', '2023-02-06', 'JNJ', 40),
    trade('t09', RETIREMENT, 'BUY', '2023-03-15', 'VXUS', 100, 'Exposure outside the US'),
    trade('t10', LONG_TERM, 'BUY', '2023-06-15', 'COST', 8),
    trade('t11', LONG_TERM, 'BUY', '2024-01-16', 'ADBE', 15),
    trade('t12', LONG_TERM, 'BUY', '2024-01-16', 'ASML', 5),
    { id: 't13', accountId: RETIREMENT, date: '2024-02-01', type: 'DEPOSIT', amount: '40000.00', currency: 'ILS' },
    toDollars('t14', RETIREMENT, '2024-02-02', 40_000_00),
    trade('t15', RETIREMENT, 'BUY', '2024-02-06', 'KO', 60),
    trade('t16', RETIREMENT, 'BUY', '2024-02-06', 'JPM', 20),
    { id: 't17', accountId: LONG_TERM, date: '2024-03-15', type: 'DEPOSIT', amount: '10000.00', currency: 'USD' },
    trade('t18', LONG_TERM, 'BUY', '2024-03-18', 'ARM', 60),
    trade('t19', LONG_TERM, 'SELL', '2024-06-14', 'GOOGL', 10, 'Back to target weight'),
    dividend('t20', RETIREMENT, '2024-09-10', 'JNJ', 40, 1_24),
    trade('t21', LONG_TERM, 'BUY', '2025-01-15', 'NVDA', 40),
    trade('t22', LONG_TERM, 'BUY', '2025-01-15', 'DIS', 30),
    dividend('t23', LONG_TERM, '2025-03-13', 'MSFT', 25, 83),
    trade('t24', LONG_TERM, 'BUY', '2025-04-10', 'ADBE', 10, 'Averaged down'),
    dividend('t25', RETIREMENT, '2025-06-30', 'SCHD', 300, 26),
    dividend('t26', LONG_TERM, '2025-10-01', 'VOO', 20, 1_74),
    trade('t27', LONG_TERM, 'BUY', '2026-01-15', 'NKE', 40),
    { id: 't28', accountId: LONG_TERM, date: '2026-02-02', type: 'WITHDRAWAL', amount: '2500.00', currency: 'USD' },
    { id: 't29', accountId: LONG_TERM, date: '2026-06-15', type: 'DEPOSIT', amount: '8000.00', currency: 'USD' },
    { id: 't30', accountId: LONG_TERM, date: '2026-07-01', type: 'FEE', amount: '10.00', currency: 'USD', notes: 'Data subscription' },
    dividend('t31', RETIREMENT, '2026-09-08', 'JNJ', 40, 1_27),
    trade('t32', LONG_TERM, 'BUY', '2026-11-16', 'NKE', 15, 'First part of a 30-share order'),
    trade('t33', LONG_TERM, 'BUY', '2026-12-10', 'PYPL', 50),
  ]
}

/** Percent of the starting $100,000 in each holding. The rest, and what whole shares leave over, stays in cash. */
const TEST_ALLOCATION: readonly [symbol: string, percent: number][] = [
  ['VOO', 18],
  ['MSFT', 9],
  ['AAPL', 8],
  ['QQQ', 8],
  ['GOOGL', 7],
  ['NVDA', 7],
  ['AMZN', 6],
  ['META', 5],
  ['V', 5],
  ['COST', 4],
  ['JNJ', 4],
  ['JPM', 4],
  ['LLY', 4],
  ['SCHD', 4],
  ['ADBE', 3],
]

/** Starts with $100,000 and buys whole shares of 15 holdings the next day. */
function testPortfolio(): Transaction[] {
  const bought: IsoDate = '2026-06-16'
  return [
    { id: 'p00', accountId: TEST, date: '2026-06-15', type: 'DEPOSIT', amount: '100000.00', currency: 'USD' },
    ...TEST_ALLOCATION.map(([symbol, percent], index) => {
      const shares = Math.floor((percent * 1_000_00) / closeCents(symbol, bought))
      return trade(`p${String(index + 1).padStart(2, '0')}`, TEST, 'BUY', bought, symbol, shares)
    }),
  ]
}

/** The day the sample plan was written: its limit prices are set below that day's close. */
const PLAN_DATE: IsoDate = '2026-12-18'

/** A limit price in whole dollars at a percentage of the closing price on a date. */
function limitAt(symbol: string, percentOfClose: number, date: IsoDate = PLAN_DATE): string {
  return money(Math.ceil((closeCents(symbol, date) * percentOfClose) / 100_00) * 100)
}

function order(
  id: string,
  symbol: string,
  status: OrderStatus,
  shares: number,
  limitPrice: string,
  createdOn: IsoDate,
  fills: { shares: number; transactionId: string }[] = [],
): Order {
  return {
    id,
    accountId: LONG_TERM,
    symbol,
    side: 'BUY',
    status,
    shares,
    filledShares: fills.reduce((sum, fill) => sum + fill.shares, 0),
    limitPrice,
    createdOn,
    transactionIds: fills.map((fill) => fill.transactionId),
  }
}

function orders(): Order[] {
  return [
    order('o1', 'PYPL', 'FILLED', 50, limitAt('PYPL', 100, '2026-12-10'), '2026-12-07', [{ shares: 50, transactionId: 't33' }]),
    order('o2', 'NKE', 'PARTIALLY_FILLED', 30, limitAt('NKE', 100, '2026-11-16'), '2026-11-13', [{ shares: 15, transactionId: 't32' }]),
    order('o3', 'DIS', 'SUBMITTED', 25, limitAt('DIS', 93), PLAN_DATE),
    order('o4', 'VOO', 'SUBMITTED', 4, limitAt('VOO', 90), PLAN_DATE),
    order('o5', 'ADBE', 'DRAFT', 8, limitAt('ADBE', 94), PLAN_DATE),
    order('o6', 'ASML', 'CANCELLED', 2, limitAt('ASML', 85), '2026-10-05'),
    order('o7', 'COST', 'EXPIRED', 3, limitAt('COST', 70), '2026-08-03'),
  ]
}

const rung = (
  id: string,
  type: Rung['type'],
  limitPrice: string,
  shares: number,
  fundingClass: Rung['fundingClass'],
  enabled = true,
): Rung => ({ id, type, limitPrice, shares, fundingClass, enabled })

/**
 * Sample data for testing and diagnostics only: three fictional portfolios, their
 * ledger, orders in every section, and a buy ladder. It belongs to no user and is
 * never saved to an account. Only recorded facts are included; cash, holdings and
 * returns are always worked out from the transactions.
 */
export function sampleData(): SampleData {
  return {
    portfolios: [
      { id: 'long-term', name: 'Long-term' },
      { id: 'retirement', name: 'Retirement' },
      { id: 'test-100k', name: 'Test portfolio ($100K)' },
    ],
    accounts: [
      { id: LONG_TERM, portfolioId: 'long-term', name: 'Main account', currency: 'USD' },
      { id: RETIREMENT, portfolioId: 'retirement', name: 'Retirement account', currency: 'ILS' },
      { id: TEST, portfolioId: 'test-100k', name: 'Test account', currency: 'USD' },
    ],
    transactions: [...transactions(), ...testPortfolio()].sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0)),
    orders: orders(),
    scenarioBooks: [
      {
        portfolioId: 'long-term',
        externalFunding: '3000.00',
        assets: [
          {
            id: 's1',
            symbol: 'ADBE',
            targetWeight: '12.00',
            hardCap: '18.00',
            rungs: [
              rung('r1', 'BUY_POINT', limitAt('ADBE', 94), 8, 'PROTECTED'),
              rung('r2', 'LOWER_BUY_POINT', limitAt('ADBE', 87), 10, 'FLEX'),
              rung('r3', 'DEEP_TECHNICAL_TARGET', limitAt('ADBE', 76), 14, 'CANCEL_FIRST'),
            ],
          },
          {
            id: 's2',
            symbol: 'DIS',
            targetWeight: '5.00',
            hardCap: '8.00',
            rungs: [
              rung('r4', 'BUY_POINT', limitAt('DIS', 93), 25, 'FLEX'),
              rung('r5', 'LOWER_BUY_POINT', limitAt('DIS', 85), 30, 'CANCEL_FIRST', false),
            ],
          },
        ],
      },
    ],
  }
}

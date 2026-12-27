import type { IsoDate } from './dates.js'
import type { Walk } from './walk.js'

export interface Instrument {
  symbol: string
  name: string
  type: 'STOCK' | 'ETF'
  /** Null for ETFs, which hold many sectors. */
  sector: string | null
  /** First date with a mock price. */
  firstPriceDate: IsoDate
}

interface MockInstrument extends Instrument {
  /** Invented parameters of the price series, in cents. */
  walk: Omit<Walk, 'seed' | 'start'>
}

const HISTORY_START: IsoDate = '2021-01-04'

function mock(
  symbol: string,
  name: string,
  sector: string | null,
  startCents: number,
  yearlyGrowth: number,
  dailyVolatility: number,
  firstPriceDate: IsoDate = HISTORY_START,
): MockInstrument {
  return {
    symbol,
    name,
    type: sector === null ? 'ETF' : 'STOCK',
    sector,
    firstPriceDate,
    walk: { startUnits: startCents, yearlyGrowth, dailyVolatility },
  }
}

/** Real companies and funds with invented prices. */
const INSTRUMENTS: readonly MockInstrument[] = [
  mock('AAPL', 'Apple Inc.', 'Information Technology', 120_00, 0.12, 0.016),
  mock('ADBE', 'Adobe Inc.', 'Information Technology', 410_00, -0.02, 0.021),
  mock('AMZN', 'Amazon.com, Inc.', 'Consumer Discretionary', 105_00, 0.11, 0.02),
  // Listed in September 2023: too little history for a 200-week average until mid-2027.
  mock('ARM', 'Arm Holdings plc', 'Information Technology', 60_00, 0.25, 0.032, '2023-09-14'),
  mock('COST', 'Costco Wholesale Corporation', 'Consumer Staples', 360_00, 0.14, 0.013),
  mock('GOOGL', 'Alphabet Inc.', 'Communication Services', 90_00, 0.13, 0.018),
  mock('JNJ', 'Johnson & Johnson', 'Health Care', 155_00, 0.02, 0.01),
  mock('META', 'Meta Platforms, Inc.', 'Communication Services', 260_00, 0.15, 0.024),
  mock('MSFT', 'Microsoft Corporation', 'Information Technology', 215_00, 0.13, 0.016),
  mock('NVDA', 'NVIDIA Corporation', 'Information Technology', 25_00, 0.35, 0.03),
  mock('QQQ', 'Invesco QQQ Trust', null, 310_00, 0.11, 0.013),
  mock('SCHD', 'Schwab U.S. Dividend Equity ETF', null, 22_00, 0.05, 0.009),
  mock('V', 'Visa Inc.', 'Financials', 210_00, 0.08, 0.014),
  mock('VOO', 'Vanguard S&P 500 ETF', null, 340_00, 0.09, 0.01),
]

const bySymbol = new Map(INSTRUMENTS.map((instrument) => [instrument.symbol, instrument]))

export function findInstrument(symbol: string): Instrument | undefined {
  return bySymbol.get(symbol)
}

/** The price series of an instrument, in cents. */
export function priceWalk(symbol: string): Walk {
  const instrument = bySymbol.get(symbol)
  if (!instrument) throw new RangeError(`Unknown symbol ${symbol}`)
  return { ...instrument.walk, seed: symbol, start: instrument.firstPriceDate }
}

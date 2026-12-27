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
  mock('AMD', 'Advanced Micro Devices, Inc.', 'Information Technology', 85_00, 0.14, 0.031),
  mock('AMZN', 'Amazon.com, Inc.', 'Consumer Discretionary', 105_00, 0.11, 0.02),
  // Listed in September 2023: too little history for a 200-week average until mid-2027.
  mock('ARM', 'Arm Holdings plc', 'Information Technology', 60_00, 0.25, 0.032, '2023-09-14'),
  mock('ASML', 'ASML Holding N.V.', 'Information Technology', 480_00, 0.1, 0.023),
  mock('BRK.B', 'Berkshire Hathaway Inc.', 'Financials', 230_00, 0.13, 0.011),
  mock('COST', 'Costco Wholesale Corporation', 'Consumer Staples', 360_00, 0.14, 0.013),
  mock('CRM', 'Salesforce, Inc.', 'Information Technology', 215_00, 0.02, 0.021),
  mock('DIS', 'The Walt Disney Company', 'Communication Services', 170_00, -0.08, 0.017),
  mock('GOOGL', 'Alphabet Inc.', 'Communication Services', 90_00, 0.13, 0.018),
  mock('HD', 'The Home Depot, Inc.', 'Consumer Discretionary', 270_00, 0.06, 0.014),
  mock('JNJ', 'Johnson & Johnson', 'Health Care', 155_00, 0.02, 0.01),
  mock('JPM', 'JPMorgan Chase & Co.', 'Financials', 125_00, 0.12, 0.014),
  mock('KO', 'The Coca-Cola Company', 'Consumer Staples', 52_00, 0.05, 0.009),
  mock('LLY', 'Eli Lilly and Company', 'Health Care', 165_00, 0.26, 0.019),
  mock('META', 'Meta Platforms, Inc.', 'Communication Services', 260_00, 0.15, 0.024),
  mock('MSFT', 'Microsoft Corporation', 'Information Technology', 215_00, 0.13, 0.016),
  mock('NKE', 'NIKE, Inc.', 'Consumer Discretionary', 140_00, -0.13, 0.018),
  mock('NVDA', 'NVIDIA Corporation', 'Information Technology', 25_00, 0.35, 0.03),
  mock('PYPL', 'PayPal Holdings, Inc.', 'Financials', 190_00, -0.18, 0.026),
  mock('QQQ', 'Invesco QQQ Trust', null, 310_00, 0.11, 0.013),
  mock('SCHD', 'Schwab U.S. Dividend Equity ETF', null, 22_00, 0.05, 0.009),
  mock('UNH', 'UnitedHealth Group Incorporated', 'Health Care', 350_00, 0.03, 0.016),
  mock('V', 'Visa Inc.', 'Financials', 210_00, 0.08, 0.014),
  mock('VOO', 'Vanguard S&P 500 ETF', null, 340_00, 0.09, 0.01),
  mock('VXUS', 'Vanguard Total International Stock ETF', null, 60_00, 0.03, 0.009),
  mock('XOM', 'Exxon Mobil Corporation', 'Energy', 42_00, 0.17, 0.017),
]

const bySymbol = new Map(INSTRUMENTS.map((instrument) => [instrument.symbol, instrument]))

/** The public fields only: the parameters of the price series stay inside this module. */
function publicFields({ symbol, name, type, sector, firstPriceDate }: MockInstrument): Instrument {
  return { symbol, name, type, sector, firstPriceDate }
}

export function findInstrument(symbol: string): Instrument | undefined {
  const instrument = bySymbol.get(symbol)
  return instrument && publicFields(instrument)
}

/**
 * Instruments whose symbol or name contains the text, ignoring case. An exact
 * symbol comes first, then symbols that start with the text, then the rest by symbol.
 */
export function searchInstruments(text: string): Instrument[] {
  const query = text.trim().toUpperCase()
  const rank = ({ symbol }: Instrument) => (symbol === query ? 0 : symbol.startsWith(query) ? 1 : 2)
  return INSTRUMENTS.filter(({ symbol, name }) => symbol.includes(query) || name.toUpperCase().includes(query))
    .map(publicFields)
    .sort((a, b) => rank(a) - rank(b) || (a.symbol < b.symbol ? -1 : 1))
}

/** The price series of an instrument, in cents. */
export function priceWalk(symbol: string): Walk {
  const instrument = bySymbol.get(symbol)
  if (!instrument) throw new RangeError(`Unknown symbol ${symbol}`)
  return { ...instrument.walk, seed: symbol, start: instrument.firstPriceDate }
}

import { findInstrument, type Instrument } from './instruments.js'
import { formatUnits, roundHalfAway } from './units.js'

/** Invented key figures. Money is per share in dollars, the rest in percent. */
export interface KeyFigures {
  earningsPerShare: string
  freeCashFlowPerShare: string
  /** Null for financial companies, which do not report it. */
  grossMargin: string | null
  operatingMargin: string
  returnOnInvestedCapital: string
  dividendPerShare: string
  /** Price divided by earnings per share, or null when there are no earnings. */
  priceToEarnings: string | null
  /** Yearly dividend divided by price. */
  dividendYield: string
}

export interface CompanyProfile extends Instrument {
  country: string
  description: string
  /** Null for ETFs. */
  figures: KeyFigures | null
}

interface MockFigures {
  /** Cents a share over the last twelve months. */
  earnings: number
  freeCashFlow: number
  dividend: number
  /** Tenths of a percent. */
  grossMargin: number | null
  operatingMargin: number
  roic: number
}

interface MockCompany {
  country: string
  description: string
  figures: MockFigures | null
}

const US = 'United States'

function company(
  country: string,
  description: string,
  earnings: number,
  freeCashFlow: number,
  dividend: number,
  grossMargin: number | null,
  operatingMargin: number,
  roic: number,
): MockCompany {
  return {
    country,
    description,
    figures: { earnings, freeCashFlow, dividend, grossMargin, operatingMargin, roic },
  }
}

const fund = (description: string): MockCompany => ({ country: US, description, figures: null })

const COMPANIES: Readonly<Record<string, MockCompany>> = {
  AAPL: company(US, 'Phones, computers, wearables and digital services.', 7_20, 7_60, 1_04, 46_0, 31_0, 52_0),
  ADBE: company(US, 'Creative, document and marketing software.', 15_60, 19_80, 0, 88_0, 36_0, 28_0),
  AMD: company(US, 'Processors and graphics chips for computers and data centers.', 4_10, 3_30, 0, 50_0, 11_0, 7_0),
  AMZN: company(US, 'Online retail, cloud computing and advertising.', 6_10, 4_20, 0, 48_0, 11_0, 14_0),
  ARM: company('United Kingdom', 'Processor designs licensed to chip makers.', 1_30, 90, 0, 95_0, 21_0, 13_0),
  ASML: company('Netherlands', 'Lithography machines used to make advanced chips.', 25_40, 22_10, 7_00, 51_0, 32_0, 38_0),
  'BRK.B': company(US, 'Insurance, rail, energy and a large investment portfolio.', 21_30, 13_00, 0, null, 14_0, 9_0),
  COST: company(US, 'Membership warehouse stores.', 18_20, 15_90, 4_90, 12_6, 3_7, 21_0),
  CRM: company(US, 'Customer relationship management software.', 7_30, 12_90, 1_64, 77_0, 20_0, 9_0),
  DIS: company(US, 'Films, streaming, sports broadcasting and theme parks.', 4_60, 4_90, 1_00, 36_0, 14_0, 7_0),
  GOOGL: company(US, 'Search, advertising, video and cloud computing.', 9_40, 6_20, 82, 58_0, 32_0, 29_0),
  HD: company(US, 'Home improvement stores.', 15_10, 16_30, 9_20, 33_0, 13_5, 31_0),
  JNJ: company(US, 'Medicines and medical devices.', 9_90, 7_80, 5_08, 69_0, 25_0, 17_0),
  JPM: company(US, 'Consumer, commercial and investment banking.', 18_40, 17_00, 5_60, null, 41_0, 12_0),
  KO: company(US, 'Soft drinks, juices and water.', 2_90, 2_30, 2_00, 61_0, 29_0, 18_0),
  LLY: company(US, 'Medicines for diabetes, obesity, cancer and immune diseases.', 21_80, 9_50, 6_00, 82_0, 41_0, 33_0),
  META: company(US, 'Social networks, messaging and advertising.', 23_70, 18_90, 2_10, 82_0, 41_0, 30_0),
  MSFT: company(US, 'Business software, cloud computing and gaming.', 14_10, 9_90, 3_40, 69_0, 45_0, 27_0),
  NKE: company(US, 'Sports shoes, clothing and equipment.', 2_10, 2_20, 1_60, 42_0, 8_0, 14_0),
  NVDA: company(US, 'Graphics processors and AI computing platforms.', 6_30, 5_20, 4, 74_0, 61_0, 88_0),
  PYPL: company(US, 'Online payments and digital wallets.', 4_70, 6_10, 0, null, 18_0, 15_0),
  QQQ: fund('Follows the Nasdaq-100 index of large non-financial companies.'),
  SCHD: fund('Follows an index of US companies with a long record of paying dividends.'),
  UNH: company(US, 'Health insurance and care services.', 23_50, 21_40, 8_80, 21_0, 7_0, 13_0),
  V: company(US, 'Global card payment network.', 11_20, 11_60, 2_68, null, 66_0, 34_0),
  VOO: fund('Follows the S&P 500 index of large US companies.'),
  VXUS: fund('Follows an index of companies outside the United States.'),
  XOM: company(US, 'Oil and gas production, refining and chemicals.', 7_40, 7_10, 4_00, 23_0, 13_0, 11_0),
}

/** Profile of a company or fund, with ratios at the given price in cents. */
export function companyProfile(symbol: string, priceCents: number): CompanyProfile | undefined {
  const instrument = findInstrument(symbol)
  const data = COMPANIES[symbol]
  if (!instrument || !data) return undefined
  return { ...instrument, country: data.country, description: data.description, figures: keyFigures(data.figures, priceCents) }
}

export function keyFigures(figures: MockFigures | null, priceCents: number): KeyFigures | null {
  if (!figures) return null
  return {
    earningsPerShare: formatUnits(figures.earnings, 2),
    freeCashFlowPerShare: formatUnits(figures.freeCashFlow, 2),
    grossMargin: figures.grossMargin === null ? null : formatUnits(figures.grossMargin, 1),
    operatingMargin: formatUnits(figures.operatingMargin, 1),
    returnOnInvestedCapital: formatUnits(figures.roic, 1),
    dividendPerShare: formatUnits(figures.dividend, 2),
    priceToEarnings:
      figures.earnings > 0 ? formatUnits(roundHalfAway((priceCents * 10) / figures.earnings), 1) : null,
    dividendYield: formatUnits(roundHalfAway((figures.dividend * 10_000) / priceCents), 2),
  }
}

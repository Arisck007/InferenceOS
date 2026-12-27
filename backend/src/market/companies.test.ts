import { describe, expect, it } from 'vitest'
import { companyProfile, keyFigures } from './companies.js'
import { findInstrument, searchInstruments } from './instruments.js'

const symbols = (text: string) => searchInstruments(text).map(({ symbol }) => symbol)

describe('keyFigures', () => {
  const figures = { earnings: 5_00, freeCashFlow: 4_50, dividend: 1_20, grossMargin: 46_0, operatingMargin: 31_0, roic: 52_0 }

  it('works out the ratios from the price', () => {
    expect(keyFigures(figures, 92_00)).toEqual({
      earningsPerShare: '5.00',
      freeCashFlowPerShare: '4.50',
      grossMargin: '46.0',
      operatingMargin: '31.0',
      returnOnInvestedCapital: '52.0',
      dividendPerShare: '1.20',
      priceToEarnings: '18.4', // 92 / 5
      dividendYield: '1.30', // 1.20 / 92 = 1.304%
    })
  })

  it('has no price to earnings ratio for a company that loses money', () => {
    expect(keyFigures({ ...figures, earnings: -1_00 }, 92_00)?.priceToEarnings).toBeNull()
  })

  it('has no figures for a fund', () => {
    expect(keyFigures(null, 92_00)).toBeNull()
  })
})

describe('companyProfile', () => {
  it('has a profile for every instrument, with figures only for companies', () => {
    const all = searchInstruments('')
    expect(all).toHaveLength(28)
    for (const { symbol, type } of all) {
      const profile = companyProfile(symbol, 100_00)
      expect(profile?.description, symbol).toMatch(/\.$/)
      expect(profile?.figures === null, symbol).toBe(type === 'ETF')
    }
  })

  it('is undefined for an unknown symbol', () => {
    expect(companyProfile('NOPE', 100_00)).toBeUndefined()
  })
})

describe('searchInstruments', () => {
  it('finds companies by symbol or name, ignoring case and outer spaces', () => {
    expect(symbols('disney')).toEqual(['DIS'])
    expect(symbols(' msft ')).toEqual(['MSFT'])
    expect(symbols('zzz')).toEqual([])
  })

  it('puts the exact symbol first, then symbols that start with the text', () => {
    expect(symbols('V').slice(0, 3)).toEqual(['V', 'VOO', 'VXUS'])
  })
})

describe('findInstrument', () => {
  it('returns only the public fields', () => {
    expect(findInstrument('V')).toEqual({
      symbol: 'V',
      name: 'Visa Inc.',
      type: 'STOCK',
      sector: 'Financials',
      firstPriceDate: '2021-01-04',
    })
  })
})

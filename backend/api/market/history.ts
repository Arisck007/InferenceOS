import { preflight, signedInGet } from '../../src/endpoint.js'
import { MOCK_LABEL } from '../../src/mock-label.js'
import { dailyCloses, lastFinishedSession } from '../../src/market/prices.js'
import { findInstrument } from '../../src/market/instruments.js'
import { readInstrument, readRange, readSymbols } from '../../src/query.js'

/**
 * GET /api/market/history?symbol=AAPL&from=2026-01-01&to=2026-12-31: mock daily closes.
 * With symbols=AAPL,VOO instead, one request returns the closes of several symbols.
 */
export const GET = signedInGet((query, now) => {
  if (query.has('symbols')) {
    const symbols = readSymbols(query)
    const latest = lastFinishedSession(now)
    const { from, to } = readRange(query, { from: query.get('to') ?? latest, to: latest })
    const known = symbols.filter((symbol) => findInstrument(symbol))
    return {
      ...MOCK_LABEL,
      currency: 'USD',
      histories: known.map((symbol) => ({ symbol, closes: dailyCloses(symbol, from, to, now) })),
      unknownSymbols: symbols.filter((symbol) => !findInstrument(symbol)),
    }
  }
  const { symbol, firstPriceDate } = readInstrument(query)
  const { from, to } = readRange(query, { from: firstPriceDate, to: lastFinishedSession(now) })
  return { ...MOCK_LABEL, symbol, currency: 'USD', closes: dailyCloses(symbol, from, to, now) }
})

export const OPTIONS = preflight
